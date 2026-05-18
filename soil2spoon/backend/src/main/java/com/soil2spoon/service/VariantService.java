package com.soil2spoon.service;

import com.soil2spoon.domain.PricingTier;
import com.soil2spoon.domain.Product;
import com.soil2spoon.domain.Variant;
import com.soil2spoon.dto.PricingOptionResponse;
import com.soil2spoon.dto.VariantDetailResponse;
import com.soil2spoon.dto.VariantSummaryResponse;
import com.soil2spoon.repository.PricingTierRepository;
import com.soil2spoon.repository.VariantRepository;
import com.soil2spoon.util.PricingMath;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VariantService {

    private final VariantRepository variantRepository;
    private final PricingTierRepository pricingTierRepository;

    public VariantDetailResponse findDetail(Long variantId) {
        Variant v = variantRepository.findById(variantId)
                .orElseThrow(() -> new IllegalArgumentException("Variant not found: " + variantId));
        Product p = v.getProduct();
        List<PricingOptionResponse> options = buildPricingOptions(v);
        return VariantDetailResponse.builder()
                .id(String.valueOf(v.getId()))
                .label(v.getLabel())
                .sortOrder(v.getSortOrder())
                .productId(String.valueOf(p.getId()))
                .productSlug(p.getSlug())
                .productName(p.getName())
                .pricingOptions(options)
                .build();
    }

    public List<PricingOptionResponse> getPricingOptions(Long variantId) {
        Variant v = variantRepository.findById(variantId)
                .orElseThrow(() -> new IllegalArgumentException("Variant not found: " + variantId));
        return buildPricingOptions(v);
    }

    public List<VariantSummaryResponse> listSummariesForProduct(Long productId) {
        return variantRepository.findByProduct_IdOrderBySortOrderAsc(productId).stream()
                .map(VariantSummaryResponse::from)
                .toList();
    }

    private List<PricingOptionResponse> buildPricingOptions(Variant v) {
        List<PricingTier> tiers = pricingTierRepository.findByVariant_IdOrderByMinQtyAsc(v.getId());
        int n = tiers.size();
        int mrpUnit = PricingMath.mrpRupee(v);
        List<PricingOptionResponse> out = new ArrayList<>(n);
        for (int i = 0; i < n; i++) {
            PricingTier t = tiers.get(i);
            int qty = Math.max(1, t.getMinQty());
            int ppu = Math.max(0, t.getPricePerUnit());
            int finalPrice = ppu * qty;
            int mrpTotal = mrpUnit * qty;
            int savings = mrpTotal - finalPrice;
            double discountPct = PricingMath.discountPercentVsMrp(mrpUnit, ppu);
            out.add(PricingOptionResponse.builder()
                    .pricingTierId(String.valueOf(t.getId()))
                    .quantity(qty)
                    .finalPrice(finalPrice)
                    .mrpTotal(mrpTotal)
                    .savings(savings)
                    .discountPercent(discountPct)
                    .perUnitPrice(ppu)
                    .tag(tagForIndex(i, n))
                    .build());
        }
        return out;
    }

    /** Lowest qty → Try it; highest → Best Value; strictly between → Smart choice; single tier → Try it. */
    static String tagForIndex(int index, int size) {
        if (size <= 0) {
            return "";
        }
        if (size == 1) {
            return "Try it";
        }
        if (index == 0) {
            return "Try it";
        }
        if (index == size - 1) {
            return "Best Value";
        }
        return "Smart choice";
    }
}
