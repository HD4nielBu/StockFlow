package com.stockflow.product.infrastructure.adapter.out.persistence;

import com.stockflow.product.domain.port.out.ProductoFotoRepositoryPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
public class ProductoFotoJdbcAdapter implements ProductoFotoRepositoryPort {

    private final JdbcTemplate jdbc;

    public ProductoFotoJdbcAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<String> archivoDe(Long productoId) {
        return jdbc.queryForList("SELECT foto_archivo FROM stockflow.producto WHERE producto_id = ?",
                String.class, productoId).stream().filter(a -> a != null).findFirst();
    }

    @Override
    public void asignar(Long productoId, String archivo) {
        jdbc.update("UPDATE stockflow.producto SET foto_archivo = ?, updated_at = now() WHERE producto_id = ?",
                archivo, productoId);
    }
}
