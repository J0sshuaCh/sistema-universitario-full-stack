package com.universidad.sistema.dto;

import java.time.LocalDate;

public record CalificacionResponseDTO(
        Long id,
        Long estudianteId,
        String codigoEstudiante,
        String nombreEstudiante,
        Long cursoId,
        String codigoCurso,
        String nombreCurso,
        Double nota,
        String tipoEvaluacion,
        String observacion,
        LocalDate fechaRegistro
) {
}
