package com.soil2spoon.service;

import com.soil2spoon.domain.Category;
import com.soil2spoon.domain.Product;
import com.soil2spoon.domain.ProductHighlights;
import com.soil2spoon.domain.ProductInformation;
import com.soil2spoon.dto.ProductHighlightsRequest;
import com.soil2spoon.dto.ProductInformationRequest;
import com.soil2spoon.dto.ProductRequest;
import com.soil2spoon.dto.ProductResponse;
import com.soil2spoon.repository.CategoryRepository;
import com.soil2spoon.repository.ProductRepository;
import com.soil2spoon.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ReviewRepository reviewRepository;
    private final VariantBootstrapService variantBootstrapService;
    private final VariantService variantService;

    public Page<ProductResponse> findAll(String categoryId, Pageable pageable) {
        if (categoryId == null || categoryId.isBlank()) {
            return productRepository.findAll(pageable).map(this::toResponse);
        }
        return productRepository.findAllByCategoryOptional(categoryId, pageable).map(this::toResponse);
    }

    public List<ProductResponse> findFeatured() {
        return productRepository.findByFeaturedTrue().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public List<ProductResponse> findTrending() {
        return productRepository.findByTrendingTrue().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public ProductResponse findBySlug(String slug) {
        return productRepository.findBySlug(slug)
                .map(p -> {
                    ProductResponse pr = toResponse(p);
                    pr.setVariants(variantService.listSummariesForProduct(p.getId()));
                    return pr;
                })
                .orElse(null);
    }

    /** Build ProductResponse with review count and average rating from Review table. */
    private ProductResponse toResponse(Product p) {
        int count = (int) reviewRepository.countByProduct_Id(p.getId());
        double rating = ratingForDisplay(p, count);
        return ProductResponse.from(p, count, rating);
    }

    /** When there are reviews, average comes from DB; otherwise keep catalog rating on the product row. */
    private double ratingForDisplay(Product p, int reviewCount) {
        if (reviewCount <= 0) {
            return p.getRating() != null ? p.getRating() : 0.0;
        }
        return reviewRepository
                .averageRatingForProductId(p.getId())
                .map(avg -> Math.round(avg * 10.0) / 10.0)
                .orElse(p.getRating() != null ? p.getRating() : 0.0);
    }

    @Transactional
    public ProductResponse create(ProductRequest request) {
        if (request.getStockQuantity() != null && request.getStockQuantity() < 0) {
            throw new IllegalArgumentException("Stock quantity cannot be negative");
        }
        Category category = categoryRepository.findById(request.getCategoryId() != null ? request.getCategoryId() : "pastes")
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + request.getCategoryId()));
        Product product = toEntity(request, category, null);
        product = productRepository.save(product);
        variantBootstrapService.ensureDefaultVariantWithTiers(product);
        return toResponse(product);
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + id));
        Category category = product.getCategory();
        if (request.getCategoryId() != null && !request.getCategoryId().equals(category.getId())) {
            category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new IllegalArgumentException("Category not found: " + request.getCategoryId()));
        }
        applyRequestToProduct(request, category, product);
        product = productRepository.save(product);
        return toResponse(product);
    }

    @Transactional
    public void deleteById(Long id) {
        if (!productRepository.existsById(id)) {
            throw new IllegalArgumentException("Product not found: " + id);
        }
        productRepository.deleteById(id);
    }

    /**
     * Updates the managed product in place from the request.
     * In-place update ensures JPA dirty-checking persists @Embedded fields (highlights, information)
     * correctly; merging a newly built entity can leave embeddable columns unupdated.
     */
    private void applyRequestToProduct(ProductRequest r, Category category, Product product) {
        product.setName(nullSafe(r.getName(), ""));
        product.setSlug(nullSafe(r.getSlug(), ""));
        product.setPrice(r.getPrice() != null ? r.getPrice() : 0);
        product.setOriginalPrice(r.getOriginalPrice());
        product.setCategory(category);
        product.setRating(r.getRating() != null ? r.getRating() : 0.0);
        // Review count is calculated from Review table; do not overwrite from request
        product.setNetQty(r.getNetQty());
        product.setImage(r.getImage());
        product.setImages(buildImagesList(r));
        product.setFallbackImage(r.getFallbackImage());
        product.setDescription(r.getDescription());
        product.setFeatured(Boolean.TRUE.equals(r.getFeatured()));
        product.setTrending(Boolean.TRUE.equals(r.getTrending()));
        product.setHighlights(buildHighlights(r));
        product.setInformation(buildInformation(r));
        if (r.getCatalogDiscountPercent() != null) {
            product.setCatalogDiscountPercent(clampCatalogPercent(r.getCatalogDiscountPercent()));
        }
        if (r.getShippingAmountPerUnit() != null) {
            product.setShippingAmountPerUnit(nonNegativeMoney(r.getShippingAmountPerUnit()));
        }
        if (r.getMarketplaceFeePerUnit() != null) {
            product.setMarketplaceFeePerUnit(nonNegativeMoney(r.getMarketplaceFeePerUnit()));
        }
        if (r.getTaxPercent() != null) {
            product.setTaxPercent(clampTaxPercent(r.getTaxPercent()));
        }
        if (r.getStockQuantity() != null && r.getStockQuantity() < 0) {
            throw new IllegalArgumentException("Stock quantity cannot be negative");
        }
        product.setStockQuantity(r.getStockQuantity());
    }

    private Product toEntity(ProductRequest r, Category category, Long existingId) {
        return Product.builder()
                .id(existingId)
                .name(nullSafe(r.getName(), ""))
                .slug(nullSafe(r.getSlug(), ""))
                .price(r.getPrice() != null ? r.getPrice() : 0)
                .originalPrice(r.getOriginalPrice())
                .category(category)
                .rating(r.getRating() != null ? r.getRating() : 0.0)
                .reviewCount(0)
                .netQty(r.getNetQty())
                .image(r.getImage())
                .images(buildImagesList(r))
                .fallbackImage(r.getFallbackImage())
                .description(r.getDescription())
                .featured(Boolean.TRUE.equals(r.getFeatured()))
                .trending(Boolean.TRUE.equals(r.getTrending()))
                .highlights(buildHighlights(r))
                .information(buildInformation(r))
                .catalogDiscountPercent(clampCatalogPercent(r.getCatalogDiscountPercent()))
                .shippingAmountPerUnit(nonNegativeMoneyOrNull(r.getShippingAmountPerUnit()))
                .marketplaceFeePerUnit(nonNegativeMoneyOrNull(r.getMarketplaceFeePerUnit()))
                .taxPercent(r.getTaxPercent() != null ? clampTaxPercent(r.getTaxPercent()) : null)
                .stockQuantity(r.getStockQuantity())
                .build();
    }

    private static String nullSafe(String value, String fallback) {
        return value != null ? value : fallback;
    }

    private static int clampCatalogPercent(Integer v) {
        if (v == null) {
            return 0;
        }
        return Math.max(0, Math.min(100, v));
    }

    private static Integer nonNegativeMoneyOrNull(Integer v) {
        if (v == null) {
            return null;
        }
        return Math.max(0, v);
    }

    private static int nonNegativeMoney(Integer v) {
        return Math.max(0, v != null ? v : 0);
    }

    private static int clampTaxPercent(Integer v) {
        return clampCatalogPercent(v);
    }

    private List<String> buildImagesList(ProductRequest r) {
        List<String> images = r.getImages() != null ? new ArrayList<>(r.getImages()) : new ArrayList<>();
        if (r.getImage() != null && !r.getImage().isBlank() && images.isEmpty()) {
            images.add(r.getImage());
        }
        return images;
    }

    private ProductHighlights buildHighlights(ProductRequest r) {
        if (r.getHighlights() == null) {
            return new ProductHighlights();
        }
        ProductHighlightsRequest req = r.getHighlights();
        return ProductHighlights.builder()
                .brand(req.getBrand())
                .productType(req.getProductType())
                .dietaryPreference(req.getDietaryPreference())
                .keyFeatures(req.getKeyFeatures())
                .flavour(req.getFlavour())
                .ingredients(req.getIngredients())
                .allergenInformation(req.getAllergenInformation())
                .weight(req.getWeight())
                .unit(req.getUnit())
                .packagingType(req.getPackagingType())
                .build();
    }

    private ProductInformation buildInformation(ProductRequest r) {
        if (r.getInformation() == null) {
            return null;
        }
        ProductInformationRequest req = r.getInformation();
        return ProductInformation.builder()
                .disclaimer(req.getDisclaimer())
                .customerCareDetails(req.getCustomerCareDetails())
                .sellerName(req.getSellerName())
                .sellerAddress(req.getSellerAddress())
                .sellerLicenseNo(req.getSellerLicenseNo())
                .manufacturerName(req.getManufacturerName())
                .countryOfOrigin(req.getCountryOfOrigin())
                .shelfLife(req.getShelfLife())
                .build();
    }
}
