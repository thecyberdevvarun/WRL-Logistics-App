# WRL Logistic App (Android)

Native Kotlin + Jetpack Compose port of the WRL Dispatch Scanner web app. Talks to the existing Express/MSSQL backend (same 7 endpoints).

## Run it
1. Start the backend (`cd backend && npm install && npm run dev`). It listens on port 3000 on all interfaces.
2. Open this folder in Android Studio, let Gradle sync, press Run.
3. On first launch the **Server address** dialog opens (also: gear icon, top-right).
   - Emulator: `10.0.2.2:3000`
   - Real phone / scanner gun on the same Wi-Fi: your PC's LAN IP, e.g. `192.168.1.20:3000` (allow port 3000 in the PC firewall)
   - Tap **Test** to hit `/health` before saving.

## Scanners
Handheld (keyboard-wedge) scanners type the code and press Enter -> the scan is submitted. The on-screen keyboard's Done key does the same.

## Layout
- `data/` – `ApiClient` (HttpURLConnection + org.json, no extra libs), `Repository` (one fn per endpoint), models, server-address settings
- `viewmodel/` – state + logic of the three pages (FG Unloading, Truck Loading, Export)
- `ui/` – theme (web palette), components (scan field with laser sweep), screens
- `WRLApp.kt` – header, bottom tabs, toasts, settings dialog
