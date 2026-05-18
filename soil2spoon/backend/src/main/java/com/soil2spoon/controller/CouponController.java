package com.soil2spoon.controller;

import com.soil2spoon.dto.CouponResponse;
import com.soil2spoon.service.CouponService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import static org.springframework.http.HttpStatus.NOT_FOUND;

/**
 * Authenticated coupon lookup (checkout). {@code /by-code} returns only currently valid, active coupons.
 */
@RestController
@RequestMapping("/api/coupons")
@RequiredArgsConstructor
public class CouponController {

    private final CouponService couponService;

    @GetMapping("/by-code/{code}")
    public ResponseEntity<CouponResponse> getActiveByCode(@PathVariable String code) {
        var c = couponService.findActiveByNormalizedCode(code).orElseThrow(
                () -> new ResponseStatusException(NOT_FOUND, "Coupon not found or not active"));
        return ResponseEntity.ok(CouponResponse.from(c));
    }
}
