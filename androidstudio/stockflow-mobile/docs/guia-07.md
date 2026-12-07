# Guía 07 · Arquitectura móvil: dominio, adaptadores, hooks y contratos

Adaptación de la Guía 07 de ParkFlow360 a StockFlow. No agrega pantallas: separa las **reglas de negocio** (dominio),
el **acceso a datos** (contrato + adaptador) y la **presentación** (hook + pantallas), para que en la Guía 09 se
pueda cambiar `demoData` por la API REST sin tocar las reglas. Todavía **no** usa backend ni PostgreSQL. El estado
editable sigue en el reducer de la Guía 05. El respaldo previo es el commit de la Guía 06.

## Ficha de adaptación (capítulo 7)

| ParkFlow360 | StockFlow |
|---|---|
| `domain/parkingRules.ts` | `src/domain/inventarioRules.ts` |
| `puedeEliminarCliente` | `puedeEliminarCategoria` (ADR-004 → 409 en el backend) |
| `placaOcupada` | `codigoOcupado` (RN-06 y `uq_categoria_codigo` → 409), sirve para productos y categorías |
| `clienteExiste` | `categoriaExiste` (FK `producto.categoria_id`) |
| `vehiculosDe` | `productosDe` (relación 1:N) |
| `ParkingRepository` | `InventarioRepository` en `src/domain/contracts.ts` |
| `ParkingLocalRepository` | `src/infra/local/InventarioLocalRepository.ts` |
| `useParkingStats` | `src/hooks/useInventarioStats.ts` |
| Clientes sin vehículos | Categorías sin productos |

## Archivos

| Operación | Archivo | Responsabilidad |
|---|---|---|
| CREAR | `src/domain/inventarioRules.ts` | Reglas puras; solo importa tipos de `models/` |
| CREAR | `src/domain/contracts.ts` | Interfaz `InventarioRepository`: `listarCategorias`, `buscarCategoria`, `listarProductos(categoriaId?)`, todas `async` como lo será HTTP |
| CREAR | `src/infra/local/InventarioLocalRepository.ts` | Implementa el contrato leyendo `demoData` (devuelve copias) |
| CREAR | `src/hooks/useInventarioStats.ts` | `useMemo` sobre `categorias` y `productos`: totales y categorías sin productos |
| MODIFICAR | `src/state/inventarioReducer.ts` | Usa las reglas del dominio; se quitan `tieneProductos` y `existeCategoria` |
| MODIFICAR | `src/app/index.tsx` | Indicadores desde el hook; tarjeta «Categorías sin productos» |
| MODIFICAR | `src/app/categorias/index.tsx`, `categorias/[id].tsx` | `productosDe` en vez de repetir el `filter` |

Diferencia con la guía: ParkFlow360 pide **reemplazar** el reducer completo. Aquí se **modificó**, porque el de
ParkFlow no tiene clave única en la entidad padre (el cliente no tiene código), y pegarlo habría quitado la
comprobación de código de categoría repetido que StockFlow agregó en la Guía 05.

## Pruebas de aceptación (capítulo 5)

Ejecutadas el 2026-12-06 en el emulador Android 15 (API 35) con Expo Go, manejando la app con `adb`. Las pruebas de
código se comprobaron con un script de aserciones (reglas, reducer, repositorio y dependencias del dominio).
Evidencias en `evidencias/guia-07/`.

| ID | Acción | Resultado esperado | Resultado |
|---|---|---|---|
| P01 | Abrir `inventarioRules.ts` | Funciones separadas para código, categoría y productos | ✅ 4 funciones puras, probadas con casos válidos e inválidos |
| P02 | Buscar `expo-router` en `src/domain` | Ninguno | ✅ el script verifica que `domain/` solo importa `../models/` |
| P03 | Leer `InventarioRepository` | Interfaz que dice qué, no cómo | ✅ sin `fetch`, Expo ni Android |
| P04 | Examinar `InventarioLocalRepository` | Los datos salen de `demoData` | ✅ 5 categorías, 5 productos, `buscarCategoria(99)` → `null` |
| P05 | Crear y eliminar un producto y volver a Inicio | Cambian los indicadores | ✅ 5/5/1 → crear en Mobiliario 5/6/0 → eliminar 5/5/1 (`g7_p05_*`) |
| P06 | Buscar `codigoOcupado` en el reducer | El reducer llama a la regla | ✅ crear y editar productos y categorías; probado con aserciones |
| P07 | ¿Dónde iría un mapper DTO → modelo? | En infraestructura, nunca en la pantalla | ✅ `src/infra/http/mappers/` (Guía 09): convierte el JSON del backend al `Producto` del móvil |
| N08 | Ciclo de imports | El dominio no importa app, hooks ni componentes | ✅ verificado por el script |
| N09 | Hook fuera de componente | Solo se llama en un componente | ✅ único uso: `InicioScreen` |
| N10 | Contador no cambia | El hook depende de `categorias` y `productos` | ✅ ver P05; crear la categoría CAT-HER → 6 categorías, 2 sin productos (`g7_reg_categoria_nueva`) |
| N11 | Repositorio devuelve datos viejos | Lee `demoData`, no el estado editado | ✅ con 6 productos en el estado, el repositorio sigue devolviendo 5 |

Regresión de las Guías 05 y 06 tras mover las reglas: las tarjetas siguen contando productos, Material de oficina
muestra 2 y no se deja eliminar (`g7_reg_no_eliminar`), y el código de categoría repetido se rechaza.

`npx tsc --noEmit` termina sin errores.
