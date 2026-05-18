package com.soil2spoon.repository;

import com.soil2spoon.domain.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    List<Review> findByProductIdOrderByReviewDateDesc(Long productId);

    Optional<Review> findByIdAndProduct_Id(Long id, Long productId);

    /** Count reviews for a product; used to return calculated review count in product APIs. */
    long countByProduct_Id(Long productId);

    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.product.id = :productId")
    Optional<Double> averageRatingForProductId(@Param("productId") Long productId);
}
