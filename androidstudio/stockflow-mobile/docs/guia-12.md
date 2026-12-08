# Guía 12 · SQLite, caché sin conexión y sincronización manual

Adaptación de la Guía 12 de ParkFlow360 (caché de Clientes) a StockFlow, con **Categorías**. En «Datos REST
persistidos» → «SQLite y sincronización offline»:

- las categorías se **descargan** a una base SQLite del teléfono y se consultan sin red;
- se **editan sin conexión**: el cambio queda en una cola local, y PostgreSQL no cambia;
- la cola se **sincroniza a mano** con `PUT /api/categorias/{id}`.

Como en la guía, solo se sincronizan **ediciones**. No hay altas sin conexión: un POST repetido crearía duplicados.

Requiere lo mismo que la Guía 11: sesión iniciada. Sin red también se puede entrar, porque el token está en
SecureStore.

## Decisión del equipo: conflictos sin campo `version` (opción B)

ParkFlow detecta el conflicto con `version`: el PUT viejo recibe 409. StockFlow no tiene ese campo (opción A de la
Guía 09). Se eligió **detectarlo en el móvil sin tocar el backend**:

1. Al dejar un cambio en la cola se guarda también la **base**: la categoría tal como estaba al descargarla.
2. Antes de cada PUT, la sincronización pide `GET /api/categorias/{id}` y la compara con la base
   (`cambiosEnServidor` en `domain/inventarioRules.ts`).
3. Si otra sesión la cambió, **no se envía nada**. El pendiente pasa a **CONFLICTO** y muestra qué cambió.
4. La persona decide: **«Descartar mi cambio»** o **«Enviar de todos modos»**, que reemplaza lo de la otra sesión.

Límite (comentado como `shortcut:` en `cache.ts`): entre el GET y el PUT pasan milisegundos en los que otra sesión
aún podría escribir. El bloqueo real exige `@Version` en el backend (opción C).

## Ficha de adaptación (capítulo 7)

| Elemento | ParkFlow360 | StockFlow |
|---|---|---|
| Entidad sincronizada | Cliente `{nombre, correo, activo, version}` | Categoría `{codigo, nombre, descripcion, activo}` (`ActualizarCategoriaRequest`) |
| Base SQLite | `parkflow_aula.db` | `stockflow_offline.db` |
| Tablas | `cached_clients`, `pending_updates` | `cached_categorias`, `pending_updates` (con columnas `base_*`, `estado` y `detalle`) |
| Conflicto | 409 por `version` | GET previo y comparación con la base → `CONFLICTO` (opción B) |
| Otros 409 / 404 / sin red | El pendiente se conserva | Igual; el motivo queda en `detalle` y se muestra en la tarjeta |

## Archivos

| Operación | Archivo | Responsabilidad |
|---|---|---|
| INSTALAR | `npx expo install expo-sqlite` | `~58.0.18`, incluido en Expo Go |
| CREAR | `src/offline/cache.ts` | Crea las tablas una vez; `descargarCategorias` (en una transacción), `listarCache`, `listarPendientes`, `dejarPendiente`, `descartarPendiente`, `sincronizarPendientes(forzarId?)` |
| CREAR | `src/app/remoto/offline.tsx` | Copia local con el estado de cada pendiente; botones «Descargar» y «Sincronizar» |
| CREAR | `src/app/remoto/offline/[id].tsx` | Edita la copia → «Guardar cambio PENDIENTE»; en un conflicto, «Descartar» o «Enviar de todos modos» |
| MODIFICAR | `src/domain/inventarioRules.ts` | `cambiosEnServidor(base, actual)`: regla pura que decide si hay conflicto |
| MODIFICAR | `src/app/remoto/index.tsx`, `src/app/remoto/_layout.tsx` | Enlace, aviso «Tienes N cambios sin sincronizar», títulos |

Otras decisiones:

- **Todo valor va por parámetros `?`** en `runAsync` y `getAllAsync`. `execAsync` solo ejecuta el SQL constante que
  crea las tablas.
- «Descargar» reemplaza la copia en una transacción. Si no hay red falla antes de borrar nada, y el caché anterior
  queda intacto.
- Editar de nuevo un pendiente reemplaza su valor pero **conserva su base original**, que es la que sirve para
  detectar el conflicto.
- Al **cerrar sesión la cola no se borra**, porque borrarla perdería datos; la pantalla avisa cuántos cambios quedan.
  Si al sincronizar el token venció, la API da 401, la app pide login (Guía 11) y la cola sigue en SQLite.

## Pruebas de aceptación (capítulo 5)

Ejecutadas el 2026-12-06 con PostgreSQL en Docker, el backend con `STOCKFLOW_AUTH_REQUIRED=true` y el emulador
Android 15 con Expo Go, con sesión `admin`. Para «sin red» se usó el **modo avión** del emulador
(`cmd connectivity airplane-mode enable`; desde Android, `ping 10.0.2.2` falla). Evidencias en `evidencias/guia-12/`.

| ID | Acción | Resultado esperado | Resultado |
|---|---|---|---|
| P01 | Con red y sesión, «Descargar categorías» | La lista local muestra las del backend | ✅ «4 categorías descargadas…» (`g12_p01_*`) |
| P02 | Modo avión y volver a la pantalla | Siguen visibles | ✅ las 4 desde SQLite (`g12_p02_*`). Además, «Descargar» sin red avisa «No se pudo conectar…» y no borra la copia (`g12_extra_descargar_sin_red_*`) |
| P03 | Sin red, renombrar «Tecnología» → «Tecnologia y redes» y «Guardar cambio PENDIENTE» | Pendientes +1; PostgreSQL no cambia | ✅ «Pendientes: 1», «✎ PENDIENTE: «Tecnologia y redes»»; `SELECT` → `Tecnología` (`g12_p03_*`) |
| P04 | Sin red, «Sincronizar» | Informa el fallo y sigue en cola | ✅ «0 enviados… Siguen en cola: CAT-TEC: No se pudo conectar…» (`g12_p04_*`) |
| P05 | Con red, «Sincronizar» | PUT aceptado y la cola se vacía | ✅ «1 enviados a PostgreSQL», «Pendientes: 0»; `SELECT` → `Tecnologia y redes` (`g12_p05_*`) |
| P06 | Pendiente «Limpieza general»; antes de sincronizar, `supervisor` cambia por API la descripción de Limpieza | El envío viejo no pisa el cambio y queda pendiente | ✅ «1 en CONFLICTO», «Otra sesión la cambió: descripción»; PostgreSQL conserva «Cambiada por supervisor» (`g12_p06_conflicto_detectado`, `g12_p06_otra_sesion_edita.txt`). La pantalla del conflicto ofrece las dos salidas (`g12_p06_pantalla_conflicto`); «Enviar de todos modos» → 200 y cola vacía (`g12_p06_forzado_postgres.txt`) |
| P07 | Buscar los `?` en `cache.ts` | Cada valor va como argumento | ✅ todos los `INSERT`, `UPDATE`, `DELETE` y `SELECT` con datos usan `?`; no se arma SQL con plantillas `${}` |
| P08 | ¿Por qué un POST repetido sin conexión es riesgoso? | Puede duplicar sin idempotencia | ✅ Si el POST llegó al servidor pero la respuesta se perdió, el teléfono cree que falló y lo reenvía: dos registros. Hace falta una clave de idempotencia (un UUID generado en el teléfono). Por eso solo se encolan PUT de registros existentes: repetir un PUT deja el mismo resultado |
| N09 | `expo-sqlite` no encontrado | Instalar con Expo | Documentado, no simulado: Metro dice «Unable to resolve module expo-sqlite» → `npx expo install expo-sqlite` (versión del SDK 58) |
| N10 | Caché vacío | Mensaje claro, no pantalla en blanco | ✅ antes de la primera descarga: «El caché está vacío. Con conexión, pulsa «Descargar…»» (`g12_n10_cache_vacio_inicial`, capturado con red: el mensaje depende solo de SQLite) |
| N11 | Guardar pendiente cambia la BD de inmediato | No debe | ✅ ver P03: PostgreSQL sin cambios hasta sincronizar |
| N12 | Un 409 elimina el pendiente | No debe | ✅ pendiente «Redes» para CAT-TEC; mientras tanto otra sesión puso «Redes» a CAT-OFI → «HTTP 409: Ya existe una categoría con el valor: Redes» y **sigue en cola** (`g12_n12_*`). Luego «Descartar el cambio pendiente» → 0 (`g12_extra_descartar_pendiente`) |

Prueba extra: con un pendiente en cola se cerró Expo Go por completo y se reabrió. El caché y la cola seguían
(`g12_extra_cola_persiste_tras_reinicio`).

Nota sobre las pruebas: en el primer intento de N12 el PUT de la «otra sesión» se envió con `curl` desde Git Bash y
el backend lo rechazó (400) por la codificación de las tildes. Al no existir el nombre duplicado, la app sincronizó
sin error y renombró «Seguridad industrial» a «Herramientas». Se repitió N12 enviando la otra sesión con Python
(UTF-8) y al final se restauraron los nombres.

Pruebas propias (3 positivas y 3 negativas):

| Tipo | Prueba | Resultado |
|---|---|---|
| Positiva | La cola sobrevive al cierre de la app | ✅ extra |
| Positiva | Conflicto resuelto con «Enviar de todos modos» | ✅ P06 |
| Positiva | Descartar un pendiente | ✅ N12 |
| Negativa | Sincronizar sin red | ✅ P04 |
| Negativa | Edición vieja sobre una categoría cambiada por otra sesión | ✅ P06: no se envía |
| Negativa (integridad) | Nombre que otra sesión ocupó mientras tanto: `uq_categoria_nombre` en PostgreSQL | ✅ N12: 409 y el pendiente no se pierde |

Cierre: la base quedó como al inicio (4 categorías con sus nombres y descripciones, 5 productos;
`g12_estado_final_bd.txt`). El caché del teléfono se volvió a descargar y la cola quedó vacía. El backend volvió a
arrancarse **sin** `STOCKFLOW_AUTH_REQUIRED`. `npx tsc --noEmit` sin errores.

## Dónde vive cada dato

| Dato | Dónde | Sobrevive al cerrar la app |
|---|---|---|
| Copia de categorías | SQLite `stockflow_offline.db` → `cached_categorias` | Sí. Es una foto del último «Descargar», no la verdad |
| Ediciones sin enviar | SQLite → `pending_updates` (valor, base, estado, último error) | Sí, también tras cerrar sesión |
| Categorías reales | PostgreSQL `stockflow.categoria` | Sí: es la fuente de verdad |
| Token | SecureStore (Guía 11) | Sí |

No implementado (como advierte la guía): altas y bajas sin conexión, sincronización automática, productos sin
conexión y bloqueo optimista real en el backend.
