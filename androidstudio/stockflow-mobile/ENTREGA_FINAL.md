# StockFlow Mobile · Entrega final

## Datos obligatorios

- Estudiante: Hector Marquez
- Proyecto y entidades 1:N: StockFlow (PA-06), inventario de almacén · **Categoría 1:N Producto** (`producto.categoria_id`)
- Repositorio y commit de entrega: _(completar al hacer el commit de entrega)_
- Versiones: Expo SDK 58.1.1 · React Native 0.88.1 · React 19.3 · TypeScript 6.0 · Node 26.13 · Spring Boot (Java 21) · PostgreSQL 16
- Identificador Android: `com.stockflow.mobile` · versión 1.0.0
- APK de prueba: `dist/stockflow-1.0.0-preview.apk` (28 MB, x86_64 para el emulador; no se versiona: subirlo como adjunto de una **Release** de GitHub). Compilado localmente con Gradle, ver Guía 15; perfiles EAS en `eas.json`
- Backend y PostgreSQL: `docker compose up -d` en la raíz del repositorio y `mvn spring-boot:run` en `intellij/stockflow-backend`

## Tres tipos de compilación

| Tipo | Para qué | Cómo |
|---|---|---|
| Desarrollo | Programar: Expo Go + Metro, recarga en caliente | `npx expo start` |
| APK de prueba (`preview`) | Instalar directo en un emulador o teléfono, sin Metro | `eas build -p android --profile preview`, o local con `npx expo prebuild` + `gradlew assembleRelease` |
| AAB de tienda (`production`) | Subir a Google Play (Play firma y genera los APK por dispositivo) | `eas build -p android --profile production` |

## La URL de la API (importante)

`EXPO_PUBLIC_API_URL` se **incrusta al compilar**. `10.0.2.2` es la PC anfitriona **solo dentro del emulador**: en un
teléfono real ese APK no llega al backend. Para un teléfono hay que compilar con la IP de la PC en la misma red
(`http://192.168.x.x:8080/api`) o, fuera del laboratorio, con un backend **HTTPS** público. El APK permite `http`
(`usesCleartextTraffic`) solo porque el backend de laboratorio no tiene HTTPS: quitarlo con un servidor real.

## Evidencias (una carpeta por guía en `docs/evidencias/`)

| Evidencia | Dónde |
|---|---|
| Pantallas locales de Categoría y Producto | Guías 04–07 |
| CRUD REST de Categoría y Producto, relación 1:N | Guías 08–10 |
| Código repetido (409) y borrar categoría con productos (409) | Guía 10 (P04, P07), Guía 14 (P07) |
| GET exitoso y errores 400 / 401 / 404 / 409 / 413 | Guías 09–11, 13 |
| Login, logout y token en SecureStore | Guía 11 |
| Sin conexión, cola SQLite y sincronización con conflictos | Guía 12 |
| Pruebas unitarias (25, Vitest) y TypeScript | Guía 14, `npm test` |
| Permiso de cámara, galería y subida controlada | Guía 13 |
| APK instalado y probado sin Metro | Guía 15 |

Verificación antes de entregar: `.\scripts\verificar_entrega.ps1` y la secuencia de `CONTROL_QA.md`.
Credenciales: las de laboratorio (`StockFlow2026!`) no sirven fuera del entorno de pruebas; nunca subir tokens.

## Compilar el APK en Windows (para el equipo)

1. **Ruta corta obligatoria.** La compilación nativa (CMake/ninja) falla con «Filename longer than 260 characters»
   si el repositorio está en una carpeta profunda. Clonar en algo como `C:\sf`. `subst` **no** sirve: Node resuelve
   la ruta real. Si aun así falla, agregar al final de `android/app/build.gradle` (se regenera con `prebuild`):
   `android { externalNativeBuild { cmake { buildStagingDirectory = file("C:/sfb") } } }`.
2. `npm ci --legacy-peer-deps` y `npx expo prebuild -p android`.
3. En `android/`: `local.properties` con `sdk.dir=C:/Users/<tú>/AppData/Local/Android/Sdk`, `JAVA_HOME` a un JDK 17+ y
   `gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64` (arm64 = celulares reales, x86_64 = emulador; el APK de `dist/` se compila así). Unos 11–20 min.
   Teléfono real o iPhone: configurar la URL del servidor en la pantalla Diagnóstico (ver `docs/ios-ipa.md`).
4. Alternativa sin todo esto: `eas login` (cuenta Expo propia) y `eas build -p android --profile preview`.

Para usar la app en desarrollo no hace falta compilar: `npm ci --legacy-peer-deps`, copiar `.env.example` a `.env`
y `npx expo start` con Expo Go.
