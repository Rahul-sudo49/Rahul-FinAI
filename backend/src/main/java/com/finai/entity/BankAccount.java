package com.finai.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "bank_accounts")
public class BankAccount {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String bankName;

    @Column(nullable = false, length = 30)
    private String accountType;

    @Column(nullable = false, length = 30)
    private String maskedAccountNumber;

    @Column(nullable = false, length = 30)
    private String provider;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(nullable = false)
    private LocalDateTime connectedAt;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name="user_id") private User user;

    protected BankAccount() {}

    public BankAccount(String bankName, String accountType,
                       String maskedAccountNumber, String provider, String status) {
        this.bankName = bankName;
        this.accountType = accountType;
        this.maskedAccountNumber = maskedAccountNumber;
        this.provider = provider;
        this.status = status;
        this.connectedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getBankName() { return bankName; }
    public String getAccountType() { return accountType; }
    public String getMaskedAccountNumber() { return maskedAccountNumber; }
    public String getProvider() { return provider; }
    public String getStatus() { return status; }
    public LocalDateTime getConnectedAt() { return connectedAt; }

    public void setStatus(String status) { this.status = status; }
    @com.fasterxml.jackson.annotation.JsonIgnore
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
}
