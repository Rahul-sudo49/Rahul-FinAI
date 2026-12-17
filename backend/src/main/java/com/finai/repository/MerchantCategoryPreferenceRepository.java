package com.finai.repository;

import com.finai.entity.MerchantCategoryPreference;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface MerchantCategoryPreferenceRepository extends JpaRepository<MerchantCategoryPreference, Long> {
    Optional<MerchantCategoryPreference> findByUserIdAndMerchantKey(Long userId, String merchantKey);
}
