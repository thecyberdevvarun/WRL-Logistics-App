# WRL Logistic — React Native

React Native migration of the supplied WRL Logistic Android application. The project retains the original Express/MSSQL API contract and the three operational workflows: FG Unloading, Truck Loading and Export Dispatch.

## Features

- FG Unloading: Model Name, Scanner No, FG Serial No, Asset Code, Batch Code, scan submit and recent scan history.
- Truck Loading: document/session setup, resume existing document, vehicle/dock/e-way bill/location/type metadata, duplicate serial prevention, scan submission and session refresh.
- Export Dispatch: load a document, review staged items, confirmation before export, and view exported records.
- Runtime API URL setting persisted locally.
- Warehouse-oriented dark UI with large scan targets.
- Zebra DataWedge keyboard-wedge scanning support.
- GitHub Actions debug APK build.

## Requirements

- Node.js 20
- Java 17 for Android builds
- Android SDK (GitHub Actions installs the build environment)
- Zebra MC9300 or compatible Android device for hardware testing

## Run locally

```bash
npm install
npx expo prebuild --platform android
npx expo run:android
```

To build from Android Studio/command line after prebuild:

```bash
cd android
./gradlew assembleDebug
```

APK output:
`android/app/build/outputs/apk/debug/app-debug.apk`

## GitHub Actions APK

1. Create a GitHub repository, for example `WRL-Logistic-App`.
2. Extract this ZIP and push the project contents to the repository's `main` branch.
3. Open **Actions** → **Build Android APK**.
4. Wait for the workflow to complete successfully.
5. Open the completed workflow run and download the `WRL-Logistic-debug-apk` artifact.
6. Extract the artifact ZIP; install `app-debug.apk` on the Zebra device.

The workflow runs on every push to `main` or `master`, and can also be started manually with **Run workflow**.

## Configure backend

Open the app's Settings (gear icon) and enter the backend host. For example:

`http://192.168.1.20:3000/api`

The app adds `/api` if it is missing. The device and backend must be reachable over the warehouse LAN/Wi-Fi. The backend must expose the same endpoints as the supplied Android project:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` at server root | Test connection |
| POST | `/api/fg-unloading/scan` | Log an FG unloading scan |
| GET | `/api/fg-unloading` | Recent unloading scans |
| GET | `/api/dispatch/:documentId` | Load/resume dispatch document |
| POST | `/api/dispatch/scan` | Log a truck-loading scan |
| POST | `/api/export` | Move staged items to Dispatch Master |
| GET | `/api/export/:documentId` | Read exported records |

Payload key names are intentionally retained from the supplied app (for example `ModelName`, `FGSerialNo`, `Session_ID`, `Document_ID`, `AddedBy`, `Vehicle_No`).

## Zebra MC9300 scanner setup

This version receives barcode data through **DataWedge Keystroke Output**. It does not yet implement DataWedge Intent Output / a native broadcast receiver.

On the MC9300:

1. Open DataWedge.
2. Create or select a profile for `WRL Logistic`.
3. Associate the profile with this app (`com.example.wrllogisticapp`) after it is installed.
4. Enable **Barcode input**.
5. Enable **Keystroke output**.
6. Configure the scanner to send an **ENTER** key after each scan (suffix/terminator).
7. Disable unwanted prefix/suffix text.
8. Open FG Unloading or Truck Loading and tap the FG Serial Number field once. Scanning should type the barcode and submit it on ENTER.

The app attempts to keep the serial field focused after a successful scan. If the scanner profile sends TAB instead of ENTER, change the DataWedge action key/suffix to ENTER.

For unattended/background scanning when no text field is focused, add a dedicated native DataWedge Intent receiver in a subsequent iteration and test it on the exact MC9300 OS/DataWedge version.

## Important validation before production

- This package is a source migration and CI build setup; it has not been built on a GitHub runner or tested on a physical MC9300 in this environment.
- Confirm the actual Zebra Android version and DataWedge version.
- Confirm backend LAN reachability and the API's actual response JSON with a test document.
- The app uses HTTP support to match the supplied app's LAN backend configuration. For production, prefer HTTPS or a secured private network.
- The debug APK is for internal testing. For managed production rollout, configure signing and build a release APK/AAB.
- Do not commit signing keys, passwords, API secrets or production credentials.
