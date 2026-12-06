/** Android emulator's alias for the host machine's localhost. Real devices need the server's LAN IP. */
export const DEFAULT_BASE_URL = 'http://10.0.2.2:3000/api';

/**
 * Turns whatever the operator typed ("192.168.1.20:3000", "http://host:3000/") into
 * a clean API base URL ("http://host:3000/api").
 */
export function normalizeBaseUrl(input: string): string {
  let url = input.trim();
  if (url === '') return DEFAULT_BASE_URL;
  if (!/^https?:\/\//i.test(url)) url = `http://${url}`;
  url = url.replace(/\/+$/, '');
  if (!/\/api$/i.test(url)) url += '/api';
  return url;
}

/** "http://host:3000/api" -> "http://host:3000" (used for the /health check). */
export function serverRootOf(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '').replace(/\/api$/i, '');
}

/** "http://192.168.1.20:3000/api" -> "192.168.1.20:3000" (for compact display). */
export function displayHost(baseUrl: string): string {
  return serverRootOf(baseUrl).replace(/^https?:\/\//i, '');
}
