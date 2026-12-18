package com.finai.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity @Table(name="app_users", uniqueConstraints={@UniqueConstraint(columnNames="mobile_number"), @UniqueConstraint(columnNames="email")})
public class User {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(name="full_name", nullable=false, length=80) private String fullName;
 @Column(nullable=false, length=254) private String email;
 @Column(name="mobile_number", nullable=false, length=16) private String mobileNumber;
 @Column(name="mpin_hash", nullable=false, length=100) private String mpinHash;
 @Column(nullable=false, length=20) private String status="ACTIVE";
 @Column(name="failed_attempts", nullable=false) private int failedAttempts=0;
 @Column(name="locked_until") private LocalDateTime lockedUntil;
 @Column(name="created_at", nullable=false) private LocalDateTime createdAt=LocalDateTime.now();
 @Column(name="last_login_at") private LocalDateTime lastLoginAt;
 protected User() {}
 public User(String name,String email,String mobile,String hash){this.fullName=name;this.email=email;this.mobileNumber=mobile;this.mpinHash=hash;}
 public Long getId(){return id;} public String getFullName(){return fullName;} public String getEmail(){return email;} public String getMobileNumber(){return mobileNumber;} @com.fasterxml.jackson.annotation.JsonIgnore public String getMpinHash(){return mpinHash;} public String getStatus(){return status;} public int getFailedAttempts(){return failedAttempts;} public LocalDateTime getLockedUntil(){return lockedUntil;}
 public LocalDateTime getCreatedAt(){return createdAt;} public LocalDateTime getLastLoginAt(){return lastLoginAt;} public void setLastLoginAt(LocalDateTime t){lastLoginAt=t;} public void setFullName(String n){fullName=n;}
 public void setFailedAttempts(int n){failedAttempts=n;} public void setLockedUntil(LocalDateTime t){lockedUntil=t;} public void setMpinHash(String h){mpinHash=h;}
}
