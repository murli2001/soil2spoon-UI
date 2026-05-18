package com.soil2spoon.repository;

import com.soil2spoon.domain.PricingTier;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PricingTierRepository extends JpaRepository<PricingTier, Long> {

    List<PricingTier> findByVariant_IdOrderByMinQtyAsc(Long variantId);
}
