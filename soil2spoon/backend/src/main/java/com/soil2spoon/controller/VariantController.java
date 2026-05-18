package com.soil2spoon.controller;

import com.soil2spoon.dto.PricingOptionResponse;
import com.soil2spoon.dto.VariantDetailResponse;
import com.soil2spoon.service.VariantService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/variants")
@RequiredArgsConstructor
public class VariantController {

    private final VariantService variantService;

    /** Variant identity plus resolved product fields and computed pack pricing. */
    @GetMapping("/{id}")
    public ResponseEntity<VariantDetailResponse> getById(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(variantService.findDetail(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/{id}/pricing-options")
    public ResponseEntity<List<PricingOptionResponse>> getPricingOptions(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(variantService.getPricingOptions(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }
}
