# Guía 08 · HTTP, API REST y conexión real con Spring Boot desde Android

Adaptación de la Guía 08 de ParkFlow360 a StockFlow: la primera llamada HTTP **real** desde el emulador al backend.
Solo es diagnóstico (`GET /api/health`); categorías y productos siguen en memoria hasta la Guía 09. Se usa el backend
propio (`intellij/stockflow-backend`) y su PostgreSQL (`docker-compose.yml` de la raíz), no el de referencia.

## Cómo levantarlo

```powershell
# Raíz del repositorio: PostgreSQL 16 (reutiliza el volumen stockflow-data)
docker compose up -d
# intellij/stockflow-backend: Java 21; Flyway crea el esquema al arrancar
mvn spring-boot:run
# androidstudio/stockflow-mobile: copiar .env.example como .env y luego
npx expo start --clear
```

`EXPO_PUBLIC_API_URL=http://10.0.2.2:8080/api`. Dentro del emulador, `localhost` es el propio Android; `10.0.2.2`
es la PC. En un teléfono físico se usa la IP de la PC en la red. `EXPO_PUBLIC_` se incrusta en la app: solo URLs,
nunca claves. `.env` no se versiona (lo ignora el `.gitignore` de la raíz); `.env.example` sí. Expo lee `.env` al
compilar: después de cambiarlo hay que reiniciar Metro.

## Ficha de adaptación (capítulo 7)

| Elemento | ParkFlow360 | StockFlow |
|---|---|---|
| Backend | `BACKEND_REFERENCIA_SPRING_BOOT` (`parkflow-backend-aula`) | `intellij/stockflow-backend` |
| Respuesta de `/api/health` | `status: UP` | `status: OK`, `application: stockflow-backend`, `stage`, `project`, `timestamp` |
| Formato de error | `{ message }` | `ApiErrorResponse { status, error, message, path, fieldErrors }`; el cliente lee `message` sin cambios en el backend |
| Base de datos | `docker compose up -d db` | `docker compose up -d` (servicio `postgres`, contenedor `stockflow-postgres`) |
| Autenticación | `PARKFLOW_AUTH_REQUIRED=false` hasta la Guía 11 | El backend de StockFlow aún no tiene seguridad |

## Archivos

| Operación | Archivo | Responsabilidad |
|---|---|---|
| CREAR | `.env` (no versionado) y `.env.example` | URL base de la API |
| CREAR | `src/infra/http/apiClient.ts` | `apiRequest<T>`: URL base, `Accept: application/json`, 10 s de espera con `AbortController`, `clearTimeout` en `finally` y tres errores distintos (sin conexión o tiempo agotado / `ApiError` con el HTTP y el `message` del backend / respuesta que no es JSON) |
| CREAR | `src/app/diagnostico.tsx` | Muestra la URL efectiva y el resultado de `GET /health` |
| MODIFICAR | `src/app/_layout.tsx`, `src/app/index.tsx` | Título de la ruta y enlace «Diagnóstico API» |

Diferencia con la guía: `diagnostico.tsx` **verifica la forma** de la respuesta. Al probar N10 se vio que si la URL
apunta a otro servidor que responde JSON (por ejemplo Metro en el puerto 8081), el código de ParkFlow360 muestra
`HTTP 200 - undefined - undefined`. Ahora avisa «Respondió un servidor que no es la API de StockFlow».

## Pruebas de aceptación (capítulo 5)

Ejecutadas el 2026-12-06 con PostgreSQL en Docker, el backend con `mvn spring-boot:run` y el emulador Android 15
(API 35) con Expo Go. Evidencias en `evidencias/guia-08/`.

| ID | Acción | Resultado esperado | Resultado |
|---|---|---|---|
| P01 | `.env` con `http://10.0.2.2:8080/api` y abrir Diagnóstico | Muestra esa URL efectiva | ✅ `g8_p01_url_efectiva` |
| P02 | `Invoke-RestMethod http://localhost:8080/api/health` | Responde el estado | ✅ `status: OK`, `stockflow-backend`, etapa `HEXAGONAL_RELACION_1N` (`g8_p02_health_powershell.txt`) |
| P03 | Emulador → Diagnóstico → «Probar GET /health» | HTTP 200 desde Android | ✅ `HTTP 200 - OK - stockflow-backend` (`g8_p03_health_ok`) |
| P04 | Apagar el backend y probar | Mensaje de conexión, no pantalla blanca | ✅ «No se pudo conectar…»; la app sigue navegando (`g8_p04_backend_apagado`) |
| P05 | URL mal escrita (puerto 8089) y luego corregida | Falla y después vuelve a funcionar | ✅ «No se pudo conectar…» → HTTP 200 (`g8_p05_*`) |
| P06 | Examinar `apiRequest<T>` | `clearTimeout` también con error | ✅ está en `finally` |
| P07 | 404 frente a conexión rechazada | 404 = el servidor respondió | ✅ URL `/api/no-existe` → «HTTP 404: No static resource api/no-existe/health.», el JSON de error del backend (`g8_p07_*`); en P04 no hubo respuesta |
| N08 | `localhost` desde el emulador | Usar `10.0.2.2` | ✅ con `10.0.2.2` funciona; `localhost` sería el propio Android |
| N09 | Conexión rechazada | Verificar el puerto 8080 desde la PC | ✅ con el backend apagado, `curl` en la PC también es rechazado (P04) |
| N10 | La API devuelve HTML | Falla el JSON con mensaje claro | ✅ servidor HTML de prueba en el puerto 8099 → «El servidor no envió JSON válido (HTTP 404). Revisa la URL.» (`g8_n10_html_no_json`) |
| N11 | Funciona en Swagger pero no en el móvil | Comparar la URL efectiva | ✅ P05: el backend respondía en la PC y el móvil fallaba por la URL; la pantalla muestra la URL efectiva para compararla |

Prueba extra: URL apuntando a Metro (otro servidor con JSON) → «Respondió un servidor que no es la API de StockFlow»
(`g8_extra_json_ajeno`).

`npx tsc --noEmit` termina sin errores. Inicio, categorías y productos locales siguen funcionando.
