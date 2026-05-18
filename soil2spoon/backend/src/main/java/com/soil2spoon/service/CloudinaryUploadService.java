package com.soil2spoon.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.soil2spoon.config.CloudinaryProperties;
import com.soil2spoon.dto.UploadImageResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@Service
@Slf4j
public class CloudinaryUploadService {

    private static final long MAX_BYTES = 10 * 1024 * 1024;

    private final CloudinaryProperties properties;
    private volatile Cloudinary client;

    public CloudinaryUploadService(CloudinaryProperties properties) {
        this.properties = properties;
    }

    public boolean isConfigured() {
        return StringUtils.hasText(properties.cloudName())
                && StringUtils.hasText(properties.apiKey())
                && StringUtils.hasText(properties.apiSecret());
    }

    public UploadImageResponse uploadImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Choose a file to upload.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new IllegalArgumentException("Image must be at most 10 MB.");
        }
        String contentType = file.getContentType();
        if (!StringUtils.hasText(contentType) || !contentType.toLowerCase().startsWith("image/")) {
            throw new IllegalArgumentException("Only image files are allowed.");
        }

        if (!isConfigured()) {
            throw new IllegalStateException("Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.");
        }

        Cloudinary cloudinary = cloudinary();
        String folder = StringUtils.hasText(properties.uploadFolder())
                ? properties.uploadFolder()
                : "soil2spoon/products";

        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> result = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.asMap(
                    "folder", folder,
                    "resource_type", "image",
                    "unique_filename", true,
                    "overwrite", false));

            String secureUrl = (String) result.get("secure_url");
            String publicId = (String) result.get("public_id");
            if (!StringUtils.hasText(secureUrl)) {
                throw new IllegalStateException("Upload succeeded but no URL was returned.");
            }
            return UploadImageResponse.builder()
                    .secureUrl(secureUrl)
                    .publicId(publicId)
                    .build();
        } catch (IllegalArgumentException | IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Cloudinary upload failed: {}", e.getMessage());
            throw new IllegalStateException("Image upload failed. Try again or use an image URL instead.");
        }
    }

    private Cloudinary cloudinary() {
        if (client == null) {
            synchronized (this) {
                if (client == null) {
                    client = new Cloudinary(ObjectUtils.asMap(
                            "cloud_name", properties.cloudName(),
                            "api_key", properties.apiKey(),
                            "api_secret", properties.apiSecret()));
                }
            }
        }
        return client;
    }
}
