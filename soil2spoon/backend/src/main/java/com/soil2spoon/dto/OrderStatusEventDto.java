package com.soil2spoon.dto;

import com.soil2spoon.domain.Order.OrderStatus;
import com.soil2spoon.domain.OrderStatusHistory;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderStatusEventDto {

    /** ISO-8601 instant when this status applied. */
    private String occurredAt;
    /** PENDING | CONFIRMED | SHIPPED | … */
    private String status;
    /** Short display label aligned with storefront copy (e.g. Processing for CONFIRMED). */
    private String label;
    /** Human-readable explanation for timeline modal (derived from status until per-row notes exist). */
    private String description;

    static String labelFor(OrderStatus s) {
        if (s == null) {
            return "—";
        }
        return switch (s) {
            case PENDING -> "Pending";
            case CONFIRMED -> "Processing";
            case SHIPPED -> "Shipped";
            case DELIVERED -> "Delivered";
            case CANCELLED -> "Cancelled";
        };
    }

    static String descriptionFor(OrderStatus s) {
        if (s == null) {
            return "";
        }
        return switch (s) {
            case PENDING -> "We've received your order and will confirm it shortly.";
            case CONFIRMED -> "Your order is being packed and prepared for dispatch.";
            case SHIPPED -> "Your parcel has left our facility and is on the way.";
            case DELIVERED -> "Your order has been delivered. Thank you for shopping with us.";
            case CANCELLED -> "This order was cancelled.";
        };
    }

    public static OrderStatusEventDto from(OrderStatusHistory h) {
        if (h == null || h.getStatus() == null || h.getOccurredAt() == null) {
            return null;
        }
        return OrderStatusEventDto.builder()
                .occurredAt(h.getOccurredAt().toString())
                .status(h.getStatus().name())
                .label(labelFor(h.getStatus()))
                .description(descriptionFor(h.getStatus()))
                .build();
    }
}
