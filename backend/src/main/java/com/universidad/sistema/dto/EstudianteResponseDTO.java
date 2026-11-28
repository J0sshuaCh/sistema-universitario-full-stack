package com.universidad.sistema.dto;

public record EstudianteResponseDTO(
        Long id,
        String codigo,
        String nombre,
        String apellido,
        String correo,
        String carrera
) {
}
