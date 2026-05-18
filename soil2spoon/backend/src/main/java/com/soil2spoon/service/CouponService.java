package com.soil2spoon.service;

import com.soil2spoon.domain.Coupon;
import com.soil2spoon.domain.CouponDiscountType;
import com.soil2spoon.dto.CouponCreateRequest;
import com.soil2spoon.repository.CouponRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CouponService {

    private final CouponRepository couponRepository;

    @Transactional(readOnly = true)
    public Optional<Coupon> findActiveByNormalizedCode(String code) {
        if (code == null || code.isBlank()) {
            return Optional.empty();
        }
        Optional<Coupon> found = couponRepository.findByCodeIgnoreCase(code.strip());
        if (found.isEmpty()) {
            return Optional.empty();
        }
        Coupon c = found.get();
        if (!Boolean.TRUE.equals(c.getActive())) {
            return Optional.empty();
        }
        Instant now = Instant.now();
        if (c.getValidFrom() != null && now.isBefore(c.getValidFrom())) {
            return Optional.empty();
        }
        if (c.getValidUntil() != null && now.isAfter(c.getValidUntil())) {
            return Optional.empty();
        }
        return Optional.of(c);
    }

    /**
     * Coupon percent applies on eligible MRP total; capped by maxDiscount (if set) and catalog subtotal.
     * Flat coupons subtract rupees capped at catalog subtotal.
     */
    public CouponApplicationResult computeApplication(
            Coupon coupon, int eligibleMrpSumRupee, int itemsSubtotalAfterCatalogRupee) {

        Integer minOv = coupon.getMinOrderValue() != null ? coupon.getMinOrderValue() : 0;
        if (itemsSubtotalAfterCatalogRupee < minOv) {
            throw new IllegalArgumentException(
                    "Minimum order amount for this coupon is Rs. "
                            + minOv);
        }

        int cap = Math.max(0, itemsSubtotalAfterCatalogRupee);

        Integer dvObj = coupon.getDiscountValue();
        int dv = dvObj != null ? dvObj : 0;
        int discount;

        CouponDiscountType type = coupon.getDiscountType();

        switch (type) {
            case PERCENT -> {
                if (eligibleMrpSumRupee < 0 || dv < 0) {
                    discount = 0;
                } else if (dv > 100) {
                    throw new IllegalArgumentException("Coupon percent cannot exceed 100");
                } else {
                    discount = dv * eligibleMrpSumRupee / 100;
                }
                Integer maxD = coupon.getMaxDiscount();
                if (maxD != null && maxD >= 0) {
                    discount = Math.min(discount, maxD);
                }
                discount = Math.min(discount, cap);

                Integer percentSnap = dv;
                return new CouponApplicationResult(
                        discount, coupon.getCode(), coupon, type, percentSnap, null);
            }
            case FLAT -> {
                discount = Math.min(Math.max(0, dv), cap);
                return new CouponApplicationResult(
                        discount, coupon.getCode(), coupon, type, null, dv);
            }
            default -> throw new IllegalArgumentException("Unknown coupon discount type");
        }
    }

    @Transactional(readOnly = true)
    public List<Coupon> findAll() {
        return couponRepository.findAll();
    }

    @Transactional
    public Coupon createCoupon(CouponCreateRequest req) {
        if (req == null || req.getCode() == null || req.getCode().isBlank()) {
            throw new IllegalArgumentException("Coupon code is required");
        }
        if (req.getDiscountType() == null) {
            throw new IllegalArgumentException("discountType is required");
        }
        String codeNorm = req.getCode().strip().toUpperCase();
        if (couponRepository.existsByCodeIgnoreCase(codeNorm)) {
            throw new IllegalArgumentException("That coupon code already exists");
        }

        Integer dv = req.getDiscountValue();
        int v = dv != null ? dv : 0;
        if (req.getDiscountType() == CouponDiscountType.PERCENT && (v < 0 || v > 100)) {
            throw new IllegalArgumentException("Percent coupon: discountValue must be between 0 and 100");
        }
        if (req.getDiscountType() == CouponDiscountType.FLAT && v < 0) {
            throw new IllegalArgumentException("Flat coupon: discountValue must be >= 0");
        }

        Coupon c = Coupon.builder()
                .code(codeNorm)
                .discountType(req.getDiscountType())
                .discountValue(v)
                .maxDiscount(req.getMaxDiscount())
                .minOrderValue(req.getMinOrderValue() != null ? Math.max(0, req.getMinOrderValue()) : 0)
                .active(req.getActive() != null ? req.getActive() : Boolean.TRUE)
                .validFrom(req.getValidFrom())
                .validUntil(req.getValidUntil())
                .build();
        return couponRepository.save(c);
    }

    /** Outcome persisted on orders at checkout time. */
    public record CouponApplicationResult(
            int discountAmountRupees,
            String normalizedCode,
            Coupon coupon,
            CouponDiscountType discountTypeSnapshot,
            Integer percentValueSnapshot,
            Integer flatValueSnapshot) {

        static CouponApplicationResult none() {
            return new CouponApplicationResult(0, null, null, null, null, null);
        }
    }
}
