package com.stockflow.product.application.service;

import com.stockflow.product.domain.exception.FotoNoEncontradaException;
import com.stockflow.product.domain.exception.ProductoNoEncontradoException;
import com.stockflow.product.domain.model.Producto;
import com.stockflow.product.domain.model.UnidadMedida;
import com.stockflow.product.domain.port.in.ConsultarProductoUseCase;
import com.stockflow.product.domain.port.out.AlmacenArchivosPort;
import com.stockflow.product.domain.port.out.ProductoFotoRepositoryPort;
import com.stockflow.shared.domain.exception.ArchivoInvalidoException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ProductoFotoServiceTest {

    private static final byte[] JPEG = {(byte) 0xff, (byte) 0xd8, (byte) 0xff, (byte) 0xe0, 1, 2, 3};
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0d, 0x0a, 0x1a, 0x0a, 9};

    private final Map<String, byte[]> disco = new HashMap<>();
    private final Map<Long, String> columna = new HashMap<>();

    private final ConsultarProductoUseCase consultar = new ConsultarProductoUseCase() {
        public Optional<Producto> buscarPorId(Long id) {
            return id == 1L ? Optional.of(new Producto(1L, 1L, "PRD-OFI-001", "Resma", null,
                    UnidadMedida.PAQUETE, 0, BigDecimal.ONE, true)) : Optional.empty();
        }
        public List<Producto> listarTodos() { return List.of(); }
        public List<Producto> listarPorCategoria(Long categoriaId) { return List.of(); }
    };

    private final ProductoFotoService servicio = new ProductoFotoService(consultar,
            new ProductoFotoRepositoryPort() {
                public Optional<String> archivoDe(Long id) { return Optional.ofNullable(columna.get(id)); }
                public void asignar(Long id, String archivo) { columna.put(id, archivo); }
            },
            new AlmacenArchivosPort() {
                public void guardar(String nombre, byte[] bytes) { disco.put(nombre, bytes); }
                public Optional<byte[]> leer(String nombre) { return Optional.ofNullable(disco.get(nombre)); }
                public void borrar(String nombre) { disco.remove(nombre); }
            });

    @Test
    void guardaJpegConNombreUuidYLaDevuelve() {
        var guardada = servicio.guardar(1L, JPEG);

        assertTrue(guardada.filename().matches("[0-9a-f-]{36}[.]jpg"));
        assertEquals(JPEG.length, guardada.size());
        assertEquals(guardada.filename(), columna.get(1L));
        var foto = servicio.obtener(1L);
        assertArrayEquals(JPEG, foto.bytes());
        assertEquals("image/jpeg", foto.mediaType());
    }

    @Test
    void reemplazarBorraLaFotoAnteriorDelDisco() {
        String primera = servicio.guardar(1L, JPEG).filename();
        String segunda = servicio.guardar(1L, PNG).filename();

        assertTrue(segunda.endsWith(".png"));
        assertFalse(disco.containsKey(primera));
        assertEquals(1, disco.size());
        assertEquals("image/png", servicio.obtener(1L).mediaType());
    }

    @Test
    void productoInexistenteDa404YNoEscribeNada() {
        assertThrows(ProductoNoEncontradoException.class, () -> servicio.guardar(999L, JPEG));
        assertTrue(disco.isEmpty());
    }

    @Test
    void vacioGrandeOFormatoNoVerificableDan400() {
        assertThrows(ArchivoInvalidoException.class, () -> servicio.guardar(1L, new byte[0]));
        byte[] grande = new byte[(int) ProductoFotoService.MAXIMO_BYTES + 1];
        System.arraycopy(JPEG, 0, grande, 0, JPEG.length);
        assertThrows(ArchivoInvalidoException.class, () -> servicio.guardar(1L, grande));
        // GIF, o un texto renombrado a .jpg: el nombre no importa, mandan los bytes
        assertThrows(ArchivoInvalidoException.class, () -> servicio.guardar(1L, "GIF89a....".getBytes()));
        assertThrows(ArchivoInvalidoException.class, () -> servicio.guardar(1L, "hola".getBytes()));
        assertTrue(disco.isEmpty());
    }

    @Test
    void productoSinFotoDa404() {
        assertThrows(FotoNoEncontradaException.class, () -> servicio.obtener(1L));
    }
}
