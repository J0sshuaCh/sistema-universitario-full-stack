package com.universidad.sistema.dto;

public record CursoResponseDTO(
        Long id,
        String codigo,
        String nombre,
        Integer creditos,
        String docente
) {
}
