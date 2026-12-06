import { useCallback, useRef, useState } from 'react';
import { ApiException } from '../api/client';
import type { ScanItem, TrackingDocument } from '../api/models';
import { exportDispatchRecord, getExportedRecords, getSession } from '../api/repository';
import type { Notifier } from './toast';

/** Process 03 – Export Dispatch (port of pages/Export.jsx). */
export function useExport(notify: Notifier) {
  const [documentId, setDocumentId] = useState('');
  const [trackingDoc, setTrackingDoc] = useState<TrackingDocument | null>(null);
  const [items, setItems] = useState<ScanItem[]>([]);
  const [exported, setExported] = useState<ScanItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current) return;
    if (!documentId.trim()) {
      notify.error('Enter a Document ID');
      return;
    }
    busy.current = true;
    setLoading(true);
    try {
      const data = await getSession(documentId);
      setTrackingDoc(data.trackingDocument);
      setItems(data.items);
      setExported([]);
      setLoaded(true);
      if (!data.trackingDocument) notify.error('No document found with that ID');
    } catch (e) {
      notify.error(e instanceof ApiException ? e.message : 'Could not load document');
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [documentId, notify]);

  const exportDoc = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      const result = await exportDispatchRecord(documentId);
      setExported(result.records);
      setItems([]);
      notify.success(result.message);
    } catch (e) {
      notify.error(e instanceof ApiException ? e.message : 'Export failed');
      busy.current = false;
      setLoading(false);
      return;
    }
    // Refresh the header separately so a refresh hiccup isn't reported as "Export failed".
    try {
      setTrackingDoc((await getSession(documentId)).trackingDocument);
    } catch {
      // ignore
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [documentId, notify]);

  const viewExported = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      setExported(await getExportedRecords(documentId));
    } catch (e) {
      notify.error(e instanceof ApiException ? e.message : 'Could not load exported records');
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [documentId, notify]);

  return { documentId, setDocumentId, trackingDoc, items, exported, loading, loaded, load, exportDoc, viewExported };
}
