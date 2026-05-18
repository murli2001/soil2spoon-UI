package com.soil2spoon.service;

import com.soil2spoon.domain.CartItem;
import com.soil2spoon.domain.PricingTier;
import com.soil2spoon.domain.Product;
import com.soil2spoon.domain.User;
import com.soil2spoon.dto.CartItemRequest;
import com.soil2spoon.dto.CartItemResponse;
import com.soil2spoon.repository.CartItemRepository;
import com.soil2spoon.repository.PricingTierRepository;
import com.soil2spoon.repository.ProductRepository;
import com.soil2spoon.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import com.soil2spoon.util.PricingMath;

@Service
@RequiredArgsConstructor
public class CartService {

    private final CartItemRepository cartItemRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final PricingTierRepository pricingTierRepository;

    @Transactional(readOnly = true)
    public List<CartItemResponse> getCart(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return cartItemRepository.findByUserIdOrderByIdAsc(user.getId()).stream()
                .map(CartItemResponse::from)
                .collect(Collectors.toList());
    }

    @Transactional
    public List<CartItemResponse> setCart(String userEmail, List<CartItemRequest> items) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        cartItemRepository.deleteByUserId(user.getId());
        if (items == null || items.isEmpty()) {
            return List.of();
        }
        List<Long> productIds = items.stream()
                .map(CartItemRequest::getProductId)
                .distinct()
                .toList();
        Map<Long, Product> products = productRepository.findAllById(productIds).stream()
                .collect(Collectors.toMap(Product::getId, p -> p));
        List<CartItem> toSave = new ArrayList<>();
        for (CartItemRequest req : items) {
            if (req.getQuantity() < 1) continue;
            Product product = products.get(req.getProductId());
            if (product == null) continue;
            Integer stockCap = product.getStockQuantity();
            if (stockCap != null && stockCap <= 0) {
                continue;
            }
            int qty = req.getQuantity();
            if (stockCap != null) {
                qty = Math.min(qty, stockCap);
            }
            if (qty < 1) {
                continue;
            }
            PricingTier tier = resolvePricingTier(req.getPricingTierId(), product);
            if (tier != null) {
                try {
                    PricingMath.lineCatalogSubtotal(product, qty, tier);
                } catch (IllegalArgumentException ex) {
                    tier = null;
                }
            }
            toSave.add(CartItem.builder()
                    .user(user)
                    .product(product)
                    .pricingTier(tier)
                    .quantity(qty)
                    .build());
        }
        cartItemRepository.saveAll(toSave);
        return cartItemRepository.findByUserIdOrderByIdAsc(user.getId()).stream()
                .map(CartItemResponse::from)
                .collect(Collectors.toList());
    }

    private PricingTier resolvePricingTier(Long tierId, Product product) {
        if (tierId == null || product == null || product.getId() == null) {
            return null;
        }
        return pricingTierRepository.findById(tierId)
                .filter(t -> t.getVariant() != null
                        && t.getVariant().getProduct() != null
                        && product.getId().equals(t.getVariant().getProduct().getId()))
                .orElse(null);
    }
}
