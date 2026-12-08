# Guía 15 · Entrega final, perfiles EAS y APK de prueba

Adaptación de la Guía 15 de ParkFlow360 a StockFlow. Se dejan listos los perfiles de compilación (`eas.json`), el
identificador Android, un script de verificación previa y la ficha `ENTREGA_FINAL.md`. Se compila un **APK real** y
se prueba en el emulador **sin Metro**.

**Decisión del usuario (opción A):** compilar el APK localmente con Gradle en vez de EAS, porque EAS exige iniciar
sesión con una cuenta de Expo. `eas.json` queda listo para quien tenga cuenta.

## Archivos

| Operación | Archivo | Responsabilidad |
|---|---|---|
| CREAR | `eas.json` | `preview` → APK (distribución interna); `production` → AAB para Google Play |
| CREAR | `scripts/verificar_entrega.ps1` | `npm ls`, `tsc`, Vitest y `expo-doctor`; se detiene en el primer fallo |
| CREAR | `ENTREGA_FINAL.md` | Datos de entrega, tipos de compilación, URL de la API, índice de evidencias y cómo compilar en Windows |
| MODIFICAR | `app.json` | `name: StockFlow`, `android.package: com.stockflow.mobile`, plugin `expo-build-properties` con `usesCleartextTraffic` |
| INSTALAR | `npx expo install expo-build-properties` | Permitir `http` en el APK (el backend de laboratorio no tiene HTTPS) |
| REVISAR | `.env.example` | Ya existía (Guía 08): solo la URL pública, sin claves |

Generados y **fuera de Git**: `android/` (lo regenera `npx expo prebuild`) y `dist/stockflow-1.0.0-preview.apk`.

## Pruebas de aceptación (capítulo 5)

Ejecutadas el 2026-12-06. Evidencias en `evidencias/guia-15/`.

| ID | Acción | Resultado esperado | Resultado |
|---|---|---|---|
| P01 | Comparar `preview` y `production` en `eas.json` | `apk` y `app-bundle` | ✅ |
| P02 | `.env` con la URL | En el emulador funciona `10.0.2.2` | ✅ `EXPO_PUBLIC_API_URL=http://10.0.2.2:8080/api`; el APK la usa (P07–P08) |
| P03 | `scripts/verificar_entrega.ps1` | `npm ls`, TypeScript, Vitest y Expo Doctor | ✅ 25/25 pruebas, `expo-doctor` 20/20 (`g15_p03_*`) |
| P04 | `android.package` único | Dominio inverso | ✅ `com.stockflow.mobile`, `versionName 1.0.0`, `versionCode 1` |
| P05 | `eas build:configure` | Proyecto asociado a una cuenta | No aplica (opción A): sin cuenta de Expo. `eas.json` escrito a mano, con los perfiles de la guía |
| P06 | Compilar el APK | Se genera el APK | ✅ local: `gradlew assembleRelease` → **BUILD SUCCESSFUL in 10m 43s**, `app-release.apk` de 28 MB. Hicieron falta tres correcciones, ver N13 |
| P07 | Instalar el APK y abrirlo sin Metro | Abre, navega, funciona solo | ✅ `adb install` → Success; con Metro detenido (`:8081` sin respuesta) abre en la pantalla de inicio (`g15_p07_*`) |
| P08 | Padre con dos hijos y clave repetida | 1:N visible y operación rechazada | ✅ en el APK: login `admin`; «Material de oficina» → «Productos de esta categoría (2)» (`g15_p08_categoria_dos_productos`); nuevo producto `PRD-OFI-001` → «HTTP 409: RN-06: ya existe…» y la base sigue con 5 productos (`g15_p08_codigo_repetido_409`) |
| P09 | Explicar JWT y el 409 | SecureStore, API y regla del backend | ✅ ver «Defensa» |
| N10 | El APK usa `10.0.2.2` en un teléfono | No conecta | ✅ la URL va **incrustada** en el bundle (`g15_n10_url_incrustada.txt`): en un teléfono real `10.0.2.2` no es la PC. Hay que recompilar con la IP de la PC en la misma red o un backend HTTPS |
| N11 | EAS pide login | Iniciar sesión | ✅ `eas build --non-interactive` → «An Expo user account is required to proceed» (`g15_n11_*`) |
| N12 | `android.package` duplicado | Cambiarlo | Documentado: si dos alumnos instalan APKs con el mismo `package` en un dispositivo, el segundo **reemplaza** al primero (o falla por firma distinta) y Google Play lo rechaza. Cada uno usa el suyo |
| N13 | Fallan dependencias nativas | Diagnosticar | ✅ real, ver abajo |

### N13: tres intentos fallidos (causa y corrección)

| # | Síntoma | Causa | Corrección |
|---|---|---|---|
| 1 | `ninja: error: … Filename longer than 260 characters` (`react-native-safe-area-context`) tras 17 min | Límite de rutas de Windows: CMake anida la ruta completa de `node_modules` dentro de `android\app\.cxx\…` | Compilar desde una ruta corta |
| 2 | Con `subst S:` sobre el proyecto: «Couldn't find "package.json" up from path "S:\android"» | La búsqueda de Expo no mira la raíz de una unidad; y aun montando la carpeta padre, **Node resuelve la ruta real** (`C:\Users\…`), así que el error 1 volvió | `subst` no sirve |
| 3 | Copia en `C:\sf\mobile`: `ninja: error: mkdir(…/C_/sf/mobile/node_modules/…/codegen/jni/react/renderer/components)` | Aún ~255 caracteres: la carpeta intermedia de CMake es larga | `buildStagingDirectory = file("C:/sfb")` en `android/app/build.gradle` → **compiló** |

La copia en `C:\sf` fue solo un espacio de compilación: el código y la documentación viven en este repositorio. Los
pasos para el equipo están en `ENTREGA_FINAL.md`.

## Defensa (P09)

- **JWT:** el login (`POST /api/auth/login`) compara la contraseña con el hash BCrypt de la tabla `usuario` y firma un
  token HS256 de 30 min. El móvil lo guarda en **SecureStore** (Keystore de Android, no AsyncStorage) y
  `apiClient` lo envía como `Authorization: Bearer`. En el backend, `SecurityConfig` (oauth2-resource-server) valida
  firma y vencimiento; sin token o con uno alterado → 401, y el móvil borra el token y vuelve al login.
- **409:** el código repetido lo detecta `ProductoService` (regla RN-06, y la restricción `UNIQUE` en PostgreSQL de
  respaldo); borrar una categoría con productos lo bloquea `CategoriaService` (ADR-004). `GlobalExceptionHandler`
  traduce esas excepciones a `ApiErrorResponse` con 409 y el móvil muestra su `message`.

No implementado (como advierte la guía): compilación remota EAS, publicación en Google Play, firma con una clave
propia (el APK usa la clave de depuración de la plantilla) y backend HTTPS público.
