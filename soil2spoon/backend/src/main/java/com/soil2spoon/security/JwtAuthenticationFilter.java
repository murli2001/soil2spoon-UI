package com.soil2spoon.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

import jakarta.servlet.http.Cookie;

@Component
@RequiredArgsConstructor
@Slf4j
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String AUTHORIZATION_HEADER = "Authorization";
    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;
    private final AuthCookieService authCookieService;

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain) throws ServletException, IOException {
        String token = resolveValidToken(request);
        if (StringUtils.hasText(token)) {
            try {
                String email = jwtService.getEmailFromToken(token);
                if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                    try {
                        UserDetails userDetails = userDetailsService.loadUserByUsername(email.trim());
                        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                                userDetails,
                                null,
                                userDetails.getAuthorities());
                        auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    } catch (UsernameNotFoundException ex) {
                        log.debug("JWT accepted but no user for email {}: {}", email, ex.getMessage());
                    }
                }
            } catch (RuntimeException ex) {
                log.debug("JWT authentication skipped: {}", ex.getMessage());
            }
        }
        filterChain.doFilter(request, response);
    }

    /**
     * Prefer HttpOnly {@code ACCESS_TOKEN} cookie when it validates — it is the source of truth after
     * {@code POST /api/auth/refresh}. A stale Bearer in sessionStorage must not win over a rotated cookie.
     */
    private String resolveValidToken(HttpServletRequest request) {
        String bearer = extractBearer(request);
        String cookieToken = extractCookieToken(request);
        if (StringUtils.hasText(cookieToken) && jwtService.isValid(cookieToken)) {
            return cookieToken;
        }
        if (StringUtils.hasText(bearer) && jwtService.isValid(bearer)) {
            return bearer;
        }
        return null;
    }

    private String extractBearer(HttpServletRequest request) {
        String header = request.getHeader(AUTHORIZATION_HEADER);
        if (!StringUtils.hasText(header)) {
            return null;
        }
        String trimmed = header.trim();
        // Accept "Bearer" case-insensitively (some proxies / tools vary).
        if (trimmed.length() > 7 && trimmed.substring(0, 7).equalsIgnoreCase(BEARER_PREFIX)) {
            return trimmed.substring(7).trim();
        }
        return null;
    }

    private String extractCookieToken(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        String name = authCookieService.getCookieName();
        for (Cookie c : cookies) {
            if (name.equals(c.getName()) && StringUtils.hasText(c.getValue())) {
                return c.getValue();
            }
        }
        return null;
    }
}
