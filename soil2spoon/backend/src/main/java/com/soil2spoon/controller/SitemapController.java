package com.soil2spoon.controller;

import com.soil2spoon.service.SitemapService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.ZoneOffset;

@RestController
@RequiredArgsConstructor
public class SitemapController {

    private final SitemapService sitemapService;

    /** Public (see SecurityConfig: {@code /api/content/**}); absolute URLs use {@code app.frontend.base-url}. */
    @GetMapping(value = "/api/content/sitemap.xml", produces = MediaType.APPLICATION_XML_VALUE)
    public ResponseEntity<String> sitemap() {
        try {
            LocalDate utcToday = LocalDate.now(ZoneOffset.UTC);
            String body = sitemapService.buildUrlsXml(utcToday);
            return ResponseEntity.ok().contentType(MediaType.APPLICATION_XML).body(body);
        } catch (IllegalStateException ignored) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build();
        }
    }
}
