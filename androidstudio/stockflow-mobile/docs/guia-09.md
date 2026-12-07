# Guía 09 · CRUD real de categorías: React Native, Spring Boot y PostgreSQL

Adaptación de la Guía 09 de ParkFlow360 (CRUD remoto de Clientes) a StockFlow: una sección **«Datos REST
persistidos»** (`/remoto`) donde las categorías se listan, consultan, crean, editan y eliminan **en PostgreSQL** a
través de `/api/categorias`. Las pantallas locales de las Guías 05–07 (`/categorias`, `/productos`) no cambian:
siguen en memoria. Productos remotos y la relación 1:N llegan en la Guía 10.

Requiere lo mismo que la Guía 08: `docker compose up -d`, `mvn spring-boot:run` y `.env` con
`EXPO_PUBLIC_API_URL=http://10.0.2.2:8080/api`.

## Ficha de adaptación (capítulo 7)

| Elemento | ParkFlow360 | StockFlow (contrato real de `CategoriaController`) |
|---|---|---|
| Entidad padre · PK | Cliente · `id` | Categoría · `categoria_id` (en JSON `id`) |
| Rutas REST | `/api/clientes` | `GET/POST /api/categorias`, `GET/PUT/DELETE /api/categorias/{id}` |
| DTO de respuesta | `{id, nombre, correo, activo, version}` | `CategoriaResponse {id, codigo, nombre, descripcion, activo}` |
| Alta | `ClienteFormValue` | `CrearCategoriaRequest {codigo, nombre, descripcion}`: sin `activo`, nace activa → 201 |
| Edición | `{…valor, version}` | `ActualizarCategoriaRequest {codigo, nombre, descripcion, activo}` → 200 |
| Unicidad → 409 | correo | código y nombre (`CategoriaDuplicadaException`, `uq_categoria_*`) |
| Padre con hijos → 409 | cliente con vehículos | categoría con productos (`CategoriaConProductosException`, ADR-004) |
| Concurrencia | `version` → 409 | **No existe** en StockFlow (ver P08) |
| Pantallas | `/remoto/clientes/…` | `/remoto/categorias/…` |

Entidad hija para la Guía 10: Producto · PK `producto_id` · FK `categoria_id` · editables `codigo, nombre,
descripcion, unidadMedida, stockMinimoDefault, precioReferencial, activo`.

## Archivos

| Operación | Archivo | Responsabilidad |
|---|---|---|
| CREAR | `src/infra/http/categoriasApi.ts` | DTO tipados del backend y `listar / obtener / crear / editar / eliminar` |
| CREAR | `src/app/remoto/index.tsx` | Menú del área persistida |
| CREAR | `src/app/remoto/categorias/index.tsx` | `GET` al recibir el foco, «↻ Recargar», carga y error visibles |
| CREAR | `src/app/remoto/categorias/nuevo.tsx` | `POST`; mientras espera, el botón dice «Enviando al servidor…» y se bloquea |
| CREAR | `src/app/remoto/categorias/[id].tsx` | `GET /{id}` al recibir el foco; `DELETE` con confirmación |
| CREAR | `src/app/remoto/categorias/editar/[id].tsx` | Precarga con `GET` y guarda con `PUT` |
| MODIFICAR | `src/components/CategoriaForm.tsx` | Props `ocupado` (bloquea el botón) y `mostrarActivo` (el alta remota no lo envía) |
| MODIFICAR | `src/infra/http/apiClient.ts` | En un 400 muestra también `fieldErrors` (qué campo rechazó Bean Validation) |
| MODIFICAR | `src/components/ReturnButton.tsx`, `src/app/_layout.tsx`, `src/app/index.tsx` | Destinos, títulos y enlace «Datos REST persistidos» |

Diferencias con el código de la guía:

- **Ficha remota recarga al volver.** En la prueba P04 se vio que, tras guardar una edición, la ficha seguía con el
  nombre viejo: ParkFlow carga en `useEffect` una sola vez. Ahora usa `useFocusEffect`, como el listado.
- En el formulario remoto no se pasa la lista de categorías para comprobar duplicados: la unicidad la decide el
  servidor (409) y así se demuestra en P06. Las reglas de formato (longitud, patrón del código) sí se validan antes.
- Tras guardar o eliminar se usa `volver()` (Guía 06) en vez de `router.replace`.

## Pruebas de aceptación (capítulo 5)

Ejecutadas el 2026-12-06 con PostgreSQL en Docker, el backend con `mvn spring-boot:run` y el emulador Android 15
(API 35). Estado inicial de la base: 4 categorías (CAT-EPP, CAT-LIM, CAT-OFI, CAT-TEC). Evidencias en
`evidencias/guia-09/`.

| ID | Acción | Resultado esperado | Resultado |
|---|---|---|---|
| P01 | Datos REST persistidos → Categorías y `Invoke-RestMethod /api/categorias` | Mismo listado | ✅ las 4 en el mismo orden (`g9_p01_*`) |
| P02 | Apagar el backend y «↻ Recargar lista» | Error visible, pantalla usable | ✅ «No se pudo conectar…» y los botones siguen activos (`g9_p02_backend_apagado`) |
| P03 | Crear `cat-her` · «Herramientas» | 201 y aparece en la lista | ✅ id 5, `CAT-HER` en la app y en `GET`; el 201 se ve en `g9_p03_post_201.txt` |
| P04 | Editar el nombre y reiniciar la app | El cambio permanece | ✅ la ficha muestra el cambio al volver; tras cerrar Expo Go sigue; `SELECT` en PostgreSQL lo confirma (`g9_p04_*`) |
| P05 | Eliminar Material de oficina (tiene productos) | HTTP 409 | ✅ «HTTP 409: La categoría con id 1 tiene productos asociados…»; sigue en la base (`g9_p05_eliminar_409`) |
| P06 | Crear otra con código `cat-lim` | HTTP 409 por unicidad | ✅ «HTTP 409: Ya existe una categoría con el valor: CAT-LIM» (`g9_p06_codigo_duplicado`) |
| P07 | Abrir `/remoto/categorias/999999` | HTTP 404 | ✅ «HTTP 404: No existe la categoría con id: 999999» (`g9_p07_404`) |
| P08 | Actualizar con versión obsoleta | El segundo PUT recibe 409 | **No aplica** (decisión del equipo, opción A): el backend no tiene campo `version`. Se comprobó que dos PUT desde la misma lectura reciben 200 y **gana el último** (`g9_p08_ultima_edicion_gana.txt`). Mejora pendiente: `@Version` + migración Flyway + 409 en `GlobalExceptionHandler` |
| N09 | El listado remoto muestra datos locales | Debe mostrar los de PostgreSQL | ✅ muestra 4 (la base), no las 5 locales |
| N10 | 404 al guardar | Mensaje claro | ✅ categoría borrada por fuera mientras se editaba → «HTTP 404: No existe la categoría con id: 6» (`g9_n10_guardar_404`) |
| N11 | 409 por dato repetido | Mensaje del servidor | ✅ ver P06 |
| N12 | Crear queda cargando | El botón se libera tras el error | ✅ después de un 409 o 404 el botón vuelve a «Guardar…» (`finally`) |

Limpieza: CAT-HER se eliminó desde la app (DELETE → la lista vuelve a 4 y `GET /5` da 404). La base quedó como al
inicio. Regresión: la sección local sigue con sus 5 categorías y Diagnóstico responde 200. `npx tsc --noEmit` sin
errores.

## Defensa: camino de una pulsación (crear categoría)

1. **TextInput** (`CategoriaForm`): cada tecla actualiza el estado `form` (componente controlado).
2. **Validación** (`validarCategoria`): obligatorios, longitud y patrón del código; si falla, el mensaje aparece
   bajo el campo y no se envía nada.
3. **Pantalla** (`remoto/categorias/nuevo.tsx`): marca `guardando` (botón bloqueado) y llama al servicio.
4. **Servicio** (`categoriasApi.crear`): arma `CrearCategoriaRequest` y lo pasa a `apiRequest`.
5. **Cliente HTTP** (`apiClient`): `POST http://10.0.2.2:8080/api/categorias` con JSON y 10 s de espera.
6. **API** (`CategoriaController` → `CategoriaService`): Bean Validation, normaliza el código y aplica la unicidad.
7. **Persistencia**: el adaptador JPA hace `INSERT`; PostgreSQL asigna `categoria_id` y aplica `uq_categoria_codigo`.
8. **Respuesta**: 201 con `CategoriaResponse`, o 409/400 con `ApiErrorResponse`, que el cliente convierte en
   mensaje.
9. **Refresco**: `volver()` regresa al listado y `useFocusEffect` vuelve a pedir `GET /api/categorias`.
