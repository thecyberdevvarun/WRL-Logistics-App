import type { Item } from '../src/db';
import { sameModel, sessionModelOf } from '../src/utils/model';

const item = (modelName: string, addedOn: string): Item => ({ modelName, fgSerialNo: addedOn, assetCode: null, addedOn });

describe('one model per dispatch session', () => {
  it('compares models ignoring case and spaces', () => {
    expect(sameModel('CT40HCL', ' ct40hcl ')).toBe(true);
    expect(sameModel('CT40HCL', 'RF55XLT')).toBe(false);
  });
  it('an empty session has no model yet (the first FG sets it)', () => {
    expect(sessionModelOf([])).toBeNull();
  });
  it('the session model is the model of the oldest item, whatever the list order', () => {
    const items = [item('RF55XLT', '2026-12-09 12:00:05'), item('CT40HCL', '2026-12-09 12:00:01'), item('CT40HCL', '2026-12-09 12:00:03')];
    expect(sessionModelOf(items)).toBe('CT40HCL');
    expect(sessionModelOf([...items].reverse())).toBe('CT40HCL');
  });
});
