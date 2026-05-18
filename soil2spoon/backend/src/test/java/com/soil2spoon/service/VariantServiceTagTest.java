package com.soil2spoon.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class VariantServiceTagTest {

    @Test
    void tagsFollowPackSemantics() {
        assertEquals("Try it", VariantService.tagForIndex(0, 1));
        assertEquals("Try it", VariantService.tagForIndex(0, 3));
        assertEquals("Smart choice", VariantService.tagForIndex(1, 3));
        assertEquals("Best Value", VariantService.tagForIndex(2, 3));
        assertEquals("Try it", VariantService.tagForIndex(0, 2));
        assertEquals("Best Value", VariantService.tagForIndex(1, 2));
        assertEquals("Smart choice", VariantService.tagForIndex(1, 4));
        assertEquals("Smart choice", VariantService.tagForIndex(2, 4));
    }
}
