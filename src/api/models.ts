/** One scanned cabinet row (DispatchUnloading, TempDispatch and DispatchMaster results). */
export interface ScanItem {
  modelName: string;
  fgSerialNo: string;
  time: string | null;
}

/** Header row from Tracking_Document. */
export interface TrackingDocument {
  documentId: string | null;
  sessionId: string | null;
  vehicleNo: string | null;
  count: number | null;
  latestStatus: string | null;
}

/** GET /dispatch/:documentId */
export interface SessionData {
  trackingDocument: TrackingDocument | null;
  items: ScanItem[];
}

/** POST /export */
export interface ExportResult {
  message: string;
  records: ScanItem[];
}

// ---- JSON helpers -----------------------------------------------------------------------------

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

/** null / undefined / "" -> null, everything else -> string. */
export function str(obj: Json, key: string): string | null {
  const v = obj[key];
  if (v === null || v === undefined || v === '') return null;
  return String(v);
}

export function intOrNull(obj: Json, key: string): number | null {
  const v = obj[key];
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

export function objects(v: unknown): Json[] {
  return Array.isArray(v) ? v.filter(isObject) : [];
}

export function asObject(v: unknown): Json | null {
  return isObject(v) ? v : null;
}

export function toScanItem(o: Json, timeKey?: string): ScanItem {
  return {
    modelName: str(o, 'ModelName') ?? '',
    fgSerialNo: str(o, 'FGSerialNo') ?? '',
    time: timeKey ? str(o, timeKey) : null,
  };
}

export function toTrackingDocument(o: Json): TrackingDocument {
  return {
    documentId: str(o, 'Document_ID'),
    sessionId: str(o, 'Session_ID'),
    vehicleNo: str(o, 'Vehicle_No'),
    count: intOrNull(o, 'Count'),
    latestStatus: str(o, 'LatestStatus'),
  };
}
