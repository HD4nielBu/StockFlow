# Guía 04 · Formularios móviles y validaciones

Adaptación de la Guía 04 de ParkFlow360 a StockFlow: un formulario controlado para dar de alta un producto y
elegir su categoría. **No guarda nada**: el botón solo muestra una confirmación. El guardado en memoria llega en la
Guía 06 y el `POST /api/productos` en la Guía 10. El respaldo previo es el commit de la Guía 03.

## Ficha de adaptación (capítulo 7)

| Elemento | ParkFlow360 | StockFlow |
|---|---|---|
| Entidad que se da de alta | Vehículo | Producto |
| Padre que se elige (FK) | Cliente · `clienteId` | Categoría · `categoriaId` |
| Campos | placa, marca, modelo | código, nombre, unidad de medida, stock mínimo, precio referencial |
| Normalización | placa en mayúsculas | código sin espacios y en mayúsculas (igual que `Producto.normalizarCodigo` en Java) |
| Ruta del formulario | `/vehiculos/nuevo` | `/productos/nuevo` |
| Contrato futuro | `POST /clientes/{id}/vehiculos` | `POST /api/productos` con `CrearProductoRequest` |

Los campos salen del DTO real del backend (`CrearProductoRequest`), no se inventan (paso 19). La descripción es
opcional y se deja para la edición.

## Reglas de `validarProducto` y su origen

| Campo | Regla en el móvil | Dónde la vuelve a validar el backend |
|---|---|---|
| `categoriaId` | Debe existir en la lista | `CategoriaNoEncontradaException` → 404 |
| `categoriaId` | La categoría debe estar activa | `CategoriaInactivaException` → 422 |
| `codigo` (RN-06) | Obligatorio, máximo 40, solo `A-Z 0-9 -` | `@NotBlank`, `@Size`, `@Pattern`; unicidad → 409 |
| `nombre` | Entre 2 y 140 caracteres | `@NotBlank`, `@Size(max = 140)` |
| `stockMinimoDefault` (RN-07) | Entero ≥ 0 | `@PositiveOrZero` y `ck_producto_stock_minimo` |
| `precioReferencial` | Opcional, ≥ 0 y con hasta 2 decimales | `@PositiveOrZero`, `@Digits(10, 2)` |

La unicidad del código (RN-06) **no** se valida en el móvil: solo PostgreSQL conoce todos los códigos.

## Archivos

| Operación | Archivo | Responsabilidad |
|---|---|---|
| CREAR | `src/domain/validaciones.ts` | Reglas puras: `validarProducto`, `normalizarCodigo` y `aProductoNuevo` (texto → contrato con números) |
| CREAR | `src/components/ProductoForm.tsx` | Formulario controlado: estado, mensajes y entrega de datos correctos al padre |
| CREAR | `src/app/productos/nuevo.tsx` | Pantalla de alta: solo `Alert.alert`, sin persistir |
| MODIFICAR | `src/app/productos/index.tsx` | Botón «+ Formulario nuevo producto» |
| MODIFICAR | `src/app/_layout.tsx` | Título de la ruta `productos/nuevo` |

Diferencia con el código de la guía: en ParkFlow360, al escribir después de un intento fallido se borran *todos* los
mensajes. Aquí se recalculan, así que desaparece solo el error del campo corregido.

## Pruebas de aceptación (capítulo 5)

Ejecutadas el 2026-12-06 en el emulador Android 15 (API 35, Pixel 7) con Expo Go, manejando la app con `adb` (`uiautomator` para leer la pantalla). Evidencias en `evidencias/guia-04/`. Los textos se escribieron sin tildes porque `adb shell input text` no las admite.

Se probó sobre el código de la Guía 06, así que el botón se llama «Guardar producto LOCAL» y **guarda** en vez de mostrar una alerta: P04 y P05 se comprobaron con el producto guardado.

| ID | Acción | Resultado esperado | Resultado |
|---|---|---|---|
| P01 | Productos → «+ Formulario nuevo producto» | Pantalla «Nuevo producto» con categoría y campos | ✅ `g4_p01_formulario` |
| P02 | Pulsar «Revisar datos» sin tocar nada | Errores en categoría, código y nombre | ✅ `g4_p02_errores` |
| P03 | Código `PRD OFI 003` (con espacios) | Se rechaza: solo letras, números y guiones | ✅ `g4_p03_codigo_espacios` (el error cambia al escribir) |
| P04 | Material de oficina, ` prd-ofi-003 `, «Cuaderno», mínimo 5, precio 12.5 | Confirmación con `PRD-OFI-003` en mayúsculas | ✅ guardado como `PRD-OFI-003`, mínimo 5, precio 12.50 (`g4_p04_*`) |
| P05 | Volver a Productos | Siguen los 5 productos de ejemplo | ✅ tras recargar vuelven los 5 (`g5_p09_recargada`) |
| P06 | Elegir Mobiliario (sin productos) y datos válidos | Confirmación con categoría 5 | ✅ igual que P01 de la Guía 06 (`g6_p01_*`) |
| P07 | Elegir Tecnología (inactiva) | «La categoría está inactiva…» | ✅ `g4_p07_categoria_inactiva` |
| P08 | Nombre «A» y stock mínimo `-1` | Se rechazan ambos sin borrar el código escrito | ✅ el código escrito se conserva (`g4_p08_nombre_y_minimo`) |
| P09 | Precio `1.234` | Se rechaza: hasta 2 decimales | ✅ `g4_p09_precio_decimales` |
| P10 | Abrir el teclado y bajar al último campo | La pantalla se desplaza (`ScrollView`) | ✅ con el teclado abierto se llega al botón desplazando |

`npx tsc --noEmit` termina sin errores.

Se detectó en la tarjeta de categoría el texto viejo «producto(s) en los datos de ejemplo», que ya no es cierto desde la Guía 05: ahora dice «producto(s)».
