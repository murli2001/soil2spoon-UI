package com.soil2spoon.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateOrderStatusRequest {

    @NotBlank(message = "status is required")
    @Pattern(
            regexp = "PENDING|CONFIRMED|SHIPPED|DELIVERED|CANCELLED",
            message = "status must be PENDING, CONFIRMED, SHIPPED, DELIVERED, or CANCELLED")
    private String status;
}
