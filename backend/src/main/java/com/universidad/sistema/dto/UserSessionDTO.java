package com.universidad.sistema.dto;

/** Datos publicos de la sesion activa (nunca incluye la contrasena). */
public record UserSessionDTO(
        String username,
        String rol,
        String nombre
) {
}
