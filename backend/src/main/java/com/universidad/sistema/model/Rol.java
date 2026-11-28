package com.universidad.sistema.model;

/**
 * Roles disponibles en el sistema. El nombre coincide con la authority
 * que espera Spring Security (hasRole("ADMIN") -> ROLE_ADMIN).
 */
public enum Rol {
    ROLE_ADMIN,
    ROLE_DOCENTE,
    ROLE_ESTUDIANTE
}
