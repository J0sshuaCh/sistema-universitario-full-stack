package com.universidad.sistema.service;

import com.universidad.sistema.dto.CalificacionRequestDTO;
import com.universidad.sistema.dto.CalificacionResponseDTO;
import com.universidad.sistema.exception.RecursoNoEncontradoException;
import com.universidad.sistema.model.Calificacion;
import com.universidad.sistema.model.Curso;
import com.universidad.sistema.model.Estudiante;
import com.universidad.sistema.model.Rol;
import com.universidad.sistema.repository.CalificacionRepository;
import com.universidad.sistema.repository.CursoRepository;
import com.universidad.sistema.repository.EstudianteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class CalificacionService {

    private final CalificacionRepository repository;
    private final EstudianteRepository estudianteRepository;
    private final CursoRepository cursoRepository;

    public CalificacionService(CalificacionRepository repository,
                               EstudianteRepository estudianteRepository,
                               CursoRepository cursoRepository) {
        this.repository = repository;
        this.estudianteRepository = estudianteRepository;
        this.cursoRepository = cursoRepository;
    }

    /**
     * Un estudiante solo puede consultar sus propias calificaciones.
     * Docentes y administradores consultan el registro completo.
     */
    public List<CalificacionResponseDTO> listar(String username, Rol rol) {
        List<Calificacion> calificaciones = rol == Rol.ROLE_ESTUDIANTE
                ? repository.findByEstudianteUsuarioUsernameOrderByFechaRegistroDesc(username)
                : repository.findAllByOrderByFechaRegistroDesc();

        return calificaciones.stream().map(this::toDTO).toList();
    }

    public List<CalificacionResponseDTO> listarPorEstudiante(Long estudianteId) {
        return repository.findByEstudianteIdOrderByFechaRegistroDesc(estudianteId)
                .stream().map(this::toDTO).toList();
    }

    @Transactional
    public CalificacionResponseDTO crear(CalificacionRequestDTO dto) {
        Estudiante estudiante = estudianteRepository.findById(dto.estudianteId())
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe un estudiante con id " + dto.estudianteId()));
        Curso curso = cursoRepository.findById(dto.cursoId())
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe un curso con id " + dto.cursoId()));

        Calificacion calificacion = new Calificacion();
        calificacion.setEstudiante(estudiante);
        calificacion.setCurso(curso);
        calificacion.setNota(dto.nota());
        calificacion.setTipoEvaluacion(dto.tipoEvaluacion().trim());
        calificacion.setObservacion(dto.observacion());
        calificacion.setFechaRegistro(LocalDate.now());

        return toDTO(repository.save(calificacion));
    }

    @Transactional
    public CalificacionResponseDTO actualizar(Long id, CalificacionRequestDTO dto) {
        Calificacion calificacion = repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe una calificación con id " + id));

        Estudiante estudiante = estudianteRepository.findById(dto.estudianteId())
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe un estudiante con id " + dto.estudianteId()));
        Curso curso = cursoRepository.findById(dto.cursoId())
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe un curso con id " + dto.cursoId()));

        calificacion.setEstudiante(estudiante);
        calificacion.setCurso(curso);
        calificacion.setNota(dto.nota());
        calificacion.setTipoEvaluacion(dto.tipoEvaluacion().trim());
        calificacion.setObservacion(dto.observacion());

        return toDTO(repository.save(calificacion));
    }

    @Transactional
    public void eliminar(Long id) {
        Calificacion calificacion = repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe una calificación con id " + id));
        repository.delete(calificacion);
    }

    private CalificacionResponseDTO toDTO(Calificacion c) {
        return new CalificacionResponseDTO(
                c.getId(),
                c.getEstudiante().getId(),
                c.getEstudiante().getCodigo(),
                c.getEstudiante().getNombre() + " " + c.getEstudiante().getApellido(),
                c.getCurso().getId(),
                c.getCurso().getCodigo(),
                c.getCurso().getNombre(),
                c.getNota(),
                c.getTipoEvaluacion(),
                c.getObservacion(),
                c.getFechaRegistro()
        );
    }
}
