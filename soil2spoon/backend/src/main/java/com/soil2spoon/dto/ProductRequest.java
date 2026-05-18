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
public class ProductRequest {

    private String name;
    private String slug;
    private Integer price;
    private Integer originalPrice;
    private String categoryId;
    private Double rating;
    private Integer reviewCount;
    private String netQty;
    private String image;
    private List<String> images;
    private String fallbackImage;
    private String description;
    private Boolean featured;
    private Boolean trending;
    private ProductHighlightsRequest highlights;
    private ProductInformationRequest information;

    /** Catalog discount on MRP/list (0–100). */
    private Integer catalogDiscountPercent;

    /** ₹ shipping contribution per qty unit toward order checkout total. */
    private Integer shippingAmountPerUnit;

    /** ₹ marketplace fee per qty unit toward order checkout total. */
    private Integer marketplaceFeePerUnit;

    /** Tax % applied to discounted goods portion of line (0–100). */
    private Integer taxPercent;

    /**
     * Sellable units on hand. {@code null} = not tracked (unlimited).
     */
    private Integer stockQuantity;
}
