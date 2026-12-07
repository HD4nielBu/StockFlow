# StockFlow en teléfonos reales: Android (APK) y iPhone (IPA)

## 1. Conectar un teléfono real al backend (Android e iPhone)

En el emulador la app usa `http://10.0.2.2:8080/api` (la PC anfitriona). **En un teléfono real esa dirección no existe.**
La URL del servidor se cambia dentro de la app, sin recompilar:

1. La PC con el backend y el teléfono deben estar en la **misma red Wi-Fi**.
2. En la PC: `ipconfig` → anotar la «Dirección IPv4» del adaptador Wi-Fi (ej. `192.168.1.50`).
3. Abrir el puerto 8080 en el firewall de Windows (una sola vez, PowerShell **como administrador**):
   ```powershell
   New-NetFirewallRule -DisplayName "StockFlow API 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow -Profile Private
   ```
   La red Wi-Fi debe estar marcada como **Privada** en Windows (Configuración → Red → propiedades).
4. Arrancar el backend como siempre (Spring escucha en todas las interfaces).
5. En el teléfono: StockFlow → **Diagnóstico** → escribir `http://192.168.1.50:8080` → «Guardar URL del servidor»
   → «Probar GET /health» debe responder `HTTP 200`. La URL queda guardada en el teléfono.
6. «Restablecer a la de fábrica» vuelve a `10.0.2.2` (emulador).

Comprobación desde el navegador del teléfono: `http://192.168.1.50:8080/api/health` debe mostrar un JSON.
Si no abre ahí, el problema es red o firewall, no la app. Redes de universidad o con «aislamiento de clientes»
suelen bloquear la comunicación entre equipos: usar el hotspot del celular o un router propio.

## 2. APK en un celular Android de otra persona

1. Copiar `dist/stockflow-1.0.0-preview.apk` al celular (cable, Drive, WhatsApp como documento).
2. Abrirlo y permitir «Instalar apps desconocidas» para la app que lo abre (Archivos, Chrome…).
3. Configurar la URL del servidor como en la sección 1.

El APK de `dist/` permite `http` (sin certificado) con `usesCleartextTraffic` y trae las arquitecturas
**arm64-v8a** (celulares reales) y **x86_64** (emulador); pesa ~48 MB. Para recompilarlo ver `ENTREGA_FINAL.md`.

## 3. IPA para iPhone (sin Mac y sin pagar)

Windows no puede compilar iOS. El IPA se compila **gratis en un Mac de GitHub Actions** y se instala con **Sideloadly**
usando un Apple ID normal. Límites del Apple ID gratuito: la app **dura 7 días** (luego se reinstala o se renueva) y
máximo 3 apps instaladas así a la vez.

### Compilar
1. Subir el repositorio a GitHub (rama con `.github/workflows/ios-ipa.yml`).
2. GitHub → pestaña **Actions** → «IPA iOS (sin firmar)» → **Run workflow** → escribir la URL del backend
   (ej. `http://192.168.1.50:8080/api`; se puede cambiar luego en la app) → Run.
3. Esperar ~15–30 min. Al terminar, abrir la ejecución y descargar el artefacto **StockFlow-ipa** (zip con `StockFlow.ipa`).

Los minutos de macOS son gratis en repositorios públicos; en privados consumen la cuota gratuita 10 veces más rápido.

### Instalar en el iPhone desde Windows
1. Instalar **iTunes** e **iCloud** desde apple.com (no la versión de Microsoft Store): Sideloadly los necesita.
2. Instalar **Sideloadly** (sideloadly.io).
3. Conectar el iPhone por cable y aceptar «Confiar en este ordenador».
4. Arrastrar `StockFlow.ipa` a Sideloadly, escribir el Apple ID → Start (pide la contraseña; si tiene doble factor, el código).
5. En el iPhone:
   - Ajustes → Privacidad y seguridad → **Modo de desarrollador** → activar (reinicia).
   - Ajustes → General → **VPN y gestión de dispositivos** → el Apple ID → Confiar.
6. Abrir StockFlow → Diagnóstico → URL de la PC (sección 1).

A los 7 días la app deja de abrir: repetir el paso 4 (o activar el auto-refresh de Sideloadly).
