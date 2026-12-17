package com.finai.entity;
import jakarta.persistence.*; import java.time.LocalDateTime;
@Entity @Table(name="otp_challenges", indexes=@Index(columnList="mobile_number,purpose"))
public class OtpChallenge {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(name="full_name",length=80) private String fullName;
 @Column(length=254,nullable=false) private String email;
 @Column(name="mobile_number",length=16,nullable=false) private String mobileNumber;
 @Column(nullable=false,length=20) private String purpose;
 @Column(name="sms_otp_hash",nullable=false,length=100) private String smsOtpHash;
 @Column(name="email_otp_hash",nullable=false,length=100) private String emailOtpHash;
 @Column(name="sms_verified",nullable=false) private boolean smsVerified;
 @Column(name="email_verified",nullable=false) private boolean emailVerified;
 @Column(nullable=false) private int attempts;
 @Column(name="expires_at",nullable=false) private LocalDateTime expiresAt;
 @Column(name="last_sent_at",nullable=false) private LocalDateTime lastSentAt;
 @Column(nullable=false) private boolean consumed;
 protected OtpChallenge(){}
 public OtpChallenge(String name,String email,String mobile,String purpose,String smsHash,String emailHash,LocalDateTime expires){this.fullName=name;this.email=email;this.mobileNumber=mobile;this.purpose=purpose;this.smsOtpHash=smsHash;this.emailOtpHash=emailHash;this.expiresAt=expires;this.lastSentAt=LocalDateTime.now();}
 public Long getId(){return id;} public String getFullName(){return fullName;} public String getEmail(){return email;} public String getMobileNumber(){return mobileNumber;} public String getPurpose(){return purpose;} public String getSmsOtpHash(){return smsOtpHash;} public String getEmailOtpHash(){return emailOtpHash;} public boolean isSmsVerified(){return smsVerified;} public boolean isEmailVerified(){return emailVerified;} public int getAttempts(){return attempts;} public LocalDateTime getExpiresAt(){return expiresAt;} public LocalDateTime getLastSentAt(){return lastSentAt;} public boolean isConsumed(){return consumed;}
 public void setSmsVerified(boolean v){smsVerified=v;} public void setEmailVerified(boolean v){emailVerified=v;} public void setAttempts(int n){attempts=n;} public void setConsumed(boolean v){consumed=v;}
}
