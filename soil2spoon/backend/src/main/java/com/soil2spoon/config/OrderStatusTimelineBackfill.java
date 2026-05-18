package com.soil2spoon.config;

import com.soil2spoon.domain.Order;
import com.soil2spoon.domain.OrderStatusHistory;
import com.soil2spoon.repository.OrderRepository;
import com.soil2spoon.repository.OrderStatusHistoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * One snapshot per legacy order missing timeline rows — status at placement time ({@link Order#getOrderDate()}).
 */
@Component
@Slf4j
@RequiredArgsConstructor
public class OrderStatusTimelineBackfill implements CommandLineRunner {

    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository orderStatusHistoryRepository;

    @Override
    @Transactional
    public void run(String... args) {
        int added = 0;
        for (Order o : orderRepository.findAll()) {
            if (orderStatusHistoryRepository.existsByOrder_Id(o.getId())) {
                continue;
            }
            orderStatusHistoryRepository.save(OrderStatusHistory.builder()
                    .order(o)
                    .status(o.getStatus())
                    .occurredAt(o.getOrderDate())
                    .build());
            added++;
        }
        if (added > 0) {
            log.info("Backfilled order_status_history for {} legacy order(s).", added);
        }
    }
}
