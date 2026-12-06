const ISO_WITH_ZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/i;

/** Port of frontend/src/utils/time.js: "2026-08-13T10:35:20.097Z" -> local short time (e.g. "4:05 PM"). */
export function formatTime(iso: string | null | undefined): string {
  if (!iso || !ISO_WITH_ZONE.test(iso.trim())) return '';
  const date = new Date(iso.trim());
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** Same shape as the sample Session_IDs (e.g. WTDP20260813063651). */
export function generateSessionId(now: Date = new Date()): string {
  return (
    'WTDP' +
    now.getFullYear() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds())
  );
}
