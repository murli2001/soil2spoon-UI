package com.soil2spoon.service;

import com.soil2spoon.repository.CategoryRepository;
import com.soil2spoon.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SitemapServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryRepository categoryRepository;

    private SitemapService sitemapService;

    @BeforeEach
    void setUp() {
        sitemapService = new SitemapService(productRepository, categoryRepository);
        ReflectionTestUtils.setField(sitemapService, "frontendBaseUrl", "https://shop.example");
    }

    @Test
    @DisplayName("buildUrlsXml escapes XML and encodes URL query parameters")
    void encodesUrls() {
        when(categoryRepository.findAllIdsOrdered()).thenReturn(List.of("spices&more"));
        when(productRepository.findAllSlugsOrderedById()).thenReturn(List.of());

        String xml = sitemapService.buildUrlsXml(LocalDate.of(2026, 5, 1));

        assertThat(xml).contains("https://shop.example/products?category=spices%26more");
        assertThat(xml).contains("<loc>https://shop.example/products?category=spices%26more</loc>");
    }

    @Test
    @DisplayName("without app.frontend.base-url, generation fails fast")
    void requiresBaseUrl() {
        ReflectionTestUtils.setField(sitemapService, "frontendBaseUrl", "");
        assertThrows(IllegalStateException.class, () -> sitemapService.buildUrlsXml(LocalDate.of(2026, 1, 1)));
    }
}
