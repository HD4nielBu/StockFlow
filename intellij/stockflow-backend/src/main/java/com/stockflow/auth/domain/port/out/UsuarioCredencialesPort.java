package com.stockflow.auth.domain.port.out;

import com.stockflow.auth.domain.model.UsuarioCredenciales;

import java.util.Optional;

public interface UsuarioCredencialesPort {
    Optional<UsuarioCredenciales> buscarPorUsername(String username);
}
