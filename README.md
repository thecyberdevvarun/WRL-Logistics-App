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
