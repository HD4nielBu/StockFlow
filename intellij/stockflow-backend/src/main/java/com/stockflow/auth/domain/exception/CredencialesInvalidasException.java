package com.stockflow.auth.domain.exception;

/** HTTP 401. Mismo mensaje si el usuario no existe, está inactivo o la contraseña falla: no revela cuál. */
public class CredencialesInvalidasException extends RuntimeException {
    public CredencialesInvalidasException() {
        super("Usuario o contraseña incorrectos");
    }
}
