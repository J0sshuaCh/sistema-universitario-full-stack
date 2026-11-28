package com.universidad.sistema.controller;

import com.universidad.sistema.dto.ApiMessageDTO;
import com.universidad.sistema.dto.LoginRequestDTO;
import com.universidad.sistema.dto.UserSessionDTO;
import com.universidad.sistema.model.Usuario;
import com.universidad.sistema.repository.UsuarioRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UsuarioRepository usuarioRepository;
    private final String cookieName;

    public AuthController(AuthenticationManager authenticationManager,
                          UsuarioRepository usuarioRepository,
                          @Value("${server.servlet.session.cookie.name:JSESSIONID}") String cookieName) {
        this.authenticationManager = authenticationManager;
        this.usuarioRepository = usuarioRepository;
        this.cookieName = cookieName;
    }

    /**
     * Autentica credenciales y guarda el SecurityContext en la sesion HTTP.
     * Spring Boot crea la cookie JSESSIONID (HttpOnly, SameSite=Lax).
     */
    @PostMapping("/login")
    public ResponseEntity<UserSessionDTO> login(@Valid @RequestBody LoginRequestDTO request,
                                                HttpServletRequest httpRequest) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username(), request.password()));

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);

        HttpSession session = httpRequest.getSession(true);
        // Mitiga fijacion de sesion: se renueva el identificador tras autenticar.
        httpRequest.changeSessionId();
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);

        return ResponseEntity.ok(toSessionDTO(authentication.getName(), authentication));
    }

    /** Devuelve el usuario de la sesion activa; React lo usa al recargar la pagina. */
    @GetMapping("/me")
    public ResponseEntity<UserSessionDTO> me(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(toSessionDTO(authentication.getName(), authentication));
    }

    /** Invalida la sesión en el servidor y expira la cookie en el navegador. */
    @PostMapping("/logout")
    public ResponseEntity<ApiMessageDTO> logout(HttpServletRequest request,
                                                HttpServletResponse response) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();

        ResponseCookie cookie = ResponseCookie.from(cookieName, "")
                .path("/")
                .httpOnly(true)
                .sameSite("Lax")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        return ResponseEntity.ok(new ApiMessageDTO("Sesión cerrada correctamente."));
    }

    private UserSessionDTO toSessionDTO(String username, Authentication authentication) {
        Usuario usuario = usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Usuario autenticado no encontrado"));

        String rol = usuario.getRol().name();
        if (authentication.getAuthorities() != null && !authentication.getAuthorities().isEmpty()) {
            rol = authentication.getAuthorities().iterator().next().getAuthority();
        }
        return new UserSessionDTO(usuario.getUsername(), rol, usuario.getNombre());
    }
}
