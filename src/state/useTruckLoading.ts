import { useCallback, useRef, useState } from 'react';
import { ApiException } from '../api/client';
import type { ScanItem, TrackingDocument } from '../api/models';
import { getSession, scanTruckLoading } from '../api/repository';
import { generateSessionId } from '../utils/time';
import type { Notifier } from './toast';
import { useFlash } from './useFlash';

export interface SessionForm {
  documentId: string;
  sessionId: string;
  addedBy: string;
  vehicleNo: string;
  ewayBillNo: string;
  location: string;
  type: string;
  dockNo: string;
}

export interface LoadScanForm {
  modelName: string;
  modelCode: string;
  fgSerialNo: string;
  assetCode: string;
}

const EMPTY_SCAN: LoadScanForm = { modelName: '', modelCode: '', fgSerialNo: '', assetCode: '' };

const initialSession = (): SessionForm => ({
  documentId: '',
  sessionId: generateSessionId(),
  addedBy: '',
  vehicleNo: '',
  ewayBillNo: '',
  location: '',
  type: '',
  dockNo: '',
});

/** Process 02 – Truck Loading (port of pages/TruckLoading.jsx). */
export function useTruckLoading(notify: Notifier) {
  const [sessionForm, setSessionForm] = useState<SessionForm>(initialSession);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [trackingDoc, setTrackingDoc] = useState<TrackingDocument | null>(null);
  const [items, setItems] = useState<ScanItem[]>([]);
  const [scanForm, setScanForm] = useState<LoadScanForm>(EMPTY_SCAN);
  const [loading, setLoading] = useState(false);
  const { flash, showFlash } = useFlash();
  const busy = useRef(false);

  const updateSession = useCallback((patch: Partial<SessionForm>) => setSessionForm((s) => ({ ...s, ...patch })), []);
  const updateScan = useCallback((patch: Partial<LoadScanForm>) => setScanForm((s) => ({ ...s, ...patch })), []);
  const changeSession = useCallback(() => setSessionStarted(false), []);

  const startSession = useCallback(async () => {
    if (busy.current) return;
    const s = sessionForm;
    if (!s.documentId.trim() || !s.sessionId.trim() || !s.addedBy.trim()) {
      notify.error('Document ID, Session ID and Added By are required');
      return;
    }
    busy.current = true;
    setLoading(true);
    try {
      const data = await getSession(s.documentId);
      setTrackingDoc(data.trackingDocument);
      setItems(data.items);
      // Resuming: keep using the Session_ID the document was created with.
      const existing = data.trackingDocument?.sessionId;
      if (existing) setSessionForm((cur) => ({ ...cur, sessionId: existing }));
      setSessionStarted(true);
      if (data.trackingDocument) notify.success('Resumed existing session');
      else notify.success('New session ready — scan the first item to create it');
    } catch (e) {
      notify.error(e instanceof ApiException ? e.message : 'Could not load session');
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [sessionForm, notify]);

  const scan = useCallback(async () => {
    if (busy.current) return;
    const s = sessionForm;
    const f = scanForm;
    if (!f.modelName.trim() || !f.modelCode.trim() || !f.fgSerialNo.trim()) {
      notify.error('Model name, model code and serial number are required');
      return;
    }
    // The backend writes TempDispatch *before* it checks Vehicle_No, so a missing vehicle number on the
    // first scan would leave an orphan row. Catch it here instead.
    if (trackingDoc === null && !s.vehicleNo.trim()) {
      notify.error('Vehicle No is required for a new document. Tap Change and add it.');
      return;
    }
    const serial = f.fgSerialNo.trim();
    if (items.some((it) => it.fgSerialNo.toLowerCase() === serial.toLowerCase())) {
      showFlash('error');
      notify.error(`${serial} is already scanned in this document`);
      setScanForm((cur) => ({ ...cur, fgSerialNo: '' }));
      return;
    }
    busy.current = true;
    setLoading(true);
    try {
      await scanTruckLoading({ ...f, ...s });
      showFlash('success');
      notify.success(`Logged ${serial}`);
      // Keep model name/code for the next cabinet of the same model.
      setScanForm((cur) => ({ ...cur, fgSerialNo: '', assetCode: '' }));
      try {
        const data = await getSession(s.documentId);
        setTrackingDoc(data.trackingDocument);
        setItems(data.items);
      } catch {
        // best-effort refresh
      }
    } catch (e) {
      showFlash('error');
      notify.error(e instanceof ApiException ? e.message : 'Scan failed');
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [sessionForm, scanForm, trackingDoc, items, notify, showFlash]);

  return {
    sessionForm,
    updateSession,
    sessionStarted,
    trackingDoc,
    items,
    scanForm,
    updateScan,
    loading,
    flash,
    startSession,
    changeSession,
    scan,
  };
}
