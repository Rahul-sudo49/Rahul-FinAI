package com.finai.controller;

import com.finai.entity.User;
import com.finai.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final UserRepository users;
    private final String adminEmail;

    public AdminController(UserRepository users,
                           @Value("${FINAI_ADMIN_EMAIL:}") String adminEmail) {
        this.users = users;
        this.adminEmail = adminEmail == null ? "" : adminEmail.trim();
    }

    @GetMapping("/access")
    public Map<String, Boolean> access(Authentication authentication) {
        requireAdmin(authentication);
        return Map.of("admin", true);
    }

    @GetMapping("/users")
    public AdminUsersResponse listUsers(Authentication authentication) {
        requireAdmin(authentication);

        List<AdminUserView> result = users.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(user -> new AdminUserView(
                        user.getId(),
                        user.getFullName(),
                        maskEmail(user.getEmail()),
                        maskMobile(user.getMobileNumber()),
                        user.getStatus(),
                        user.getCreatedAt(),
                        user.getLastLoginAt()))
                .toList();

        return new AdminUsersResponse(result.size(), result);
    }

    private void requireAdmin(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to continue.");
        }
        if (adminEmail.isBlank()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin access is not configured.");
        }

        User current = users.findById(Long.valueOf(authentication.getName()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account not found."));

        if (!adminEmail.equalsIgnoreCase(current.getEmail())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have admin access.");
        }
    }

    private String maskEmail(String email) {
        if (email == null || email.isBlank()) return "Hidden";
        int at = email.indexOf('@');
        if (at <= 0) return "***";
        String local = email.substring(0, at);
        String visible = local.substring(0, 1);
        return visible + "***" + email.substring(at);
    }

    private String maskMobile(String mobile) {
        if (mobile == null || mobile.isBlank()) return "Hidden";
        String digits = mobile.replaceAll("\\D", "");
        if (digits.length() <= 4) return "••••";
        return "••••" + digits.substring(digits.length() - 4);
    }

    public record AdminUserView(
            Long id,
            String fullName,
            String emailMasked,
            String mobileMasked,
            String status,
            LocalDateTime registeredAt,
            LocalDateTime lastLoginAt) {
    }

    public record AdminUsersResponse(long totalUsers, List<AdminUserView> users) {
    }
}
