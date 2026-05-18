package com.soil2spoon.repository;

import com.soil2spoon.domain.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.lang.NonNull;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    @EntityGraph(attributePaths = { "user", "items", "items.product" })
    @Override
    @NonNull
    Page<Order> findAll(@NonNull Pageable pageable);


    @EntityGraph(attributePaths = { "items", "items.product" })
    List<Order> findByUserIdOrderByOrderDateDesc(Long userId);

    @EntityGraph(attributePaths = { "items", "items.product" })
    Optional<Order> findByIdAndUser_Id(Long id, Long userId);

    @EntityGraph(attributePaths = { "items", "items.product" })
    @Override
    @NonNull
    Optional<Order> findById(@NonNull Long id);

    long countByUserId(Long userId);
}
