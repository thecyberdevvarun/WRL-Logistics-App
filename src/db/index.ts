import { Platform } from 'react-native';
import { createMockDb } from './mock';
import { createNativeDb } from './native';
import { DbError, type DbApi } from './types';

/**
 * Which database the app talks to:
 *   - the native jTDS module whenever it is compiled in (every real APK);
 *   - the in-memory demo ONLY in development or the web preview;
 *   - otherwise a release build without the module refuses to run, rather than silently showing fake data.
 */
function pick(): DbApi {
  const native = createNativeDb();
  if (native) return native;
  if (__DEV__ || Platform.OS === 'web') return createMockDb();

  const missing = () => Promise.reject(new DbError('Database module is missing from this build. Reinstall the app.'));
  return {
    isDemo: false,
    configure: () => Promise.resolve(),
    testConnection: missing,
    scanUnloading: missing,
    createOrResumeSession: missing,
    openSessions: missing,
    sessionItems: missing,
    scanDispatch: missing,
    removeFromSession: missing,
    completeDispatch: missing,
    alertError: () => Promise.resolve(),
  };
}

export const Db: DbApi = pick();
export * from './types';
