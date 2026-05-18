package com.soil2spoon.exception;

/** Checkout could not fulfil requested quantities for inventory-tracked SKUs. */
public class InsufficientStockException extends RuntimeException {

    public InsufficientStockException(String message) {
        super(message);
    }
}
