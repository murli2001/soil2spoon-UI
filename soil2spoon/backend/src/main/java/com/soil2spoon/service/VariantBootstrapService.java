package com.soil2spoon.service;

import com.soil2spoon.domain.PricingTier;
import com.soil2spoon.domain.Product;
import com.soil2spoon.domain.Variant;
import com.soil2spoon.repository.PricingTierRepository;
import com.soil2spoon.repository.VariantRepository;
import com.soil2spoon.util.PricingMath;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Ensures each {@link Product} has a default {@link Variant} and baseline pack tiers for storefront APIs.
 * Phase 1: cart still keys off {@link Product}; variants are additive for upcoming frontend work.
 */
@Service
@RequiredArgsConstructor
public class VariantBootstrapService {

    private final VariantRepository variantRepository;
    private final PricingTierRepository pricingTierRepository;

    @Transactional
    public void ensureDefaultVariantWithTiers(Product product) {
        if (product == null || product.getId() == null) {
            return;
        }
        if (variantRepository.existsByProduct_Id(product.getId())) {
            return;
        }
        Variant v = Variant.builder()
                .product(product)
                .label("Default")
                .sortOrder(0)
                .mrpPerUnit(null)
                .build();
        variantRepository.save(v);
        seedDefaultTiers(v, product);
    }

    /** Creates pack tiers 1 / 3 / 5 from catalog shelf unit price with modest volume discounts. */
    private void seedDefaultTiers(Variant variant, Product product) {
        int shelfUnit = PricingMath.unitPriceAfterCatalog(product);
        shelfUnit = Math.max(0, shelfUnit);
        int tier3 = Math.max(0, shelfUnit * 97 / 100);
        int tier5 = Math.max(0, shelfUnit * 94 / 100);
        pricingTierRepository.saveAll(List.of(
                PricingTier.builder().variant(variant).minQty(1).pricePerUnit(shelfUnit).build(),
                PricingTier.builder().variant(variant).minQty(3).pricePerUnit(tier3).build(),
                PricingTier.builder().variant(variant).minQty(5).pricePerUnit(tier5).build()));
    }
}
