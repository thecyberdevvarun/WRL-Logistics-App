<div align="center">

<img src="docs/icon-preview.png" alt="WRL Logistic App icon" width="520" />

# WRL Logistic App

**A warehouse finished-goods (FG) scanning app for Android handhelds.**
Scan a cabinet label → validate it against two live SQL Server databases → log it, load it onto a truck, and complete the dispatch, all from the phone.

![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Kotlin](https://img.shields.io/badge/Kotlin-native%20module-7F52FF?logo=kotlin&logoColor=white)
![SQL Server](https://img.shields.io/badge/SQL%20Server-jTDS-CC2927?logo=microsoftsqlserver&logoColor=white)
![CI](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)

</div>

| Home | FG Unloading | FG Dispatch | Settings |
|---|---|---|---|
| ![Home](docs/screenshots/home.png) | ![FG Unloading](docs/screenshots/fg-unloading.png) | ![FG Dispatch](docs/screenshots/fg-dispatch.png) | ![Settings](docs/screenshots/settings.png) |

> Screenshots are from the browser preview, which runs on an in-memory **demo database**. The real app talks to SQL Server (see [How the database part works](#5-how-the-database-part-works)).

---

## Table of contents
1. [What problem it solves](#1-what-problem-it-solves)
2. [Features](#2-features)
3. [Architecture](#3-architecture)
4. [How it works: the two business flows](#4-how-it-works-the-two-business-flows)
5. [How the database part works](#5-how-the-database-part-works)
6. [Scanner handling](#6-scanner-handling)
7. [State management](#7-state-management)
8. [UI and design system](#8-ui-and-design-system)
9. [Build and CI/CD](#9-build-and-cicd)
10. [Testing and verification](#10-testing-and-verification)
11. [Getting started](#11-getting-started)
12. [Project structure](#12-project-structure)
13. [Engineering decisions and trade-offs](#13-engineering-decisions-and-trade-offs)
14. [Security notes](#14-security-notes)
15. [Limitations and roadmap](#15-limitations-and-roadmap)

---

## 1. What problem it solves

In the plant, finished goods (refrigerator cabinets) come off the line carrying a barcode label. Before one can leave on a truck the business has to be sure of four things:

- the label is real and the cabinet **exists** in the material master,
- it was **unloaded** (received) exactly once,
- it is **not** on QA hold or scrapped, and was not already dispatched,
- every cabinet on a truck is recorded against **one dispatch document** for that vehicle.

Operators do this standing at a dock with a **handheld scanner**, often with gloves on, on a Wi-Fi network that can drop. This app is that tool: one trigger pull per cabinet, instant accept/reject feedback, and every action written to the plant's SQL Server database.

It replaces an earlier version that was a native Kotlin/Compose app. This is a **React Native rewrite** of its UI, keeping the proven database logic and the same business rules.

**By the numbers:** ~2,800 lines of TypeScript, ~460 lines of Kotlin (the database module), 16 reusable UI components, 20 automated tests, 2 SQL Server databases, 2 business processes.

---

## 2. Features

**FG Unloading**
- Scan the FG label; the database validates and logs it.
- Live counters (Scanned / Rejected), a success card for the last item, and a recent-scans list with the result of each scan.
- **Tap any recent scan** to open a popup with its full detail: result, time, model, serial, asset code, scanner, and the exact label the scanner sent.

**FG Dispatch**
- Start or **resume** one *Open* session per vehicle (vehicle number + dock number).
- **One model per session by default:** the first FG scanned sets the session's model (the `FGMATERIAL` field of the label, read from the scan, no database lookup). A different model opens a *"Do you want to dispatch it?"* popup: **Yes** adds it, **No** skips it.
- Scan FG onto the session; a blocking error dialog explains any rejection.
- **Complete Dispatch** moves everything to the master table in one transaction.
- **Remove** an FG from an open session behind a supervisor PIN, with a confirmation.
- List of all open sessions, so a half-loaded truck can be picked up by anyone.

**Built for handhelds**
- Works with keyboard-wedge scanners with or without an Enter suffix (burst detection).
- *Scanner-gun mode* hides the on-screen keyboard.
- Vibration + error beep on rejection, haptics on success, big touch targets.
- Auto-refocus of the scan field after every scan.

**Operations**
- Settings (PIN-gated) holds both SQL logins, the device name, and a **Test connection** button that tells you which server failed.
- Live connection indicator in the header (status over latency, e.g. *Online / 54ms*).
- Logins are stored in Android's encrypted keystore.

---

## 3. Architecture

```mermaid
flowchart TB
    subgraph Phone["Android handheld"]
        UI["React Native UI<br/>(screens, components)"]
        State["State hooks<br/>useUnloading · useDispatch · useDbStatus"]
        Adapter["DbApi adapter<br/>src/db"]
        subgraph Native["Expo native module (Kotlin)"]
            Bridge["WrlDbModule.kt<br/>JS bridge"]
            Logic["Db.kt + Label.kt<br/>business rules + SQL"]
            Driver["jTDS JDBC driver"]
        end
        Store[("Encrypted settings<br/>expo-secure-store")]
    end
    DB1[("SQL Server<br/>WWMS<br/>read / write")]
    DB2[("SQL Server<br/>Material DB<br/>read-only")]

    UI --> State --> Adapter --> Bridge --> Logic --> Driver
    Driver -- "TCP 1433" --> DB1
    Driver -- "TCP 1433" --> DB2
    UI --> Store
```

There is **no application server** in the middle. The phone talks to SQL Server directly over the plant LAN.

| Layer | Responsibility | Where |
|---|---|---|
| **UI** | Screens and reusable components, no business logic | `src/screens`, `src/components` |
| **State** | One hook per process: scan lifecycle, counters, guards, toasts | `src/state` |
| **DB adapter** | One `DbApi` interface with two implementations (native / demo) | `src/db` |
| **Native module** | All SQL, validation rules, transactions, error mapping | `modules/wrl-db` |
| **Settings** | Logins, device name, scanner mode; encrypted on device | `src/storage` |

The UI never knows whether it is talking to the real database or the demo one. It only sees the `DbApi` interface, which is also what made the whole app testable without a database.

---

## 4. How it works: the two business flows

### 4.1 FG Unloading

```mermaid
sequenceDiagram
    actor Op as Operator
    participant UI as Unloading screen
    participant N as Native module
    participant M as Material DB
    participant W as WWMS DB
    Op->>UI: Pull scanner trigger (label text arrives)
    UI->>N: scanUnloading(label, deviceName)
    N->>N: Parse label, field 5 is the serial
    N->>M: Look up serial (MaterialBarcode JOIN Material)
    N->>W: Already in DispatchUnloading?
    N->>W: INSERT into DispatchUnloading
    N-->>UI: { ok, data: model, serial, asset }
    UI-->>Op: Green card, counters +1, list updated
```

Checks run in this order and stop at the first failure:

| # | Check | Operator sees | Also logged to |
|---|---|---|---|
| 1 | Label has the 6 `;`-separated fields | `Invalid FG Label Format` | `DispatchErrorLog` |
| 2 | Serial exists in the material master | `Invalid FG Serial Number` | `DispatchErrorLog` |
| 3 | Not already unloaded | `FG Already Scanned` | `DispatchDuplicate` |

A race (two scanners unloading the same serial at once) is caught by the database's unique constraint and reported as the same `FG Already Scanned`.

### 4.2 FG Dispatch

```mermaid
stateDiagram-v2
    [*] --> NoSession
    NoSession --> Open: Start (new vehicle)
    NoSession --> Open: Resume (vehicle already has an Open session)
    Open --> Open: Scan FG / Remove FG (PIN)
    Open --> NoSession: Back (session stays Open)
    Open --> Completed: Complete Dispatch (confirm)
    Completed --> [*]
```

Each scan runs these checks, in order:

| # | Check | Operator sees |
|---|---|---|
| 0 | Session exists and is `Open` | `Dispatch session not found.` / `This dispatch session is not open.` |
| 1 | Label format | `Invalid FG Label Format` |
| 2 | Serial exists | `Invalid FG Serial Number` |
| 3 | Not already in `DispatchMaster` | `FG Already Dispatched` |
| 4 | Not already in `TempDispatch` | `FG Already Being Loaded` |
| 5 | Material status ≠ 11 (QA hold) | `This FG is on Hold by QA` |
| 6 | Material status ≠ 99 (scrapped) | `This FG is Scrapped` |
| 7 | Was unloaded earlier | `Dispatch Unloading is Pending` |

Before the scan is sent, the app also compares the label's model (`FGMATERIAL`, field 1) with the session's model, and asks the operator if they differ (Yes adds, No skips; skipping is not a rejection and saves nothing). The model is read from the label itself, so no database lookup is needed for this check.

A passing scan inserts into `TempDispatch` and increments `Tracking_Document.Count` **in one transaction**.

**Complete Dispatch** (one transaction): copy the session's `TempDispatch` rows into `DispatchMaster`, delete them from `TempDispatch`, set the session to `Completed`. If anything fails, everything rolls back and the failure is logged.

**Remove FG** (PIN-gated, one transaction): delete the `TempDispatch` row, decrement the count, write a row to `DispatchDeleteLog` (who, when, what).

### 4.3 Data model (WWMS database)

| Table | Purpose |
|---|---|
| `DispatchUnloading` | One row per unloaded FG (model, serial, asset, scanner, time) |
| `Tracking_Document` | One row per dispatch session: vehicle, dock, count, status `Open` / `Completed` |
| `TempDispatch` | FG loaded on an open session, before completion |
| `DispatchMaster` | Final record of dispatched FG |
| `DispatchErrorLog` | Every rejected scan with an error ID |
| `DispatchDuplicate` | Duplicate-scan attempts |
| `DispatchDeleteLog` | Audit trail of removals |

The **Material database** (`MaterialBarcode` + `Material`) is read-only: serial → model name, asset code, status.

---

## 5. How the database part works

### Why a native module?
React Native has no JDBC, and SQL Server speaks TDS over TCP, which cannot be reached from plain JavaScript. The options were:

| Option | Verdict |
|---|---|
| Re-implement the TDS protocol in JS | Large, risky, would re-invent a solved problem |
| Add a REST backend between app and DB | Extra server to host, secure and keep running; was the previous design |
| **Wrap the proven Kotlin + jTDS code in an Expo native module** | **Chosen:** reuses code already working in production, no new server |

### How the bridge is shaped
`modules/wrl-db` is a *local Expo module*: Expo's autolinking discovers it at build time, so there is no manual native wiring.

Every native function returns an **envelope** instead of throwing:

```ts
type Envelope<T> = { ok: true; data: T } | { ok: false; message: string };
```

The Kotlin side catches every exception and converts it into an operator-readable `message` (e.g. `FG Already Scanned`, `Can't reach the Material (Garuda) server (…)`). The TypeScript adapter turns an `{ ok: false }` envelope into a `DbError`, so the UI shows the exact text with no parsing of bridge error wrappers.

```kotlin
AsyncFunction("scanUnloading") { raw: String, scannerNo: String ->
    envelope { Db.scanUnloading(raw, scannerNo).toMap() }
}
```

### Behaviours worth knowing
- **Threading:** Expo runs `AsyncFunction` on a background queue, so blocking JDBC never touches the JS or UI thread.
- **Short-lived connections:** each operation opens its own connection (`loginTimeout=10`, `socketTimeout=30`). A Wi-Fi drop between two scans therefore never leaves a dead connection behind.
- **Transactions** wrap every multi-statement write (scan, remove, complete) with rollback on failure.
- **Clear errors:** a failed login names which of the two servers failed.
- **Parameterised SQL** everywhere (`PreparedStatement`), no string-built queries.

### Demo mode (development only)
`src/db/index.ts` picks the implementation:

```text
native module present        → real database
dev build or web preview     → in-memory demo (src/db/mock.ts), labelled "Demo data"
release build, no module     → refuses to run (never shows fake data in production)
```

The demo database implements the same rules as the Kotlin code, which is what lets the UI be developed, screenshotted and unit-tested without a SQL Server.

---

## 6. Scanner handling

Handheld scanners act as a keyboard: they "type" the barcode, and some append Enter, some do not. The scan field handles both:

1. **Enter / Done key / newline** → submit immediately (the most reliable setup: configure the scanner to send an Enter suffix).
2. **No Enter suffix** → a **burst detector** auto-submits once typing stops, and it is *patient with slow scanners*:
   - a value that **looks like a whole label** (6 `;`-separated fields, closing `]`) submits after a short 200 ms pause;
   - a value that is **still incomplete** waits up to 1.2 s for more characters, so a label sent in chunks is not cut off half way;
   - the whole value must have arrived within 3 s, which tells a scanner apart from a person typing by hand.

Timings live in `src/config.ts`. Extra safeguards:
- **Always listening:** the scan field takes focus back whenever it is lost (tap on blank space, scrolling, closing a dialog), except while a dialog needs the keyboard.
- The field is never locked during a scan (that dropped focus on Android); anything typed meanwhile is kept and submitted afterwards.
- A synchronous `busy` ref blocks a second submit that arrives before React state updates (scanners can double-fire).
- Scanner-gun mode keeps the soft keyboard hidden.

## 7. State management

No state library. Each process is a hook that owns its state and is mounted **once at the app root**, so an in-progress dispatch survives switching tabs.

| Hook | Owns |
|---|---|
| `useUnloading` | scan lifecycle, banner, counters, recent list (capped at 50), error dialog |
| `useDispatch` | open sessions, active session + items, counters, confirm / remove / complete flows |
| `useDbStatus` | online / offline / checking, latency; checks on start, on settings change, on foreground, never on a timer (each check is two real logins on a production DB) |
| `useToast` | one toast at a time, with haptics |
| `settingsStore` | external store (`useSyncExternalStore`) persisted in secure storage |

---

## 8. UI and design system

- **Dark only**, because warehouses are dim and the screen is a work tool.
- **Tokens** in `src/theme`: ink-and-amber palette, spacing, radii, shadows, type scale.
- **Type:** Space Grotesk (UI) + JetBrains Mono (codes and numbers), bundled so it works offline.
- **Signature details:** an amber laser sweep across the scan field while it has focus, green/red flash after each scan, a numbered workflow timeline on Home.
- **16 reusable components:** `Button`, `TextField`, `ScanInput`, `StatRow`, `SuccessCard`, `ScanRow`, `Dialogs` (confirm / PIN / error / settings), `TabBar`, `AppHeader`, `ToastHost`, `Logo` (native SVG), and more.
- **Edge-to-edge aware:** the content area handles the keyboard itself, since modern Android no longer resizes the window.
- **App icon:** an amber carton inside a scanner reticle with a red laser across its barcode. It is drawn as SVG (`design/`) and rendered to every size by `design/generate-icons.mjs`, including an Android 13 themed (monochrome) variant. The reticle is circular so that circle, squircle and teardrop launcher masks never clip it.

---

## 9. Build and CI/CD

The repo keeps **no `android/` folder**. Native code is generated on demand with `expo prebuild`, so the source of truth is `app.config.ts` and the module.

```mermaid
flowchart LR
    A[git push / tag] --> B[check job]
    B -->|"typecheck + tests"| C[apk job]
    C --> D["expo prebuild<br/>(generates android/ + links the DB module)"]
    D --> E["Gradle assembleRelease<br/>armeabi-v7a + arm64-v8a"]
    E --> F{"Keystore secrets set?"}
    F -- yes --> G[zipalign + apksigner]
    F -- no --> H[debug-signed APK]
    G --> I[APK artifact]
    H --> I
    I --> J{"tag v*?"}
    J -- yes --> K[GitHub Release]
```

| Trigger | Result |
|---|---|
| push to `main` / PR / manual run | tests, then an APK in the run's **Artifacts** |
| push tag `v1.2.0` | the same, plus a **GitHub Release** with the APK attached |

- **Versioning:** `versionCode` = the workflow run number, so each build installs over the last; `versionName` comes from the tag or `package.json`.
- **ABIs:** `armeabi-v7a` (older 32-bit handhelds) and `arm64-v8a`.
- **Signing:** debug key by default (installs fine). For a production key add repo secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, optional `ANDROID_KEY_PASSWORD`.
- **Failure diagnostics:** if Gradle fails, the real "What went wrong" text is surfaced as a red run annotation and the full log is uploaded as an artifact.
- **R8 / minification is intentionally off.** The jTDS driver loads its classes reflectively, so shrinking breaks it. This is documented in `app.config.ts`.

---

## 10. Testing and verification

**Automated (`npm test`, 20 tests)**

| Suite | Covers |
|---|---|
| `label.test.ts` | Label parsing: bracketed / plain, wrong field counts, empty serial, model-code derivation, and the model (`FGMATERIAL`) read from field 1 (a port of the original Kotlin `LabelTest` plus the new rule) |
| `mockdb.test.ts` | Every business rule above, in order, plus the full dispatch lifecycle: create / resume, scan, duplicate, remove, count, complete, re-dispatch |
| `model.test.ts` | One model per dispatch session: same-model comparison, and the session model of a resumed session (oldest item) |
| `scan.test.ts` | Scanner-burst timing boundaries; "does this look like a whole label yet?" (slow-scanner patience) |

`npm run typecheck` runs TypeScript in strict mode over the app **and** the module's TS wrapper.

**Kotlin side:** `Db.kt` and `Label.kt` are the original, proven logic; the module was compiled with the real Kotlin compiler and its bridge functions were exercised for the envelope contract.

**Manual QA checklist (on a device, on the plant network)**
- [ ] Settings → Test connection succeeds for both servers
- [ ] Unload: valid label accepted; same label again → `FG Already Scanned`; garbage → `Invalid FG Label Format`
- [ ] Dispatch: start a vehicle, scan items, each rejection reason shows its message
- [ ] Remove an FG (PIN) and confirm the count drops and a `DispatchDeleteLog` row is written
- [ ] Complete Dispatch moves rows to `DispatchMaster` and the session leaves the Open list
- [ ] Kill Wi-Fi mid-scan: a clear error, no crash; scanning works again after reconnect
- [ ] Hardware scanner with and without an Enter suffix

---

## 11. Getting started

**Requirements:** Node 22, JDK 17, Android SDK (only for local device builds; CI needs nothing local).

```bash
npm install
npm run typecheck && npm test

# Browser / dev preview (uses the demo database):
npx expo start --web

# Real device build (the custom native module means Expo Go cannot be used):
npx expo prebuild --platform android
npx expo run:android
```

**First launch:** the app asks for both SQL logins. Server and database default to the plant values in `src/config.ts`; enter the SQL user and password for each. The phone must be on the plant network, and SQL Server must allow SQL authentication on TCP 1433.

**Configuration**

| What | Where |
|---|---|
| App name, package id, icon, permissions, R8 flag | `app.config.ts` |
| Supervisor PIN, scanner timings, default servers | `src/config.ts` |
| Device name, scanner-gun mode, SQL logins | in-app Settings (stored encrypted on the device) |
| CI pipeline | `.github/workflows/android-apk.yml` |

---

## 12. Project structure

```text
App.tsx                      app shell: fonts, splash, tabs, PIN-gated settings
app.config.ts                name, package id, icon/splash, permissions, R8 off
modules/wrl-db/              local Expo native module
  android/…/Db.kt            SQL + business rules + transactions
  android/…/Label.kt         FG label parsing
  android/…/WrlDbModule.kt   JS bridge (envelope results)
  src/WrlDbModule.ts         typed JS side of the bridge
src/
  db/                        DbApi interface, native adapter, demo mock, label port
  state/                     useUnloading, useDispatch, useDbStatus, toast, flash
  screens/                   Home, Unloading, Dispatch
  components/                16 UI components (design system)
  storage/settings.ts        encrypted settings store
  theme/                     colors, fonts, spacing, type scale
  config.ts, navigation.ts, utils/
design/                      icon SVG sources + generator
__tests__/                   label, business-rule and scanner-timing tests
.github/workflows/           APK build pipeline
```

---

## 13. Engineering decisions and trade-offs

| Decision | Why | Trade-off |
|---|---|---|
| **Direct DB access from the phone** (no API server) | Fewer moving parts; matches how the plant already ran; nothing extra to host | SQL credentials live on devices (mitigated: encrypted storage, least-privilege login advised) |
| **Native Kotlin module, not a JS rewrite of the SQL** | Reuses proven, already-tested logic; one source of truth for rules | Needs a native build; Expo Go cannot run it |
| **Envelope results instead of exceptions** | Exact operator messages reach the UI; no brittle parsing of wrapped bridge errors | Slightly more plumbing in the adapter |
| **`DbApi` interface with a demo implementation** | UI, tests and screenshots work with no database; same rules enforced | The demo must be kept in step with the Kotlin rules (the tests pin them) |
| **Release build refuses to run without the module** | Fake data must never be mistaken for real warehouse data | A broken build fails loudly instead of limping on |
| **Short-lived connection per operation** | Survives Wi-Fi drops; no stale-connection handling | A little connect latency per scan (acceptable on LAN) |
| **No timer polling of DB health** | Each check = two real logins on a production DB | Status can be briefly stale; refresh button + foreground check cover it |
| **No state library** | Two small processes; hooks at the root are enough | Would revisit if the app grows many screens |
| **R8 off** | jTDS needs reflection | Larger APK (a few MB) |
| **`expo prebuild` in CI, no committed `android/`** | Config-as-code; no native drift | First CI build is slower (cached afterwards) |

---

## 14. Security notes

Being upfront about what this does and does not protect:

- SQL logins are stored in **Android's encrypted keystore** via `expo-secure-store`, never compiled into the APK.
- All queries are **parameterised**.
- The **supervisor PIN** (Settings and FG removal) is a fixed value in `src/config.ts`. It prevents accidents; it is **not** strong security. Move it to per-site configuration if that matters.
- Because the phone connects to SQL Server directly, use a **dedicated least-privilege SQL login**: read/write on the seven WWMS tables, **read-only** on the Material database.
- SQL Server traffic uses the jTDS driver over the plant LAN; it is not tunnelled. Keep the database on the internal network.
- Never commit a keystore or `keystore.properties` (they are git-ignored).

---

## 15. Limitations and roadmap

**Known limitations**
- Android only; needs the plant network to work (no offline queue).
- The demo database is a simulation, not a replacement for testing against the real schema.
- The PIN is a shared, fixed value.

**Ideas for next steps**
- Camera barcode scanning for phones without a scanner gun.
- Offline queue with sync for dead-Wi-Fi spots.
- Per-user login instead of a device name for audit trails.
- Server-side or per-site configurable PIN.
- End-to-end tests against a throw-away SQL Server container in CI.
- Re-enable R8 with explicit keep rules for jTDS to shrink the APK.

---

<div align="center">

**WRL Logistic App** · React Native · Expo · Kotlin · SQL Server

</div>
