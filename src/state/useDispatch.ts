import { useCallback, useRef, useState } from 'react';
import { Db, errorMessage, type Item, type Session } from '../db';
import { parseFgModel } from '../db/label';
import { sameModel, sessionModelOf } from '../utils/model';
import type { Notifier } from './toast';
import { useFlash } from './useFlash';

/** FG Dispatch state (port of DispatchViewModel): phase 1 = no session, phase 2 = active session. */
export function useDispatch(notify: Notifier) {
  const [openSessions, setOpenSessions] = useState<Session[]>([]);
  const [loadingOpen, setLoadingOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [session, setSession] = useState<Session | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [scanning, setScanning] = useState(false);
  const [banner, setBanner] = useState<Item | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [valid, setValid] = useState(0);
  const [rejected, setRejected] = useState(0);
  const [completing, setCompleting] = useState(false);
  const [confirmComplete, setConfirmComplete] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  /** A scan of a different model waiting for the operator's Yes / No. */
  const [pendingModel, setPendingModel] = useState<{ raw: string; sessionModel: string; scannedModel: string } | null>(null);
  /** documentId -> model (FGMATERIAL) of the first FG scanned into that session during this run. */
  const sessionModels = useRef(new Map<number, string>());
  const { flash, showFlash } = useFlash();

  // synchronous re-entry guards
  const busy = useRef({ open: false, create: false, scan: false, complete: false });

  const refreshOpen = useCallback(async () => {
    if (busy.current.open) return;
    busy.current.open = true;
    setLoadingOpen(true);
    try {
      setOpenSessions(await Db.openSessions());
    } catch (e) {
      notify.error(`Failed to load open sessions: ${errorMessage(e)}`);
    } finally {
      busy.current.open = false;
      setLoadingOpen(false);
    }
  }, [notify]);

  const enter = useCallback((s: Session, its: Item[]) => {
    setSession(s);
    setItems(its);
    setValid(its.length);
    setRejected(0);
    setBanner(null);
  }, []);

  const start = useCallback(
    async (vehicleNo: string, dockNo: string, by: string) => {
      if (!vehicleNo.trim() || !dockNo.trim()) {
        notify.error('Enter both Vehicle No. and Dock No.');
        return;
      }
      if (busy.current.create) return;
      busy.current.create = true;
      setCreating(true);
      try {
        const { session: s, resumed } = await Db.createOrResumeSession(vehicleNo.trim(), dockNo.trim(), by);
        enter(s, resumed ? await Db.sessionItems(s.documentId) : []);
        notify.success(resumed ? `Resuming open session for ${s.vehicleNo}` : 'Dispatch session created');
      } catch (e) {
        notify.error(errorMessage(e));
      } finally {
        busy.current.create = false;
        setCreating(false);
      }
    },
    [enter, notify],
  );

  const open = useCallback(
    async (s: Session) => {
      try {
        enter(s, await Db.sessionItems(s.documentId));
      } catch (e) {
        notify.error(`Failed to open session: ${errorMessage(e)}`);
      }
    },
    [enter, notify],
  );

  /** Back to phase 1 without completing; the session stays Open and can be resumed. */
  const leave = useCallback(() => {
    setSession(null);
    setItems([]);
    setBanner(null);
    setPendingModel(null);
    void refreshOpen();
  }, [refreshOpen]);

  const scan = useCallback(
    async (raw: string, by: string, allowDifferentModel = false) => {
      const s = session;
      const value = raw.trim();
      if (!s || !value || busy.current.scan) return;

      // One model per session: the model is the FGMATERIAL field of the label, read from the scan (no database).
      // The session's model is that of the first FG loaded; for a resumed session it is the saved model of its oldest item.
      const model = parseFgModel(value);
      const base = sessionModels.current.get(s.documentId) ?? sessionModelOf(items);
      if (!allowDifferentModel && model && base && !sameModel(base, model)) {
        setPendingModel({ raw: value, sessionModel: base, scannedModel: model });
        return; // nothing is sent or saved until the operator says Yes
      }

      busy.current.scan = true;
      setScanning(true);
      try {
        const item = await Db.scanDispatch(s.documentId, value, by);
        // the first FG that goes in without overriding a different model defines the session model
        const overrode = allowDifferentModel && base !== null && model !== null && !sameModel(base, model);
        if (model && !overrode && !sessionModels.current.has(s.documentId)) sessionModels.current.set(s.documentId, model);
        setBanner(item);
        setValid((n) => n + 1);
        setSession((cur) => (cur ? { ...cur, count: cur.count + 1 } : cur));
        setItems((list) => [item, ...list]);
        showFlash('success');
      } catch (e) {
        setError(errorMessage(e));
        setRejected((n) => n + 1);
        showFlash('error');
      } finally {
        busy.current.scan = false;
        setScanning(false);
      }
    },
    [session, items, showFlash],
  );

  /** Operator said Yes: dispatch the different model after all. */
  const confirmModel = useCallback(
    async (by: string) => {
      const p = pendingModel;
      setPendingModel(null);
      if (p) await scan(p.raw, by, true);
    },
    [pendingModel, scan],
  );

  /** Operator said No: skip it; nothing was sent or saved. */
  const skipModel = useCallback(() => setPendingModel(null), []);

  const remove = useCallback(
    async (by: string) => {
      const s = session;
      const serial = confirmRemove;
      if (!s || !serial) return;
      setRemoving(serial);
      try {
        await Db.removeFromSession(s.documentId, serial, by);
        setItems((list) => list.filter((i) => i.fgSerialNo !== serial));
        if (items.length <= 1) sessionModels.current.delete(s.documentId); // emptied: the next FG sets a new model
        setSession((cur) => (cur ? { ...cur, count: Math.max(cur.count - 1, 0) } : cur));
        setValid((n) => Math.max(n - 1, 0));
        notify.success(`Removed ${serial}`);
      } catch (e) {
        notify.error(errorMessage(e));
      } finally {
        setRemoving(null);
        setConfirmRemove(null);
      }
    },
    [session, items, confirmRemove, notify],
  );

  const complete = useCallback(
    async (by: string) => {
      const s = session;
      if (!s || busy.current.complete) return;
      busy.current.complete = true;
      setCompleting(true);
      try {
        const count = await Db.completeDispatch(s.documentId, by);
        sessionModels.current.delete(s.documentId);
        notify.success(`Dispatch Completed — ${count} FG dispatched`);
        leave();
      } catch (e) {
        notify.error(errorMessage(e));
      } finally {
        busy.current.complete = false;
        setCompleting(false);
        setConfirmComplete(false);
      }
    },
    [session, notify, leave],
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    openSessions, loadingOpen, creating, session, items, scanning, banner, error, clearError, valid, rejected,
    completing, confirmComplete, setConfirmComplete, confirmRemove, setConfirmRemove, removing, flash,
    pendingModel, confirmModel, skipModel,
    refreshOpen, start, open, leave, scan, remove, complete,
  };
}
