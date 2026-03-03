package com.soil2spoon.config;

import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.soil2spoon.domain.User;
import com.soil2spoon.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Creates an initial ADMIN user in production when APP_ADMIN_EMAIL and APP_ADMIN_PASSWORD
 * are set. Runs once on startup; if a user with that email already exists, does nothing.
 * Use for first-time prod setup only; leave env vars unset after the admin exists.
 */
@Component
@Profile("prod")
@Order(1)
@RequiredArgsConstructor
@Slf4j
public class ProdAdminSeeder implements ApplicationRunner {

    @Value("${app.admin.email:}")
    private String adminEmail;

    @Value("${app.admin.password:}")
    private String adminPassword;

    @Value("${app.admin.name:Admin}")
    private String adminName;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            log.info("ProdAdminSeeder: APP_ADMIN_EMAIL or APP_ADMIN_PASSWORD not set — skipping. Set them in env (e.g. Run Configuration or run-backend-prod.ps1) to create initial admin.");
            return;
        }
        if (userRepository.findByEmail(adminEmail.trim()).isPresent()) {
            log.info("ProdAdminSeeder: admin user already exists for {} — skipping.", adminEmail);
            return;
        }
        String email = adminEmail.trim();
        Instant now = Instant.now();
        userRepository.save(User.builder()
                .email(email)
                .password(passwordEncoder.encode(adminPassword))
                .name(adminName != null && !adminName.isBlank() ? adminName.trim() : "Admin")
                .role("ADMIN")
                .createdAt(now)
                .updatedAt(now)
                .build());
        log.info("Created initial prod admin user: {}", email);
    }
}
