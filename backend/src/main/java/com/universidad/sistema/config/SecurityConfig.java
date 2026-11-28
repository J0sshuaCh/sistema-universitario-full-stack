package com.universidad.sistema.config;

import com.universidad.sistema.service.CustomUserDetailsService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.io.IOException;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    /**
     * CORS: el frontend corre en otro origen (Vite, puerto 5173).
     * allowCredentials(true) es imprescindible para que el navegador
     * envie y reciba la cookie de sesion JSESSIONID.
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:5173", "http://127.0.0.1:5173"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setExposedHeaders(List.of("Set-Cookie"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationProvider authenticationProvider(CustomUserDetailsService userDetailsService,
                                                         PasswordEncoder passwordEncoder) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(Customizer.withDefaults())
                /*
                 * CSRF se desactiva porque la API se consume desde un origen distinto
                 * con cookies. En un entorno productivo se recomienda el patron
                 * CookieCsrfTokenRepository + cabecera X-XSRF-TOKEN.
                 */
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/api/**").permitAll()
                        .requestMatchers("/api/auth/login", "/api/auth/logout").permitAll()
                        // Estudiantes: el estudiante puede leer su propio perfil
                        .requestMatchers(HttpMethod.GET, "/api/estudiantes/mi-perfil")
                        .hasRole("ESTUDIANTE")
                        // Listar para ADMIN y DOCENTE; escribir solo ADMIN
                        .requestMatchers(HttpMethod.GET, "/api/estudiantes/**")
                        .hasAnyRole("ADMIN", "DOCENTE")
                        .requestMatchers("/api/estudiantes/**").hasRole("ADMIN")
                        // Cursos: consulta para los tres roles
                        .requestMatchers(HttpMethod.GET, "/api/cursos/**")
                        .hasAnyRole("ADMIN", "DOCENTE", "ESTUDIANTE")
                        .requestMatchers("/api/cursos/**").hasRole("ADMIN")
                        // Calificaciones: consultar DOCENTE/ESTUDIANTE(propias)/ADMIN; escribir DOCENTE
                        .requestMatchers(HttpMethod.GET, "/api/calificaciones/**")
                        .hasAnyRole("ADMIN", "DOCENTE", "ESTUDIANTE")
                        .requestMatchers("/api/calificaciones/**").hasRole("DOCENTE")
                        .anyRequest().authenticated())
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) ->
                                escribirJson(response, HttpServletResponse.SC_UNAUTHORIZED,
                                        "No autenticado. Inicia sesión para continuar."))
                        .accessDeniedHandler((request, response, accessDeniedException) ->
                                escribirJson(response, HttpServletResponse.SC_FORBIDDEN,
                                        "No tienes permisos para realizar esta acción.")))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable);

        return http.build();
    }

    private void escribirJson(HttpServletResponse response, int status, String mensaje) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"status\":" + status + ",\"message\":\"" + mensaje + "\"}");
    }
}
