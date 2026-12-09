export interface DbEndpoint {
  server: string;
  database: string;
  user: string;
  password: string;
}

/** Two SQL Server logins: WWMS (dispatch tables) and the Material database (read-only FG lookup). */
export interface DbConfig {
  wwms: DbEndpoint;
  material: DbEndpoint;
}

export const endpointComplete = (e: DbEndpoint) => e.server.trim() !== '' && e.database.trim() !== '' && e.user.trim() !== '';
export const configComplete = (c: DbConfig) => endpointComplete(c.wwms) && endpointComplete(c.material);

export interface Fg {
  modelName: string;
  fgSerialNo: string;
  assetCode: string | null;
}
export interface Session {
  documentId: number;
  sessionId: string;
  vehicleNo: string;
  dockNo: string;
  count: number;
}
export interface Item {
  modelName: string;
  fgSerialNo: string;
  assetCode: string | null;
  addedOn: string;
}

/** Everything the screens need from the database. Implemented natively (jTDS) and by an in-memory demo. */
export interface DbApi {
  /** True when this is the in-memory demo, never the real database. */
  readonly isDemo: boolean;
  configure(cfg: DbConfig): Promise<void>;
  testConnection(cfg: DbConfig): Promise<string>;
  scanUnloading(raw: string, scannerNo: string): Promise<Fg>;
  createOrResumeSession(vehicleNo: string, dockNo: string, by: string): Promise<{ session: Session; resumed: boolean }>;
  openSessions(): Promise<Session[]>;
  sessionItems(documentId: number): Promise<Item[]>;
  scanDispatch(documentId: number, raw: string, by: string): Promise<Item>;
  removeFromSession(documentId: number, fgSerialNo: string, by: string): Promise<void>;
  completeDispatch(documentId: number, by: string): Promise<number>;
  /** Error beep (vibration is separate). */
  alertError(): Promise<void>;
}

/** Message is shown to the operator as-is. */
export class DbError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DbError';
  }
}

export const errorMessage = (e: unknown): string => (e instanceof Error && e.message ? e.message : String(e));
