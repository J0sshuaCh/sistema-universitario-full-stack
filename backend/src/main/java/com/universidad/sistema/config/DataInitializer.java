package com.universidad.sistema.config;

import com.universidad.sistema.model.*;
import com.universidad.sistema.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDate;
import java.util.List;

/**
 * Inserta datos iniciales de demostracion (usuarios de los tres roles,
 * estudiantes, cursos y calificaciones) solo si la base esta vacia.
 */
@Configuration
public class DataInitializer {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    @Bean
    CommandLineRunner initData(UsuarioRepository usuarioRepository,
                               EstudianteRepository estudianteRepository,
                               CursoRepository cursoRepository,
                               CalificacionRepository calificacionRepository,
                               PasswordEncoder passwordEncoder) {
        return args -> {
            if (usuarioRepository.count() > 0) {
                log.info("La base de datos ya contiene información. No se insertan datos de prueba.");
                return;
            }

            Usuario admin = usuarioRepository.save(new Usuario(
                    "admin", passwordEncoder.encode("admin123"), "Ana Torres", Rol.ROLE_ADMIN));
            Usuario docente = usuarioRepository.save(new Usuario(
                    "docente", passwordEncoder.encode("docente123"), "Carlos Ramírez", Rol.ROLE_DOCENTE));
            Usuario estudianteUser = usuarioRepository.save(new Usuario(
                    "estudiante", passwordEncoder.encode("estudiante123"), "Lucía Fernández", Rol.ROLE_ESTUDIANTE));

            Estudiante lucia = new Estudiante("20240001", "Lucía", "Fernández",
                    "lucia.fernandez@universidad.edu.pe", "Ingeniería de Sistemas");
            lucia.setUsuario(estudianteUser);

            List<Estudiante> estudiantes = estudianteRepository.saveAll(List.of(
                    lucia,
                    new Estudiante("20240002", "Mateo", "Quispe",
                            "mateo.quispe@universidad.edu.pe", "Ingeniería de Sistemas"),
                    new Estudiante("20240003", "Valentina", "Rojas",
                            "valentina.rojas@universidad.edu.pe", "Ingeniería Industrial"),
                    new Estudiante("20240004", "Diego", "Huamán",
                            "diego.huaman@universidad.edu.pe", "Ciencias de la Computación"),
                    new Estudiante("20240005", "Camila", "Salazar",
                            "camila.salazar@universidad.edu.pe", "Ingeniería de Software")
            ));

            Curso web = cursoRepository.save(new Curso(
                    "WEB-101", "Programación Web", 4, "Carlos Ramírez"));
            Curso bd = cursoRepository.save(new Curso(
                    "BD-201", "Base de Datos II", 4, "Carlos Ramírez"));
            Curso arq = cursoRepository.save(new Curso(
                    "ARQ-301", "Arquitectura de Software", 3, "María López"));

            calificacionRepository.saveAll(List.of(
                    crearCalificacion(lucia, web, 17.5, "Examen Parcial", "Buen dominio de React.", LocalDate.now().minusDays(12)),
                    crearCalificacion(lucia, bd, 15.0, "Práctica Calificada", "Mejorar normalización.", LocalDate.now().minusDays(8)),
                    crearCalificacion(estudiantes.get(1), web, 14.5, "Examen Parcial", "Reforzar hooks.", LocalDate.now().minusDays(12)),
                    crearCalificacion(estudiantes.get(2), arq, 18.0, "Examen Parcial", null, LocalDate.now().minusDays(10)),
                    crearCalificacion(estudiantes.get(3), bd, 16.0, "Práctica Calificada", null, LocalDate.now().minusDays(7))
            ));

            log.info("Datos iniciales cargados: {} usuarios, {} estudiantes, {} cursos.",
                    usuarioRepository.count(), estudianteRepository.count(), cursoRepository.count());
            log.info("Usuarios demo -> admin/admin123, docente/docente123, estudiante/estudiante123");
            log.info("Docente asociado: {}", docente.getNombre());
            log.info("Admin asociado: {}", admin.getNombre());
        };
    }

    private Calificacion crearCalificacion(Estudiante estudiante, Curso curso, double nota,
                                           String tipo, String observacion, LocalDate fecha) {
        Calificacion c = new Calificacion();
        c.setEstudiante(estudiante);
        c.setCurso(curso);
        c.setNota(nota);
        c.setTipoEvaluacion(tipo);
        c.setObservacion(observacion);
        c.setFechaRegistro(fecha);
        return c;
    }
}
