package com.finai.service;

import com.finai.entity.OtpChallenge;
import com.finai.repository.OtpChallengeRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
public class OtpService {
    private final OtpChallengeRepository repo;
    private final PasswordEncoder encoder;
    private final EmailService email;
    private final SmsService sms;
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(OtpService.class);
    private final boolean devMode;
    private final boolean emailOnly;
    private final int minutes;
    private final int resend;
    private final SecureRandom random = new SecureRandom();

    public OtpService(
            OtpChallengeRepository repo,
            PasswordEncoder encoder,
            EmailService email,
            SmsService sms,
            @Value("${app.otp.expiration-minutes:5}") int minutes,
            @Value("${app.otp.resend-seconds:60}") int resend,
            @Value("${app.otp.dev-mode:false}") boolean devMode,
            @Value("${app.otp.email-only:true}") boolean emailOnly) {
        this.repo = repo;
        this.encoder = encoder;
        this.email = email;
        this.sms = sms;
        this.minutes = minutes;
        this.resend = resend;
        this.devMode = devMode;
        this.emailOnly = emailOnly;
    }

    public boolean isEmailOnly() {
        return emailOnly;
    }

    @Transactional
    public void issue(String name, String emailAddress, String mobile, String purpose) {
        repo.findTopByMobileNumberAndPurposeOrderByIdDesc(mobile, purpose).ifPresent(old -> {
            if (old.getLastSentAt().plusSeconds(resend).isAfter(LocalDateTime.now())) {
                throw new IllegalArgumentException("Please wait before requesting another OTP.");
            }
            if (!old.isConsumed()) {
                old.setConsumed(true);
                repo.save(old);
            }
        });

        // Keep the existing database schema compatible during the free-trial email-only period.
        // The SMS hash is a random placeholder and is never used to verify an email-only challenge.
        String smsCode = code();
        String emailCode = code();
        OtpChallenge challenge = new OtpChallenge(
                name,
                emailAddress,
                mobile,
                purpose,
                encoder.encode(smsCode),
                encoder.encode(emailCode),
                LocalDateTime.now().plusMinutes(minutes));

        // Email-only verification treats the SMS channel as intentionally not required.
        if (emailOnly) {
            challenge.setSmsVerified(true);
        }
        challenge = repo.save(challenge);

        if (devMode) {
            if (emailOnly) {
                log.warn("[DEV OTP - {}] email={} (OTP_DEV_MODE=true; never enable in production)", purpose, emailCode);
            } else {
                log.warn("[DEV OTP - {}] mobile={} sms={} email={} (OTP_DEV_MODE=true; never enable in production)", purpose, mobile, smsCode, emailCode);
            }
            return;
        }

        try {
            if (!emailOnly) {
                sms.sendOtp(mobile, smsCode);
            }
            email.sendOtp(emailAddress, emailCode);
        } catch (Exception ex) {
            challenge.setConsumed(true);
            repo.save(challenge);
            String message = emailOnly
                    ? "Email OTP delivery failed. Check Gmail SMTP configuration; no account was activated."
                    : "OTP delivery failed. Check SMS and email provider configuration; no account was activated.";
            throw new IllegalStateException(message, ex);
        }
    }

    public OtpChallenge verify(String mobile, String emailAddress, String purpose, String smsOtp, String emailOtp) {
        OtpChallenge challenge = repo
                .findTopByMobileNumberAndPurposeAndConsumedFalseOrderByIdDesc(mobile, purpose)
                .orElseThrow(() -> new IllegalArgumentException("No active OTP challenge. Request a new code."));

        if (!challenge.getEmail().equalsIgnoreCase(emailAddress)
                || challenge.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("OTP challenge expired or details do not match. Request a new code.");
        }
        if (challenge.getAttempts() >= 5) {
            challenge.setConsumed(true);
            repo.save(challenge);
            throw new IllegalArgumentException("Too many incorrect OTP attempts. Request a new code.");
        }

        boolean emailMatches = emailOtp != null && encoder.matches(emailOtp, challenge.getEmailOtpHash());
        boolean smsMatches = emailOnly || (smsOtp != null && encoder.matches(smsOtp, challenge.getSmsOtpHash()));
        if (!emailMatches || !smsMatches) {
            challenge.setAttempts(challenge.getAttempts() + 1);
            repo.save(challenge);
            throw new IllegalArgumentException(emailOnly
                    ? "Email verification code is incorrect."
                    : "SMS OTP or email OTP is incorrect.");
        }

        challenge.setSmsVerified(true);
        challenge.setEmailVerified(true);
        repo.save(challenge);
        return challenge;
    }

    @Transactional
    public void consume(OtpChallenge challenge) {
        challenge.setConsumed(true);
        repo.save(challenge);
    }

    private String code() {
        return String.format("%06d", random.nextInt(1_000_000));
    }
}
