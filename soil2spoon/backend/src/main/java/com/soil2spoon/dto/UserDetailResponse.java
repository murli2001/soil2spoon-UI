package com.soil2spoon.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDetailResponse {

    private Long id;
    private String email;
    private String name;
    private String role;
    private boolean enabled;
    private Instant createdAt;
    private Instant updatedAt;
    private long orderCount;
}
