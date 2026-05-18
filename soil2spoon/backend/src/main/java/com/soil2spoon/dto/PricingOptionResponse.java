package com.soil2spoon.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PricingOptionResponse {

    /** Persisted tier row id for cart/checkout lines. */
    private String pricingTierId;

    private Integer quantity;
    private Integer finalPrice;
    private Integer mrpTotal;
    private Integer savings;
    private Double discountPercent;
    private Integer perUnitPrice;
    private String tag;
}
