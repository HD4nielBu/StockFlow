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
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

/**
 * JWT HS256 sin sesión (STATELESS). stockflow.security.auth-required=false deja la API abierta
 * (frontend web actual); en true todo exige Bearer salvo /api/health, el login y Swagger.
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

    @Bean
    SecurityFilterChain apiSecurity(HttpSecurity http, AuthenticationEntryPoint noAutenticado,
                                    @Value("${stockflow.security.auth-required}") boolean requerido) throws Exception {
        http.csrf(csrf -> csrf.disable())   // API sin cookies: el token viaja en una cabecera, no hay CSRF
                .cors(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> {
                    auth.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll();
                    auth.requestMatchers("/api/health", "/api/auth/login",
                            "/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll();
                    if (requerido) {
                        auth.anyRequest().authenticated();
                    } else {
                        auth.anyRequest().permitAll();
                    }
                })
                .exceptionHandling(e -> e.authenticationEntryPoint(noAutenticado))
                .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()).authenticationEntryPoint(noAutenticado));
        return http.build();
    }
}
