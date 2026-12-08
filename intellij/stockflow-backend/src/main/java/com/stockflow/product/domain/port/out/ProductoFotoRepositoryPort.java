package com.stockflow.product.domain.port.out;

import java.util.Optional;

/** Columna producto.foto_archivo (fuera del agregado Producto: el CRUD no la toca). */
public interface ProductoFotoRepositoryPort {
    Optional<String> archivoDe(Long productoId);

    void asignar(Long productoId, String archivo);
}
