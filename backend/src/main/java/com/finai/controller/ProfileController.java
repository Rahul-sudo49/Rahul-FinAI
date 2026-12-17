package com.finai.controller;

import com.finai.dto.AuthDtos.Message;
import com.finai.service.AuthService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {
    public record ProfileUpdate(@NotBlank @Size(max = 80) String fullName) {}
    public record ChangeMpin(@NotBlank @Pattern(regexp = "^\\d{6}$") String currentMpin,
                             @NotBlank @Pattern(regexp = "^\\d{6}$") String newMpin) {}

    private final AuthService auth;

    public ProfileController(AuthService auth) { this.auth = auth; }

    private Long uid(Authentication a) { return Long.valueOf(a.getName()); }

    @GetMapping
    public Map<String, Object> profile(Authentication a) { return auth.profile(uid(a)); }

    @PutMapping
    public Map<String, Object> update(@Valid @RequestBody ProfileUpdate r, Authentication a) {
        return auth.updateProfile(uid(a), r.fullName());
    }

    @PostMapping("/change-mpin")
    public Message changeMpin(@Valid @RequestBody ChangeMpin r, Authentication a) {
        return auth.changeMpin(uid(a), r.currentMpin(), r.newMpin());
    }
}
