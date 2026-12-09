/** Supervisor PIN that gates Settings and removing an FG from a dispatch (ported as-is from the standalone app). */
// ponytail: fixed PIN compiled into the app. It stops accidents, not a determined user; move it to Settings if it must differ per site.
export const SUPERVISOR_PIN = '6677';

// Scanners without an Enter suffix type the whole code in well under a second, while a person typing by hand does not.
// Tune here if a device types slower.
export const SCAN_IDLE_MS = 200;
export const SCAN_BURST_MS = 3000;
// If the text does NOT yet look like a whole label, wait this long for more characters before submitting.
export const SCAN_PARTIAL_WAIT_MS = 1200;
export const SCAN_MIN_LENGTH = 8;

/** Defaults pre-filled in Settings (the plant's WWMS and Garuda Material servers). */
export const DEFAULT_WWMS = { server: '10.100.95.134', database: 'WWMS' } as const;
export const DEFAULT_MATERIAL = { server: '10.100.95.160', database: 'Garuda_WRL_LIVE' } as const;

/** Recent-scans list length on the unloading screen. */
export const MAX_RECENT = 50;
