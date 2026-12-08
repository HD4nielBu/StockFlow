# Guía 06 · CRUD local de productos y relación Categoría (1) — Producto (N)

Adaptación de la Guía 06 de ParkFlow360 a StockFlow: el formulario de la Guía 04 ahora **guarda** en el estado de la
Guía 05, y los productos se pueden editar (incluso cambiar de categoría) y eliminar. Sigue siendo **en memoria**: al
recargar vuelven los 5 productos de `demoData.ts`. El backend vuelve a validar todo en la Guía 10. El respaldo previo
es el commit de la Guía 05.

## Ficha de adaptación (capítulo 7)

| Elemento | ParkFlow360 | StockFlow |
|---|---|---|
| Entidad hija del CRUD | Vehículo | Producto |
| FK conceptual | `vehiculo.clienteId` | `producto.categoriaId` |
| Clave natural única | placa | código (RN-06) |
| Acciones | `VEHICULO_CREAR / EDITAR / ELIMINAR` | `PRODUCTO_CREAR / EDITAR / ELIMINAR` |
| Reasignar el padre | Editar el vehículo y elegir otro cliente | Editar el producto y elegir otra categoría |
| Rutas nuevas | `/vehiculos/editar/[id]` | `/productos/editar/[id]` |
| Contrato futuro | `POST/PUT/DELETE` de vehículos | `POST /api/productos`, `PUT/DELETE /api/productos/{id}` |

## Reglas y su origen en el backend

| Regla | Formulario (`validarProducto`) | Reducer | Backend |
|---|---|---|---|
| Código único (RN-06) | «ya existe un producto con el código…» (al editar ignora el propio) | Ignora la acción | `uq_producto_codigo` → 409 |
| La categoría existe | Debe estar en la lista | Ignora la acción | FK `producto.categoria_id` → 404 |
| No **entrar** en una categoría inactiva | Rechaza; pero si el producto ya estaba en ella, puede seguir editándose | — | `CategoriaInactivaException` → 422, misma excepción al editar |
| Categoría con productos no se borra | — | `CATEGORIA_ELIMINAR` se ignora | ADR-004 → 409 |

En ParkFlow360 el código repetido se detecta en la pantalla con un `Alert`. Aquí se valida en `validarProducto`, como
las demás reglas, y el mensaje aparece debajo del campo. El reducer repite las comprobaciones como segunda defensa.

Al crear, el producto nace con `descripcion: null` y `activo: true`, como en `Producto.nuevo` del backend. Al editar,
el formulario no muestra descripción ni estado, así que se conservan los que tenía.

## Archivos

| Operación | Archivo | Responsabilidad |
|---|---|---|
| CREAR | `src/app/productos/editar/[id].tsx` | Edición local del mismo `id` → `PRODUCTO_EDITAR` |
| REEMPLAZAR | `src/app/productos/nuevo.tsx` | Ya no solo confirma: `PRODUCTO_CREAR` y vuelve al listado |
| MODIFICAR | `src/state/inventarioReducer.ts` | Acciones de producto con sus reglas |
| MODIFICAR | `src/domain/validaciones.ts` | `ContextoProducto` (otros productos y categoría actual) y `aProductoFormValue` |
| MODIFICAR | `src/components/ProductoForm.tsx` | Recibe el `contexto` y lo pasa a la validación |
| MODIFICAR | `src/app/productos/[id].tsx` | Precio referencial, botones Editar y Eliminar (con confirmación) |
| MODIFICAR | `src/app/productos/index.tsx` | «+ Crear producto» y estado vacío |
| MODIFICAR | `src/app/_layout.tsx` | Título de `productos/editar/[id]` |

## Pruebas de aceptación (capítulo 5)

Ejecutadas el 2026-12-06 en el emulador Android 15 (API 35, Pixel 7) con Expo Go, manejando la app con `adb` (`uiautomator` para leer la pantalla). Evidencias en `evidencias/guia-06/`. Los textos se escribieron sin tildes porque `adb shell input text` no las admite.

| ID | Acción | Resultado esperado | Resultado |
|---|---|---|---|
| P01 | Crear `prd-mue-001` · «Silla ergonómica» en Mobiliario, mínimo 2, precio 450 | Sexta tarjeta, `PRD-MUE-001`, categoría Mobiliario | ✅ `g6_p01_*` |
| P02 | Abrir la ficha de Mobiliario | Ahora tiene 1 producto | ✅ `g6_p02_mobiliario_1` |
| P03 | Crear otro con código `PRD-MUE-001` | «RN-06: ya existe un producto con el código PRD-MUE-001» | ✅ `g6_p03_codigo_repetido` |
| P04 | Editar la silla y pasarla a Material de oficina | Material de oficina suma uno (3); Mobiliario vuelve a 0 | ✅ 3 y 0 (`g6_p04_*`) |
| P05 | Intentar eliminar Material de oficina | Aviso de que tiene productos; no se borra | ✅ «Tiene 3 producto(s)» (`g6_p05_no_eliminar`) |
| P06 | Eliminar la silla y confirmar | Desaparece; Inicio vuelve a 5 productos | ✅ quedan los 5 (`g6_p06_eliminado`) |
| P07 | Editar PRD-OFI-002 con el código `PRD-OFI-001` | Se impide por código repetido | ✅ PRD-OFI-002 no cambió (`g6_p07_codigo_conflicto`) |
| P08 | Editar PRD-TEC-001 (ya en Tecnología, inactiva) sin cambiar su categoría | Se guarda | ✅ nombre editado en Tecnología (`g6_p08_editar_en_inactiva`) |
| P09 | Editar PRD-OFI-002 y moverlo a Tecnología | «La categoría está inactiva…» | ✅ `g6_p09_mover_a_inactiva` |
| P10 | Recargar con `r` en Metro | Vuelven los 5 productos originales | ✅ `g6_p10_recargada` |

`npx tsc --noEmit` termina sin errores. El reducer y `validarProducto` se comprobaron con aserciones que recorren
P01–P10 sin emulador (alta, código repetido en formulario y reducer, categoría inexistente, reasignación, protección
del padre, edición conservando el propio código, categoría inactiva, eliminación e inmutabilidad).

## Corrección posterior a las pruebas

Al probar se vio que, tras guardar o eliminar, «atrás» mostraba otra vez la misma pantalla: `router.replace` dejaba una copia en la pila (el código de ParkFlow360 hace lo mismo). Ahora las pantallas usan `volver()` (`src/utils/navegacion.ts`): `router.back()` si hay historial y `replace` solo si se entró por un enlace. Re-probado: tras crear → listado y atrás → Inicio; tras editar → ficha y atrás → listado; tras eliminar → listado y atrás → Inicio; edición abierta por enlace sin historial → al guardar va a la ficha y «← Volver» al listado.
