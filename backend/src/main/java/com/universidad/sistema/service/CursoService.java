package com.universidad.sistema.service;

import com.universidad.sistema.dto.CursoResponseDTO;
import com.universidad.sistema.repository.CursoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class CursoService {

    private final CursoRepository repository;

    public CursoService(CursoRepository repository) {
        this.repository = repository;
    }

    public List<CursoResponseDTO> listar() {
        return repository.findAllByOrderByNombreAsc()
                .stream()
                .map(c -> new CursoResponseDTO(
                        c.getId(), c.getCodigo(), c.getNombre(), c.getCreditos(), c.getDocente()))
                .toList();
    }
}
