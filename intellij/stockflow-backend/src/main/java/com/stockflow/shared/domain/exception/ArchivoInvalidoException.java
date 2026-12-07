package com.stockflow.shared.domain.exception;

/** HTTP 400: el archivo subido está vacío, es muy grande o no tiene un formato permitido. */
public class ArchivoInvalidoException extends RuntimeException {
    public ArchivoInvalidoException(String message) {
        super(message);
    }
}
