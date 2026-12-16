import { modelCodeFromSerial, parseFgModel, parseFgSerial } from '../src/db/label';

// Port of LabelTest.kt
describe('FG label parsing', () => {
  it('parses the serial from field 5', () => {
    expect(parseFgSerial(' [FG1];[IN];[WHT];[G1];[41795260803230];[V9] ')).toBe('41795260803230');
    expect(parseFgSerial('FG1;IN;WHT;G1; 41795260803230 ;V9')).toBe('41795260803230');
  });
  it('rejects malformed labels', () => {
    expect(parseFgSerial('41795260803230')).toBeNull();
    expect(parseFgSerial('[a];[b];[c];[d];[e]')).toBeNull();
    expect(parseFgSerial('[a];[b];[c];[d];[];[f]')).toBeNull();
    expect(parseFgSerial('[a];[b];[c];[d];[e];[f];[g]')).toBeNull();
  });
  it('reads the model (FGMATERIAL) from field 1 of the label', () => {
    expect(parseFgModel('[CT40HCL];[IN];[WHT];[G1];[41795260803230];[V9]')).toBe('CT40HCL');
    expect(parseFgModel(' CT40HCL ;IN;WHT;G1;41795260803230;V9')).toBe('CT40HCL');
    expect(parseFgModel('41795260803230')).toBeNull();
    expect(parseFgModel('[];[IN];[WHT];[G1];[41795260803230];[V9]')).toBeNull();
  });
  it('derives the model code', () => {
    expect(modelCodeFromSerial('41795260803230')).toBe('1795');
  });
});
