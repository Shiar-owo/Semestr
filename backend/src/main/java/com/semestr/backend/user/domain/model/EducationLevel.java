package com.semestr.backend.user.domain.model;

import com.semestr.backend.shared.domain.BusinessRuleViolationException;

public enum EducationLevel {
    UNIVERSIDAD,
    INSTITUTO,
    MAESTRIA,
    DOCTORADO,
    OTRO;

    public static EducationLevel fromCode(String code) {
        if (code == null || code.isBlank()) {
            throw new BusinessRuleViolationException("El nivel educativo no es válido");
        }
        try {
            return EducationLevel.valueOf(code.trim());
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleViolationException("El nivel educativo no es válido");
        }
    }
}
