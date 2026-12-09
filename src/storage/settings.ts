import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { useSyncExternalStore } from 'react';
import { DEFAULT_MATERIAL, DEFAULT_WWMS } from '../config';
import { Db, configComplete, type DbConfig, type DbEndpoint } from '../db';

const KEY = 'wrl_logistic_settings_v1';

export interface Settings {
  db: DbConfig;
  /** Goes into ScannerNo / Generated_By / AddedBy / DeletedBy (varchar(50)) since there is no login. */
  deviceName: string;
  /**
   * Scanner-gun mode: keep the on-screen keyboard hidden in scan fields,
   * because handheld (keyboard-wedge) scanners type the code themselves.
   */
  scannerMode: boolean;
}

const emptyEndpoint = (d: { server: string; database: string }): DbEndpoint => ({ ...d, user: '', password: '' });
const defaultDeviceName = () => (Platform.OS === 'android' ? String(Platform.constants.Model ?? 'Scanner') : 'Scanner').slice(0, 50);

const defaults = (): Settings => ({
  db: { wwms: emptyEndpoint(DEFAULT_WWMS), material: emptyEndpoint(DEFAULT_MATERIAL) },
  deviceName: defaultDeviceName(),
  scannerMode: false,
});

let state: Settings = defaults();
const listeners = new Set<() => void>();

// Passwords belong in the Android keystore (SecureStore); the web preview has no such thing, so it uses localStorage.
const storage = {
  get: async (): Promise<string | null> =>
    Platform.OS === 'web' ? globalThis.localStorage?.getItem(KEY) ?? null : SecureStore.getItemAsync(KEY),
  set: async (v: string): Promise<void> => {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, v);
    else await SecureStore.setItemAsync(KEY, v);
  },
};

function commit(next: Settings) {
  state = next;
  void Db.configure(next.db); // native layer keeps its own copy of the login
  listeners.forEach((l) => l());
}

const str = (v: unknown, fallback: string) => (typeof v === 'string' ? v : fallback);
const endpoint = (v: unknown, fallback: DbEndpoint): DbEndpoint => {
  const o = (v ?? {}) as Partial<DbEndpoint>;
  return { server: str(o.server, fallback.server), database: str(o.database, fallback.database), user: str(o.user, ''), password: str(o.password, '') };
};

export const settingsStore = {
  get: (): Settings => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  async load(): Promise<void> {
    const base = defaults();
    try {
      const raw = await storage.get();
      if (raw) {
        const saved = JSON.parse(raw) as Partial<Settings>;
        commit({
          db: { wwms: endpoint(saved.db?.wwms, base.db.wwms), material: endpoint(saved.db?.material, base.db.material) },
          deviceName: str(saved.deviceName, base.deviceName).slice(0, 50) || base.deviceName,
          scannerMode: Boolean(saved.scannerMode),
        });
        return;
      }
    } catch {
      // unreadable storage -> behave like a first run
    }
    commit(base);
  },

  async save(next: Settings): Promise<void> {
    commit(next);
    try {
      await storage.set(JSON.stringify(next));
    } catch {
      // The new values stay active for this session even if persisting failed.
    }
  },
};

export const isConfigured = (s: Settings) => configComplete(s.db);

export function useSettings(): Settings {
  return useSyncExternalStore(settingsStore.subscribe, settingsStore.get, settingsStore.get);
}
