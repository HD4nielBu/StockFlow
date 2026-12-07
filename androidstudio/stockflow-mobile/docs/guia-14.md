# Guía 14 · Pruebas automáticas (Vitest) y control de calidad

Adaptación de la Guía 14 de ParkFlow360 a StockFlow. Una batería de **25 pruebas unitarias** con Vitest corre en la
PC en menos de un segundo, sin Android ni red. Se suma `CONTROL_QA.md`, con los niveles de prueba, la secuencia
reproducible y el formato de evidencia.

## Archivos

| Operación | Archivo | Responsabilidad |
|---|---|---|
| INSTALAR | `npm install --save-dev vitest vite --legacy-peer-deps` | Vitest 5 y su par `vite` (con `--legacy-peer-deps` npm no instala los pares; ver «Fallos encontrados») |
| CREAR | `tests/dominio.test.ts` | 14 pruebas: relación 1:N, eliminar padre con o sin hijos, código repetido, FK, siguiente ID, reducer (incluida la **inmutabilidad**) y `cambiosEnServidor` de la Guía 12, que hasta ahora solo estaba probada a mano |
| CREAR | `tests/validaciones.test.ts` | 11 pruebas: normalizar el código, formulario correcto, FK, categoría inactiva, RN-06, formato del código, RN-07, precio, nombre repetido, código vacío |
| CREAR | `CONTROL_QA.md` | Niveles, secuencia mínima y formato de evidencia |
| MODIFICAR | `package.json` | Script `"test": "vitest run"`; versiones alineadas con el SDK 58 (`expo install --fix`) |
| MODIFICAR | `tsconfig.json` | `extends: "expo/tsconfig.base.json"` (con extensión) |

`tests/` está en la raíz del proyecto, no en `src/app`: ahí cada archivo sería una ruta de expo-router.

## Pruebas de aceptación (capítulo 5)

Ejecutadas el 2026-12-06. Evidencias en `evidencias/guia-14/`.

| ID | Acción | Resultado esperado | Resultado |
|---|---|---|---|
| P01 | `npx vitest run` | Casos ejecutados y aprobados | ✅ 2 archivos, **25 passed**, 316 ms (`g14_p01_vitest_ok.txt`) |
| P02 | Cambiar una expectativa correcta (Material de oficina tiene **3** productos) | Falla con esperado/obtenido | ✅ «AssertionError: expected [ …(2) ] to have a length of 3 but got 2», `1 failed / 24 passed` (`g14_p02_*`) |
| P03 | Restaurarla y volver a correr | Todo aprobado | ✅ 25 passed (`g14_p03_*`) |
| P04 | `npx tsc --noEmit` | Detecta errores de tipos sin el emulador | ✅ sin errores, antes y después de actualizar paquetes |
| P05 | `npx expo-doctor` | Informe de compatibilidad | ✅ 19/20 checks: 8 paquetes desactualizados **dentro del SDK 58** (`expo` 58.0.16 → ~58.1.1, `react-native` 0.88.0 → 0.88.1, `expo-router`, etc.) (`g14_p05_expo_doctor.txt`) |
| P06 | Abrir la API con el backend apagado | Error explicativo | ✅ «No se pudo conectar: revisa que el backend esté encendido…» (`g14_p06_*`) |
| P07 | Eliminar una categoría con productos desde la app y desde la API | Ambos rechazados | ✅ los dos con «HTTP 409: La categoría con id 1 tiene productos asociados…» (`g14_p07_app_409`, `g14_p07_api_409.txt`) |
| P08 | Documentar una prueba fallida con captura, causa y corrección | Evidencia repetible | ✅ ver «Fallos encontrados» (los dos de esta guía y los dos de la Guía 13) |
| N09 | `vitest` no encontrado | Instalarlo | ✅ antes de instalarlo: «npx canceled due to missing packages… ["vitest@5.1.2"]» (`g14_n09_*`) → `npm install --save-dev vitest` |
| N10 | Una prueba importa `react-native` | Debe fallar: no se ejecuta en Node | ✅ prueba temporal con `import { Platform } from 'react-native'` → «RolldownError: Parse failure» (el código de RN usa Flow). Se borró (`g14_n10_*`) |
| N11 | TypeScript aprueba y la app falla | Probar también en el emulador | ✅ caso real de la Guía 13: el multipart `{uri, name, type}` y `<Image headers>` **pasaban `tsc`** y fallaban en Android. Por eso la secuencia de `CONTROL_QA.md` incluye el emulador |
| N12 | Expo doctor marca paquetes incompatibles | Corregir dentro del SDK | ✅ `npx expo install --fix` → **20/20 checks passed**; después, `tsc` sin errores, 25/25 en Vitest y la app abre en el emulador (P06 y P07 se hicieron con las versiones nuevas) (`g14_n12_*`) |

## Fallos encontrados (P08: causa y corrección)

| # | Síntoma (repetible) | Causa | Corrección |
|---|---|---|---|
| 1 | `npx vitest run` → «Cannot find package 'vite'» | El proyecto se instala con `--legacy-peer-deps` (conflicto previo `react`/`react-dom`) y en ese modo npm **no instala dependencias pares**; `vite` es par de Vitest 5 | `npm install --save-dev vite@"^6.4.0 \|\| ^7.0.0 \|\| ^8.0.0"` (rango que pide `vitest`) |
| 2 | Las dos suites fallan antes de ejecutar: «TSCONFIG_ERROR Failed to load tsconfig 'expo/tsconfig.base'» | Vite (oxc) no resuelve el `extends` sin extensión del paquete `expo`; `tsc` sí | `tsconfig.json` → `"extends": "expo/tsconfig.base.json"`; `tsc` sigue sin errores |
| 3 | Guía 13: subir una foto → «No se pudo conectar» | SDK 58: el `fetch` global es `expo/fetch`, que no acepta la parte `{uri, name, type}` («Unsupported FormDataPart implementation») | `formData.append('foto', new File(uri))` de `expo-file-system` (captura y detalle en `guia-13.md`) |
| 4 | Guía 13: la ficha dice «Sin foto» aunque la foto existe | `<Image>` no envía `Authorization` en Android → 401 | Descargar con `File.downloadFileAsync(…, { headers })` y mostrar el archivo |

## Alcance

Como advierte la guía, Vitest cubre las funciones puras. No reemplaza las pruebas end-to-end automatizadas en el
emulador (siguen siendo manuales, con capturas), las pruebas de seguridad de un IAM real ni las de rendimiento en
varios dispositivos. El backend no cambió en esta guía (sus 80 pruebas de la Guía 13 siguen siendo la referencia).
