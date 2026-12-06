import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiException } from '../api/client';
import type { ScanItem } from '../api/models';
import { listFgUnloading, scanFgUnloading } from '../api/repository';
import type { Notifier } from './toast';
import { useFlash } from './useFlash';

export interface FgForm {
  modelName: string;
  scannerNo: string;
  fgSerialNo: string;
  assetCode: string;
  batchCode: string;
}

const EMPTY: FgForm = { modelName: '', scannerNo: '', fgSerialNo: '', assetCode: '', batchCode: '' };

/** Process 01 – FG Unloading (port of pages/FGUnloading.jsx). */
export function useFgUnloading(notify: Notifier, baseUrl: string) {
  const [form, setForm] = useState<FgForm>(EMPTY);
  const [recent, setRecent] = useState<ScanItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { flash, showFlash } = useFlash();

  // Hardware scanners can fire Enter twice; a ref blocks the second submit before state catches up.
  const busy = useRef(false);

  const update = useCallback((patch: Partial<FgForm>) => setForm((f) => ({ ...f, ...patch })), []);

  const refreshRecent = useCallback(async () => {
    try {
      setRecent((await listFgUnloading()).slice(0, 15));
    } catch {
      // best-effort; a failed list shouldn't block scanning
    }
  }, []);

  // Load on start and again whenever the operator points the app at a different server.
  useEffect(() => {
    refreshRecent();
  }, [refreshRecent, baseUrl]);

  const pullToRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshRecent();
    setRefreshing(false);
  }, [refreshRecent]);

  const submit = useCallback(async () => {
    if (busy.current) return;
    const f = form;
    if (!f.modelName.trim() || !f.fgSerialNo.trim()) {
      notify.error('Model name and serial number are required');
      return;
    }
    busy.current = true;
    setLoading(true);
    try {
      await scanFgUnloading(f);
      showFlash('success');
      notify.success(`Logged ${f.fgSerialNo.trim()}`);
      // Keep model + scanner for the next cabinet, clear the per-item fields.
      setForm((cur) => ({ ...cur, fgSerialNo: '', assetCode: '', batchCode: '' }));
      refreshRecent();
    } catch (e) {
      showFlash('error');
      notify.error(e instanceof ApiException ? e.message : 'Scan failed');
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [form, notify, refreshRecent, showFlash]);

  return { form, update, recent, loading, refreshing, flash, submit, pullToRefresh };
}
