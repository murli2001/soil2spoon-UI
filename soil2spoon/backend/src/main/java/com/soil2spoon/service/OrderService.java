package com.soil2spoon.service;

import com.soil2spoon.domain.CartItem;
import com.soil2spoon.domain.Order;
import com.soil2spoon.domain.OrderItem;
import com.soil2spoon.domain.PricingTier;
import com.soil2spoon.domain.Product;
import com.soil2spoon.domain.Order.OrderStatus;
import com.soil2spoon.domain.OrderStatusHistory;
import com.soil2spoon.domain.User;
import com.soil2spoon.dto.CreateOrderRequest;
import com.soil2spoon.dto.OrderResponse;
import com.soil2spoon.repository.CartItemRepository;
import com.soil2spoon.repository.OrderRepository;
import com.soil2spoon.repository.OrderStatusHistoryRepository;
import com.soil2spoon.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import com.soil2spoon.service.CouponService.CouponApplicationResult;
import com.soil2spoon.util.PricingMath;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final UserRepository userRepository;
    private final CartItemRepository cartItemRepository;
    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository orderStatusHistoryRepository;
    private final AddressService addressService;
    private final OrderInvoicePdfService orderInvoicePdfService;
    private final CouponService couponService;
    private final InventoryService inventoryService;

    @Transactional
    public OrderResponse createOrder(String userEmail, CreateOrderRequest request) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        List<CartItem> cartItems = cartItemRepository.findByUserIdOrderByIdAsc(user.getId());
        if (cartItems.isEmpty()) {
            throw new IllegalArgumentException("Cart is empty");
        }
        if (request == null || !hasShippingData(request)) {
            throw new IllegalArgumentException("Shipping address is required");
        }
        addressService.validateShippingAddress(
                request.getShippingName(),
                request.getShippingPhone(),
                request.getShippingAddressLine1(),
                request.getShippingAddressLine2(),
                request.getShippingCity(),
                request.getShippingState(),
                request.getShippingPincode()
        );

        inventoryService.reserveForCartItems(cartItems);

        int eligibleMrpSum = 0;
        int catalogSubtotal = 0;
        int shippingFromProducts = 0;
        int marketplaceFromProducts = 0;
        List<Integer> lineCatalogTotals = new ArrayList<>();
        List<OrderItem> orderItems = new ArrayList<>();

        for (CartItem ci : cartItems) {
            Product p = ci.getProduct();
            PricingTier tier = ci.getPricingTier();
            int qty = ci.getQuantity() != null ? ci.getQuantity() : 0;
            eligibleMrpSum += PricingMath.lineMrpTotal(p, qty, tier);

            int lineCat = PricingMath.lineCatalogSubtotal(p, qty, tier);
            lineCatalogTotals.add(lineCat);
            catalogSubtotal += lineCat;
            shippingFromProducts += PricingMath.lineShippingTotal(p, qty);
            marketplaceFromProducts += PricingMath.lineMarketplaceFeeTotal(p, qty);

            int mrpU = tier != null && tier.getVariant() != null
                    ? PricingMath.mrpRupee(tier.getVariant())
                    : PricingMath.mrpRupee(p);
            int unitAfter = qty > 0 ? lineCat / qty : PricingMath.unitPriceAfterCatalog(p);
            int catPct = tier != null
                    ? PricingMath.snapshotCatalogDiscountVsMrp(mrpU, unitAfter)
                    : PricingMath.catalogPercent(p);
            orderItems.add(OrderItem.builder()
                    .product(p)
                    .quantity(qty)
                    .mrpAtOrder(mrpU)
                    .catalogDiscountPercentAtOrder(catPct)
                    .priceAtOrder(unitAfter)
                    .build());
        }

        CouponApplicationResult couponResult =
                resolveCouponDiscount(request != null ? request.getCouponCode() : null,
                        eligibleMrpSum,
                        catalogSubtotal);

        int couponDiscount = couponResult.discountAmountRupees();

        List<Integer> couponAllocPerLine =
                allocateCouponProportional(lineCatalogTotals, couponDiscount, catalogSubtotal);

        int taxAmount = 0;
        for (int i = 0; i < lineCatalogTotals.size(); i++) {
            int netGoods = lineCatalogTotals.get(i) - couponAllocPerLine.get(i);
            if (netGoods < 0) {
                netGoods = 0;
            }
            Product p = cartItems.get(i).getProduct();
            taxAmount += netGoods * PricingMath.taxPercent(p) / 100;
        }

        int goodsNetAfterCoupon = catalogSubtotal - couponDiscount;
        if (goodsNetAfterCoupon < 0) {
            goodsNetAfterCoupon = 0;
        }
        int blendedTaxPct = goodsNetAfterCoupon > 0 && taxAmount > 0
                ? Math.min(100, taxAmount * 100 / goodsNetAfterCoupon)
                : 0;

        int grandTotal = goodsNetAfterCoupon + shippingFromProducts + marketplaceFromProducts + taxAmount;

        Order order = Order.builder()
                .user(user)
                .orderDate(Instant.now())
                .totalAmount(grandTotal)
                .status(OrderStatus.PENDING)
                .shippingName(request != null ? request.getShippingName() : null)
                .shippingPhone(request != null ? request.getShippingPhone() : null)
                .shippingAddressLine1(request != null ? request.getShippingAddressLine1() : null)
                .shippingAddressLine2(request != null ? request.getShippingAddressLine2() : null)
                .shippingCity(request != null ? request.getShippingCity() : null)
                .shippingState(request != null ? request.getShippingState() : null)
                .shippingPincode(request != null ? request.getShippingPincode() : null)
                .paymentMethod(request != null ? request.getPaymentMethod() : null)
                .coupon(couponResult.coupon())
                .appliedCouponCode(couponResult.normalizedCode())
                .couponDiscountTypeSnapshot(couponResult.discountTypeSnapshot())
                .couponPercentSnapshot(couponResult.percentValueSnapshot())
                .couponFlatSnapshot(couponResult.flatValueSnapshot())
                .couponDiscountAmount(couponDiscount)
                .itemsSubtotalAfterCatalog(catalogSubtotal)
                .shippingAmount(shippingFromProducts)
                .marketplaceFeeAmount(marketplaceFromProducts)
                .taxPercentSnapshot(blendedTaxPct > 0 ? blendedTaxPct : null)
                .taxAmount(taxAmount)
                .build();
        order = orderRepository.save(order);
        for (OrderItem oi : orderItems) {
            oi.setOrder(order);
        }
        order.getItems().addAll(orderItems);
        orderRepository.save(order);
        cartItemRepository.deleteByUserId(user.getId());

        appendStatusHistory(order, OrderStatus.PENDING, order.getOrderDate());
        return toResponse(order);
    }

    /**
     * Splits coupon discount across lines by catalog subtotal weights. Last line absorbs rounding remainder.
     * Sum of returned list equals {@code couponDiscount} when catalogSubtotal {@code > 0}.
     */
    private static List<Integer> allocateCouponProportional(
            List<Integer> lineCatalogTotals, int couponDiscount, int catalogSubtotal) {
        int n = lineCatalogTotals.size();
        List<Integer> out = new ArrayList<>(n);
        for (int i = 0; i < n; i++) {
            out.add(0);
        }
        if (couponDiscount <= 0 || catalogSubtotal <= 0 || n == 0) {
            return out;
        }
        int cappedCoupon = Math.min(couponDiscount, catalogSubtotal);
        long allocated = 0;
        for (int i = 0; i < n - 1; i++) {
            int li = lineCatalogTotals.get(i);
            int share = (int) ((long) cappedCoupon * li / catalogSubtotal);
            out.set(i, share);
            allocated += share;
        }
        out.set(n - 1, (int) (cappedCoupon - allocated));
        return out;
    }

    /** Empty code → no discount. Otherwise loads active coupon and computes ₹ off cart. */
    private CouponApplicationResult resolveCouponDiscount(
            String couponCodeRaw, int eligibleMrpSumRupee, int itemsSubtotalAfterCatalogRupee) {
        if (couponCodeRaw == null || couponCodeRaw.isBlank()) {
            return CouponApplicationResult.none();
        }
        return couponService
                .findActiveByNormalizedCode(couponCodeRaw.strip())
                .map(c -> couponService.computeApplication(c, eligibleMrpSumRupee,
                        itemsSubtotalAfterCatalogRupee))
                .orElseThrow(() -> new IllegalArgumentException("Invalid or inactive coupon"));
    }

    private void appendStatusHistory(Order order, OrderStatus status, Instant occurredAt) {
        orderStatusHistoryRepository.save(OrderStatusHistory.builder()
                .order(order)
                .status(status)
                .occurredAt(occurredAt)
                .build());
    }

    private OrderResponse toResponse(Order order) {
        if (order == null) {
            return null;
        }
        return OrderResponse.from(
                order,
                orderStatusHistoryRepository.findByOrder_IdOrderByOccurredAtAsc(order.getId()));
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getOrders(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return orderRepository.findByUserIdOrderByOrderDateDesc(user.getId()).stream()
                .map(OrderResponse::from)
                .collect(Collectors.toList());
    }

    /** Paginated listing of all orders (newest first). Admin-only caller. */
    @Transactional(readOnly = true)
    public Page<OrderResponse> getOrdersForAdmin(Pageable pageable) {
        return orderRepository.findAll(pageable).map(OrderResponse::from);
    }

    /**
     * Returns the order: admins may load any order; others only their own (404/403 as appropriate).
     */
    @Transactional(readOnly = true)
    public OrderResponse getOrderByIdForViewer(String userEmail, Long orderId, boolean isAdmin) {
        return toResponse(loadOrderForViewer(userEmail, orderId, isAdmin));
    }

    /** Same authorization as {@link #getOrderByIdForViewer}; generates a PDF invoice. */
    @Transactional(readOnly = true)
    public byte[] getInvoicePdfForViewer(String userEmail, Long orderId, boolean isAdmin) {
        Order order = loadOrderForViewer(userEmail, orderId, isAdmin);
        try {
            return orderInvoicePdfService.buildPdf(order);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not generate invoice");
        }
    }

    private Order loadOrderForViewer(String userEmail, Long orderId, boolean isAdmin) {
        if (isAdmin) {
            return orderRepository.findById(orderId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        }
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        Optional<Order> own = orderRepository.findByIdAndUser_Id(orderId, user.getId());
        if (own.isPresent()) {
            return own.get();
        }
        if (orderRepository.existsById(orderId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your order");
        }
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found");
    }

    @Transactional
    public OrderResponse updateOrderStatusByAdmin(Long orderId, OrderStatus newStatus) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        OrderStatus prev = order.getStatus();
        if (!isAllowedStatusTransition(prev, newStatus)) {
            throw new IllegalArgumentException(
                    "Invalid status transition from " + order.getStatus() + " to " + newStatus);
        }
        if (prev != newStatus) {
            if (prev == OrderStatus.PENDING && newStatus == OrderStatus.CANCELLED) {
                inventoryService.restoreForCancelledOrder(order);
            }
            order.setStatus(newStatus);
            orderRepository.save(order);
            appendStatusHistory(order, newStatus, Instant.now());
        }
        return toResponse(order);
    }

    private static boolean isAllowedStatusTransition(OrderStatus from, OrderStatus to) {
        if (from == to) {
            return true;
        }
        return switch (from) {
            case PENDING -> to == OrderStatus.CONFIRMED || to == OrderStatus.CANCELLED;
            case CONFIRMED -> to == OrderStatus.SHIPPED;
            case SHIPPED -> to == OrderStatus.DELIVERED;
            case DELIVERED, CANCELLED -> false;
        };
    }

    private boolean hasShippingData(CreateOrderRequest r) {
        return r != null
                && isNotBlank(r.getShippingName())
                && isNotBlank(r.getShippingPhone())
                && isNotBlank(r.getShippingAddressLine1())
                && isNotBlank(r.getShippingCity())
                && isNotBlank(r.getShippingState())
                && isNotBlank(r.getShippingPincode());
    }

    private boolean isNotBlank(String s) {
        return s != null && !s.isBlank();
    }
}
