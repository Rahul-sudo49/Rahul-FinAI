package com.finai.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class HealthController {
    private final boolean otpDevMode;
    private final boolean otpEmailOnly;

    public HealthController(
            @Value("${app.otp.dev-mode:false}") boolean otpDevMode,
            @Value("${app.otp.email-only:true}") boolean otpEmailOnly) {
        this.otpDevMode = otpDevMode;
        this.otpEmailOnly = otpEmailOnly;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        String mode = otpDevMode ? "DEV_CONSOLE" : (otpEmailOnly ? "EMAIL_ONLY" : "PROVIDER");
        return Map.of(
                "status", "UP",
                "application", "FinAI",
                "otpMode", mode,
                "otpEmailOnly", Boolean.toString(otpEmailOnly));
    }
}
