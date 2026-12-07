package com.stockflow.auth.application.service;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.stockflow.auth.domain.exception.CredencialesInvalidasException;
import com.stockflow.auth.domain.model.UsuarioCredenciales;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class AuthServiceTest {

    private static final SecretKey CLAVE = new SecretKeySpec(
            "clave-de-prueba-con-al-menos-32-bytes!!".getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    private final BCryptPasswordEncoder bcrypt = new BCryptPasswordEncoder(4); // coste bajo: prueba rápida

    private final Map<String, UsuarioCredenciales> usuarios = Map.of(
            "admin", new UsuarioCredenciales("admin", bcrypt.encode("Secreta1!"), true, List.of("ADMINISTRADOR")),
            "baja", new UsuarioCredenciales("baja", bcrypt.encode("Secreta1!"), false, List.of("SOLICITANTE")));

    private final AuthService servicio = new AuthService(u -> Optional.ofNullable(usuarios.get(u)), bcrypt,
            new NimbusJwtEncoder(new ImmutableSecret<>(CLAVE)), 30);

    @Test
    void loginCorrectoEmiteJwtFirmadoConSujetoRolesYVigencia() {
        var emitido = servicio.login("  admin ", "Secreta1!");

        assertEquals("admin", emitido.username());
        assertEquals(1800, emitido.expiresIn());
        var jwt = NimbusJwtDecoder.withSecretKey(CLAVE).macAlgorithm(MacAlgorithm.HS256).build()
                .decode(emitido.accessToken()); // falla si la firma no es válida
        assertEquals("admin", jwt.getSubject());
        assertEquals(List.of("ADMINISTRADOR"), jwt.getClaimAsStringList("roles"));
        assertEquals(1800, jwt.getExpiresAt().getEpochSecond() - jwt.getIssuedAt().getEpochSecond());
    }

    @Test
    void contrasenaIncorrectaUsuarioInexistenteOInactivoDanElMismoError() {
        var a = assertThrows(CredencialesInvalidasException.class, () -> servicio.login("admin", "otra"));
        var b = assertThrows(CredencialesInvalidasException.class, () -> servicio.login("nadie", "Secreta1!"));
        var c = assertThrows(CredencialesInvalidasException.class, () -> servicio.login("baja", "Secreta1!"));
        assertThrows(CredencialesInvalidasException.class, () -> servicio.login(null, null));
        // El mensaje no revela si el usuario existe
        assertEquals(a.getMessage(), b.getMessage());
        assertEquals(a.getMessage(), c.getMessage());
    }
}
