import { DEFAULT_BASE_URL, displayHost, normalizeBaseUrl, serverRootOf } from '../src/api/url';

// Port of UrlUtilsTest.kt
describe('url utils', () => {
  it('adds scheme and /api suffix', () => expect(normalizeBaseUrl('192.168.1.20:3000')).toBe('http://192.168.1.20:3000/api'));
  it('keeps an already-correct url', () => expect(normalizeBaseUrl('http://host:3000/api')).toBe('http://host:3000/api'));
  it('strips trailing slash', () => expect(normalizeBaseUrl('https://wrl.example.com/')).toBe('https://wrl.example.com/api'));
  it('blank falls back to default', () => expect(normalizeBaseUrl('   ')).toBe(DEFAULT_BASE_URL));
  it('root for health check', () => expect(serverRootOf('http://host:3000/api')).toBe('http://host:3000'));
  it('display host', () => expect(displayHost('http://10.0.0.5:3000/api')).toBe('10.0.0.5:3000'));
});
