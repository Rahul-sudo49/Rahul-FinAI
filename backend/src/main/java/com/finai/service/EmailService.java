package com.finai.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.net.URI;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/** Sends FinAI OTP messages through Brevo's transactional-email HTTPS API. */
@Service
public class EmailService {
    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final URI BREVO_SEND_EMAIL_URI = URI.create("https://api.brevo.com/v3/smtp/email");

    private final RestClient brevo;
    private final String apiKey;
    private final String from;
    private final String fromName;

    public EmailService(
            @Value("${BREVO_API_KEY:}") String apiKey,
            @Value("${MAIL_FROM:}") String from,
            @Value("${MAIL_FROM_NAME:FinAI}") String fromName) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.from = from == null ? "" : from.trim();
        this.fromName = (fromName == null || fromName.isBlank()) ? "FinAI" : fromName.trim();

        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(5));
        requestFactory.setReadTimeout(Duration.ofSeconds(12));

        this.brevo = RestClient.builder()
                .requestFactory(requestFactory)
                .build();
    }

    public void sendOtp(String to, String otp) {
        if (apiKey.isBlank()) {
            throw new IllegalStateException("Email delivery is not configured. Set BREVO_API_KEY in Render.");
        }
        if (from.isBlank()) {
            throw new IllegalStateException("Email delivery is not configured. Set MAIL_FROM to a verified Brevo sender.");
        }
        if (to == null || to.isBlank()) {
            throw new IllegalArgumentException("A recipient email address is required.");
        }
        if (otp == null || !otp.matches("\\d{6}")) {
            throw new IllegalArgumentException("A valid six-digit email verification code is required.");
        }

        Map<String, Object> payload = Map.of(
                "sender", Map.of("name", fromName, "email", from),
                "to", List.of(Map.of("email", to.trim())),
                "subject", "Your FinAI verification code",
                "textContent", "Your FinAI email verification code is " + otp
                        + ". It expires in 5 minutes. Do not share this code with anyone."
        );

        try {
            brevo.post()
                    .uri(BREVO_SEND_EMAIL_URI)
                    .header("api-key", apiKey)
                    .accept(MediaType.APPLICATION_JSON)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException ex) {
            int status = ex.getStatusCode().value();
            log.error("Brevo rejected the transactional email request (HTTP {}).", status);
            throw new IllegalStateException(
                    "Brevo rejected the email request (HTTP " + status
                            + "). Check the API key, verified sender, and transactional-email access.", ex);
        } catch (RestClientException ex) {
            log.error("Brevo HTTPS request failed ({}).", ex.getClass().getSimpleName());
            throw new IllegalStateException(
                    "Could not reach Brevo over HTTPS. Check the provider status and try again.", ex);
        }
    }
}
