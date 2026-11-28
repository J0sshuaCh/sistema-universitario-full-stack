package com.universidad.sistema.repository;

import com.universidad.sistema.model.Curso;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CursoRepository extends JpaRepository<Curso, Long> {

    List<Curso> findAllByOrderByNombreAsc();

    List<Curso> findAllByDocenteOrderByNombreAsc(String docente);
}
