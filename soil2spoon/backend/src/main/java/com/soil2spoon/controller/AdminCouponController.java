package com.soil2spoon.controller;

import com.soil2spoon.domain.Coupon;
import com.soil2spoon.dto.CouponCreateRequest;
import com.soil2spoon.dto.CouponResponse;
import com.soil2spoon.repository.CouponRepository;
import com.soil2spoon.service.CouponService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin/coupons")
@RequiredArgsConstructor
public class AdminCouponController {

    private final CouponService couponService;
    private final CouponRepository couponRepository;

    @GetMapping
    public ResponseEntity<List<CouponResponse>> listAll() {
        List<CouponResponse> out = couponService.findAll().stream()
                .map(CouponResponse::from)
                .collect(Collectors.toList());
        return ResponseEntity.ok(out);
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody CouponCreateRequest body) {
        try {
            Coupon created = couponService.createCoupon(body);
            return ResponseEntity.status(201).body(CouponResponse.from(created));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    /** Coupon row as stored (ignores validity window). Admin-only. */
    @GetMapping("/by-code/{code}")
    public ResponseEntity<CouponResponse> getRawByCode(@PathVariable String code) {
        return couponRepository
                .findByCodeIgnoreCase(code.strip())
                .map(c -> ResponseEntity.ok(CouponResponse.from(c)))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown code"));
    }
}
