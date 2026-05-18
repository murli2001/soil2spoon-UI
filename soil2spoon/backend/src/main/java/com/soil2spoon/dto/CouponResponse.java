package com.soil2spoon.dto;

import com.soil2spoon.domain.Coupon;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CouponResponse {

    private String code;
    private String discountType;
    private Integer discountValue;
    private Integer maxDiscount;
    private Integer minOrderValue;
    private String validFrom;
    private String validUntil;

    public static CouponResponse from(Coupon c) {
        if (c == null) {
            return null;
        }
        return CouponResponse.builder()
                .code(c.getCode())
                .discountType(c.getDiscountType() != null ? c.getDiscountType().name() : null)
                .discountValue(c.getDiscountValue())
                .maxDiscount(c.getMaxDiscount())
                .minOrderValue(c.getMinOrderValue())
                .validFrom(c.getValidFrom() != null ? c.getValidFrom().toString() : null)
                .validUntil(c.getValidUntil() != null ? c.getValidUntil().toString() : null)
                .build();
    }
}
