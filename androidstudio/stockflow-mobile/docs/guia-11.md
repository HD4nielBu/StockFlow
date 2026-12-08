# Guía 11 · Login, JWT y token seguro en Android

Adaptación de la Guía 11 de ParkFlow360 a StockFlow: el área «Datos REST persistidos» (`/remoto`) exige iniciar
sesión. La app envía usuario y contraseña **solo** a `POST /api/auth/login`, guarda el JWT en **SecureStore**
(Android Keystore) y lo envía como `Authorization: Bearer` en cada petición. El backend responde **401** sin token o
con un token inválido o vencido.

Decisión del equipo (**opción A**): el backend de StockFlow no tenía seguridad. En lugar del usuario único de la
referencia (`profesor` / `Clave123!` en variables de entorno), el login es **real contra la tabla `usuario`**: BCrypt
y un JWT con los roles. Así se avanza el requisito RF-01.

## Cómo levantarlo

```powershell
docker compose up -d                                        # raíz del repositorio
$env:STOCKFLOW_AUTH_REQUIRED="true"; mvn spring-boot:run    # intellij/stockflow-backend
npx expo start --clear                                      # androidstudio/stockflow-mobile
```

Usuarios de **laboratorio** (migración `V4`): `admin`, `almacen1`, `solicita1`, `supervisor`. Todos con la contraseña
`StockFlow2026!`. Sin `STOCKFLOW_AUTH_REQUIRED=true` la API sigue abierta, porque el frontend web aún no envía token;
la app exige el login de todos modos.

## Ficha de adaptación (capítulo 7)

| Elemento | ParkFlow360 (referencia) | StockFlow |
|---|---|---|
| Interruptor | `PARKFLOW_AUTH_REQUIRED` | `STOCKFLOW_AUTH_REQUIRED` (por defecto `false`) |
| Login | `POST /api/auth/login {username, password}` | Igual |
| Respuesta | `{accessToken, expiresIn}` | `{accessToken, tokenType: "Bearer", expiresIn, username, roles}` |
| Usuarios | Uno, en variables de entorno | Tabla `usuario`, contraseña con BCrypt, roles de `usuario_rol` |
| JWT | HS256, 30 min, `scope` | HS256, 30 min (`STOCKFLOW_JWT_EXPIRATION_MINUTES`), `sub` y `roles` |
| Clave del JWT | `PARKFLOW_JWT_SECRET` | `STOCKFLOW_JWT_SECRET` (≥ 32 bytes; solo en el backend) |
| Error 401 | Texto de Spring | `ApiErrorResponse` (ADR-006): «Falta el token…» o «Token inválido o vencido…» |
| Ruta de prueba | `GET /api/clientes` | `GET /api/categorias` |
| Clave en SecureStore | `parkflow_access_token` | `stockflow_access_token` |

## Archivos

Backend (`intellij/stockflow-backend`):

| Operación | Archivo | Responsabilidad |
|---|---|---|
| MODIFICAR | `pom.xml` | `spring-boot-starter-security` y `spring-boot-starter-oauth2-resource-server` |
| CREAR | `shared/security/SecurityConfig.java` | JWT HS256 (encoder/decoder), BCrypt, STATELESS, rutas públicas, 401 con `ApiErrorResponse` |
| CREAR | `auth/…` (hexagonal) | `AuthController`, `AuthService`, puerto `UsuarioCredencialesPort` y adaptador JDBC que lee `usuario` + roles |
| CREAR | `db/migration/V4__credenciales_laboratorio.sql` | Hashes BCrypt reales en lugar de los de ejemplo de la V2 (que no se edita, ADR-002) |
| MODIFICAR | `GlobalExceptionHandler`, `CorsConfig`, `application.yml` | 401 de credenciales; cabecera `Authorization` en CORS; variables `stockflow.security.*` |
| CREAR / MODIFICAR | Pruebas | `AuthServiceTest`, `SecurityConfigTest`; los `@WebMvcTest` existentes importan `SecurityConfig` |

Móvil:

| Operación | Archivo | Responsabilidad |
|---|---|---|
| INSTALAR | `npx expo install expo-secure-store` | Viene incluido en Expo Go: no hace falta un *development build* |
| CREAR | `src/security/tokenStorage.ts` | `leer / guardar / borrar` del token. La contraseña nunca se guarda |
| CREAR | `src/state/AuthContext.tsx` | `AuthProvider` y `useAuth()`: `token`, `sesion` (usuario y roles, para mostrarlos), `login`, `logout` |
| CREAR | `src/app/login.tsx` | Usuario, contraseña (`secureTextEntry`), errores del servidor; al entrar, `router.replace('/remoto')` |
| CREAR | `src/app/remoto/_layout.tsx` | **Guarda**: indicador de carga mientras lee SecureStore, `<Redirect href="/login">` sin token, y la pila del área remota |
| MODIFICAR | `src/infra/http/apiClient.ts` | Añade `Authorization: Bearer`; rechaza rutas sin `/`; un **401 con token** borra el token y avisa al `AuthProvider` |
| MODIFICAR | `src/app/_layout.tsx` | `AuthProvider`; las pantallas `remoto/*` pasan a su propio layout |
| MODIFICAR | `src/app/remoto/index.tsx` | «Sesión: usuario (ROL)» y «Cerrar sesión» |
| CREAR | `src/theme/encabezado.ts` | Estilo del encabezado compartido por las dos pilas |

Diferencias con el código de la guía:

- **Sesión vencida.** La guía dice que «se debe volver a autenticar», pero su cliente solo muestra el 401. Aquí, un
  401 que llega con token borra el token y la guarda lleva al login con el aviso «Tu sesión venció o el token no es
  válido». Un 401 sin token (por ejemplo, una contraseña incorrecta) no cierra nada.
- El usuario y el rol se leen del *payload* del JWT **solo para mostrarlos**. La firma la valida el backend.
- Si SecureStore falla al leer (N12), la app trata la sesión como inexistente y pide login. No se rompe.

## Pruebas de aceptación (capítulo 5)

Ejecutadas el 2026-12-06 con PostgreSQL en Docker, el backend con `STOCKFLOW_AUTH_REQUIRED=true` y el emulador
Android 15 con Expo Go. Evidencias en `evidencias/guia-11/`.

| ID | Acción | Resultado esperado | Resultado |
|---|---|---|---|
| — | `/api/health` en la PC y Diagnóstico en el emulador | Ambos responden | ✅ HTTP 200 en los dos, también con la seguridad activada (`g11_p06_*`, `g11_regresion_diagnostico_publico`) |
| P01 | Entrar a `/remoto` sin sesión | Redirige al login | ✅ `g11_p01_redirige_login` |
| P02 | `admin` con contraseña incorrecta | Error de credenciales, sin token | ✅ «HTTP 401: Usuario o contraseña incorrectos»; la app no avanza (`g11_p02_*`) |
| P03 | `admin` / `StockFlow2026!` | Se abre el área protegida | ✅ «Sesión: admin (ADMINISTRADOR)» (`g11_p03_*`) |
| P04 | Abrir categorías y productos remotos | El GET lleva Bearer y carga | ✅ cargan las 4 categorías y los 5 productos con la API protegida, que sin token responde 401 (`g11_p04_*`) |
| P05 | Cerrar sesión | Se borra el token y vuelve al login | ✅ `g11_p05_cerrar_sesion`; después, `/remoto/categorias/1` por deep link también lleva al login |
| P06 | `GET /api/categorias` sin `Authorization` | HTTP 401 | ✅ 401 «Falta el token…»; `/api/health` sigue en 200 (`g11_p06_api_powershell_curl.txt`) |
| P07 | JWT inválido y JWT vencido | La API lo rechaza y hay que volver a entrar | ✅ **Inválido**: backend reiniciado con otra `STOCKFLOW_JWT_SECRET` → la app vuelve al login con el aviso. **Vencido**: tokens de 1 minuto; a los 2 min 20 s (Spring tolera 60 s de desfase de reloj), «↻ Recargar» → login (`g11_p07_*`). Por API, un token alterado da 401 «Token inválido o vencido» |
| P08 | ¿`EXPO_PUBLIC_API_URL` admite secretos? | No | ✅ No. Todo `EXPO_PUBLIC_*` se incrusta en el JavaScript de la app y cualquiera puede leerlo. Por eso la clave del JWT (`STOCKFLOW_JWT_SECRET`) vive solo en el backend; la app solo conoce la URL |
| N09 | `expo-secure-store` no encontrado | Instalarlo con Expo | Documentado, no simulado: error de Metro «Unable to resolve module expo-secure-store» → `npx expo install expo-secure-store` (elige la versión compatible con SDK 58, `~58.0.3`) |
| N10 | Siempre 401 tras el login | Revisar el envío del Bearer y la clave | ✅ Con un token válido la API da 200 (P04). Si da 401 tras el login: o `apiClient` no envía la cabecera, o el backend se reinició con otra clave (eso es justo P07, y la app vuelve al login en vez de quedar atascada) |
| N11 | El área remota entra sin login | La guarda lo impide | ✅ P01 y deep link directo a `/remoto/categorias/1` sin sesión → login (`g11_n11_*`) |
| N12 | El token se pierde con un error nativo | Volver a pedir login | Revisado en el código, no simulado: `tokenStorage.leer()` con error → `token = null` → login; el `apiClient` envía la petición sin token en vez de fallar |

Prueba extra: tras cerrar Expo Go por completo y volver a abrir `/remoto`, la sesión sigue
(`g11_extra_sesion_persiste_tras_reinicio`). Con `almacen1` se ve «Sesión: almacen1 (ENCARGADO_ALMACEN)»
(`g11_extra_login_almacen1_rol`).

Pruebas propias, con la API protegida (`g11_pruebas_propias_api.txt`):

| Tipo | Prueba | Resultado |
|---|---|---|
| Positiva | Crear una categoría con token (`supervisor`) | ✅ 201 |
| Positiva | Eliminarla con token | ✅ 204 |
| Positiva | Los 4 usuarios sembrados inician sesión y reciben su rol | ✅ ADMINISTRADOR, ENCARGADO_ALMACEN, SOLICITANTE, SUPERVISOR |
| Negativa | Crear una categoría **sin** token | ✅ 401 y no se crea |
| Negativa (FK) | Producto con `categoriaId 999999`, con token | ✅ 404 «No existe la categoría con id: 999999»: estar autenticado no salta la FK |
| Negativa | Usuario inexistente / contraseña vacía | ✅ 401 con el mismo mensaje que una clave mala / 400 con `fieldErrors.password` |

Backend: `mvn test` → 75 pruebas, 0 fallos (incluye `AuthServiceTest` y `SecurityConfigTest`). Flyway aplicó la V4
(`g11_flyway.txt`). Móvil: `npx tsc --noEmit` sin errores.

Cierre: la base quedó como al inicio (4 categorías, 5 productos). El backend volvió a arrancarse **sin**
`STOCKFLOW_AUTH_REQUIRED`: la API está abierta para la web, y el preflight CORS ya acepta la cabecera `Authorization`
(`g11_regresion_backend_abierto.txt`).

## Dónde vive cada dato

| Dato | Dónde se guarda | Notas |
|---|---|---|
| Contraseña | En ningún sitio del teléfono | Viaja una vez a `/auth/login`. En PostgreSQL solo el hash BCrypt |
| JWT | SecureStore (`stockflow_access_token`), cifrado con Android Keystore | Sobrevive al cierre de la app; se borra al cerrar sesión o con un 401 |
| Clave de firma del JWT | Variable `STOCKFLOW_JWT_SECRET` del backend | Nunca en la app ni en `EXPO_PUBLIC_*` |
| Usuario y roles | Tablas `usuario`, `rol`, `usuario_rol`; copia dentro del JWT | La app los lee solo para mostrarlos |

No implementado (como advierte la guía): HTTPS, refresh token, autorización por rol en cada endpoint (un
SOLICITANTE autenticado aún puede todo), bloqueo por intentos fallidos y login en el frontend web. Las credenciales
`StockFlow2026!` son solo de aula.
