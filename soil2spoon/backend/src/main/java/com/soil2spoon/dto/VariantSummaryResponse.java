package com.soil2spoon.dto;

import com.soil2spoon.domain.Variant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VariantSummaryResponse {

    private String id;
    private String label;
    private Integer sortOrder;

    public static VariantSummaryResponse from(Variant v) {
        if (v == null) {
            return null;
        }
        return VariantSummaryResponse.builder()
                .id(String.valueOf(v.getId()))
                .label(v.getLabel())
                .sortOrder(v.getSortOrder())
                .build();
    }
}
