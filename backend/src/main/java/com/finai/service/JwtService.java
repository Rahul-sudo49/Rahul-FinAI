package com.finai.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Date;

@Service
public class JwtService {
    private static final Logger log = LoggerFactory.getLogger(JwtService.class);
    private final SecretKey key;
    private final long accessMs;
    private final long refreshMs;

    public JwtService(@Value("${app.jwt.secret:}") String secret,
                      @Value("${app.jwt.expiration-ms:900000}") long accessMs,
                      @Value("${app.jwt.refresh-expiration-ms:604800000}") long refreshMs) {
        byte[] bytes;
        if (secret == null || secret.isBlank()) {
            // Lets the app start for local development. Sessions end whenever the backend restarts.
            bytes = new byte[48];
            new SecureRandom().nextBytes(bytes);
            log.warn("JWT_SECRET is not set. Using a temporary random secret: sign-ins will not survive a restart. Set JWT_SECRET for stable sessions.");
        } else {
            bytes = secret.getBytes(StandardCharsets.UTF_8);
            if (bytes.length < 32) throw new IllegalStateException("JWT_SECRET must be at least 32 characters long.");
        }
        this.key = Keys.hmacShaKeyFor(bytes);
        this.accessMs = accessMs;
        this.refreshMs = refreshMs;
    }

    public String access(Long id) { return create(String.valueOf(id), "ACCESS", accessMs); }
    public String refresh(Long id) { return create(String.valueOf(id), "REFRESH", refreshMs); }
    public String registration(String mobile) { return create(mobile, "REGISTRATION", 300000); }

    private String create(String subject, String type, long duration) {
        Date now = new Date();
        return Jwts.builder().subject(subject).claim("type", type).issuedAt(now)
                .expiration(new Date(now.getTime() + duration)).signWith(key).compact();
    }

    public Claims parse(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }
}
