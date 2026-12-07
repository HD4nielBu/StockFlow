-- Guía 11 (login con JWT): la V2 sembró password_hash de EJEMPLO, que ningún BCrypt acepta.
-- Esta migración los reemplaza por hashes BCrypt (coste 10) REALES de la contraseña de laboratorio:
--     StockFlow2026!
-- SOLO para desarrollo y la defensa del curso. En producción cada usuario define su contraseña
-- y estos valores se cambian. Regla ADR-002: la V2 no se edita; se corrige con una versión nueva.
SET search_path TO stockflow, public;

UPDATE usuario SET password_hash = '$2a$10$BiTIfe7cwPIF4b6hlcl5j.GudTYQkUOYqR8nQc1JIwmSsVVyUvn8a', updated_at = now() WHERE username = 'admin';
UPDATE usuario SET password_hash = '$2a$10$jFtTEmrM/1adI5DnLev2H.BwfOH4DNZlvbxTaayrsB6NQrP3LT/Xm', updated_at = now() WHERE username = 'almacen1';
UPDATE usuario SET password_hash = '$2a$10$63NvFQBfNZoZ.yhE70aLAeRrHoqa5HNe0a6crx/u.9K0g4Y6QFDV6', updated_at = now() WHERE username = 'solicita1';
UPDATE usuario SET password_hash = '$2a$10$QYP9zWSoqweVdOH/14F64.JaakcAWFjire/vb2oS21MkW1Vq/qhMG', updated_at = now() WHERE username = 'supervisor';
