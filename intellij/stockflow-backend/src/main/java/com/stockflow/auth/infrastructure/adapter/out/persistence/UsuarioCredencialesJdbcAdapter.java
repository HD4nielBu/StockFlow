package com.stockflow.auth.infrastructure.adapter.out.persistence;

import com.stockflow.auth.domain.model.UsuarioCredenciales;
import com.stockflow.auth.domain.port.out.UsuarioCredencialesPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.Optional;

/** Lee usuario + roles con SQL directo: solo lectura, no justifica entidades JPA nuevas. */
@Component
public class UsuarioCredencialesJdbcAdapter implements UsuarioCredencialesPort {

    private final JdbcTemplate jdbc;

    public UsuarioCredencialesJdbcAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<UsuarioCredenciales> buscarPorUsername(String username) {
        var usuarios = jdbc.query(
                "SELECT usuario_id, username, password_hash, activo FROM stockflow.usuario WHERE username = ?",
                (rs, i) -> new Object[]{rs.getLong("usuario_id"), rs.getString("username"),
                        rs.getString("password_hash"), rs.getBoolean("activo")},
                username);
        if (usuarios.isEmpty()) {
            return Optional.empty();
        }
        Object[] u = usuarios.get(0);
        var roles = jdbc.queryForList(
                "SELECT r.codigo FROM stockflow.usuario_rol ur JOIN stockflow.rol r ON r.rol_id = ur.rol_id "
                        + "WHERE ur.usuario_id = ? AND r.activo ORDER BY r.codigo",
                String.class, u[0]);
        return Optional.of(new UsuarioCredenciales((String) u[1], (String) u[2], (boolean) u[3], roles));
    }
}
