import { createMockDb } from '../src/db/mock';
import type { DbApi, DbConfig } from '../src/db/types';

const ep = { server: 's', database: 'd', user: 'u', password: 'p' };
const cfg: DbConfig = { wwms: ep, material: ep };
const label = (serial: string) => `[FG];[IN];[WHT];[G];[${serial}];[V]`;
const OK1 = '41795260803230';
const OK2 = '41795260803231';
const NO_ASSET = '41795260803232';
const HOLD = '41795260803299';
const SCRAP = '41795260803300';
const NOT_UNLOADED = '52000260800001';

const fresh = async (): Promise<DbApi> => {
  const db = createMockDb();
  await db.configure(cfg);
  return db;
};
const msg = async (p: Promise<unknown>) => p.then(() => 'resolved', (e: Error) => e.message);

// These pin the rules of Db.kt (which the native module runs for real); the demo DB must behave the same.
describe('demo database mirrors Db.kt rules', () => {
  it('refuses to work before Settings are filled in', async () => {
    const db = createMockDb();
    expect(await msg(db.scanUnloading(label(OK1), 'D'))).toBe('Database not configured. Open Settings (gear icon).');
  });

  describe('FG unloading', () => {
    it('rejects malformed labels and unknown serials', async () => {
      const db = await fresh();
      expect(await msg(db.scanUnloading('41795260803230', 'D'))).toBe('Invalid FG Label Format');
      expect(await msg(db.scanUnloading(label('99999999999999'), 'D'))).toBe('Invalid FG Serial Number');
    });
    it('rejects a serial that is already unloaded', async () => {
      const db = await fresh();
      expect(await msg(db.scanUnloading(label(OK1), 'D'))).toBe('FG Already Scanned');
    });
    it('accepts a new serial once, then calls it a duplicate', async () => {
      const db = await fresh();
      const fg = await db.scanUnloading(label(NOT_UNLOADED), 'D');
      expect(fg).toEqual({ modelName: 'RF55XLT', fgSerialNo: NOT_UNLOADED, assetCode: 'B-2001' });
      expect(await msg(db.scanUnloading(label(NOT_UNLOADED), 'D'))).toBe('FG Already Scanned');
    });
  });

  describe('FG dispatch', () => {
    const startSession = async (db: DbApi, vehicle = 'GJ15YY4687') => (await db.createOrResumeSession(vehicle, '1', 'D')).session;

    it('creates one Open session per vehicle and resumes it', async () => {
      const db = await fresh();
      const a = await db.createOrResumeSession('GJ15YY4687', '1', 'D');
      expect(a.resumed).toBe(false);
      expect(a.session.sessionId).toMatch(/^WTDP\d{14}$/);
      const b = await db.createOrResumeSession('GJ15YY4687', '1', 'D');
      expect(b.resumed).toBe(true);
      expect(b.session.documentId).toBe(a.session.documentId);
      expect((await db.openSessions()).map((s) => s.vehicleNo)).toContain('GJ15YY4687');
    });

    it('applies the rejection rules in order', async () => {
      const db = await fresh();
      const s = await startSession(db);
      expect(await msg(db.scanDispatch(s.documentId, OK1, 'D'))).toBe('Invalid FG Label Format');
      expect(await msg(db.scanDispatch(s.documentId, label('99999999999999'), 'D'))).toBe('Invalid FG Serial Number');
      expect(await msg(db.scanDispatch(s.documentId, label(HOLD), 'D'))).toBe('This FG is on Hold by QA');
      expect(await msg(db.scanDispatch(s.documentId, label(SCRAP), 'D'))).toBe('This FG is Scrapped');
      expect(await msg(db.scanDispatch(s.documentId, label(NOT_UNLOADED), 'D'))).toBe('Dispatch Unloading is Pending');
      expect(await msg(db.scanDispatch(999, label(OK1), 'D'))).toBe('Dispatch session not found.');
    });

    it('loads, de-duplicates, removes, counts and completes', async () => {
      const db = await fresh();
      const s = await startSession(db);

      const item = await db.scanDispatch(s.documentId, label(OK1), 'D');
      expect(item.fgSerialNo).toBe(OK1);
      expect(await msg(db.scanDispatch(s.documentId, label(OK1), 'D'))).toBe('FG Already Being Loaded');
      // DispatchMaster.AssetCode is NOT NULL, so a missing asset code is stored as ""
      expect((await db.scanDispatch(s.documentId, label(NO_ASSET), 'D')).assetCode).toBe('');
      expect((await db.sessionItems(s.documentId)).length).toBe(2);
      expect((await db.openSessions()).find((x) => x.documentId === s.documentId)?.count).toBe(2);

      expect(await msg(db.removeFromSession(s.documentId, 'NOPE', 'D'))).toBe('This FG is not part of the current session.');
      await db.removeFromSession(s.documentId, OK1, 'D');
      expect((await db.sessionItems(s.documentId)).map((i) => i.fgSerialNo)).toEqual([NO_ASSET]);

      await db.scanDispatch(s.documentId, label(OK2), 'D');
      expect(await db.completeDispatch(s.documentId, 'D')).toBe(2);

      // completed: session is closed, FG can't be dispatched again
      expect((await db.openSessions()).some((x) => x.documentId === s.documentId)).toBe(false);
      expect(await msg(db.completeDispatch(s.documentId, 'D'))).toBe('This dispatch session is not open.');
      const s2 = await startSession(db, 'GJ01CD9876');
      expect(await msg(db.scanDispatch(s2.documentId, label(OK2), 'D'))).toBe('FG Already Dispatched');
    });

    it('will not complete an empty session', async () => {
      const db = await fresh();
      const s = await startSession(db);
      expect(await msg(db.completeDispatch(s.documentId, 'D'))).toBe('No FG scanned in this session yet.');
    });
  });
});
