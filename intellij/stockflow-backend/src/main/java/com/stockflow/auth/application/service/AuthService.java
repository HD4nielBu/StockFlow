package com.stockflow.auth.application.service;

import com.stockflow.auth.domain.exception.CredencialesInvalidasException;
import com.stockflow.auth.domain.port.out.UsuarioCredencialesPort;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

/** RF-01: autentica contra la tabla usuario (BCrypt) y emite un JWT con los roles. */
@Service
public class AuthService {

    public record TokenEmitido(String accessToken, long expiresIn, String username, List<String> roles) {
    }

    private final UsuarioCredencialesPort usuarios;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final Duration vigencia;

    public AuthService(UsuarioCredencialesPort usuarios, PasswordEncoder passwordEncoder, JwtEncoder jwtEncoder,
                       @Value("${stockflow.security.jwt-expiration-minutes}") long minutos) {
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.vigencia = Duration.ofMinutes(minutos);
    }

    public TokenEmitido login(String username, String password) {
        var usuario = usuarios.buscarPorUsername(username == null ? "" : username.trim())
                .filter(u -> u.activo() && password != null && passwordEncoder.matches(password, u.passwordHash()))
                .orElseThrow(CredencialesInvalidasException::new);
        Instant ahora = Instant.now();
        var claims = JwtClaimsSet.builder()
                .issuer("stockflow-backend")
                .subject(usuario.username())
                .issuedAt(ahora)
                .expiresAt(ahora.plus(vigencia))
                .claim("roles", usuario.roles())
                .build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new TokenEmitido(token, vigencia.toSeconds(), usuario.username(), usuario.roles());
    }
}
