package com.stockflow.shared.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.stockflow.shared.web.ApiErrorResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

/**
 * JWT HS256 sin sesión (STATELESS). stockflow.security.auth-required=false deja la API abierta
 * (frontend web actual); en true todo exige Bearer salvo /api/health, el login y Swagger.
 * Autorización: con token, cualquiera consulta; crear, editar o borrar categorías y productos (y sus
 * fotos) exige el rol ADMINISTRADOR (RF-01: el administrador configura los catálogos). Sin rol → 403.
 */
@Configuration
public class SecurityConfig {

    @Bean
    SecretKey jwtSecretKey(@Value("${stockflow.security.jwt-secret}") String secreto) {
        byte[] bytes = secreto.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException("STOCKFLOW_JWT_SECRET debe tener al menos 32 bytes (HS256)");
        }
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    JwtEncoder jwtEncoder(SecretKey clave) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(clave));
    }

    @Bean
    JwtDecoder jwtDecoder(SecretKey clave) {
        return NimbusJwtDecoder.withSecretKey(clave).macAlgorithm(MacAlgorithm.HS256).build();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /** 401 con el mismo formato ApiErrorResponse que el resto de la API (ADR-006). */
    @Bean
    AuthenticationEntryPoint noAutenticado(ObjectMapper json) {
        return (request, response, ex) -> {
            response.setStatus(HttpStatus.UNAUTHORIZED.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            String mensaje = request.getHeader("Authorization") == null
                    ? "Falta el token: inicia sesión y envía Authorization: Bearer <token>"
                    : "Token inválido o vencido: vuelve a iniciar sesión";
            json.writeValue(response.getOutputStream(), ApiErrorResponse.of(401,
                    HttpStatus.UNAUTHORIZED.getReasonPhrase(), mensaje, request.getRequestURI(), null));
        };
    }

    /** 403: autenticado, pero su rol no permite la operación. Mismo formato ApiErrorResponse. */
    @Bean
    AccessDeniedHandler sinPermiso(ObjectMapper json) {
        return (request, response, ex) -> {
            response.setStatus(HttpStatus.FORBIDDEN.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            json.writeValue(response.getOutputStream(), ApiErrorResponse.of(403,
                    HttpStatus.FORBIDDEN.getReasonPhrase(),
                    "Tu rol no permite esta operación: solo ADMINISTRADOR modifica categorías y productos",
                    request.getRequestURI(), null));
        };
    }

    /** El claim "roles" del token (["ADMINISTRADOR"]) se convierte en autoridades ROLE_ADMINISTRADOR. */
    @Bean
    JwtAuthenticationConverter rolesDelToken() {
        var roles = new JwtGrantedAuthoritiesConverter();
        roles.setAuthoritiesClaimName("roles");
        roles.setAuthorityPrefix("ROLE_");
        var conversor = new JwtAuthenticationConverter();
        conversor.setJwtGrantedAuthoritiesConverter(roles);
        return conversor;
    }

    @Bean
    SecurityFilterChain apiSecurity(HttpSecurity http, AuthenticationEntryPoint noAutenticado,
                                    AccessDeniedHandler sinPermiso, JwtAuthenticationConverter rolesDelToken,
                                    @Value("${stockflow.security.auth-required}") boolean requerido) throws Exception {
        http.csrf(csrf -> csrf.disable())   // API sin cookies: el token viaja en una cabecera, no hay CSRF
                .cors(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> {
                    auth.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll();
                    auth.requestMatchers("/api/health", "/api/auth/login",
                            "/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll();
                    if (requerido) {
                        for (HttpMethod metodo : new HttpMethod[]{HttpMethod.POST, HttpMethod.PUT, HttpMethod.DELETE}) {
                            auth.requestMatchers(metodo, "/api/categorias/**", "/api/productos/**").hasRole("ADMINISTRADOR");
                        }
                        auth.anyRequest().authenticated();
                    } else {
                        auth.anyRequest().permitAll();
                    }
                })
                .exceptionHandling(e -> e.authenticationEntryPoint(noAutenticado).accessDeniedHandler(sinPermiso))
                .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(rolesDelToken))
                        .authenticationEntryPoint(noAutenticado).accessDeniedHandler(sinPermiso));
        return http.build();
    }
}
