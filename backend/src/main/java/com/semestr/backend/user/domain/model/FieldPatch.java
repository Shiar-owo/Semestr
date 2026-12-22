package com.semestr.backend.user.domain.model;

public record FieldPatch<T>(boolean provided, T value) {

    public static <T> FieldPatch<T> absent() {
        return new FieldPatch<>(false, null);
    }

    public static <T> FieldPatch<T> of(T value) {
        return new FieldPatch<>(true, value);
    }

    public T resolve(T current) {
        return provided ? value : current;
    }
}
