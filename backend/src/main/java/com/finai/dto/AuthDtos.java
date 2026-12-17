package com.finai.dto;
import jakarta.validation.constraints.*;
public class AuthDtos { private AuthDtos(){}
 public record RegisterStart(@NotBlank @Size(max=80) String fullName,@NotBlank @Email @Size(max=254) String email,@NotBlank @Pattern(regexp="^\\+[1-9]\\d{9,14}$") String mobileNumber){}
 public record OtpVerify(@NotBlank @Pattern(regexp="^\\+[1-9]\\d{9,14}$") String mobileNumber,@NotBlank @Email String email,@NotBlank @Pattern(regexp="^\\d{6}$") String smsOtp,@NotBlank @Pattern(regexp="^\\d{6}$") String emailOtp){}
 public record RegisterComplete(@NotBlank String verificationToken,@NotBlank @Pattern(regexp="^\\d{6}$") String mpin){}
 public record Login(@NotBlank @Pattern(regexp="^\\+[1-9]\\d{9,14}$") String mobileNumber,@NotBlank @Pattern(regexp="^\\d{6}$") String mpin){}
 public record ForgotStart(@NotBlank @Pattern(regexp="^\\+[1-9]\\d{9,14}$") String mobileNumber,@NotBlank @Email String email){}
 public record ForgotComplete(@NotBlank @Pattern(regexp="^\\+[1-9]\\d{9,14}$") String mobileNumber,@NotBlank @Email String email,@NotBlank @Pattern(regexp="^\\d{6}$") String smsOtp,@NotBlank @Pattern(regexp="^\\d{6}$") String emailOtp,@NotBlank @Pattern(regexp="^\\d{6}$") String newMpin){}
 public record AuthResponse(String accessToken,String refreshToken,String tokenType,String fullName,String mobileNumber){}
 public record Message(String message){}
}
