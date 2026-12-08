# Guía 10 · CRUD real de productos y persistencia de la relación 1:N

Adaptación de la Guía 10 de ParkFlow360 (CRUD remoto de Vehículos) a StockFlow: en «Datos REST persistidos» los
**productos** se listan, crean, editan y eliminan en PostgreSQL. La categoría se elige de una lista que viene de
`GET /api/categorias` y su `categoriaId` se guarda en la base. La ficha de una categoría remota muestra sus productos
con `GET /api/productos/categoria/{id}`: la relación 1:N la resuelve el servidor, no el teléfono.

Requiere lo mismo que las Guías 08 y 09: `docker compose up -d`, `mvn spring-boot:run` y `.env`.

## Ficha de adaptación (capítulo 7)

| Elemento | ParkFlow360 | StockFlow (contrato real de `ProductoController`) |
|---|---|---|
| Entidad hija · PK · FK | Vehículo · `id` · `clienteId` | Producto · `producto_id` · `categoria_id` (en JSON `id`, `categoriaId`) |
| Rutas REST | `/api/vehiculos`, `?clienteId=` | `GET/POST /api/productos`, `GET/PUT/DELETE /api/productos/{id}`, `GET /api/productos/categoria/{categoriaId}` |
| DTO | `{placa, marca, modelo, clienteId, version}` | `ProductoResponse {id, categoriaId, codigo, nombre, descripcion, unidadMedida, stockMinimoDefault, precioReferencial, activo}` |
| Alta | `VehiculoPayload` | `CrearProductoRequest` (sin `activo`: nace activo) → 201 |
| Edición | `{…, version}` | `ActualizarProductoRequest` (exige unidad, stock mínimo y `activo`) → 200 |
| Clave única → 409 | placa | código (RN-06) |
| Padre inexistente → 404 | cliente | categoría (`CategoriaNoEncontradaException`) |
| Reglas extra de StockFlow | — | categoría inactiva no admite productos nuevos → 422; producto con stock o movimientos no se borra → 409 (RN-01) |
| Concurrencia | `version` | No existe (opción A, Guía 09) |

## Archivos

| Operación | Archivo | Responsabilidad |
|---|---|---|
| CREAR | `src/infra/http/productosApi.ts` | DTO tipados y `listar / listarPorCategoria / obtener / crear / editar / eliminar` |
| CREAR | `src/app/remoto/productos/index.tsx` | `GET` de productos y categorías (para mostrar el nombre del padre) al recibir el foco |
| CREAR | `src/app/remoto/productos/nuevo.tsx` | Selector con las categorías de la API; `POST` |
| CREAR | `src/app/remoto/productos/[id].tsx` | Ficha con su categoría; `DELETE` con confirmación |
| CREAR | `src/app/remoto/productos/editar/[id].tsx` | Precarga y `PUT` (cambiar de categoría = otro `categoriaId`) |
| MODIFICAR | `src/app/remoto/categorias/[id].tsx` | Sección «Productos de esta categoría» con la 1:N del servidor |
| MODIFICAR | `src/components/ProductoForm.tsx` | Prop `ocupado` (bloquea el botón mientras espera al servidor) |
| MODIFICAR | `src/app/remoto/index.tsx`, `_layout.tsx`, `index.tsx`, `components/ReturnButton.tsx` | Enlace, títulos y destinos |

Decisiones:

- Se reutiliza el `ProductoForm` de las Guías 04 y 06: las reglas de formato se validan en el móvil y la categoría
  inactiva se marca «(inactiva)». El código repetido lo decide el servidor (409).
- Al editar se envían la `descripcion` y el `activo` que tenía el producto, porque el PUT los exige y el formulario
  no los muestra.
- Durante las pruebas apareció un error de render: expo-router no acepta un arreglo de estilos en el hijo de un
  `<Link asChild>`. En `remoto/index.tsx` se usa un estilo único (`botonSeparado`).

## Pruebas de aceptación (capítulo 5)

Ejecutadas el 2026-12-06 con PostgreSQL en Docker, el backend con `mvn spring-boot:run` y el emulador Android 15.
Base inicial: 4 categorías y 5 productos (todos con stock y movimientos). Evidencias en `evidencias/guia-10/`.

| ID | Acción | Resultado esperado | Resultado |
|---|---|---|---|
| P01 | Datos REST persistidos → Productos y `GET /api/productos` | Mismo listado | ✅ los 5, cada uno con el nombre de su categoría (`g10_p01_*`) |
| P02 | «+ Nuevo producto REMOTO» | Las opciones son las de la API | ✅ las 4 categorías de PostgreSQL, sin la «Mobiliario» local (`g10_p02_selector_api`) |
| P03 | Crear `prd-epp-002` · «Casco» en Seguridad industrial | Nueva tarjeta persistida | ✅ id 6, `categoriaId 3`; la ficha de Seguridad industrial muestra 2 productos (`g10_p03_*`, `g10_1n_seguridad_2`) |
| P04 | Crear otro con `PRD-EPP-002` | HTTP 409 | ✅ «HTTP 409: RN-06: ya existe un producto con el código PRD-EPP-002» (`g10_p04_codigo_duplicado`) |
| P05 | Editar el casco y pasarlo a Limpieza | PUT cambia `categoriaId` | ✅ ficha «Limpieza (id 2)»; tras reiniciar la app Limpieza tiene 2 y Seguridad 1; `SELECT` muestra `categoria_id = 2` (`g10_p05_*`) |
| P06 | Eliminar el casco | HTTP 204 y desaparece | ✅ vuelve la lista de 5; `GET /api/productos/6` → 404; `DELETE` → 204 (`g10_p06_*`) |
| P07 | Eliminar una categoría con productos (Limpieza) | HTTP 409 | ✅ «HTTP 409: La categoría con id 2 tiene productos asociados…» (`g10_p07_*`) |
| P08 | Apagar el backend durante una petición | Error y se puede reintentar | ✅ «No se pudo conectar…»; al encenderlo, «↻ Recargar lista» trae los 5 (`g10_p08_*`) |
| N09 | El formulario no muestra categorías | Deben venir de la API | ✅ ver P02; si la API falla, la pantalla muestra el error en vez de un formulario vacío |
| N10 | Padre inexistente (**FK**) | HTTP 404 | ✅ categoría temporal borrada por fuera mientras estaba elegida → «HTTP 404: No existe la categoría con id: 8» y **no se crea el producto**; `POST` con `categoriaId 999999` → 404 (`g10_n10_*`) |
| N11 | Código duplicado | HTTP 409 | ✅ ver P04 |
| N12 | PUT falla por versión | 409 | No aplica: StockFlow no tiene `version` (opción A, Guía 09) |

Pruebas propias (la guía pide 3 positivas y 3 negativas):

| Tipo | Prueba | Resultado |
|---|---|---|
| Positiva | Crear un producto y verlo en la ficha de su categoría (1:N del servidor) | ✅ P03 |
| Positiva | Mover un producto de categoría y confirmarlo en PostgreSQL tras reiniciar | ✅ P05 |
| Positiva | Reintentar tras una caída del backend | ✅ P08 |
| Negativa (FK) | Asociar un producto a una categoría inexistente | ✅ 404 y sin huérfano (N10) |
| Negativa | Producto en categoría inactiva | ✅ el formulario lo rechaza («La categoría está inactiva…») y el backend responde 422 (`g10_422_*`) |
| Negativa | Eliminar un producto con stock y movimientos (PRD-OFI-001) | ✅ «HTTP 409: RN-01: el producto con id 1 tiene stock, movimientos o solicitudes…» (`g10_rn01_*`) |

Limpieza: se eliminaron el casco y las categorías temporales (CAT-TMP, CAT-INA). La base quedó como al inicio:
4 categorías, 5 productos, cada uno en su categoría original (`g10_estado_final_bd.txt`). `npx tsc --noEmit` sin
errores.

Nota sobre las pruebas: en un primer intento de N10 el script no llegó a abrir el formulario y escribió en otra
pantalla, así que creó por error un producto en Seguridad industrial. Ese producto se borró (fue el `DELETE` → 204) y
N10 se repitió paso a paso con capturas.

## Dónde vive cada dato

| Dato | Dónde se guarda | Sobrevive al cerrar la app |
|---|---|---|
| Categorías y productos de «Explorar…» (Guías 05–07) | Memoria del teléfono (`useReducer`) | No: vuelven los de `demoData.ts` |
| Categorías y productos de «Datos REST persistidos» | PostgreSQL (`stockflow.categoria`, `stockflow.producto`), vía Spring Boot | Sí |
| URL de la API | `.env` → incrustada al compilar | Sí (hay que reiniciar Metro al cambiarla) |
| Relación 1:N | Columna `producto.categoria_id` con FK; la consulta `GET /api/productos/categoria/{id}` | Sí |

Pendiente: la API está abierta, sin autenticación (Guía 11); no hay control de concurrencia (`version`).
