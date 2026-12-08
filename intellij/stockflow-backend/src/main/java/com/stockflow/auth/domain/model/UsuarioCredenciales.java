package com.stockflow.auth.domain.model;

import java.util.List;

/** Lo mínimo para autenticar: nunca sale del backend (contiene el hash). */
public record UsuarioCredenciales(String username, String passwordHash, boolean activo, List<String> roles) {
}
