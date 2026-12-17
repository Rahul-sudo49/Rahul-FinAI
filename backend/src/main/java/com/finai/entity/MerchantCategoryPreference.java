package com.finai.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "merchant_category_preferences",
       uniqueConstraints = @UniqueConstraint(name = "uk_user_merchant_preference", columnNames = {"user_id", "merchant_key"}))
public class MerchantCategoryPreference {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "merchant_key", nullable = false, length = 180)
    private String merchantKey;

    @Column(name = "merchant_name", nullable = false, length = 160)
    private String merchantName;

    @Column(nullable = false, length = 40)
    private String category;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    protected MerchantCategoryPreference() {}

    public MerchantCategoryPreference(User user, String merchantKey, String merchantName, String category) {
        this.user = user;
        this.merchantKey = merchantKey;
        this.merchantName = merchantName;
        this.category = category;
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getMerchantKey() { return merchantKey; }
    public String getMerchantName() { return merchantName; }
    public String getCategory() { return category; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setCategory(String category) { this.category = category; this.updatedAt = LocalDateTime.now(); }
}
