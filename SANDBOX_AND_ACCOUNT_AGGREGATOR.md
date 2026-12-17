# FinAI bank transaction sandbox and categorization

## What is included

- Existing manual transaction creation, editing and deletion remain available.
- Existing OTP, MPIN, JWT and SMTP/SMS authentication flows are unchanged.
- Demo bank connections remain explicitly simulated (`LOCAL_DEMO`).
- `POST /api/bank-accounts/{id}/sandbox/import` imports a fixed, fictional dataset for the authenticated user's connected demo account.
- Re-imports are idempotent: the same external transaction IDs are skipped.
- Imported rows are marked `SANDBOX`; manual rows are marked `MANUAL`.
- Rule-based classification recognizes common merchants and descriptions.
- Unknown merchants remain `Unclassified`; the user can select a category in Transactions.
- The optional "Remember merchant" action stores a per-user merchant/category preference and applies it to future matching sandbox imports.
- Imported transaction metadata includes source, external ID, merchant, description and classification source.
- Dashboard summaries automatically include imported transactions because they are saved in the existing `transactions` table.
- UI palette is now minimal white, light blue and navy. Light mode is the default; dark mode remains available.

## Local setup

### Backend

From `FinAI/backend`:

```powershell
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "YOUR_MYSQL_PASSWORD"
$env:OTP_DEV_MODE = "true" # local testing only; set false when real email/SMS providers are configured
mvn spring-boot:run
```

The existing `application.properties` already supports Gmail SMTP through environment variables:

```powershell
$env:SMTP_HOST = "smtp.gmail.com"
$env:SMTP_PORT = "587"
$env:SMTP_USERNAME = "your-address@gmail.com"
$env:SMTP_PASSWORD = "YOUR_GOOGLE_APP_PASSWORD"
$env:MAIL_FROM = "your-address@gmail.com"
```

Never commit SMTP, Twilio, JWT or AI credentials. The sandbox importer does not require real bank credentials.

### Frontend

From `FinAI/frontend`:

```powershell
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173).

## Sandbox test flow

1. Sign in using the existing OTP/MPIN flow.
2. Open **Bank accounts**.
3. Connect one of the demo banks and accept the explicit simulated-data consent.
4. Click **Import samples** on the connected account.
5. Open **Transactions**.
6. Review the local/unknown merchant rows under **Needs your category**.
7. Select a category and leave **Remember merchant** checked if that merchant should use the same category for this user in future imports.
8. Click Import samples again. Existing sample transaction IDs are skipped, not duplicated.

Optional AI merchant classification is disabled by default. To enable it, set `TRANSACTION_AI_CATEGORIZATION_ENABLED=true` and configure `OPENAI_API_KEY`. When enabled, FinAI sends the merchant name (not the transaction amount or full bank description) to the configured OpenAI model for ambiguous merchants. If the provider is unavailable or returns an invalid category, the transaction remains unclassified.\n\nThe sandbox dataset includes fictional sample entries for Swiggy, Sri Lakshmi Stores, Uber, Amazon, BESCOM, salary, an unknown UPI merchant and BigBasket. It is not live bank data.

## API endpoints

- `GET /api/bank-accounts/demo-banks`
- `GET /api/bank-accounts`
- `POST /api/bank-accounts/sandbox/connect`
- `POST /api/bank-accounts/{id}/sandbox/import`
- `DELETE /api/bank-accounts/{id}`
- `PATCH /api/transactions/{id}/category`

All account and transaction operations other than the demo-bank catalogue require the existing JWT authentication. User IDs are taken from the authenticated principal, not request input.

## Account Aggregator production integration is not enabled

This project now has a sandbox import boundary and transaction metadata that can accommodate a future provider adapter. It does **not** connect to real banks or an Account Aggregator yet.

A production integration still requires an eligible FIU/provider relationship, provider onboarding and UAT, consent lifecycle, secure data-fetch callbacks, encryption/key management, audit logging, retention controls, and production approval. Do not collect bank passwords, UPI PINs, CVVs or banking OTPs in FinAI.

## Database note

The backend uses Hibernate `ddl-auto=update` as before. Back up `finai_db` before first startup with the updated entity model:

```powershell
mysqldump -u root -p finai_db > finai_backup.sql
```

New transaction metadata columns are nullable for compatibility with existing transaction rows. Existing manual transactions are treated as manual if their `source` column is null.
