/** Brief green/red highlight on the scan field after a scan (the web's flash-success / flash-error). */
export interface Flash {
  kind: 'success' | 'error';
  /** Changes on every flash so two identical flashes in a row both animate. */
  id: number;
}
