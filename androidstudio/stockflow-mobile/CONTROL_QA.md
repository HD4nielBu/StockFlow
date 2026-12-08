# Control de calidad · StockFlow móvil

## Niveles de prueba

| Nivel | Qué cubre | Herramienta | Dónde |
|---|---|---|---|
| Unitario | Reglas puras: relación 1:N, validaciones, reducer, conflicto offline | Vitest, sin red ni Android | `tests/*.test.ts` (`npm test`) |
| Unitario backend | Casos de uso, contrato HTTP, seguridad | JUnit + MockMvc | `intellij/stockflow-backend` (`mvn test`) |
| Integración | Spring Boot + PostgreSQL reales (Flyway, FK, triggers) | Testcontainers | `PersistenciaPostgresTest` |
| End-to-end manual | UI → REST → PostgreSQL, con capturas | Emulador Android + Expo Go | `docs/guia-XX.md` y `docs/evidencias/` |
| Seguridad | Sin token o con token falso/vencido → 401 | curl / PowerShell + app | Guía 11 |

Las pruebas unitarias **no** importan `react-native` ni `expo-*`: Vitest corre en Node y no sabe cargar esos módulos
(ver N10 de la Guía 14). Lo que depende de Android se prueba en el emulador.

## Secuencia mínima reproducible

1. `npx tsc --noEmit`: sin errores de tipos.
2. `npm test` (`vitest run`): todas aprobadas; anotar el conteo.
3. `npx expo-doctor`: anotar las advertencias; corregir con `npx expo install --fix` solo dentro del mismo SDK.
4. `docker compose up -d` en la raíz (PostgreSQL 16).
5. Backend: `mvn test` y luego `mvn spring-boot:run`. Para el área remota del móvil:
   `$env:STOCKFLOW_AUTH_REQUIRED="true"`.
6. Emulador `StockFlow_API35` y `npx expo start --clear`; abrir en Expo Go.
7. Diagnóstico: `GET /health` → 200.
8. Login con un usuario de laboratorio; sin sesión, `/remoto` debe redirigir a Login.
9. Crear una categoría remota y un producto asociado a ella; un código repetido → 409; una categoría inexistente → 404.
10. Borrar una categoría con productos → 409 en la app y en la API.
11. Apagar el backend: la app muestra «No se pudo conectar…», no «no existe».
12. Token alterado o vencido → 401 y la app vuelve a Login.
13. SQLite: descargar, modo avión, editar → pendiente; sincronizar sin red (sigue en cola) y con red (PUT).
14. Cámara: el permiso se pide solo al pulsar «Tomar fotografía»; denegado → mensaje, y la app sigue funcionando.
15. Dejar la base como al inicio (4 categorías, 5 productos, sin fotos) y el backend sin `STOCKFLOW_AUTH_REQUIRED`.

## Formato de evidencia

Cada prueba: **identificador**, precondiciones, procedimiento, resultado esperado, resultado obtenido, captura o
salida de consola y, si falló, **causa y corrección**. Nunca subir tokens, contraseñas reales ni datos personales.
Las credenciales `StockFlow2026!` son solo de laboratorio.
