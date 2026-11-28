package com.universidad.sistema.repository;

import com.universidad.sistema.model.Estudiante;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EstudianteRepository extends JpaRepository<Estudiante, Long> {

    List<Estudiante> findAllByOrderByApellidoAscNombreAsc();

    Optional<Estudiante> findByCodigo(String codigo);

    Optional<Estudiante> findByCorreo(String correo);

    Optional<Estudiante> findByUsuarioUsername(String username);

    boolean existsByCodigo(String codigo);

    boolean existsByCorreo(String correo);

    boolean existsByCodigoAndIdNot(String codigo, Long id);

    boolean existsByCorreoAndIdNot(String correo, Long id);
}
