# FinAI — Indian Personal Finance Assistant

React + Vite frontend, Java 17+ / Spring Boot backend and MySQL. Includes dual-channel OTP registration, 6-digit MPIN login, JWT sessions and per-user data ownership.

## What's new in this version

- **Redesigned UI** — clean white, light-blue and navy palette with light/dark themes (with a system option), gradient hero, charts driven by your real data, toasts, modals, responsive layout and a split-screen sign-in with 6-box OTP/MPIN inputs.
- **Budgets** — monthly limits per category with live progress from your transactions.
- **Savings goals** — targets, deadlines, add/withdraw money and progress rings.
- **Real analytics** — six-month cash flow, category breakdown, savings rate, month-over-month change and automatic insights (also shown in the notification bell).
- **Transactions** — edit, delete with confirmation, search, type/category/date filters and CSV export.
- **Profile & security** — edit your name and change your MPIN from Settings.
- **AI assistant** — now sees budgets and goals, and answers from your own data even without an OpenAI key.
- **Fixes** — the backend starts without `JWT_SECRET` (temporary key, with a warning); optional `OTP_DEV_MODE` for local sign-up; clearer API errors; pinned frontend dependency versions; removed hard-coded demo values.

#- **Bank transaction sandbox** — connect a simulated bank and import a repeatable sample ledger with duplicate prevention.
- **Transaction categorization** — merchant rules, per-user merchant preferences, an optional AI fallback and a review queue for ambiguous local UPI merchants.
- **Provider boundary** — sandbox transactions use a `BankTransactionProvider` interface, ready for a future approved Account Aggregator adapter.

## Local development without SMS/email providers

```powershell
$env:OTP_DEV_MODE = "true"   # OTPs are printed in the backend console. Never enable in production.
```

Registration then works without Twilio/SMTP; look for `[DEV OTP - REGISTER]` in the Spring Boot log.

### New API endpoints (all require a bearer token)

- `PUT /api/transactions/{id}` · `GET /api/transactions/export` (CSV)
- `GET /api/budgets` · `PUT /api/budgets` `{ category, monthlyLimit }` · `DELETE /api/budgets/{id}`
- `GET|POST /api/goals` · `PUT|DELETE /api/goals/{id}` · `POST /api/goals/{id}/contribute` `{ amount }` (negative withdraws)
- `GET|PUT /api/profile` · `POST /api/profile/change-mpin` `{ currentMpin, newMpin }`
- `GET /api/dashboard/summary` now also returns `month`, `monthly`, `categories` and `insights`


> This is a development prototype, not a certified banking application. Do not use it to store real financial credentials or production financial data until it has undergone security, privacy and regulatory review. The bank connection remains a local simulation; it does not connect to real banks or the Account Aggregator ecosystem.

## Authentication flow

1. Register with full name, email and mobile number in E.164 format (for India, for example `+919876543210`).
2. FinAI generates separate random six-digit OTPs for SMS and email. Both must be verified within five minutes.
3. Create a six-digit MPIN. The MPIN is stored as a BCrypt hash, never plaintext.
4. Sign in using mobile number + MPIN. Five failed attempts lock the account for 15 minutes.
5. Forgot MPIN requires fresh SMS and email OTPs.
6. API requests use a short-lived JWT access token and a seven-day refresh token.

OTP delivery is real-provider-only: the backend does not reveal OTPs in the API response or logs. Registration cannot complete unless both provider deliveries succeed.

## Requirements

- Node.js 20+ and npm
- Java 17+
- MySQL 8+
- Maven 3.9+
- An SMTP account for email delivery
- A Twilio account with an SMS-enabled sender for SMS delivery (or adapt `SmsService` to your approved provider)

## 1. Configure MySQL

```sql
CREATE DATABASE finai_db;
```

Set `DB_USERNAME`, `DB_PASSWORD`, or configure `DB_URL`. Hibernate `ddl-auto=update` creates the authentication, budget and goal tables and adds `user_id` ownership columns to existing transaction and bank-account tables. Older records that existed before authentication have no owner and therefore are not exposed to newly registered users; migrate them deliberately to a verified account if they belong to one.

## 2. Configure backend environment (Windows PowerShell)

Run these commands in the same terminal where Spring Boot will be started. Do not commit or share these values.

```powershell
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = Read-Host "MySQL password"
$jwtBytes = New-Object byte[] 48
[Security.Cryptography.RandomNumberGenerator]::Fill($jwtBytes)
$env:JWT_SECRET = [Convert]::ToBase64String($jwtBytes)

# SMTP email (example values; use your provider's SMTP details)
$env:SMTP_HOST = "smtp.your-provider.example"
$env:SMTP_PORT = "587"
$env:SMTP_USERNAME = "your-smtp-username"
$env:SMTP_PASSWORD = Read-Host "SMTP password or app password"
$env:MAIL_FROM = "verified-sender@your-domain.example"

# Twilio SMS credentials — keep these only on the backend
$env:TWILIO_ACCOUNT_SID = "your-twilio-account-sid"
$env:TWILIO_AUTH_TOKEN = Read-Host "Twilio auth token"
$env:TWILIO_FROM_NUMBER = "+1XXXXXXXXXX"

# Optional OpenAI assistant configuration
$env:OPENAI_API_KEY = Read-Host "OpenAI API key (optional)"
```

`JWT_SECRET` must be at least 32 bytes. The generated value above is suitable for local development; use a managed secret store in production. Configure the SMS sender and email sender with the providers before attempting registration. For Twilio trial accounts, recipient numbers may need to be verified in Twilio first.

## 3. Start Spring Boot

```powershell
cd backend
mvn clean package
mvn spring-boot:run
```


Health check: `http://localhost:8080/api/health`

## 4. Start React frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL, usually `http://localhost:5173`. The Vite proxy forwards `/api` to Spring Boot.

## Authentication API

- `POST /api/auth/register/start` — `{ fullName, email, mobileNumber }`
- `POST /api/auth/register/verify` — `{ mobileNumber, email, smsOtp, emailOtp }`
- `POST /api/auth/register/complete` — `{ verificationToken, mpin }`
- `POST /api/auth/login` — `{ mobileNumber, mpin }`
- `POST /api/auth/refresh` — `{ refreshToken }`
- `POST /api/auth/mpin/forgot/start` — `{ mobileNumber, email }`
- `POST /api/auth/mpin/forgot/complete` — `{ mobileNumber, email, smsOtp, emailOtp, newMpin }`

All APIs other than health and `/api/auth/**` require a valid bearer access token. Transactions, dashboard totals, AI transaction context and simulated bank-account records are scoped to the authenticated user.

## Security notes and remaining production work

- MPIN and OTP values are BCrypt-hashed in MySQL; raw OTPs are sent only through configured providers.
- SMS and email use separate OTPs. OTPs expire after five minutes and are limited to five verification attempts, with a resend cooldown.
- Access tokens expire after 15 minutes; refresh tokens expire after seven days. This starter refresh-token implementation does not yet support server-side token revocation or rotation.
- Frontend tokens are held in `sessionStorage` for the current tab. For production, move them to secure, HttpOnly, SameSite cookies and add CSRF protection as appropriate.
- Add distributed rate limiting (for example Redis), device/session management, audit events, alerting, TLS, secrets management, database backups, and security testing before public release.
- Configure a verified email domain and SMS sender; do not use personal credentials in source code.
- Never collect or store bank login passwords, UPI PINs, CVVs or bank OTPs.
- Real Indian bank connectivity requires an eligible FIU arrangement, an Account Aggregator partner, consent flows, provider UAT and production onboarding.
- Existing transaction and bank-account records created before login are left unassigned (`user_id` is null); they are not visible to newly created accounts. Review and migrate them manually if needed.

The FinAI assistant is informational only and is not financial advice.


## Updated sandbox, categorization and theme

See `SANDBOX_AND_ACCOUNT_AGGREGATOR.md` for the sandbox import workflow, API routes, Gmail SMTP environment variables, database backup guidance and Account Aggregator production prerequisites.

The updated interface uses a clean white, light-blue and navy palette. Manual transaction entry and existing OTP/MPIN authentication are retained.

### Windows frontend note (Smart App Control / Rollup)

If Windows Smart App Control blocks Rollup's native `.node` file, the frontend package includes a Vite-specific override to use Rollup's official WebAssembly build. From `FinAI/frontend`, run:

```powershell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item -Force package-lock.json -ErrorAction SilentlyContinue
npm install
npm run dev
```

Do not disable Windows Smart App Control to run the frontend.
