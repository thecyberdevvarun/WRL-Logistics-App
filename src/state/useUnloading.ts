import { useCallback, useRef, useState } from 'react';
import { Db, errorMessage, type Fg } from '../db';
import { MAX_RECENT } from '../config';
import { clock } from '../utils/scan';
import { useFlash } from './useFlash';

export interface RecentScan {
  modelName: string | null;
  fgSerialNo: string;
  assetCode: string | null;
  /** "Valid" or the rejection message. */
  status: string;
  time: string;
  /** Exactly what the scanner sent. */
  raw: string;
}

/** FG Unloading state (port of UnloadingViewModel). */
export function useUnloading() {
  const [scanning, setScanning] = useState(false);
  const [banner, setBanner] = useState<Fg | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanned, setScanned] = useState(0);
  const [rejected, setRejected] = useState(0);
  const [recent, setRecent] = useState<RecentScan[]>([]);
  const { flash, showFlash } = useFlash();
  const busy = useRef(false); // synchronous guard: scanners can fire twice before state updates land

  const scan = useCallback(
    async (raw: string, scannerNo: string) => {
      const value = raw.trim();
      if (!value || busy.current) return;
      busy.current = true;
      setScanning(true);
      try {
        const fg = await Db.scanUnloading(value, scannerNo);
        setBanner(fg);
        setScanned((n) => n + 1);
        setRecent((r) => [{ modelName: fg.modelName, fgSerialNo: fg.fgSerialNo, assetCode: fg.assetCode, status: 'Valid', time: clock(), raw: value }, ...r].slice(0, MAX_RECENT));
        showFlash('success');
      } catch (e) {
        const message = errorMessage(e);
        setError(message);
        setRejected((n) => n + 1);
        setRecent((r) => [{ modelName: null, fgSerialNo: value, assetCode: null, status: message, time: clock(), raw: value }, ...r].slice(0, MAX_RECENT));
        showFlash('error');
      } finally {
        busy.current = false;
        setScanning(false);
      }
    },
    [showFlash],
  );

  const clearError = useCallback(() => setError(null), []);
  return { scanning, banner, error, clearError, scanned, rejected, recent, flash, scan };
}
