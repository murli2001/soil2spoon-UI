package com.soil2spoon.dto;

import com.soil2spoon.domain.CartItem;
import com.soil2spoon.domain.PricingTier;
import com.soil2spoon.domain.Product;
import com.soil2spoon.util.PricingMath;

public record CartItemResponse(
        String id,
        String name,
        String slug,
        Integer price,
        String image,
        String fallbackImage,
        Integer quantity,
        Integer stockQuantity,
        String pricingTierId,
        Integer pricingTierPackQty
) {

    /**
     * Maps a cart entity line to the API shape (product id exposed as {@code id} for the storefront).
     */
    public static CartItemResponse from(CartItem item) {
        if (item == null || item.getProduct() == null) return null;
        Product p = item.getProduct();
        PricingTier tier = item.getPricingTier();
        int qty = item.getQuantity() != null ? item.getQuantity() : 0;
        int lineCatalog = PricingMath.lineCatalogSubtotal(p, qty, tier);
        Integer shelf = p.getPrice();
        int fallbackUnit = shelf != null && shelf >= 0 ? shelf : 0;
        int unitPriceDisplay = qty > 0 ? lineCatalog / qty : fallbackUnit;
        String tierIdStr = tier != null ? String.valueOf(tier.getId()) : null;
        Integer packQty = tier != null ? tier.getMinQty() : null;

        return new CartItemResponse(
                String.valueOf(p.getId()),
                p.getName(),
                p.getSlug(),
                unitPriceDisplay,
                p.getImage(),
                p.getFallbackImage(),
                qty,
                p.getStockQuantity(),
                tierIdStr,
                packQty
        );
    }
}
