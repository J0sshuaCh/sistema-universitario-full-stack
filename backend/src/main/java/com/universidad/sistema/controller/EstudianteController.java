package com.universidad.sistema.controller;

import com.universidad.sistema.dto.ApiMessageDTO;
import com.universidad.sistema.dto.EstudianteRequestDTO;
import com.universidad.sistema.dto.EstudianteResponseDTO;
import com.universidad.sistema.service.EstudianteService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/estudiantes")
public class EstudianteController {

    private final EstudianteService service;

    public EstudianteController(EstudianteService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<EstudianteResponseDTO>> listar() {
        return ResponseEntity.ok(service.listar());
    }

    /** Solo accesible para el rol ESTUDIANTE: devuelve su propio perfil. */
    @GetMapping("/mi-perfil")
    public ResponseEntity<EstudianteResponseDTO> miPerfil(Authentication authentication) {
        return ResponseEntity.ok(service.obtenerPorUsername(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<EstudianteResponseDTO> obtener(@PathVariable Long id) {
        return ResponseEntity.ok(service.obtener(id));
    }

    @PostMapping
    public ResponseEntity<EstudianteResponseDTO> crear(@Valid @RequestBody EstudianteRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.crear(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<EstudianteResponseDTO> actualizar(@PathVariable Long id,
                                                            @Valid @RequestBody EstudianteRequestDTO dto) {
        return ResponseEntity.ok(service.actualizar(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiMessageDTO> eliminar(@PathVariable Long id) {
        service.eliminar(id);
        return ResponseEntity.ok(new ApiMessageDTO("Estudiante eliminado correctamente."));
    }
}
