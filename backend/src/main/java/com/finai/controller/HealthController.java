package com.finai.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class HealthController {
    private final boolean otpDevMode;

    public HealthController(@Value("${app.otp.dev-mode:false}") boolean otpDevMode) { this.otpDevMode = otpDevMode; }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "application", "FinAI", "otpMode", otpDevMode ? "DEV_CONSOLE" : "PROVIDER");
    }
}
