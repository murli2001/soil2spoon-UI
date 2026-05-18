package com.soil2spoon.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HomeBannerResponse {

    /** Full URL to banner image (CDN or uploaded asset). */
    private String imageUrl;
    /** In-app path when the banner is clicked, e.g. /products or /products?category=spices */
    private String href;
    /** Short description for screen readers. */
    private String alt;
}
