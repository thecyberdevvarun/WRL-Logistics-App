import { SCAN_BURST_MS, SCAN_IDLE_MS } from '../config';

const pad = (n: number) => String(n).padStart(2, '0');

/** "HH:mm:ss" local clock, used for the recent-scans list. */
export const clock = (d: Date = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

/**
 * Called once input has been quiet for SCAN_IDLE_MS: was everything typed in one fast burst (a scanner),
 * or slowly (a person)? [burstStart] is when the first character arrived, [now] is when the idle timer fired.
 */
export const isScannerBurst = (burstStart: number, now: number) => now - SCAN_IDLE_MS - burstStart <= SCAN_BURST_MS;

/** True when [value] has the shape of a whole FG label: 6 non-empty ';' fields, and any '[' is closed by a final ']'. */
export function looksLikeCompleteLabel(value: string): boolean {
  const v = value.trim();
  const parts = v.split(';');
  if (parts.length !== 6 || parts.some((p) => p.trim() === '')) return false;
  return !v.includes('[') || v.endsWith(']');
}
