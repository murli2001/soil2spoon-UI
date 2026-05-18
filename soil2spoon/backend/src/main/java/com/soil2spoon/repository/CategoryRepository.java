package com.soil2spoon.repository;

import com.soil2spoon.domain.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface CategoryRepository extends JpaRepository<Category, String> {

    @Query("SELECT c.id FROM Category c ORDER BY c.id")
    List<String> findAllIdsOrdered();
}
