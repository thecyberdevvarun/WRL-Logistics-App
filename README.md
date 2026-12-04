<<<<<<< HEAD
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
=======
# WRL Logistics System Backend

Maps to the 3 processes in your flow diagram:

- **Process 01 – FG Unloading Stage** → `DispatchUnloading`
- **Process 02 – Truck Loading Stage** → `TempDispatch` + `Tracking_Document`
- **Process 03 – Export Dispatch Record** → `DispatchMaster`

## Setup

```bash
cd backend
npm install
cp .env   # fill in your MSSQL server details
npm run dev             # or: npm start
```

Server starts on `http://localhost:3000` (or your `PORT`). `GET /health` checks it's alive.

## Project structure

```
src/
  config/db.js          MSSQL connection pool (raw mssql driver)
  models/                One file per table, raw parameterized SQL
  controllers/            Request handling + business logic
  routes/                 Route definitions per process
  middlewares/errorHandler.js
  utils/asyncHandler.js
server.js
```

## API Endpoints

### Process 01 — FG Unloading
| Method | Endpoint | Body |
|---|---|---|
| POST | `/api/fg-unloading/scan` | `{ ModelName, FGSerialNo, AssetCode, BatchCode, ScannerNo }` |
| GET | `/api/fg-unloading` | — list all |
| GET | `/api/fg-unloading/:serial` | — lookup by FGSerialNo |

### Process 02 — Truck Loading (writes TempDispatch + Tracking_Document)
| Method | Endpoint | Body |
|---|---|---|
| POST | `/api/dispatch/scan` | `{ ModelName, FGSerialNo, AssetCode, ModelCode, Session_ID, Document_ID, AddedBy, EwayBill_No, Vehicle_ID, Vehicle_No, Location, Type, DockNo }` |
| GET | `/api/dispatch/:documentId` | — current Tracking_Document header + staged items |

`Vehicle_No` is required only on the **first** scan for a given `Document_ID` (that's when the `Tracking_Document` header row is created). Every scan after that just appends to `TempDispatch` and increments `Tracking_Document.Count`.

### Process 03 — Export Dispatch Record
| Method | Endpoint | Body |
|---|---|---|
| POST | `/api/export` | `{ Document_ID }` |
| GET | `/api/export/:documentId` | — list exported DispatchMaster rows |

Export moves every `TempDispatch` row for that `Document_ID` into `DispatchMaster`, clears the staging rows, and sets `Tracking_Document.LatestStatus = 'Exported'`.
>>>>>>> de584267393175163658b3a1f548d209416e3699
