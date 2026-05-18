package com.soil2spoon.dto;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class UploadImageResponse {
    String secureUrl;
    String publicId;
}
