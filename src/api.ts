export type ScanItem = {
  modelName: string;
  fgSerialNo: string;
  time?: string | null;
};
export type TrackingDocument = {
  documentId?: string | null;
  sessionId?: string | null;
  vehicleNo?: string | null;
  count?: number | null;
  latestStatus?: string | null;
};
export type SessionData = {
  trackingDocument: TrackingDocument | null;
  items: ScanItem[];
};

const DEFAULT_BASE_URL = 'http://10.0.2.2:3000/api';

export function normalizeBaseUrl(input: string) {
  let value = input.trim();
  if (!value) value = DEFAULT_BASE_URL;
  if (!/^https?:\/\//i.test(value)) value = `http://${value}`;
  value = value.replace(/\/+$/, '');
  if (!/\/api$/i.test(value)) value += '/api';
  return value;
}
export function serverRoot(baseUrl: string) {
  return baseUrl.replace(/\/+$/, '').replace(/\/api$/i, '');
}

export class ApiError extends Error {}
let configuredBaseUrl = DEFAULT_BASE_URL;
export function setApiBaseUrl(value: string) {
  configuredBaseUrl = normalizeBaseUrl(value);
}
export function getApiBaseUrl() {
  return configuredBaseUrl;
}

async function request(path: string, method: 'GET' | 'POST' = 'GET', body?: unknown, base = configuredBaseUrl) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(`${base.replace(/\/+$/, '')}${path}`, {
      method,
      headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const raw = await response.text();
    let json: any = {};
    try { json = raw ? JSON.parse(raw) : {}; } catch { json = {}; }
    if (!response.ok) throw new ApiError(json?.message || `Request failed (${response.status})`);
    return json;
  } catch (error: any) {
    if (error instanceof ApiError) throw error;
    if (error?.name === 'AbortError') throw new ApiError('The server took too long to respond. Check the connection and try again.');
    throw new ApiError(`Can't reach the server at ${serverRoot(base)}. Check Wi-Fi and the server address in Settings.`);
  } finally {
    clearTimeout(timeout);
  }
}
export async function checkHealth(input: string) {
  const base = normalizeBaseUrl(input);
  const result = await request('/health', 'GET', undefined, serverRoot(base));
  return result?.message || 'Server is running';
}
export async function listFgUnloading(): Promise<ScanItem[]> {
  const json = await request('/fg-unloading');
  return (json?.data || []).map((x: any) => ({
    modelName: x?.ModelName || '',
    fgSerialNo: x?.FGSerialNo || '',
    time: x?.DateTime ?? null,
  }));
}
export async function scanFgUnloading(data: {
  modelName: string; scannerNo: string; fgSerialNo: string; assetCode: string; batchCode: string;
}) {
  const body: any = { ModelName: data.modelName.trim(), FGSerialNo: data.fgSerialNo.trim() };
  if (data.scannerNo.trim()) body.ScannerNo = data.scannerNo.trim();
  if (data.assetCode.trim()) body.AssetCode = data.assetCode.trim();
  if (data.batchCode.trim()) body.BatchCode = data.batchCode.trim();
  await request('/fg-unloading/scan', 'POST', body);
}
export async function getSession(documentId: string): Promise<SessionData> {
  const json = await request(`/dispatch/${encodeURIComponent(documentId.trim())}`);
  const data = json?.data;
  const doc = data?.trackingDocument;
  return {
    trackingDocument: doc ? {
      documentId: doc.Document_ID ?? null,
      sessionId: doc.Session_ID ?? null,
      vehicleNo: doc.Vehicle_No ?? null,
      count: doc.Count ?? null,
      latestStatus: doc.LatestStatus ?? null,
    } : null,
    items: (data?.items || []).map((x: any) => ({
      modelName: x?.ModelName || '',
      fgSerialNo: x?.FGSerialNo || '',
    })),
  };
}
export async function scanTruckLoading(data: {
  modelName: string; modelCode: string; fgSerialNo: string; assetCode: string;
  sessionId: string; documentId: string; addedBy: string; ewayBillNo: string;
  vehicleNo: string; location: string; type: string; dockNo: string;
}) {
  const body: any = {
    ModelName: data.modelName.trim(),
    ModelCode: data.modelCode.trim(),
    FGSerialNo: data.fgSerialNo.trim(),
    Session_ID: data.sessionId.trim(),
    Document_ID: idValue(data.documentId),
    AddedBy: data.addedBy.trim(),
  };
  const optional: Record<string, string> = {
    AssetCode: data.assetCode, EwayBill_No: data.ewayBillNo, Vehicle_No: data.vehicleNo,
    Location: data.location, Type: data.type, DockNo: data.dockNo,
  };
  Object.entries(optional).forEach(([key, value]) => { if (value.trim()) body[key] = value.trim(); });
  await request('/dispatch/scan', 'POST', body);
}
function idValue(value: string): string | number {
  const trimmed = value.trim();
  return /^-?\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
}
export async function exportDispatch(documentId: string) {
  const json = await request('/export', 'POST', { Document_ID: idValue(documentId) });
  return {
    message: json?.message || 'Exported',
    records: (json?.data || []).map((x: any) => ({ modelName: x?.ModelName || '', fgSerialNo: x?.FGSerialNo || '' })),
  };
}
export async function getExportedRecords(documentId: string): Promise<ScanItem[]> {
  const json = await request(`/export/${encodeURIComponent(documentId.trim())}`);
  return (json?.data || []).map((x: any) => ({ modelName: x?.ModelName || '', fgSerialNo: x?.FGSerialNo || '' }));
}
