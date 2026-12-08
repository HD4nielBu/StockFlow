package com.stockflow.product.application.service;

import com.stockflow.product.domain.exception.FotoNoEncontradaException;
import com.stockflow.product.domain.exception.ProductoNoEncontradoException;
import com.stockflow.product.domain.port.in.ConsultarProductoUseCase;
import com.stockflow.product.domain.port.out.AlmacenArchivosPort;
import com.stockflow.product.domain.port.out.ProductoFotoRepositoryPort;
import com.stockflow.shared.domain.exception.ArchivoInvalidoException;
import org.springframework.stereotype.Service;

import java.util.UUID;

/** Guía 13: una foto por producto. El formato se verifica por los bytes iniciales, no por el nombre. */
@Service
public class ProductoFotoService {

    public static final long MAXIMO_BYTES = 4_000_000;

    public record FotoGuardada(String filename, long size, Long productoId) {
    }

    public record Foto(byte[] bytes, String mediaType) {
    }

    private final ConsultarProductoUseCase productos;
    private final ProductoFotoRepositoryPort fotos;
    private final AlmacenArchivosPort almacen;

    public ProductoFotoService(ConsultarProductoUseCase productos, ProductoFotoRepositoryPort fotos,
                               AlmacenArchivosPort almacen) {
        this.productos = productos;
        this.fotos = fotos;
        this.almacen = almacen;
    }

    public FotoGuardada guardar(Long productoId, byte[] bytes) {
        exigirProducto(productoId); // FK: sin producto no se escribe ningún archivo
        if (bytes == null || bytes.length == 0 || bytes.length > MAXIMO_BYTES) {
            throw new ArchivoInvalidoException("Imagen vacía o superior a 4 MB");
        }
        String extension = esJpeg(bytes) ? ".jpg" : esPng(bytes) ? ".png" : null;
        if (extension == null) {
            throw new ArchivoInvalidoException("Solo archivos JPEG o PNG verificables");
        }
        String nombre = UUID.randomUUID() + extension;
        var anterior = fotos.archivoDe(productoId);
        almacen.guardar(nombre, bytes);
        try {
            fotos.asignar(productoId, nombre);
        } catch (RuntimeException e) {
            almacen.borrar(nombre); // no dejar un archivo huérfano
            throw e;
        }
        anterior.ifPresent(almacen::borrar); // se reemplaza: la foto vieja ya no la referencia nadie
        return new FotoGuardada(nombre, bytes.length, productoId);
    }

    public Foto obtener(Long productoId) {
        exigirProducto(productoId);
        String nombre = fotos.archivoDe(productoId).orElseThrow(() -> new FotoNoEncontradaException(productoId));
        byte[] bytes = almacen.leer(nombre).orElseThrow(() -> new FotoNoEncontradaException(productoId));
        return new Foto(bytes, nombre.endsWith(".png") ? "image/png" : "image/jpeg");
    }

    private void exigirProducto(Long productoId) {
        productos.buscarPorId(productoId).orElseThrow(() -> new ProductoNoEncontradoException(productoId));
    }

    static boolean esJpeg(byte[] b) {
        return b.length > 2 && (b[0] & 0xff) == 0xff && (b[1] & 0xff) == 0xd8 && (b[2] & 0xff) == 0xff;
    }

    static boolean esPng(byte[] b) {
        return b.length > 7 && (b[0] & 0xff) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G';
    }
}
