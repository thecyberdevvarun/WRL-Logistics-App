import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { Db, errorMessage, type DbConfig } from '../db';

export type DbState = 'unconfigured' | 'checking' | 'online' | 'offline';

export interface DbStatus {
  state: DbState;
  latencyMs: number | null;
  /** "WWMS: <server>, Material: <server>" when online, the failure reason when offline. */
  detail: string | null;
  refresh: () => void;
}

/**
 * Logs in to both servers (Settings' "Test connection") on start, when the login changes and when the app returns
 * to the foreground. Not polled on a timer: every check is two real SQL Server logins on a production database.
 */
export function useDbStatus(config: DbConfig, configured: boolean): DbStatus {
  const [state, setState] = useState<DbState>(configured ? 'checking' : 'unconfigured');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const seq = useRef(0);
  const cfgRef = useRef(config);
  cfgRef.current = config;
  const key = JSON.stringify(config);

  const check = useCallback(async () => {
    if (!configured) {
      setState('unconfigured');
      setLatencyMs(null);
      setDetail(null);
      return;
    }
    const mine = ++seq.current;
    const started = Date.now();
    setState((s) => (s === 'online' ? s : 'checking'));
    try {
      const summary = await Db.testConnection(cfgRef.current);
      if (mine !== seq.current) return; // superseded by a newer check
      setLatencyMs(Date.now() - started);
      setDetail(summary);
      setState('online');
    } catch (e) {
      if (mine !== seq.current) return;
      setLatencyMs(null);
      setDetail(errorMessage(e));
      setState('offline');
    }
  }, [configured]);

  useEffect(() => {
    void check();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void check();
    });
    return () => sub.remove();
    // `key` re-runs the check whenever the saved login changes
  }, [check, key]);

  return { state, latencyMs, detail, refresh: () => void check() };
}
