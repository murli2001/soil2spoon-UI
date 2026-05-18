package com.soil2spoon.controller;

import com.soil2spoon.dto.AuthResponse;
import com.soil2spoon.dto.ForgotPasswordRequest;
import com.soil2spoon.dto.LoginRequest;
import com.soil2spoon.dto.ResetPasswordRequest;
import com.soil2spoon.dto.SignupRequest;
import com.soil2spoon.dto.UserResponse;
import com.soil2spoon.security.AuthCookieService;
import com.soil2spoon.security.JwtService;
import com.soil2spoon.service.AuthService;
import com.soil2spoon.service.RefreshTokenService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final AuthCookieService authCookieService;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@Valid @RequestBody SignupRequest request, HttpServletResponse httpResponse) {
        try {
            AuthResponse response = authService.register(request);
            writeSessionCookies(httpResponse, response);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request, HttpServletResponse httpResponse) {
        try {
            AuthResponse response = authService.login(request);
            writeSessionCookies(httpResponse, response);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    /** Rotates refresh token and issues a new short-lived access JWT when access expired. */
    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(HttpServletRequest request, HttpServletResponse response) {
        String raw = authCookieService.readRefreshTokenFromRequest(request);
        try {
            var rotation = refreshTokenService.rotate(raw);
            String access = jwtService.generateToken(rotation.email(), rotation.userId());
            authCookieService.writeTokenCookie(response, access);
            authCookieService.writeRefreshTokenCookie(response, rotation.newRawRefresh());
            UserResponse user = authService.getCurrentUser(rotation.email());
            return ResponseEntity.ok(Map.of("user", user, "token", access));
        } catch (IllegalArgumentException e) {
            authCookieService.clearTokenCookie(response);
            authCookieService.clearRefreshTokenCookie(response);
            String msg = e.getMessage() != null ? e.getMessage() : "Session expired";
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", msg));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(HttpServletRequest request, HttpServletResponse httpResponse) {
        String refreshRaw = authCookieService.readRefreshTokenFromRequest(request);
        refreshTokenService.revokeByRawToken(refreshRaw);
        authCookieService.clearTokenCookie(httpResponse);
        authCookieService.clearRefreshTokenCookie(httpResponse);
        return ResponseEntity.ok(Map.of("message", "Logged out"));
    }

    private void writeSessionCookies(HttpServletResponse httpResponse, AuthResponse response) {
        authCookieService.writeTokenCookie(httpResponse, response.getToken());
        long uid = Long.parseLong(response.getUser().getId());
        String refreshRaw = refreshTokenService.createAndPersistToken(uid);
        authCookieService.writeRefreshTokenCookie(httpResponse, refreshRaw);
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> me(@AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        UserResponse user = authService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(user);
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        try {
            var resetLink = authService.forgotPassword(request.getEmail());
            var body = new java.util.HashMap<String, Object>();
            body.put("message", "If an account exists with this email, you will receive a password reset link.");
            resetLink.ifPresent(link -> body.put("resetLink", link));
            return ResponseEntity.ok(body);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("message", e.getMessage() != null ? e.getMessage() : "Failed to send password reset email. Please try again later."));
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        try {
            authService.resetPassword(request.getToken(), request.getNewPassword());
            return ResponseEntity.ok(Map.of("message", "Password has been reset. You can sign in with your new password."));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}
