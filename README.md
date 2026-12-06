# WRL Dispatch Scanner (React Native)

React Native (Expo, TypeScript) port of the native Kotlin/Compose **WRL Logistic App**. It talks to the same
Express/MSSQL backend (same 7 endpoints) and keeps every behaviour of the original: FG Unloading, Truck Loading
(start/resume session, duplicate guard, vehicle check), Export (with confirmation), runtime server address,
and handheld-scanner (keyboard-wedge) support.

| Home | FG Unloading | Truck Loading | Export |
|---|---|---|---|
| ![](docs/screenshots/home.png) | ![](docs/screenshots/fg-unloading.png) | ![](docs/screenshots/truck-loading.png) | ![](docs/screenshots/export.png) |

## What's new vs. the Kotlin app
- Redesigned UI: amber-on-ink identity, Space Grotesk + JetBrains Mono, workflow timeline, live counter, laser-sweep scan field, success/error haptics.
- **Live server status** in the header and on Home (pings `/health`, shows latency, re-checks every 30 s).
- **Scanner-gun mode** (Settings): keeps the on-screen keyboard hidden so a handheld scanner can type into the focused field.
- Pull-to-refresh on recent scans; double-scan protection (a second Enter can't submit twice).
- New brand icon: adaptive + Android 13 themed (monochrome) + splash. Sources in `design/`.

## Run it
```bash
npm install
npx expo start            # scan the QR with Expo Go for a quick look, or press "a" for an emulator
npm run typecheck && npm test
```
First launch asks for the server address (`192.168.1.20:3000`; emulator: `10.0.2.2:3000`). Use **Test** to hit `/health`.
Plain `http://` to a LAN server is enabled on purpose (`usesCleartextTraffic`, see `app.config.ts`).

## Build an APK with GitHub Actions
Push this folder to a GitHub repo — `.github/workflows/android-apk.yml` does the rest:

| Event | Result |
|---|---|
| push to `main`/`master`, PR, or **Run workflow** button | typecheck + tests, then an APK under **Actions → the run → Artifacts** |
| push a tag, e.g. `git tag v1.0.0 && git push --tags` | same, plus a **GitHub Release** with the APK attached |

The APK is built for `armeabi-v7a` + `arm64-v8a` (covers older 32-bit handheld scanners and modern phones).
`versionCode` = the run number, so each build installs over the previous one.

### Signing
Out of the box the APK is signed with the standard debug key — it installs and runs everywhere.
For a production key (needed to *update* an app signed with it later), add these **repo secrets**
(Settings → Secrets and variables → Actions) and the workflow re-signs automatically:

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 release.keystore` |
| `ANDROID_KEYSTORE_PASSWORD` | keystore password |
| `ANDROID_KEY_ALIAS` | key alias |
| `ANDROID_KEY_PASSWORD` | key password (optional if same as keystore) |

Create a keystore once and **back it up** — losing it means users must uninstall to update:
```bash
keytool -genkeypair -v -storetype PKCS12 -keystore release.keystore -alias wrl \
  -keyalg RSA -keysize 2048 -validity 10000
```

## Project layout
```
App.tsx                 shell: fonts, splash, tabs, hooks, settings dialog
app.config.ts           name, package id, icon/splash, cleartext HTTP, versionCode from CI
src/api/                client (fetch + timeouts), repository (1 fn per endpoint), models, url helpers
src/state/              useFgUnloading / useTruckLoading / useExport (the old ViewModels), toast, server status
src/components/         Logo, Button, TextField, ScanInput (laser), CounterCard, TabBar, Dialogs, ...
src/screens/            Home, FgUnloading, TruckLoading, Export
design/                 icon SVG sources + generate-icons.mjs
__tests__/              url / time / API-layer tests (incl. ports of UrlUtilsTest.kt)
```
Change the app id / name in `app.config.ts` (`android.package`, `name`). The native `android/` folder is generated in CI and git-ignored.
