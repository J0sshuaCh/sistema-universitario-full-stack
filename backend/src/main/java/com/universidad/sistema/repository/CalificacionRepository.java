package com.universidad.sistema.repository;

import com.universidad.sistema.model.Calificacion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CalificacionRepository extends JpaRepository<Calificacion, Long> {

    List<Calificacion> findAllByOrderByFechaRegistroDesc();

    List<Calificacion> findByEstudianteIdOrderByFechaRegistroDesc(Long estudianteId);

    List<Calificacion> findByEstudianteUsuarioUsernameOrderByFechaRegistroDesc(String username);

    List<Calificacion> findByCursoIdOrderByFechaRegistroDesc(Long cursoId);

    boolean existsByEstudianteIdAndCursoIdAndTipoEvaluacion(Long estudianteId, Long cursoId, String tipoEvaluacion);
}
