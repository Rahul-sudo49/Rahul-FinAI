package com.finai.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "transactions", uniqueConstraints = {
    @UniqueConstraint(name = "uk_transaction_user_external", columnNames = {"user_id", "external_transaction_id"})
})
public class Transaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false, length = 40)
    private String category;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private TransactionType type;

    @Column(nullable = false)
    private LocalDate date;

    @Column(name = "transaction_source", length = 20)
    private String source = "MANUAL";

    @Column(name = "external_transaction_id", length = 120)
    private String externalTransactionId;

    @Column(name = "merchant_name", length = 160)
    private String merchantName;

    @Column(length = 500)
    private String description;

    @Column(name = "category_source", length = 20)
    private String categorySource = "USER";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bank_account_id")
    private BankAccount bankAccount;

    protected Transaction() {}

    public Transaction(String title, String category, BigDecimal amount, TransactionType type, LocalDate date) {
        this.title = title;
        this.category = category;
        this.amount = amount;
        this.type = type;
        this.date = date;
        this.source = "MANUAL";
        this.categorySource = "USER";
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getCategory() { return category; }
    public BigDecimal getAmount() { return amount; }
    public TransactionType getType() { return type; }
    public LocalDate getDate() { return date; }
    public String getSource() { return source; }
    public String getExternalTransactionId() { return externalTransactionId; }
    public String getMerchantName() { return merchantName; }
    public String getDescription() { return description; }
    public String getCategorySource() { return categorySource; }

    public void setTitle(String title) { this.title = title; }
    public void setCategory(String category) { this.category = category; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public void setType(TransactionType type) { this.type = type; }
    public void setDate(LocalDate date) { this.date = date; }
    public void setSource(String source) { this.source = source; }
    public void setExternalTransactionId(String externalTransactionId) { this.externalTransactionId = externalTransactionId; }
    public void setMerchantName(String merchantName) { this.merchantName = merchantName; }
    public void setDescription(String description) { this.description = description; }
    public void setCategorySource(String categorySource) { this.categorySource = categorySource; }

    @com.fasterxml.jackson.annotation.JsonIgnore
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    @com.fasterxml.jackson.annotation.JsonIgnore
    public BankAccount getBankAccount() { return bankAccount; }
    public void setBankAccount(BankAccount bankAccount) { this.bankAccount = bankAccount; }
}
