package com.soil2spoon.config;

import com.soil2spoon.repository.ProductRepository;
import com.soil2spoon.service.VariantBootstrapService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Backfills default variants and tiers for products created before variants existed.
 * Runs after {@link DevDataLoader} seed data when both are registered.
 */
@Component
@RequiredArgsConstructor
@Order(20)
public class VariantBackfillRunner implements ApplicationRunner {

    private final ProductRepository productRepository;
    private final VariantBootstrapService variantBootstrapService;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        productRepository.findAll().forEach(variantBootstrapService::ensureDefaultVariantWithTiers);
    }
}
