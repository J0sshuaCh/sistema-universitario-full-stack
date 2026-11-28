package com.universidad.sistema.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CalificacionRequestDTO(
        @NotNull(message = "El estudiante es obligatorio") Long estudianteId,
        @NotNull(message = "El curso es obligatorio") Long cursoId,
        @NotNull(message = "La nota es obligatoria")
        @DecimalMin(value = "0.0", message = "La nota mínima es 0")
        @DecimalMax(value = "20.0", message = "La nota máxima es 20")
        Double nota,
        @NotBlank(message = "El tipo de evaluación es obligatorio")
        @Size(max = 60, message = "El tipo de evaluación no puede superar 60 caracteres")
        String tipoEvaluacion,
        @Size(max = 255, message = "La observación no puede superar 255 caracteres")
        String observacion
) {
}
