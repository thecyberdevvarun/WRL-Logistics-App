import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { DEFAULT_BASE_URL, normalizeBaseUrl } from '../api/url';

const KEY = 'wrl_settings_v1';

export interface Settings {
  baseUrl: string;
  /** False until the operator has saved an address at least once. */
  configured: boolean;
  /**
   * Scanner-gun mode: keep the on-screen keyboard hidden in scan fields,
   * because handheld (keyboard-wedge) scanners type the code themselves.
   */
  scannerMode: boolean;
}

let state: Settings = { baseUrl: DEFAULT_BASE_URL, configured: false, scannerMode: false };
const listeners = new Set<() => void>();

function set(next: Settings) {
  state = next;
  listeners.forEach((l) => l());
}

async function persist() {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify({ baseUrl: state.baseUrl, scannerMode: state.scannerMode }));
  } catch {
    // Storage failure must never block the operator; the value stays in memory for this session.
  }
}

/**
 * The backend address and device preferences. The web app used VITE_API_BASE_URL at build time;
 * on a phone the address has to be changeable at runtime (the server's LAN IP differs per site).
 */
export const settingsStore = {
  get: (): Settings => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  async load(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<Settings>;
      set({
        baseUrl: saved.baseUrl ? normalizeBaseUrl(saved.baseUrl) : DEFAULT_BASE_URL,
        configured: Boolean(saved.baseUrl),
        scannerMode: Boolean(saved.scannerMode),
      });
    } catch {
      // Corrupt / unavailable storage -> behave like a first run.
    }
  },

  async save(input: { baseUrl: string; scannerMode: boolean }): Promise<void> {
    set({ baseUrl: normalizeBaseUrl(input.baseUrl), configured: true, scannerMode: input.scannerMode });
    await persist();
  },
};

export function useSettings(): Settings {
  return useSyncExternalStore(settingsStore.subscribe, settingsStore.get, settingsStore.get);
}
