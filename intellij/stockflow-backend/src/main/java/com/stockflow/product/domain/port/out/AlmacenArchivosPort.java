package com.stockflow.product.domain.port.out;

import java.util.Optional;

/** Dónde viven los bytes. En laboratorio, una carpeta local; en producción sería un almacén de objetos. */
public interface AlmacenArchivosPort {
    void guardar(String nombre, byte[] bytes);

    Optional<byte[]> leer(String nombre);

    void borrar(String nombre);
}
