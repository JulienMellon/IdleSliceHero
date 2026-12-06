// R9b: engine/hash.ts is bit-identical to the copies it replaced (saved schedules and the daily sets replay from these).
import { fnv1a, mix32, seededPick, seededUnit, seedOf } from '../hash';

// The copies as they were, verbatim.
function legacyFnv(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function legacySeeded(key: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function legacyHash32(n: number) {
  let t = (n + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
}
function legacyUnit(seed: number, a: number, salt = 0): number {
  let h = (seed ^ Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const legacySeedOf = (now: number) => Math.abs(Math.floor(now)) % 2147483647;

const KEYS = ['', 'a', 'daily:2026-11-30', 'weekly:2026-11-30', 'reroll:2026-11-30:2', 'reroll:2026-12-01:0', 'é☃', 'x'.repeat(500)];
const INTS = [0, 1, 2, 3, 7, 41, 1000, 123456789, 2147483646, 2147483647, 4294967295, -1, -77, 0x6d2b79f5, 2 ** 31, 2 ** 32 + 5];

describe('engine/hash', () => {
  it('fnv1a is the offers and rewards FNV-1a', () => {
    for (const k of KEYS) expect(fnv1a(k)).toBe(legacyFnv(k));
  });
  it('fnv1a + mix32 make the rewards generator', () => {
    for (const k of KEYS) {
      const old = legacySeeded(k);
      let a = fnv1a(k);
      for (let i = 0; i < 20; i++) {
        a = (a + 0x6d2b79f5) >>> 0;
        expect(mix32(a) / 4294967296).toBe(old());
      }
    }
  });
  it('mix32 is the look hash after its add', () => {
    for (const n of INTS) expect(mix32((n + 0x6d2b79f5) | 0)).toBe(legacyHash32(n));
  });
  it('seededUnit is the bonus hash', () => {
    for (const s of INTS) for (const a of [0, 1, 5, 99]) for (const salt of [0, 1, 4, 77]) expect(seededUnit(s, a, salt)).toBe(legacyUnit(s, a, salt));
    expect(seededUnit(5, 2)).toBe(legacyUnit(5, 2, 0));
  });
  it('seededPick is the heads and counterattack pick', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    for (let n = 1; n <= items.length; n++)
      for (const week of [0, 1, 2, 17, 600, 2147483646])
        for (const salt of [0, 3, 11]) {
          const pool = items.slice(0, n);
          expect(seededPick(pool, week, salt)).toBe(pool[Math.min(pool.length - 1, Math.floor(legacyUnit(week, pool.length, salt) * pool.length))]);
        }
  });
  it('seedOf is the game and game-day seed', () => {
    for (const n of [0, 1, 123.9, -5, 1_700_000_000_000, 1e18, 2147483647, 2147483648]) expect(seedOf(n)).toBe(legacySeedOf(n));
  });
});
