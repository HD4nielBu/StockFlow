# Ejecutar en PowerShell DESDE la raíz del proyecto Expo: .\scripts\verificar_entrega.ps1
# Se detiene en el primer paso que falle.
$ErrorActionPreference = 'Stop'
function Paso($titulo, [scriptblock]$accion) {
  Write-Host $titulo -ForegroundColor Cyan
  & $accion
  if ($LASTEXITCODE -ne 0) { throw "Falló: $titulo" }
}
Paso 'Paso 1: revisar dependencias (npm ls)' { npm ls --depth=0 }
Paso 'Paso 2: validar tipos (tsc)' { npx tsc --noEmit }
Paso 'Paso 3: pruebas de dominio (vitest)' { npx vitest run }
Paso 'Paso 4: salud de Expo (expo-doctor)' { npx expo-doctor }
Write-Host 'Todo aprobado. Falta probar emulador y backend a mano (CONTROL_QA.md).' -ForegroundColor Green
