package com.soil2spoon.dto;

import com.soil2spoon.domain.CouponDiscountType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CouponCreateRequest {

    private String code;
    private CouponDiscountType discountType;
    private Integer discountValue;
    private Integer maxDiscount;
    private Integer minOrderValue;
    private Boolean active;
    private Instant validFrom;
    private Instant validUntil;
}
