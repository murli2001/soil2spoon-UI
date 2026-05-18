package com.soil2spoon.repository;

import com.soil2spoon.domain.OrderStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OrderStatusHistoryRepository extends JpaRepository<OrderStatusHistory, Long> {

    List<OrderStatusHistory> findByOrder_IdOrderByOccurredAtAsc(Long orderId);

    boolean existsByOrder_Id(Long orderId);
}
