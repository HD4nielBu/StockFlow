# Guía 13 · Cámara, galería y subida de fotos al backend

Adaptación de la Guía 13 de ParkFlow360 (foto de un Vehículo) a StockFlow. En «Datos REST persistidos» → «Cámara y
fotos» se elige un **producto** (la entidad hija), se toma una foto con la cámara o se elige de la galería y se ve una
**vista previa local**. Después se sube con `multipart/form-data` y el Bearer de la Guía 11.

**Decisión del equipo (opción B):** la foto queda vinculada al producto. El backend anota el archivo en
`producto.foto_archivo` (migración V5) y la ficha del producto remoto la muestra **descargada del servidor**. Así se
distingue «lo que tengo en el teléfono» de «lo que quedó guardado». En la referencia el archivo se guardaba sin
relacionarlo con nada.

## Ficha de adaptación (capítulo 7)

| Elemento | ParkFlow360 (referencia) | StockFlow |
|---|---|---|
| Endpoint | `POST /api/vehiculos/{id}/foto` | `POST /api/productos/{id}/foto` y además `GET /api/productos/{id}/foto` |
| Campo multipart | `foto` | `foto` |
| Respuesta | `{filename, size, vehicleId}` | `{filename, size, productoId}` |
| Validaciones | Vehículo existe; ≤ 4 MB; JPEG/PNG por bytes | Igual (404 / 400 / 400), y 413 en formato `ApiErrorResponse` por encima de 5 MB |
| Almacenamiento | `archivos-dev/<UUID>` sin vínculo | `archivos-dev/<UUID>` (ignorada por Git) + `producto.foto_archivo`; reemplazar borra la anterior |
| Envío desde el móvil | `formData.append('foto', {uri, name, type})` | `formData.append('foto', new File(uri))` de `expo-file-system` (ver «Diferencias») |
| Mostrar la foto guardada | — | Descarga con Bearer a la caché y `<Image>` desde ese archivo |

## Archivos

Backend:

| Operación | Archivo | Responsabilidad |
|---|---|---|
| CREAR | `db/migration/V5__foto_producto.sql` | Columna `producto.foto_archivo` (nula) |
| CREAR | `product/application/service/ProductoFotoService.java` | Reglas: producto existe, 1 byte–4 MB, JPEG/PNG por bytes, UUID, reemplazo |
| CREAR | `product/domain/port/out/ProductoFotoRepositoryPort`, `AlmacenArchivosPort` | Puertos: columna y bytes |
| CREAR | `…/out/persistence/ProductoFotoJdbcAdapter`, `…/out/storage/AlmacenArchivosLocalAdapter` | SQL parametrizado; carpeta local que solo acepta nombres `<UUID>.jpg/png` |
| CREAR | `…/in/web/ProductoFotoController.java` | `POST` multipart y `GET` (con `Cache-Control: no-store`) |
| MODIFICAR | `GlobalExceptionHandler`, `application.yml`, `.gitignore` | 400 de archivo y 413; límites multipart de 5 MB; `stockflow.files.dir`; `archivos-dev/` |
| CREAR | `ProductoFotoServiceTest` | 5 pruebas con puertos falsos |

Móvil:

| Operación | Archivo | Responsabilidad |
|---|---|---|
| INSTALAR | `npx expo install expo-image-picker expo-file-system` | Selector y cámara del sistema; `File` para subir y descargar (los dos vienen en Expo Go) |
| CREAR | `src/infra/http/fotosApi.ts` | `subir` (multipart vía `apiRequest`, 30 s de espera) y `descargar` (con Bearer; `null` si da 404) |
| CREAR | `src/app/remoto/fotos.tsx` | Productos de la API, galería y cámara, permiso en el momento de uso, vista previa LOCAL, subir, resultado |
| MODIFICAR | `src/app/remoto/productos/[id].tsx` | Sección «Foto en el servidor»; la copia descargada se borra al salir |
| MODIFICAR | `src/infra/http/apiClient.ts` | Tiempo de espera configurable y, solo en desarrollo, `console.warn` con la causa real de un fallo de red |
| MODIFICAR | `src/app/remoto/index.tsx`, `src/app/remoto/_layout.tsx` | Enlace y título |

## Diferencias con el código de la guía (encontradas al probar)

1. **El multipart de la guía no funciona en el SDK 58.** Desde este SDK el `fetch` global es `expo/fetch`
   (documentación del SDK 58: «On Android and iOS, `expo/fetch` is also installed as the global `fetch`»). Ese
   `fetch` no acepta la parte `{uri, name, type}` de React Native. En P05 la subida fallaba con «No se pudo
   conectar». El `console.warn` que se agregó en `apiClient` mostró la causa real: `Unsupported FormDataPart
   implementation`. La solución es la que documenta Expo: `formData.append('foto', new File(uri))`.
2. **`<Image>` no envía la cabecera `Authorization` en Android.** Con `source={{ uri, headers }}` el backend
   respondía 401 aun con un token recién emitido, mientras que `curl` con el mismo token recibía 200. La ficha
   descarga la foto con `File.downloadFileAsync(url, destino, { headers })` y la muestra desde la caché. Cada
   descarga usa un nombre único, así que tras reemplazar la foto nunca se ve la vieja.
3. **El selector recomprime** (`quality: 0.7`, igual que la guía). Una imagen de 9,5 MB llegó con 3,9 MB y un GIF
   llegó convertido en JPEG; el servidor aceptó los dos. Es deseable, porque las fotos de una cámara real de 12 MP
   no superarían el límite. Por eso el 400 «no JPEG/PNG» se demuestra por API, y el 400 de tamaño con una imagen
   que sigue pesando más de 4 MB después de recomprimirla.
4. **Permiso denegado para siempre.** Si Android ya no vuelve a preguntar (`canAskAgain = false`), el mensaje dice
   dónde activarlo: Ajustes > Apps > Expo Go > Permisos.

## Pruebas de aceptación (capítulo 5)

Ejecutadas el 2026-12-06 con PostgreSQL en Docker, el backend con `STOCKFLOW_AUTH_REQUIRED=true` y el emulador
Android 15 con Expo Go (sesión `admin`). Imágenes de prueba cargadas en la galería con `adb push` y escaneo de medios.
Evidencias en `evidencias/guia-13/`.

| ID | Acción | Resultado esperado | Resultado |
|---|---|---|---|
| P01 | Área remota → Cámara y fotos | Productos de la API | ✅ los 5 (`g13_p01_productos_api`) |
| P02 | «Galería» sin producto elegido | Pide elegir uno | ✅ «Primero · Selecciona un producto.» (`g13_p02_*`) |
| P03 | Elegir producto → Galería | Abre el selector del sistema | ✅ selector de fotos de Android, «This app can only access the photos you select» (`g13_p03_*`) |
| P04 | Elegir imagen y volver | Vista previa LOCAL | ✅ «Vista previa LOCAL: todavía no se envió al servidor.» (`g13_p04_*`) |
| P05 | «Subir» | Archivo UUID en `archivos-dev` | ✅ «Servidor guardó 5f995795-….png»; `foto_archivo` en PostgreSQL y el archivo en disco (`g13_p05_bd_y_disco.txt`). Es la misma imagen, píxel a píxel (Android la recomprimió: 939 bytes). La ficha la muestra descargada del servidor (`g13_p05_ficha_foto_del_servidor`) |
| P06 | Archivo > 4 MB o que no es JPEG/PNG | 400 | ✅ desde la app, una imagen de 3100×3100 → «HTTP 400: Imagen vacía o superior a 4 MB», y la foto anterior queda intacta (`g13_p06_mayor_4mb_400`). Por API: GIF → 400 y texto renombrado a `.jpg` → 400 «Solo archivos JPEG o PNG verificables» (`g13_api_validaciones.txt`) |
| P07 | «Tomar fotografía» la primera vez | Android pide el permiso | ✅ «Allow Expo Go to take pictures and record video?» (`g13_p07_*`) |
| P08 | Denegar y volver | Mensaje; la app sigue | ✅ «Permiso de cámara denegado. Puedes usar la galería…»; la galería sigue abriendo (`g13_p08_*`) |
| N09 | La cámara del emulador no abre | Usar galería o dispositivo real | ✅ este AVD tiene la cámara trasera **emulada**: se tomó una foto de la escena virtual, se subió y **reemplazó** a la anterior (en el disco queda un solo archivo; `g13_n09_*`, `g13_camara_*`, `g13_reemplazo_bd_y_disco.txt`). Si la cámara fallara, `launchCameraAsync` va en `try/catch` y la pantalla lo informa |
| N10 | Permiso denegado | Mensaje claro | ✅ segunda negativa → «denegado de forma permanente: actívalo en Ajustes…» (`g13_n10_*`). Al concederlo, Expo Go pide además su permiso por proyecto (`g13_extra_permiso_expo_go`) |
| N11 | HTTP 413 o 400 por archivo | Mensaje del servidor | ✅ API: 4,7 MB → 400; 6,3 MB → **413** «El archivo supera el máximo de 5 MB»; sin campo `foto` → 400 |
| N12 | HTTP 401 al subir | Volver a autenticarse | ✅ por API, sin token → 401. En la app la subida pasa por `apiRequest`, que con un 401 borra el token y lleva al login (Guía 11). Durante las pruebas el token de 30 min venció y la app pidió login con el aviso de sesión vencida |

Pruebas propias:

| Tipo | Prueba | Resultado |
|---|---|---|
| Positiva | Subir desde la galería y ver la foto **del servidor** en la ficha | ✅ P05 |
| Positiva | Tomar una foto con la cámara y reemplazar la anterior (el archivo viejo se borra) | ✅ N09 |
| Positiva | Un producto sin foto muestra «Sin foto» (GET → 404) | ✅ `g13_extra_producto_sin_foto` |
| Negativa (FK) | Subir a `productos/999999` | ✅ 404 «No existe el producto…» y **no se escribe ningún archivo** |
| Negativa | Un texto renombrado a `.jpg` y declarado `image/jpeg` | ✅ 400: deciden los bytes, no el nombre |
| Negativa | Un rechazo (400) no toca la foto existente | ✅ P06 |

Backend: `mvn test` → 80 pruebas, 0 fallos (incluye `ProductoFotoServiceTest` y la V5 aplicada en Testcontainers).
Móvil: `npx tsc --noEmit` sin errores.

Notas sobre las pruebas:

- En la primera tanda por API, la subida «sin token» respondió 200. El backend nuevo no había arrancado (puerto
  8080 ocupado) y respondía el anterior, sin seguridad, que devtools había recargado con el código nuevo. Se borró
  esa foto, se arrancó el backend correcto y se repitió todo: sin token → 401.
- Los 939 bytes de P05 llamaron la atención: se comparó píxel a píxel con el original y es la misma imagen.

Cierre: la foto de prueba se quitó (columna a `NULL`, archivo borrado) y también las imágenes de la galería del
emulador. Base: 4 categorías, 5 productos, 0 con foto (`g13_estado_final.txt`). El backend volvió a arrancarse sin
`STOCKFLOW_AUTH_REQUIRED`.

## Dónde vive cada dato

| Dato | Dónde | Notas |
|---|---|---|
| Imagen elegida o tomada | Caché de Expo Go en el teléfono | Es solo una vista previa: no está en el servidor hasta «Subir» |
| Bytes de la foto | Carpeta `stockflow.files.dir` del servidor (`archivos-dev/<UUID>.jpg/png`) | Ignorada por Git |
| Qué foto tiene cada producto | `stockflow.producto.foto_archivo` | `NULL` = sin foto |
| Copia mostrada en la ficha | Caché del teléfono (`foto_producto_<id>_<hora>`) | Se borra al salir de la ficha |

No implementado (como advierte la guía): almacenamiento empresarial (S3/Blob), antivirus, CDN, retención, varias
fotos por producto y borrar la foto sin reemplazarla. No usar datos personales reales.
