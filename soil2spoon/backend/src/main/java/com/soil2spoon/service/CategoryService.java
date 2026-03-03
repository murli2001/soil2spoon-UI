package com.soil2spoon.service;

import com.soil2spoon.domain.Category;
import com.soil2spoon.dto.CategoryRequest;
import com.soil2spoon.dto.CategoryResponse;
import com.soil2spoon.repository.CategoryRepository;
import com.soil2spoon.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    @Transactional(readOnly = true)
    public List<CategoryResponse> findAll() {
        return categoryRepository.findAll().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public CategoryResponse findById(String id) {
        Category c = categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + id));
        return toResponse(c);
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        if (categoryRepository.existsById(request.getId())) {
            throw new IllegalArgumentException("Category already exists with id: " + request.getId());
        }
        Category category = Category.builder()
                .id(request.getId().trim())
                .name(request.getName().trim())
                .icon(request.getIcon() != null ? request.getIcon().trim() : null)
                .build();
        category = categoryRepository.save(category);
        return toResponse(category);
    }

    @Transactional
    public CategoryResponse update(String id, CategoryRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + id));
        category.setName(request.getName().trim());
        category.setIcon(request.getIcon() != null ? request.getIcon().trim() : null);
        category = categoryRepository.save(category);
        return toResponse(category);
    }

    @Transactional
    public void deleteById(String id) {
        if (!categoryRepository.existsById(id)) {
            throw new IllegalArgumentException("Category not found: " + id);
        }
        long productCount = productRepository.countByCategoryId(id);
        if (productCount > 0) {
            throw new IllegalArgumentException("Cannot delete category: " + productCount + " product(s) use it. Reassign or delete products first.");
        }
        categoryRepository.deleteById(id);
    }

    private CategoryResponse toResponse(Category c) {
        return CategoryResponse.builder()
                .id(c.getId())
                .name(c.getName())
                .icon(c.getIcon())
                .build();
    }
}
