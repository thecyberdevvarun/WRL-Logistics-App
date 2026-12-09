import { SCAN_BURST_MS, SCAN_IDLE_MS } from '../src/config';
import { clock, isScannerBurst } from '../src/utils/scan';

describe('scanner burst detection', () => {
  const start = 10_000;
  it('treats a fast burst as a scanner', () => {
    // last key arrived 300 ms after the first, idle timer fires SCAN_IDLE_MS later
    expect(isScannerBurst(start, start + 300 + SCAN_IDLE_MS)).toBe(true);
  });
  it('accepts a burst right at the limit and rejects slower typing', () => {
    expect(isScannerBurst(start, start + SCAN_BURST_MS + SCAN_IDLE_MS)).toBe(true);
    expect(isScannerBurst(start, start + SCAN_BURST_MS + SCAN_IDLE_MS + 1)).toBe(false);
    expect(isScannerBurst(start, start + 6000 + SCAN_IDLE_MS)).toBe(false); // a person typing by hand
  });
  it('formats the clock as HH:mm:ss', () => {
    expect(clock(new Date(2026, 7, 13, 6, 5, 9))).toBe('06:05:09');
  });
});

import { looksLikeCompleteLabel } from '../src/utils/scan';

describe('looksLikeCompleteLabel (waits for slow scanners)', () => {
  it('accepts a whole label, bracketed or plain', () => {
    expect(looksLikeCompleteLabel('[FG];[IN];[WHT];[G];[41795260803230];[V]')).toBe(true);
    expect(looksLikeCompleteLabel('FG;IN;WHT;G;41795260803230;V')).toBe(true);
  });
  it('rejects labels that are still arriving', () => {
    expect(looksLikeCompleteLabel('[FG];[IN];[WHT];[G];[4179526')).toBe(false);
    expect(looksLikeCompleteLabel('[FG];[IN];[WHT];[G];[41795260803230];[V')).toBe(false);
    expect(looksLikeCompleteLabel('[FG];[IN];[WHT];[G];[41795260803230];')).toBe(false);
    expect(looksLikeCompleteLabel('41795260803230')).toBe(false);
  });
});
