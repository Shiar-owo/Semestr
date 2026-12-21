package com.semestr.backend.auth.domain.model;

import com.semestr.backend.shared.domain.BusinessRuleViolationException;

public record RegisterCommand(
        String name,
        String email,
        String rawPassword,
        boolean termsAccepted,
        boolean minimumAgeConfirmed
) {

    public static final int MIN_PASSWORD_LENGTH = 8;
    public static final int MAX_PASSWORD_LENGTH = 72;

    public void validateBusinessRules() {
        if (!termsAccepted) {
            throw new BusinessRuleViolationException(
                    "Debes aceptar los términos de uso y la política de privacidad"
            );
        }
        if (!minimumAgeConfirmed) {
            throw new BusinessRuleViolationException(
                    "Debes confirmar que tienes al menos 18 años"
            );
        }
        if (name == null || name.isBlank()) {
            throw new BusinessRuleViolationException("El nombre es obligatorio");
        }
        if (email == null || email.isBlank()) {
            throw new BusinessRuleViolationException("El correo es obligatorio");
        }
        if (rawPassword == null
                || rawPassword.length() < MIN_PASSWORD_LENGTH
                || rawPassword.length() > MAX_PASSWORD_LENGTH) {
            throw new BusinessRuleViolationException(
                    "La contraseña debe tener entre 8 y 72 caracteres"
            );
        }
    }
}
