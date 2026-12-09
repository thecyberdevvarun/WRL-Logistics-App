import WrlDb, { type Envelope, type NativeDbConfig } from '../../modules/wrl-db';
import { DbError, type DbApi, type DbConfig, type Fg, type Item, type Session } from './types';

const flat = (c: DbConfig): NativeDbConfig => ({
  wwmsServer: c.wwms.server,
  wwmsDatabase: c.wwms.database,
  wwmsUser: c.wwms.user,
  wwmsPassword: c.wwms.password,
  materialServer: c.material.server,
  materialDatabase: c.material.database,
  materialUser: c.material.user,
  materialPassword: c.material.password,
});

/** Unwraps the { ok, data | message } envelope; a bridge-level failure becomes a DbError too. */
async function call<T>(fn: () => Promise<Envelope<T>>): Promise<T> {
  let res: Envelope<T>;
  try {
    res = await fn();
  } catch (e) {
    throw new DbError(e instanceof Error ? e.message : String(e));
  }
  if (res.ok) return res.data;
  throw new DbError(res.message);
}

/** The real thing: jTDS over TCP to SQL Server, running in the native module. */
export function createNativeDb(): DbApi | null {
  const m = WrlDb;
  if (!m) return null;
  return {
    isDemo: false,
    configure: async (cfg) => void (await m.configure(flat(cfg))),
    testConnection: (cfg) => call(() => m.testConnection(flat(cfg))),
    scanUnloading: (raw, scannerNo) => call<Fg>(() => m.scanUnloading(raw, scannerNo)),
    createOrResumeSession: (v, d, by) => call(() => m.createOrResumeSession(v, d, by)),
    openSessions: () => call<Session[]>(() => m.openSessions()),
    sessionItems: (id) => call<Item[]>(() => m.sessionItems(id)),
    scanDispatch: (id, raw, by) => call<Item>(() => m.scanDispatch(id, raw, by)),
    removeFromSession: async (id, serial, by) => void (await call(() => m.removeFromSession(id, serial, by))),
    completeDispatch: (id, by) => call(() => m.completeDispatch(id, by)),
    alertError: async () => void (await m.alertError().catch(() => false)),
  };
}
