package com.stockflow.product.infrastructure.adapter.in.web;

import com.stockflow.product.application.service.ProductoFotoService;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

/** Guía 13: POST multipart (campo "foto") y GET de la foto de un producto. */
@RestController
@RequestMapping("/api/productos/{id}/foto")
public class ProductoFotoController {

    private final ProductoFotoService servicio;

    public ProductoFotoController(ProductoFotoService servicio) {
        this.servicio = servicio;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProductoFotoService.FotoGuardada subir(@PathVariable Long id, @RequestParam("foto") MultipartFile foto)
            throws IOException {
        return servicio.guardar(id, foto.getBytes());
    }

    @GetMapping
    public ResponseEntity<byte[]> ver(@PathVariable Long id) {
        var foto = servicio.obtener(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(foto.mediaType()))
                .cacheControl(CacheControl.noStore()) // tras reemplazarla, el cliente no debe ver la vieja
                .body(foto.bytes());
    }
}
