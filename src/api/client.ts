import { settingsStore } from '../storage/settings';
import { asObject } from './models';
import { serverRootOf } from './url';

/** Error with a message that is safe to show to the operator (mirrors `throw new Error(message)` in the web client). */
export class ApiException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiException';
  }
}

type Json = Record<string, unknown>;

const TIMEOUT_MS = 20_000;

async function execute(url: string, method: 'GET' | 'POST', body?: Json): Promise<Json> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    const text = await res.text();
    let json: Json | null = null;
    try {
      json = asObject(JSON.parse(text));
    } catch {
      json = null; // body wasn't JSON
    }

    if (!res.ok) {
      const message = typeof json?.message === 'string' ? json.message.trim() : '';
      throw new ApiException(message || `Request failed with status ${res.status}`);
    }
    return json ?? {};
  } catch (e) {
    if (e instanceof ApiException) throw e;
    if (e instanceof Error && e.name === 'AbortError') {
      throw new ApiException('The server took too long to respond. Check the connection and try again.');
    }
    throw new ApiException(
      `Can't reach the server at ${serverRootOf(settingsStore.get().baseUrl)}. Check Wi-Fi and the server address in Settings.`,
    );
  } finally {
    clearTimeout(timer);
  }
}

const base = () => settingsStore.get().baseUrl.replace(/\/+$/, '');

/** Port of frontend/src/api/client.js: JSON in, JSON out, `{ success, message }` errors surface as the message. */
export const ApiClient = {
  get: (path: string) => execute(base() + path, 'GET'),
  post: (path: string, body: Json) => execute(base() + path, 'POST', body),

  /** Calls GET /health on the server root. Throws [ApiException] if unreachable. */
  async checkHealth(baseUrl: string): Promise<string> {
    const json = await execute(`${serverRootOf(baseUrl)}/health`, 'GET');
    return typeof json.message === 'string' && json.message ? json.message : 'Server is running';
  },

  /** Encode a user-typed value for use as a URL path segment. */
  segment: (value: string) => encodeURIComponent(value.trim()),
};
