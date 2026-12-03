// The hashes and seeds the engine replays from (saved schedules, the daily task sets, the weekly picks). Bit-for-bit what each copy
// computed before they were gathered here: a saved seed must give the same schedule on every update. Pure, and a leaf (it imports nothing).

/** A small repeatable string hash (FNV-1a, 32 bit, unsigned): the same on every device for the same text. */
export function fnv1a(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * A string hash that multiplies by 31 (Java's `hashCode` shape), seeded with 7. Unsigned 32-bit by default; with `modulo` it keeps the running
 * value below it at every step (a small seed for the scene's per-shop crowd). Each scene copy computed exactly this.
 */
export function hash31(s: string, modulo?: number): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = modulo ? (h * 31 + s.charCodeAt(i)) % modulo : (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** The mixing step of mulberry32: an integer in, an unsigned 32-bit integer out. (A generator adds 0x6d2b79f5 to its state first; `scene/looks.hash32(n)` is `mix32(n + 0x6d2b79f5)`.) */
export function mix32(x: number): number {
  let t = x;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
}

/** A repeatable number in [0, 1) from a seed and two small integers (a hash, not a generator: no state to keep). */
export function seededUnit(seed: number, a: number, salt = 0): number {
  let h = (seed ^ Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** One of `items` by seed (the item count is the hash's second integer, so a changed pool changes the pick). `items` must not be empty. */
export function seededPick<T>(items: readonly T[], seed: number, salt = 0): T {
  return items[Math.min(items.length - 1, Math.floor(seededUnit(seed, items.length, salt) * items.length))];
}

/** A schedule's seed from a wall time in ms. */
export const seedOf = (now: number): number => Math.abs(Math.floor(now)) % 2147483647;
