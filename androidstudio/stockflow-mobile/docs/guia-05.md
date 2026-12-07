# Guía 05 · Estado compartido y CRUD local de categorías

Adaptación de la Guía 05 de ParkFlow360 a StockFlow: un único estado (`useReducer` + Context) para todas las
pantallas, y alta, edición y eliminación de categorías **en memoria**. Al recargar la app vuelven los 5 registros de
`demoData.ts`; nada llega a PostgreSQL (eso empieza en la Guía 09). El respaldo previo es el commit de la Guía 04.

## Ficha de adaptación (capítulo 7)

| Elemento | ParkFlow360 | StockFlow |
|---|---|---|
| Entidad padre del CRUD | Cliente | Categoría |
| Campos editables | nombre, correo, activo | código, nombre, descripción, activo (los de `ActualizarCategoriaRequest`) |
| Estado y hook | `ParkingProvider` · `useParking` | `InventarioProvider` · `useInventario` |
| Acciones | `CLIENTE_CREAR / EDITAR / ELIMINAR` | `CATEGORIA_CREAR / EDITAR / ELIMINAR` |
| Regla 1:N al eliminar | Cliente con vehículos no se borra | Categoría con productos no se borra (ADR-004; el backend responde 409) |
| Rutas nuevas | `/clientes/nuevo` · `/clientes/editar/[id]` | `/categorias/nuevo` · `/categorias/editar/[id]` |
| Contrato futuro | `POST/PUT/DELETE /clientes` | `POST/PUT/DELETE /api/categorias` |

## Reglas de `validarCategoria`

| Campo | Regla | En el backend |
|---|---|---|
| `codigo` | Obligatorio, máximo 30, solo `A-Z 0-9 -`, se guarda en mayúsculas | `@NotBlank`, `@Size(30)`, `@Pattern`, `Categoria.normalizarCodigo` |
| `codigo` | No repetido entre las demás categorías | `uq_categoria_codigo` → 409 |
| `nombre` | Obligatorio, máximo 100, no repetido entre las demás | `@NotBlank`, `@Size(100)`, `uq_categoria_nombre` → 409 |
| `descripcion` | Opcional, máximo 1000; vacía se guarda como `null` | `@Size(1000)`, igual que el constructor de `Categoria` |

A diferencia de la unicidad del código de producto en la Guía 04, la del código y el nombre de categoría **sí** se
valida en el móvil: el estado local contiene todas las categorías. El reducer además ignora un código repetido (doble defensa,
como CHECK + validación en el backend).

## Archivos

| Operación | Archivo | Responsabilidad |
|---|---|---|
| CREAR | `src/state/inventarioReducer.ts` | Estado inicial, acciones tipadas, reducer inmutable, `siguienteId` y `tieneProductos` |
| CREAR | `src/state/InventarioContext.tsx` | `InventarioProvider` y `useInventario` (falla con mensaje claro si falta el provider) |
| CREAR | `src/components/CategoriaForm.tsx` | Formulario controlado compartido por alta y edición |
| CREAR | `src/app/categorias/nuevo.tsx` | Alta local → `CATEGORIA_CREAR` y vuelve al listado |
| CREAR | `src/app/categorias/editar/[id].tsx` | Edición local del mismo `id` → `CATEGORIA_EDITAR` |
| MODIFICAR | `src/domain/validaciones.ts` | `validarCategoria` |
| MODIFICAR | `src/app/_layout.tsx` | Envuelve el `Stack` en `InventarioProvider`; títulos de las rutas nuevas |
| MODIFICAR | `src/app/categorias/index.tsx` | Lee del estado; botón «+ Crear categoría» |
| MODIFICAR | `src/app/categorias/[id].tsx` | Botones Editar y Eliminar (con confirmación y regla 1:N) |
| MODIFICAR | `src/app/index.tsx`, `src/app/productos/*.tsx` | Leen del estado en vez de `demoData`, para que todas las pantallas vean lo mismo |

## Pruebas de aceptación (capítulo 5)

Ejecutadas el 2026-12-06 en el emulador Android 15 (API 35, Pixel 7) con Expo Go, manejando la app con `adb` (`uiautomator` para leer la pantalla). Evidencias en `evidencias/guia-05/`. Los textos se escribieron sin tildes porque `adb shell input text` no las admite.

| ID | Acción | Resultado esperado | Resultado |
|---|---|---|---|
| P01 | Abrir Categorías | Las 5 categorías, leídas del proveedor | ✅ `g5_p01_lista` |
| P02 | «+ Crear categoría» y enviar vacío | Errores en código y nombre | ✅ `g5_p02_errores` |
| P03 | Crear `cat-her` · «Herramientas» | Aparece en la lista como `CAT-HER`; Inicio muestra 6 categorías | ✅ `CAT-HER`; Inicio 6 (`g5_p03_*`) |
| P04 | Crear otra con código `CAT-OFI`, y otra con nombre «Limpieza» | «Ya existe una categoría con el código CAT-OFI» / «…llamada Limpieza» | ✅ `g5_p04_repetidos` |
| P05 | Ficha de Herramientas → Editar → nombre «Ferretería» | Ficha y lista muestran el nombre nuevo; siguen 6 | ✅ sigue siendo la N.º 6 (`g5_p05_editada`) |
| P06 | Eliminar Ferretería (sin productos) y confirmar | Vuelve al listado con 5 | ✅ `g5_p06_*` |
| P07 | Intentar eliminar Material de oficina | Aviso «No se puede eliminar… 2 producto(s)»; no se borra | ✅ `g5_p07_no_eliminar` |
| P08 | Desactivar Mobiliario y abrir «Nuevo producto» | Mobiliario aparece «(inactiva)» y se rechaza al elegirla | ✅ `g5_p08_mobiliario_inactiva` |
| P09 | Recargar con `r` en Metro | Desaparecen los cambios; vuelven los 5 registros | ✅ reiniciando Expo Go (Metro en modo CI no recarga con `r`) · `g5_p09_recargada` |
| P10 | Abrir `inventarioReducer.ts` y señalar cada `return` | Objetos y arreglos nuevos; nunca `push` ni `splice` | ✅ revisado en código y con aserciones |

`npx tsc --noEmit` termina sin errores. El reducer y `validarCategoria` se comprobaron con aserciones (crear,
código repetido, editar el mismo `id`, eliminar con y sin productos, inmutabilidad del estado anterior).

## Corrección posterior a las pruebas

Al probar se vio que, tras guardar o eliminar, «atrás» mostraba otra vez la misma pantalla: `router.replace` dejaba una copia en la pila (el código de ParkFlow360 hace lo mismo). Ahora las pantallas usan `volver()` (`src/utils/navegacion.ts`): `router.back()` si hay historial y `replace` solo si se entró por un enlace. Re-probado: tras crear → listado y atrás → Inicio; tras editar → ficha y atrás → listado; tras eliminar → listado y atrás → Inicio; edición abierta por enlace sin historial → al guardar va a la ficha y «← Volver» al listado.
