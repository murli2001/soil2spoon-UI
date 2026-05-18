package com.soil2spoon.repository;

import com.soil2spoon.domain.Variant;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VariantRepository extends JpaRepository<Variant, Long> {

    boolean existsByProduct_Id(Long productId);

    List<Variant> findByProduct_IdOrderBySortOrderAsc(Long productId);
}
