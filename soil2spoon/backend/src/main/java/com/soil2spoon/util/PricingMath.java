package com.soil2spoon.util;

import com.soil2spoon.domain.PricingTier;
import com.soil2spoon.domain.Product;
import com.soil2spoon.domain.Variant;

/** Integer-rupee catalog pricing helpers (truncate via int division where needed). */
public final class PricingMath {

    private PricingMath() {}

    /**
     * Per-unit list/MRP for a variant: {@link Variant#getMrpPerUnit()} when set positive;
     * otherwise {@link #mrpRupee(Product)} on the linked product.
     */
    public static int mrpRupee(Variant v) {
        if (v == null) {
            return 0;
        }
        Integer override = v.getMrpPerUnit();
        if (override != null && override > 0) {
            return override;
        }
        return mrpRupee(v.getProduct());
    }

    /** Discount percent vs list/MRP from shelf {@code pricePerUnit} at a tier: {@code ((mrp - pricePerUnit) / mrp) × 100}. */
    public static double discountPercentVsMrp(int mrpUnit, int pricePerUnit) {
        if (mrpUnit <= 0) {
            return 0d;
        }
        return (mrpUnit - pricePerUnit) * 100.0 / mrpUnit;
    }

    /** MRP = originalPrice when set positive, else shelf {@link Product#getPrice()}. */
    public static int mrpRupee(Product p) {
        if (p == null) {
            return 0;
        }
        Integer o = p.getOriginalPrice();
        if (o != null && o > 0) {
            return o;
        }
        Integer price = p.getPrice();
        return price != null && price >= 0 ? price : 0;
    }

    /** Catalog discount on MRP before coupon (clamped 0–100). */
    public static int catalogPercent(Product p) {
        if (p == null) {
            return 0;
        }
        Integer c = p.getCatalogDiscountPercent();
        if (c == null || c <= 0) {
            return 0;
        }
        return Math.min(100, c);
    }

    public static int unitPriceAfterCatalog(Product p) {
        int mrp = mrpRupee(p);
        int pct = catalogPercent(p);
        return mrp * (100 - pct) / 100;
    }

    /** Effective catalog discount vs list/MRP from rounded unit shelf price (integer percent 0–100). */
    public static int snapshotCatalogDiscountVsMrp(int mrpUnit, int unitShelf) {
        if (mrpUnit <= 0) {
            return 0;
        }
        int pct = (mrpUnit - unitShelf) * 100 / mrpUnit;
        return Math.min(100, Math.max(0, pct));
    }

    /** Line totals for cart pricing. */
    public static int lineMrpTotal(Product p, int quantity, PricingTier tier) {
        if (tier != null && tier.getVariant() != null) {
            return mrpRupee(tier.getVariant()) * Math.max(0, quantity);
        }
        return lineMrpTotal(p, quantity);
    }

    public static int lineMrpTotal(Product p, int quantity) {
        return mrpRupee(p) * Math.max(0, quantity);
    }

    public static int lineCatalogSubtotal(Product p, int quantity) {
        return unitPriceAfterCatalog(p) * Math.max(0, quantity);
    }

    /**
     * Catalog line total when a volume tier applies: {@code packs × pricePerUnit × minQty},
     * where {@code quantity = packs × minQty}. When {@code tier} is {@code null}, delegates to {@link #lineCatalogSubtotal(Product, int)}.
     *
     * @throws IllegalArgumentException if quantity is not a positive multiple of {@link PricingTier#getMinQty()}
     */
    public static int lineCatalogSubtotal(Product p, int quantity, PricingTier tier) {
        if (tier == null) {
            return lineCatalogSubtotal(p, quantity);
        }
        Integer mq = tier.getMinQty();
        if (mq == null || mq <= 0) {
            return lineCatalogSubtotal(p, quantity);
        }
        if (quantity <= 0 || quantity % mq != 0) {
            throw new IllegalArgumentException("Quantity must be a positive multiple of pack size " + mq);
        }
        int packs = quantity / mq;
        int ppu = tier.getPricePerUnit() != null ? Math.max(0, tier.getPricePerUnit()) : 0;
        return packs * ppu * mq;
    }

    public static int shippingPerUnitRupee(Product p) {
        if (p == null) {
            return 0;
        }
        Integer s = p.getShippingAmountPerUnit();
        return s != null && s > 0 ? s : 0;
    }

    public static int marketplaceFeePerUnitRupee(Product p) {
        if (p == null) {
            return 0;
        }
        Integer m = p.getMarketplaceFeePerUnit();
        return m != null && m > 0 ? m : 0;
    }

    public static int lineShippingTotal(Product p, int quantity) {
        return shippingPerUnitRupee(p) * Math.max(0, quantity);
    }

    public static int lineMarketplaceFeeTotal(Product p, int quantity) {
        return marketplaceFeePerUnitRupee(p) * Math.max(0, quantity);
    }

    /** Clamped to 0–100; null-safe. */
    public static int taxPercent(Product p) {
        if (p == null) {
            return 0;
        }
        Integer t = p.getTaxPercent();
        if (t == null || t <= 0) {
            return 0;
        }
        return Math.min(100, t);
    }
}
