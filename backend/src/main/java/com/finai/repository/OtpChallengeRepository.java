package com.finai.repository;
import com.finai.entity.OtpChallenge; import org.springframework.data.jpa.repository.JpaRepository; import java.util.Optional;
public interface OtpChallengeRepository extends JpaRepository<OtpChallenge,Long>{ Optional<OtpChallenge> findTopByMobileNumberAndPurposeAndConsumedFalseOrderByIdDesc(String mobile,String purpose); Optional<OtpChallenge> findTopByMobileNumberAndPurposeOrderByIdDesc(String mobile,String purpose); }
