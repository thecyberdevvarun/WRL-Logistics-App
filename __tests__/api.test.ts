import { ApiClient, ApiException } from '../src/api/client';
import { toScanItem, toTrackingDocument } from '../src/api/models';
import { getSession, idValue, scanTruckLoading } from '../src/api/repository';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

const mockFetch = (status: number, body: unknown) => {
  global.fetch = jest.fn(async () => ({ ok: status >= 200 && status < 300, status, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) })) as unknown as typeof fetch;
  return global.fetch as jest.Mock;
};

describe('models', () => {
  it('treats null and empty strings as missing (org.json "null" pitfall)', () => {
    expect(toScanItem({ ModelName: null, FGSerialNo: '' })).toEqual({ modelName: '', fgSerialNo: '', time: null });
    expect(toTrackingDocument({ Count: null, LatestStatus: 'Scanned', Document_ID: 7 })).toMatchObject({ count: null, latestStatus: 'Scanned', documentId: '7' });
  });
});

describe('idValue', () => {
  it('sends numbers for numeric ids and passes everything else through', () => {
    expect(idValue(' 1042 ')).toBe(1042);
    expect(idValue('A-17')).toBe('A-17');
    expect(idValue('12.5')).toBe('12.5');
  });
});

describe('api', () => {
  it('surfaces the backend { message } on errors', async () => {
    mockFetch(400, { success: false, message: 'Vehicle_No is required' });
    await expect(ApiClient.post('/dispatch/scan', {})).rejects.toThrow('Vehicle_No is required');
  });
  it('falls back to the status code when the error body is not JSON', async () => {
    mockFetch(502, '<html>bad gateway</html>');
    await expect(ApiClient.get('/x')).rejects.toThrow('Request failed with status 502');
  });
  it('reports an unreachable server', async () => {
    global.fetch = jest.fn(async () => { throw new TypeError('Network request failed'); }) as unknown as typeof fetch;
    await expect(ApiClient.get('/x')).rejects.toBeInstanceOf(ApiException);
    await expect(ApiClient.get('/x')).rejects.toThrow(/Can't reach the server/);
  });
  it('only sends optional truck fields when filled in, and Document_ID as a number', async () => {
    const f = mockFetch(200, { success: true });
    await scanTruckLoading({ modelName: ' CT40 ', modelCode: '1795', fgSerialNo: 'S1 ', assetCode: '', sessionId: 'WTDP1', documentId: '1042', addedBy: 'ram', ewayBillNo: '', vehicleNo: 'GJ05AB1234', location: '', type: '', dockNo: '3' });
    const body = JSON.parse((f.mock.calls[0][1] as RequestInit).body as string);
    expect(body).toEqual({ ModelName: 'CT40', ModelCode: '1795', FGSerialNo: 'S1', Session_ID: 'WTDP1', Document_ID: 1042, AddedBy: 'ram', Vehicle_No: 'GJ05AB1234', DockNo: '3' });
  });
  it('parses a session response', async () => {
    mockFetch(200, { data: { trackingDocument: { Document_ID: 5, Session_ID: 'S', Vehicle_No: 'V', Count: 2, LatestStatus: 'Scanned' }, items: [{ ModelName: 'M', FGSerialNo: 'A' }, { ModelName: 'M', FGSerialNo: 'B' }] } });
    const s = await getSession('5');
    expect(s.trackingDocument?.count).toBe(2);
    expect(s.items.map((i) => i.fgSerialNo)).toEqual(['A', 'B']);
  });
  it('returns a null header when the document does not exist', async () => {
    mockFetch(200, { data: { items: [] } });
    expect((await getSession('9')).trackingDocument).toBeNull();
  });
});
