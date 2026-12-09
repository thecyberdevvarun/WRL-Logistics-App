import { modelCodeFromSerial, parseFgSerial } from './label';
import { DbError, configComplete, type DbApi, type DbConfig, type Fg, type Item, type Session } from './types';

/**
 * In-memory stand-in for the database, ONLY for development and the web preview (see db/index.ts).
 * It applies the same rules as Db.kt so the UI can be exercised without SQL Server:
 *   bad label -> unknown serial -> already scanned -> (dispatch) dispatched / loading / QA hold / scrapped / unloading pending.
 * Demo serials: 41795260803230 41795260803231 41795260803232 (ok), 41795260803299 (QA hold), 41795260803300 (scrapped),
 * 52000260800001 / 52000260800002 (valid, not yet unloaded when the demo starts).
 */
const MASTER: Record<string, { model: string; asset: string | null; status: number | null }> = {
  '41795260803230': { model: 'CT40HCL', asset: 'A-1001', status: null },
  '41795260803231': { model: 'CT40HCL', asset: 'A-1002', status: null },
  '41795260803232': { model: 'CT40HCL', asset: null, status: null },
  '41795260803299': { model: 'CT40HCL', asset: 'A-1099', status: 11 },
  '41795260803300': { model: 'CT40HCL', asset: 'A-1100', status: 99 },
  '52000260800001': { model: 'RF55XLT', asset: 'B-2001', status: null },
  '52000260800002': { model: 'RF55XLT', asset: 'B-2002', status: null },
};

const pad = (n: number) => String(n).padStart(2, '0');
const stamp = (d = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function createMockDb(): DbApi {
  let configured = false;
  const unloaded = new Set<string>(['41795260803230', '41795260803231', '41795260803232', '41795260803299', '41795260803300']);
  const dispatched = new Set<string>();
  let nextDoc = 1;
  const sessions: (Session & { status: 'Open' | 'Completed' })[] = [
    { documentId: nextDoc++, sessionId: 'WTDP20260806101500', vehicleNo: 'GJ05AB1234', dockNo: '2', count: 0, status: 'Open' },
  ];
  const temp = new Map<number, Item[]>([[1, []]]);

  const need = () => {
    if (!configured) throw new DbError('Database not configured. Open Settings (gear icon).');
  };
  const lookup = (raw: string) => {
    const serial = parseFgSerial(raw);
    if (!serial) throw new DbError('Invalid FG Label Format');
    const m = MASTER[serial];
    if (!m) throw new DbError('Invalid FG Serial Number');
    return { serial, ...m };
  };
  const openSession = (id: number, msg: string) => {
    const s = sessions.find((x) => x.documentId === id);
    if (!s) throw new DbError('Dispatch session not found.');
    if (s.status !== 'Open') throw new DbError(msg);
    return s;
  };
  const strip = ({ status: _s, ...rest }: Session & { status: string }): Session => rest;

  return {
    isDemo: true,
    async configure(cfg: DbConfig) {
      configured = configComplete(cfg);
    },
    async testConnection(cfg: DbConfig) {
      await sleep(300);
      if (!configComplete(cfg)) throw new DbError('Fill in server, database and user for both servers.');
      return 'WWMS: DEMO-WWMS, Material: DEMO-GARUDA (demo data, not a real database)';
    },
    async scanUnloading(raw: string, _scannerNo: string): Promise<Fg> {
      need();
      await sleep(250);
      const m = lookup(raw);
      if (unloaded.has(m.serial)) throw new DbError('FG Already Scanned');
      unloaded.add(m.serial);
      return { modelName: m.model, fgSerialNo: m.serial, assetCode: m.asset };
    },
    async createOrResumeSession(vehicleNo, dockNo, _by) {
      need();
      await sleep(250);
      const existing = sessions.find((s) => s.vehicleNo === vehicleNo && s.status === 'Open');
      if (existing) return { session: strip(existing), resumed: true };
      const s = { documentId: nextDoc++, sessionId: `WTDP${stamp().replace(/\D/g, '')}`, vehicleNo, dockNo, count: 0, status: 'Open' as const };
      sessions.unshift(s);
      temp.set(s.documentId, []);
      return { session: strip(s), resumed: false };
    },
    async openSessions() {
      need();
      await sleep(200);
      return sessions.filter((s) => s.status === 'Open').map(strip);
    },
    async sessionItems(documentId) {
      need();
      return [...(temp.get(documentId) ?? [])];
    },
    async scanDispatch(documentId, raw, _by) {
      need();
      await sleep(250);
      const s = openSession(documentId, 'This dispatch session is not open.');
      const m = lookup(raw);
      const asset = m.asset?.trim() ?? '';
      void modelCodeFromSerial(m.serial);
      if (dispatched.has(m.serial)) throw new DbError('FG Already Dispatched');
      if ([...temp.values()].some((l) => l.some((i) => i.fgSerialNo === m.serial))) throw new DbError('FG Already Being Loaded');
      if (m.status === 11) throw new DbError('This FG is on Hold by QA');
      if (m.status === 99) throw new DbError('This FG is Scrapped');
      if (!unloaded.has(m.serial)) throw new DbError('Dispatch Unloading is Pending');
      const item: Item = { modelName: m.model, fgSerialNo: m.serial, assetCode: asset, addedOn: stamp() };
      temp.get(documentId)!.unshift(item);
      s.count += 1;
      return item;
    },
    async removeFromSession(documentId, fgSerialNo, _by) {
      need();
      const s = openSession(documentId, 'FG can only be removed while the dispatch session is Open.');
      const list = temp.get(documentId) ?? [];
      if (!list.some((i) => i.fgSerialNo === fgSerialNo)) throw new DbError('This FG is not part of the current session.');
      temp.set(documentId, list.filter((i) => i.fgSerialNo !== fgSerialNo));
      s.count = Math.max(s.count - 1, 0);
    },
    async completeDispatch(documentId, _by) {
      need();
      await sleep(300);
      const s = openSession(documentId, 'This dispatch session is not open.');
      const list = temp.get(documentId) ?? [];
      if (list.length === 0) throw new DbError('No FG scanned in this session yet.');
      list.forEach((i) => dispatched.add(i.fgSerialNo));
      temp.set(documentId, []);
      s.status = 'Completed';
      return list.length;
    },
    async alertError() {},
  };
}
