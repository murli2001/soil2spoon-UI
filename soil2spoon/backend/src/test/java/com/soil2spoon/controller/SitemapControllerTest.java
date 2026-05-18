package com.soil2spoon.controller;

import com.soil2spoon.security.JwtAuthenticationFilter;
import com.soil2spoon.service.SitemapService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = SitemapController.class)
@AutoConfigureMockMvc(addFilters = false)
class SitemapControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @MockBean
    private SitemapService sitemapService;

    @Test
    @DisplayName("GET /api/content/sitemap.xml returns XML when service succeeds")
    void ok() throws Exception {
        String xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>"
                + "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\"></urlset>";
        when(sitemapService.buildUrlsXml(any(LocalDate.class))).thenReturn(xml);

        mockMvc.perform(get("/api/content/sitemap.xml"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_XML))
                .andExpect(content().xml(xml));
    }

    @Test
    @DisplayName("GET /api/content/sitemap.xml returns 503 when site base URL is not configured")
    void serviceUnavailable() throws Exception {
        when(sitemapService.buildUrlsXml(any(LocalDate.class)))
                .thenThrow(new IllegalStateException("app.frontend.base-url"));

        mockMvc.perform(get("/api/content/sitemap.xml")).andExpect(status().isServiceUnavailable());
    }
}
