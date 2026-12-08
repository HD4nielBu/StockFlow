package com.stockflow.product.infrastructure.adapter.out.storage;

import com.stockflow.product.domain.port.out.AlmacenArchivosPort;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;

/** shortcut: carpeta local, sin antivirus ni retención; para producción, un almacén de objetos (S3, Blob…). */
@Component
public class AlmacenArchivosLocalAdapter implements AlmacenArchivosPort {

    private final Path carpeta;

    public AlmacenArchivosLocalAdapter(@Value("${stockflow.files.dir}") String carpeta) {
        this.carpeta = Path.of(carpeta).toAbsolutePath().normalize();
    }

    /** Solo nombres generados por el servidor: nada de rutas que salgan de la carpeta. */
    private Path ruta(String nombre) {
        if (!nombre.matches("[0-9a-f-]{36}\\.(jpg|png)")) {
            throw new IllegalArgumentException("Nombre de archivo no permitido: " + nombre);
        }
        return carpeta.resolve(nombre);
    }

    @Override
    public void guardar(String nombre, byte[] bytes) {
        try {
            Files.createDirectories(carpeta);
            Files.write(ruta(nombre), bytes);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @Override
    public Optional<byte[]> leer(String nombre) {
        try {
            Path archivo = ruta(nombre);
            return Files.exists(archivo) ? Optional.of(Files.readAllBytes(archivo)) : Optional.empty();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @Override
    public void borrar(String nombre) {
        try {
            Files.deleteIfExists(ruta(nombre));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
