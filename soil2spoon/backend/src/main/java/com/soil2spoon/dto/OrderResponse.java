package com.soil2spoon.dto;

import com.soil2spoon.domain.Order;
import com.soil2spoon.domain.OrderStatusHistory;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderResponse {

    private String id;
    private String orderDate;
    private Integer totalAmount;
    private String status;
    private List<OrderItemResponse> items;
    private String shippingName;
    private String shippingPhone;
    private String shippingAddressLine1;
    private String shippingAddressLine2;
    private String shippingCity;
    private String shippingState;
    private String shippingPincode;
    private String paymentMethod;
    /** Populated when the ordering user’s email is resolved (includes admin listings). */
    private String customerEmail;

    /** Chronological status snapshots (placed, processing, shipped, …); empty when not loaded (list views). */
    private List<OrderStatusEventDto> statusTimeline;

    private String appliedCouponCode;
    private String couponDiscountType;
    private Integer couponPercentSnapshot;
    private Integer couponFlatSnapshot;
    private Integer couponDiscountAmount;
    private Integer itemsSubtotalAfterCatalog;
    private Integer shippingAmount;
    private Integer marketplaceFeeAmount;
    private Integer taxPercent;
    private Integer taxAmount;

    public static OrderResponse from(Order order) {
        return from(order, Collections.emptyList());
    }

    /** Full detail with timeline rows (occurred_at ascending). Pass empty list for list endpoints. */
    public static OrderResponse from(Order order, List<OrderStatusHistory> statusHistories) {
        if (order == null) return null;
        List<OrderItemResponse> items = order.getItems() == null
                ? List.of()
                : order.getItems().stream()
                        .map(OrderItemResponse::from)
                        .collect(Collectors.toList());
        List<OrderStatusEventDto> timeline =
                statusHistories == null
                        ? List.of()
                        : statusHistories.stream()
                                .map(OrderStatusEventDto::from)
                                .filter(java.util.Objects::nonNull)
                                .collect(Collectors.toList());

        int derivedLineSubtotal = order.getItems() == null
                ? 0
                : order.getItems().stream()
                        .mapToInt(oi -> intOrZero(oi.getPriceAtOrder()) * intOrZero(oi.getQuantity()))
                        .sum();
        Integer itemsSubtotal = order.getItemsSubtotalAfterCatalog() != null
                ? order.getItemsSubtotalAfterCatalog()
                : derivedLineSubtotal;

        return OrderResponse.builder()
                .id(String.valueOf(order.getId()))
                .orderDate(order.getOrderDate() != null ? order.getOrderDate().toString() : null)
                .totalAmount(order.getTotalAmount())
                .status(order.getStatus() != null ? order.getStatus().name() : null)
                .items(items)
                .shippingName(order.getShippingName())
                .shippingPhone(order.getShippingPhone())
                .shippingAddressLine1(order.getShippingAddressLine1())
                .shippingAddressLine2(order.getShippingAddressLine2())
                .shippingCity(order.getShippingCity())
                .shippingState(order.getShippingState())
                .shippingPincode(order.getShippingPincode())
                .paymentMethod(order.getPaymentMethod())
                .customerEmail(order.getUser() != null ? order.getUser().getEmail() : null)
                .statusTimeline(timeline)
                .appliedCouponCode(order.getAppliedCouponCode())
                .couponDiscountType(
                        order.getCouponDiscountTypeSnapshot() != null
                                ? order.getCouponDiscountTypeSnapshot().name()
                                : null)
                .couponPercentSnapshot(order.getCouponPercentSnapshot())
                .couponFlatSnapshot(order.getCouponFlatSnapshot())
                .couponDiscountAmount(intOrZero(order.getCouponDiscountAmount()))
                .itemsSubtotalAfterCatalog(itemsSubtotal)
                .shippingAmount(intOrZero(order.getShippingAmount()))
                .marketplaceFeeAmount(intOrZero(order.getMarketplaceFeeAmount()))
                .taxPercent(intOrZero(order.getTaxPercentSnapshot()))
                .taxAmount(intOrZero(order.getTaxAmount()))
                .build();
    }

    private static int intOrZero(Integer v) {
        return v != null ? v : 0;
    }
}
