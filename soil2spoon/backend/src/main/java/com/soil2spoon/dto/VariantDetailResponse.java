package com.soil2spoon.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VariantDetailResponse {

    private String id;
    private String label;
    private Integer sortOrder;
    private String productId;
    private String productSlug;
    private String productName;
    private List<PricingOptionResponse> pricingOptions;
}
