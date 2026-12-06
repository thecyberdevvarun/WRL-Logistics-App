import { ApiClient } from './client';
import {
  asObject,
  objects,
  toScanItem,
  toTrackingDocument,
  type ExportResult,
  type ScanItem,
  type SessionData,
} from './models';

/** One function per backend endpoint (the frontend/src/api files). */

type Body = Record<string, unknown>;

/** Document_ID is an INT column; send a number when the text is numeric, otherwise pass it through. */
export function idValue(raw: string): number | string {
  const t = raw.trim();
  if (/^-?\d+$/.test(t)) {
    const n = Number(t);
    if (Number.isSafeInteger(n)) return n;
  }
  return t;
}

function putIfNotBlank(body: Body, key: string, value: string): Body {
  if (value.trim() !== '') body[key] = value.trim();
  return body;
}

// ---- Process 01: FG Unloading -------------------------------------------------------------------

export interface FgScanInput {
  modelName: string;
  scannerNo: string;
  fgSerialNo: string;
  assetCode: string;
  batchCode: string;
}

export async function scanFgUnloading(i: FgScanInput): Promise<void> {
  const body: Body = { ModelName: i.modelName.trim(), FGSerialNo: i.fgSerialNo.trim() };
  putIfNotBlank(body, 'ScannerNo', i.scannerNo);
  putIfNotBlank(body, 'AssetCode', i.assetCode);
  putIfNotBlank(body, 'BatchCode', i.batchCode);
  await ApiClient.post('/fg-unloading/scan', body);
}

export async function listFgUnloading(): Promise<ScanItem[]> {
  const json = await ApiClient.get('/fg-unloading');
  return objects(json.data).map((o) => toScanItem(o, 'DateTime'));
}

// ---- Process 02: Truck Loading ------------------------------------------------------------------

export interface TruckScanInput {
  modelName: string;
  modelCode: string;
  fgSerialNo: string;
  assetCode: string;
  sessionId: string;
  documentId: string;
  addedBy: string;
  ewayBillNo: string;
  vehicleNo: string;
  location: string;
  type: string;
  dockNo: string;
}

export async function scanTruckLoading(i: TruckScanInput): Promise<void> {
  const body: Body = {
    ModelName: i.modelName.trim(),
    ModelCode: i.modelCode.trim(),
    FGSerialNo: i.fgSerialNo.trim(),
    Session_ID: i.sessionId.trim(),
    Document_ID: idValue(i.documentId),
    AddedBy: i.addedBy.trim(),
  };
  putIfNotBlank(body, 'AssetCode', i.assetCode);
  putIfNotBlank(body, 'EwayBill_No', i.ewayBillNo);
  putIfNotBlank(body, 'Vehicle_No', i.vehicleNo);
  putIfNotBlank(body, 'Location', i.location);
  putIfNotBlank(body, 'Type', i.type);
  putIfNotBlank(body, 'DockNo', i.dockNo);
  await ApiClient.post('/dispatch/scan', body);
}

export async function getSession(documentId: string): Promise<SessionData> {
  const json = await ApiClient.get(`/dispatch/${ApiClient.segment(documentId)}`);
  const data = asObject(json.data);
  const header = asObject(data?.trackingDocument);
  return {
    trackingDocument: header ? toTrackingDocument(header) : null,
    items: objects(data?.items).map((o) => toScanItem(o)),
  };
}

// ---- Process 03: Export -------------------------------------------------------------------------

export async function exportDispatchRecord(documentId: string): Promise<ExportResult> {
  const json = await ApiClient.post('/export', { Document_ID: idValue(documentId) });
  const message = typeof json.message === 'string' && json.message.trim() ? json.message : 'Exported';
  return { message, records: objects(json.data).map((o) => toScanItem(o)) };
}

export async function getExportedRecords(documentId: string): Promise<ScanItem[]> {
  const json = await ApiClient.get(`/export/${ApiClient.segment(documentId)}`);
  return objects(json.data).map((o) => toScanItem(o));
}
