package com.soil2spoon.service;

import com.soil2spoon.domain.RefreshToken;
import com.soil2spoon.domain.User;
import com.soil2spoon.repository.RefreshTokenRepository;
import com.soil2spoon.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;

@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;

    @Value("${app.jwt.refresh-expiration-ms}")
    private long refreshExpirationMs;

    public record RotationResult(String email, Long userId, String newRawRefresh) {}

    @Transactional
    public String createAndPersistToken(Long userId) {
        String raw = generateRawToken();
        String hash = sha256Hex(raw);
        Instant exp = Instant.now().plusMillis(refreshExpirationMs);
        RefreshToken entity = RefreshToken.builder()
                .userId(userId)
                .tokenHash(hash)
                .expiresAt(exp)
                .build();
        refreshTokenRepository.save(entity);
        return raw;
    }

    @Transactional
    public RotationResult rotate(String rawIncoming) {
        if (rawIncoming == null || rawIncoming.isBlank()) {
            throw new IllegalArgumentException("Missing refresh token");
        }
        String hash = sha256Hex(rawIncoming);
        RefreshToken row = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new IllegalArgumentException("Invalid refresh token"));
        if (row.getExpiresAt().isBefore(Instant.now())) {
            refreshTokenRepository.delete(row);
            throw new IllegalArgumentException("Refresh token expired");
        }
        User user = userRepository.findById(row.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (!user.isEnabled() || user.getDeletedAt() != null) {
            refreshTokenRepository.delete(row);
            throw new IllegalArgumentException("Account disabled");
        }
        refreshTokenRepository.delete(row);
        String newRaw = createAndPersistToken(user.getId());
        return new RotationResult(user.getEmail(), user.getId(), newRaw);
    }

    @Transactional
    public void revokeByRawToken(String raw) {
        if (raw == null || raw.isBlank()) {
            return;
        }
        refreshTokenRepository.findByTokenHash(sha256Hex(raw)).ifPresent(refreshTokenRepository::delete);
    }

    @Transactional
    public void revokeAllForUser(Long userId) {
        refreshTokenRepository.deleteByUserId(userId);
    }

    private static String generateRawToken() {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] d = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(64);
            for (byte b : d) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
