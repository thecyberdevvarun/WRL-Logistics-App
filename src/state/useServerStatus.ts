import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { ApiClient } from '../api/client';

export type ServerState = 'unconfigured' | 'checking' | 'online' | 'offline';

export interface ServerStatus {
  state: ServerState;
  latencyMs: number | null;
  refresh: () => void;
}

const POLL_MS = 30_000;

/** Pings GET /health: on start, whenever the address changes, every 30 s while the app is foregrounded. */
export function useServerStatus(baseUrl: string, configured: boolean): ServerStatus {
  const [state, setState] = useState<ServerState>(configured ? 'checking' : 'unconfigured');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const seq = useRef(0);

  const check = useCallback(async () => {
    if (!configured) {
      setState('unconfigured');
      setLatencyMs(null);
      return;
    }
    const mine = ++seq.current;
    const started = Date.now();
    try {
      await ApiClient.checkHealth(baseUrl);
      if (mine !== seq.current) return; // a newer check superseded this one
      setLatencyMs(Date.now() - started);
      setState('online');
    } catch {
      if (mine !== seq.current) return;
      setLatencyMs(null);
      setState('offline');
    }
  }, [baseUrl, configured]);

  useEffect(() => {
    setState(configured ? 'checking' : 'unconfigured');
    check();
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') check();
    }, POLL_MS);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [check, configured]);

  return { state, latencyMs, refresh: check };
}
