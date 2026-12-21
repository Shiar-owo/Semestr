package com.semestr.backend.auth.infrastructure.adapter.in.web;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres")
        String name,

        @NotBlank(message = "El correo es obligatorio")
        @Email(message = "El correo no tiene un formato válido")
        @Size(max = 150, message = "El correo no puede superar los 150 caracteres")
        String email,

        @NotBlank(message = "La contraseña es obligatoria")
        @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres")
        String password,

        @NotNull(message = "Debes aceptar los términos de uso y la política de privacidad")
        @AssertTrue(message = "Debes aceptar los términos de uso y la política de privacidad")
        Boolean termsAccepted,

        @NotNull(message = "Debes confirmar que tienes al menos 18 años")
        @AssertTrue(message = "Debes confirmar que tienes al menos 18 años")
        Boolean minimumAgeConfirmed
) {
}
