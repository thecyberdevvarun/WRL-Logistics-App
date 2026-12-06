import { formatTime, generateSessionId } from '../src/utils/time';

describe('time utils', () => {
  it('formats a UTC ISO string to a short local time', () => {
    expect(formatTime('2026-08-13T10:35:20.097Z')).toMatch(/\d{1,2}:\d{2}/);
  });
  it('accepts no fractional seconds and offsets', () => {
    expect(formatTime('2026-08-13T10:35:20Z')).not.toBe('');
    expect(formatTime('2026-08-13T10:35:20+05:30')).not.toBe('');
  });
  it('returns "" for blank / zone-less / garbage input (same as the Kotlin port)', () => {
    expect(formatTime(null)).toBe('');
    expect(formatTime('')).toBe('');
    expect(formatTime('2026-08-13T10:35:20')).toBe('');
    expect(formatTime('nope')).toBe('');
  });
  it('generates WTDP session ids', () => {
    expect(generateSessionId(new Date(2026, 7, 13, 6, 36, 51))).toBe('WTDP20260813063651');
  });
});
