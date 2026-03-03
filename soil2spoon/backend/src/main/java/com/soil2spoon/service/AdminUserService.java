package com.soil2spoon.service;

import com.soil2spoon.domain.User;
import com.soil2spoon.dto.AdminResetPasswordRequest;
import com.soil2spoon.dto.ChangeRoleRequest;
import com.soil2spoon.dto.UserDetailResponse;
import com.soil2spoon.dto.UserListResponse;
import com.soil2spoon.repository.OrderRepository;
import com.soil2spoon.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AdminUserService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public Page<UserListResponse> findAll(String role, Pageable pageable) {
        Page<User> page = role != null && !role.isBlank()
                ? userRepository.findByDeletedAtIsNullAndRole(role.trim().toUpperCase(), pageable)
                : userRepository.findByDeletedAtIsNull(pageable);
        return page.map(this::toListResponse);
    }

    @Transactional(readOnly = true)
    public UserDetailResponse findById(Long id) {
        User user = userRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
        long orderCount = orderRepository.countByUserId(id);
        return toDetailResponse(user, orderCount);
    }

    @Transactional
    public UserDetailResponse changeRole(Long id, ChangeRoleRequest request) {
        User user = userRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
        String newRole = request.getRole().trim().toUpperCase();
        if (!"USER".equals(newRole) && !"ADMIN".equals(newRole)) {
            throw new IllegalArgumentException("Role must be USER or ADMIN");
        }
        if ("ADMIN".equals(user.getRole()) && "USER".equals(newRole)) {
            long adminCount = userRepository.countByRoleAndDeletedAtIsNull("ADMIN");
            if (adminCount <= 1) {
                throw new IllegalArgumentException("Cannot remove the last ADMIN. Promote another user to ADMIN first.");
            }
        }
        user.setRole(newRole);
        user.setUpdatedAt(java.time.Instant.now());
        user = userRepository.save(user);
        long orderCount = orderRepository.countByUserId(id);
        return toDetailResponse(user, orderCount);
    }

    @Transactional
    public void resetPassword(Long id, AdminResetPasswordRequest request) {
        User user = userRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setUpdatedAt(java.time.Instant.now());
        userRepository.save(user);
    }

    @Transactional
    public void setEnabled(Long id, boolean enabled) {
        User user = userRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
        if (user.getRole() != null && "ADMIN".equals(user.getRole()) && !enabled) {
            long adminCount = userRepository.countByRoleAndDeletedAtIsNull("ADMIN");
            if (adminCount <= 1) {
                throw new IllegalArgumentException("Cannot disable the last ADMIN.");
            }
        }
        user.setEnabled(enabled);
        user.setUpdatedAt(java.time.Instant.now());
        userRepository.save(user);
    }

    @Transactional
    public void deleteById(Long id) {
        User user = userRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
        if (user.getRole() != null && "ADMIN".equals(user.getRole())) {
            long adminCount = userRepository.countByRoleAndDeletedAtIsNull("ADMIN");
            if (adminCount <= 1) {
                throw new IllegalArgumentException("Cannot delete the last ADMIN.");
            }
        }
        user.setDeletedAt(java.time.Instant.now());
        user.setEnabled(false);
        userRepository.save(user);
    }

    private UserListResponse toListResponse(User u) {
        return UserListResponse.builder()
                .id(u.getId())
                .email(u.getEmail())
                .name(u.getName())
                .role(u.getRole())
                .enabled(u.isEnabled())
                .createdAt(u.getCreatedAt())
                .build();
    }

    private UserDetailResponse toDetailResponse(User u, long orderCount) {
        return UserDetailResponse.builder()
                .id(u.getId())
                .email(u.getEmail())
                .name(u.getName())
                .role(u.getRole())
                .enabled(u.isEnabled())
                .createdAt(u.getCreatedAt())
                .updatedAt(u.getUpdatedAt())
                .orderCount(orderCount)
                .build();
    }
}
