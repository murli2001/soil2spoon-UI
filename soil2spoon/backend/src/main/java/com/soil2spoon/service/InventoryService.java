package com.soil2spoon.service;

import com.soil2spoon.domain.CartItem;
import com.soil2spoon.domain.Order;
import com.soil2spoon.domain.OrderItem;
import com.soil2spoon.domain.Product;
import com.soil2spoon.exception.InsufficientStockException;
import com.soil2spoon.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class InventoryService {

    private final ProductRepository productRepository;

    /**
     * Atomically decreases stock for tracked SKUs (ordered by product id to reduce deadlock risk).
     */
    public void reserveForCartItems(List<CartItem> cartItems) {
        if (cartItems == null || cartItems.isEmpty()) {
            return;
        }
        List<CartItem> sorted = cartItems.stream()
                .sorted(Comparator.comparing(ci -> ci.getProduct().getId()))
                .toList();
        for (CartItem ci : sorted) {
            Product p = ci.getProduct();
            int qty = ci.getQuantity() != null ? ci.getQuantity() : 0;
            if (qty < 1) {
                continue;
            }
            Integer stock = p.getStockQuantity();
            if (stock == null) {
                continue;
            }
            if (stock < qty) {
                throw new InsufficientStockException(
                        "%s only has %d in stock (%d requested).".formatted(p.getName(), stock, qty));
            }
            int updated = productRepository.decrementStockIfAvailable(p.getId(), qty);
            if (updated != 1) {
                throw new InsufficientStockException(
                        "Stock for \"%s\" changed while checking out — reduce quantity or try again."
                                .formatted(p.getName()));
            }
        }
    }

    /**
     * Restores units for a cancelled order when those lines were deducted from tracked stock.
     */
    public void restoreForCancelledOrder(Order order) {
        if (order == null || order.getItems() == null) {
            return;
        }
        List<OrderItem> sorted = order.getItems().stream()
                .sorted(Comparator.comparing(oi -> oi.getProduct().getId()))
                .toList();
        for (OrderItem oi : sorted) {
            int qty = oi.getQuantity() != null ? oi.getQuantity() : 0;
            if (qty < 1) {
                continue;
            }
            productRepository.incrementStock(oi.getProduct().getId(), qty);
        }
    }
}
