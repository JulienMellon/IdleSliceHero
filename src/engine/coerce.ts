// Checking a saved value field by field (migrations). A save can hold anything, so every reader says what a bad value becomes.
// Two rules for "below the minimum", and the sites keep the one they had: `num` clamps UP to it, `numAtLeast` falls back to the default.
// Pure, and a leaf.

/** A finite number, held to `min..max`; anything else (a string, NaN, Infinity, missing) is `d` (which is not clamped). */
export const num = (v: unknown, d: number, min = -Infinity, max = Infinity): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d;

/** A finite number that is at least `min`; one below it, or anything else, is `d`. */
export const numAtLeast = (v: unknown, d: number, min: number): number => (typeof v === 'number' && Number.isFinite(v) && v >= min ? v : d);

/** A whole number in `min..max` (rounded down; `d` is read the same way). */
export const int = (v: unknown, d: number, min: number, max = Number.MAX_SAFE_INTEGER): number => Math.min(max, Math.max(min, Math.floor(num(v, d))));

/** A whole number from 0 up (rounded down); anything else is 0. */
export const nat = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);

/** A number from 0 up (not rounded); anything else is 0. */
export const pos = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0);

/** A whole percentage, 0 to 100 (rounded); anything else is 0. */
export const pct = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : 0);

/** An object (an array counts), or null. */
export const rec = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' ? (v as Record<string, unknown>) : null);

/** An object that is not an array, or null. */
export const plainRec = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
