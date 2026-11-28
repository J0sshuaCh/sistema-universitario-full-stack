package com.universidad.sistema.controller;

import com.universidad.sistema.dto.ApiMessageDTO;
import com.universidad.sistema.dto.CalificacionRequestDTO;
import com.universidad.sistema.dto.CalificacionResponseDTO;
import com.universidad.sistema.model.Rol;
import com.universidad.sistema.model.Usuario;
import com.universidad.sistema.repository.UsuarioRepository;
import com.universidad.sistema.service.CalificacionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/calificaciones")
public class CalificacionController {

    private final CalificacionService service;
    private final UsuarioRepository usuarioRepository;

    public CalificacionController(CalificacionService service, UsuarioRepository usuarioRepository) {
        this.service = service;
        this.usuarioRepository = usuarioRepository;
    }

    @GetMapping
    public ResponseEntity<List<CalificacionResponseDTO>> listar(Authentication authentication) {
        Usuario usuario = usuarioRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new RuntimeException("Usuario autenticado no encontrado"));
        return ResponseEntity.ok(service.listar(usuario.getUsername(), usuario.getRol()));
    }

    @GetMapping("/estudiante/{estudianteId}")
    public ResponseEntity<List<CalificacionResponseDTO>> listarPorEstudiante(@PathVariable Long estudianteId) {
        return ResponseEntity.ok(service.listarPorEstudiante(estudianteId));
    }

    @PostMapping
    public ResponseEntity<CalificacionResponseDTO> crear(@Valid @RequestBody CalificacionRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.crear(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<CalificacionResponseDTO> actualizar(@PathVariable Long id,
                                                              @Valid @RequestBody CalificacionRequestDTO dto) {
        return ResponseEntity.ok(service.actualizar(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiMessageDTO> eliminar(@PathVariable Long id) {
        service.eliminar(id);
        return ResponseEntity.ok(new ApiMessageDTO("Calificación eliminada correctamente."));
    }
}
