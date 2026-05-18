package com.soil2spoon.dto;

import com.soil2spoon.domain.OrderItem;
import com.soil2spoon.domain.Product;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderItemResponse {

    private String productId;
    private String name;
    private String slug;
    private Integer price;
    private Integer quantity;
    /** Snapshot MRP (list price per unit). */
    private Integer mrp;
    /** Snapshot catalog discount % applied to MRP. */
    private Integer catalogDiscountPercent;

    public static OrderItemResponse from(OrderItem item) {
        if (item == null || item.getProduct() == null) return null;
        Product p = item.getProduct();
        Integer mrp = item.getMrpAtOrder();
        Integer cat = item.getCatalogDiscountPercentAtOrder();
        return OrderItemResponse.builder()
                .productId(String.valueOf(p.getId()))
                .name(p.getName())
                .slug(p.getSlug())
                .price(item.getPriceAtOrder())
                .quantity(item.getQuantity())
                .mrp(mrp)
                .catalogDiscountPercent(cat)
                .build();
    }
}
