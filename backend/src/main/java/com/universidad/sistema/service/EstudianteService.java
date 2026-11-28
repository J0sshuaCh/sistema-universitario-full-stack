package com.universidad.sistema.service;

import com.universidad.sistema.dto.EstudianteRequestDTO;
import com.universidad.sistema.dto.EstudianteResponseDTO;
import com.universidad.sistema.exception.RecursoDuplicadoException;
import com.universidad.sistema.exception.RecursoNoEncontradoException;
import com.universidad.sistema.model.Estudiante;
import com.universidad.sistema.repository.EstudianteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class EstudianteService {

    private final EstudianteRepository repository;

    public EstudianteService(EstudianteRepository repository) {
        this.repository = repository;
    }

    public List<EstudianteResponseDTO> listar() {
        return repository.findAllByOrderByApellidoAscNombreAsc()
                .stream()
                .map(this::toDTO)
                .toList();
    }

    public EstudianteResponseDTO obtener(Long id) {
        return toDTO(buscarEntidad(id));
    }

    /** Perfil del estudiante vinculado al usuario autenticado. */
    public EstudianteResponseDTO obtenerPorUsername(String username) {
        return repository.findByUsuarioUsername(username)
                .map(this::toDTO)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "El usuario " + username + " no tiene un perfil de estudiante asociado."));
    }

    @Transactional
    public EstudianteResponseDTO crear(EstudianteRequestDTO dto) {
        validarDuplicados(dto, null);
        Estudiante estudiante = new Estudiante(
                dto.codigo().trim(),
                dto.nombre().trim(),
                dto.apellido().trim(),
                dto.correo().trim().toLowerCase(),
                dto.carrera().trim()
        );
        return toDTO(repository.save(estudiante));
    }

    @Transactional
    public EstudianteResponseDTO actualizar(Long id, EstudianteRequestDTO dto) {
        Estudiante estudiante = buscarEntidad(id);
        validarDuplicados(dto, id);

        estudiante.setCodigo(dto.codigo().trim());
        estudiante.setNombre(dto.nombre().trim());
        estudiante.setApellido(dto.apellido().trim());
        estudiante.setCorreo(dto.correo().trim().toLowerCase());
        estudiante.setCarrera(dto.carrera().trim());

        return toDTO(repository.save(estudiante));
    }

    @Transactional
    public void eliminar(Long id) {
        Estudiante estudiante = buscarEntidad(id);
        repository.delete(estudiante);
    }

    private Estudiante buscarEntidad(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe un estudiante con id " + id));
    }

    private void validarDuplicados(EstudianteRequestDTO dto, Long idActual) {
        String codigo = dto.codigo().trim();
        String correo = dto.correo().trim().toLowerCase();

        boolean codigoDuplicado = idActual == null
                ? repository.existsByCodigo(codigo)
                : repository.existsByCodigoAndIdNot(codigo, idActual);

        if (codigoDuplicado) {
            throw new RecursoDuplicadoException("Ya existe un estudiante con el código " + codigo);
        }

        boolean correoDuplicado = idActual == null
                ? repository.existsByCorreo(correo)
                : repository.existsByCorreoAndIdNot(correo, idActual);

        if (correoDuplicado) {
            throw new RecursoDuplicadoException("Ya existe un estudiante con el correo " + correo);
        }
    }

    private EstudianteResponseDTO toDTO(Estudiante e) {
        return new EstudianteResponseDTO(
                e.getId(), e.getCodigo(), e.getNombre(), e.getApellido(), e.getCorreo(), e.getCarrera());
    }
}
