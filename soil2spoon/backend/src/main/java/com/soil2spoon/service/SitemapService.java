package com.soil2spoon.service;

import com.soil2spoon.repository.CategoryRepository;
import com.soil2spoon.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.LinkedHashSet;

@Service
@RequiredArgsConstructor
public class SitemapService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    @Value("${app.frontend.base-url:}")
    private String frontendBaseUrl;

    /** Full sitemap document (URLs + optional same-day lastmod for every entry). */
    public String buildUrlsXml(LocalDate revisionDate) {
        String base = normalizedBaseRequired();
        String lastmod = revisionDate.toString();

        LinkedHashSet<String> locOrdered = new LinkedHashSet<>();

        locOrdered.add(joinPath(base, ""));
        locOrdered.add(joinPath(base, "/products"));
        locOrdered.add(joinPath(base, "/faqs"));
        locOrdered.add(joinPath(base, "/contact"));
        locOrdered.add(joinPath(base, "/shipping"));
        locOrdered.add(joinPath(base, "/returns"));

        for (String categoryId : categoryRepository.findAllIdsOrdered()) {
            if (categoryId != null && !categoryId.isBlank()) {
                locOrdered.add(base + "/products?category=" + urlEncodeQuery(categoryId.trim()));
            }
        }

        for (String slug : productRepository.findAllSlugsOrderedById()) {
            if (slug != null && !slug.isBlank()) {
                locOrdered.add(joinPath(base, "/products/" + urlEncodePathSegment(slug.trim())));
            }
        }

        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>");
        sb.append("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">");

        for (String loc : locOrdered) {
            sb.append("<url>");
            sb.append("<loc>").append(escapeXml(loc)).append("</loc>");
            sb.append("<lastmod>").append(escapeXml(lastmod)).append("</lastmod>");
            sb.append("</url>");
        }

        sb.append("</urlset>");
        return sb.toString();
    }

    private String normalizedBaseRequired() {
        if (!StringUtils.hasText(frontendBaseUrl)) {
            throw new IllegalStateException("app.frontend.base-url must be set to generate absolute sitemap URLs");
        }
        return frontendBaseUrl.trim().replaceAll("/+$", "");
    }

    /** Join base URL with suffix; empty suffix yields base only (no stray slash). */
    private static String joinPath(String base, String suffix) {
        if (suffix == null || suffix.isEmpty()) {
            return base;
        }
        return base + suffix;
    }

    private static String escapeXml(String s) {
        if (s == null) {
            return "";
        }
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }

    private static String urlEncodeQuery(String plain) {
        return URLEncoder.encode(plain, StandardCharsets.UTF_8);
    }

    /** Escape for a single path segment (spaces → %20, not +). */
    private static String urlEncodePathSegment(String segment) {
        return URLEncoder.encode(segment, StandardCharsets.UTF_8).replace("+", "%20");
    }
}
