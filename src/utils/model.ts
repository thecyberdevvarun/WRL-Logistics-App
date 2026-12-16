import type { Item } from '../db';

/** Same model? Ignores case and surrounding spaces. */
export const sameModel = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The model of a session that already has FG in it: the model of the oldest item (the first one loaded).
 * `addedOn` is "yyyy-MM-dd HH:mm:ss", so a plain string comparison orders it correctly.
 */
export function sessionModelOf(items: Item[]): string | null {
  if (items.length === 0) return null;
  const oldest = items.reduce((a, b) => (a.addedOn <= b.addedOn ? a : b));
  return oldest.modelName.trim() || null;
}
