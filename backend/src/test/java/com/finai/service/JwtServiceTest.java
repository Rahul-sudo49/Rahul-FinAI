package com.finai.service;

import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {
    private static final String SECRET = "unit-test-secret-that-is-at-least-32-bytes-long";

    @Test
    void accessTokenCarriesUserIdAndType() {
        JwtService jwt = new JwtService(SECRET, 60_000, 120_000);
        Claims claims = jwt.parse(jwt.access(42L));
        assertEquals("42", claims.getSubject());
        assertEquals("ACCESS", claims.get("type", String.class));
    }

    @Test
    void blankSecretFallsBackToTemporaryKey() {
        JwtService jwt = new JwtService("", 60_000, 120_000);
        assertEquals("REFRESH", jwt.parse(jwt.refresh(7L)).get("type", String.class));
    }

    @Test
    void shortSecretIsRejected() {
        assertThrows(IllegalStateException.class, () -> new JwtService("too-short", 60_000, 120_000));
    }
}
