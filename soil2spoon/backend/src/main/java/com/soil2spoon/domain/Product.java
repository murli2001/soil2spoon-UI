package com.soil2spoon.domain;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "products")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, unique = true, length = 200)
    private String slug;

    @Column(nullable = false)
    private Integer price;

    @Column(name = "original_price")
    private Integer originalPrice;

    /**
     * Catalog discount on MRP/list (0–100). Nullable for legacy rows; absent or null behaves as no discount.
     */
    @Column(name = "catalog_discount_percent")
    @Builder.Default
    private Integer catalogDiscountPercent = 0;

    /** Admin: shipping ₹ added per quantity unit toward the order shipping total at checkout. */
    @Column(name = "shipping_amount_per_unit")
    private Integer shippingAmountPerUnit;

    /** Admin: marketplace fee ₹ added per quantity unit toward the order total at checkout. */
    @Column(name = "marketplace_fee_per_unit")
    private Integer marketplaceFeePerUnit;

    /** Admin: tax percentage (0–100) applied to catalog line totals after allocating order coupon onto this SKU. */
    @Column(name = "tax_percent")
    private Integer taxPercent;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @Column(nullable = false)
    private Double rating;

    @Column(name = "review_count", nullable = false)
    private Integer reviewCount;

    @Column(name = "net_qty", length = 100)
    private String netQty;

    @Column(length = 2000)
    private String image;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_images", joinColumns = @JoinColumn(name = "product_id"))
    @Column(name = "url", length = 2000)
    @Builder.Default
    private List<String> images = new ArrayList<>();

    @Column(name = "fallback_image", length = 2000)
    private String fallbackImage;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false)
    @Builder.Default
    private Boolean featured = false;

    @Column(nullable = false)
    @Builder.Default
    private Boolean trending = false;

    /** {@code null} = not tracked (unlimited sales); otherwise available units until checkout reserves. */
    @Column(name = "stock_quantity")
    private Integer stockQuantity;

    @Embedded
    @Builder.Default
    private ProductHighlights highlights = new ProductHighlights();

    @Embedded
    private ProductInformation information;
}
