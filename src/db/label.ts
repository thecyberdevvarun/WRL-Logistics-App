// Port of Label.kt (itself a port of scanHelpers.js parseFgLabel / getModelCodeFromSerial).
// The native module has its own copy of this logic; this one backs the demo database and the unit tests.

/** Real FG labels wrap every field in literal square brackets, e.g. "[42540260800605]". */
const stripBrackets = (s: string) => s.trim().replace(/^\[/, '').replace(/\]$/, '').trim();

/** "[FGMATERIAL];[COUNTRY];[COLOR];[GRAPHICS];[SERIAL];[VSERIAL]" -> SERIAL (field 5), or null if malformed. */
export function parseFgSerial(rawBarcode: string): string | null {
  const parts = rawBarcode.trim().split(';');
  if (parts.length !== 6) return null;
  return stripBrackets(parts[4]) || null;
}

/** FGMATERIAL = the first field of the label = the model name. Read from the scan itself, no database lookup. */
export function parseFgModel(rawBarcode: string): string | null {
  const parts = rawBarcode.trim().split(';');
  if (parts.length !== 6) return null;
  return stripBrackets(parts[0]) || null;
}

/** ModelCode is the 4 digits right after the leading digit of the FG serial: "41795260803230" -> "1795". */
export const modelCodeFromSerial = (serial: string) => serial.slice(1, 5);
