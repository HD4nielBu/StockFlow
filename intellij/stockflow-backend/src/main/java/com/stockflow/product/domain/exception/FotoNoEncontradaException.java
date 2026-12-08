package com.stockflow.product.domain.exception;

import com.stockflow.shared.domain.exception.RecursoNoEncontradoException;

public class FotoNoEncontradaException extends RecursoNoEncontradoException {
    public FotoNoEncontradaException(Long productoId) {
        super("El producto con id " + productoId + " no tiene foto");
    }
}
