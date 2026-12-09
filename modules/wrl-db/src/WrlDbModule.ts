import { NativeModule, requireOptionalNativeModule } from 'expo';

/** Every native call resolves to one of these; see WrlDbModule.kt. */
export type Envelope<T> = { ok: true; data: T } | { ok: false; message: string };

export interface FgDto {
  modelName: string;
  fgSerialNo: string;
  assetCode: string | null;
}
export interface SessionDto {
  documentId: number;
  sessionId: string;
  vehicleNo: string;
  dockNo: string;
  count: number;
}
export interface ItemDto {
  modelName: string;
  fgSerialNo: string;
  assetCode: string | null;
  addedOn: string;
}

/** Flat keys, same names the Kotlin side reads. */
export type NativeDbConfig = Record<
  | 'wwmsServer' | 'wwmsDatabase' | 'wwmsUser' | 'wwmsPassword'
  | 'materialServer' | 'materialDatabase' | 'materialUser' | 'materialPassword',
  string
>;

declare class WrlDbModule extends NativeModule {
  configure(cfg: NativeDbConfig): Promise<boolean>;
  testConnection(cfg: NativeDbConfig): Promise<Envelope<string>>;
  scanUnloading(raw: string, scannerNo: string): Promise<Envelope<FgDto>>;
  createOrResumeSession(vehicleNo: string, dockNo: string, by: string): Promise<Envelope<{ session: SessionDto; resumed: boolean }>>;
  openSessions(): Promise<Envelope<SessionDto[]>>;
  sessionItems(documentId: number): Promise<Envelope<ItemDto[]>>;
  scanDispatch(documentId: number, raw: string, by: string): Promise<Envelope<ItemDto>>;
  removeFromSession(documentId: number, fgSerialNo: string, by: string): Promise<Envelope<boolean>>;
  completeDispatch(documentId: number, by: string): Promise<Envelope<number>>;
  alertError(): Promise<boolean>;
}

/** null when the native module isn't compiled in (Expo Go, web, or a broken build). */
export default requireOptionalNativeModule<WrlDbModule>('WrlDb');
