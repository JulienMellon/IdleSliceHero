// Golden tests for the scene's hand-copied helpers that now call the shared ones (hash.ts, format.ts). Each `legacy*` function is the old copy,
// verbatim; the shared function must give the same answer for every input the scene can pass.
import { hash31, mix32 } from '../hash';
import { compactSpan } from '../format';
import { hash32 } from '../../components/scene/looks';
import { visitTag } from '../../components/scene/cameo';

const legacyHash32 = (n: number) => {
  let t = (n + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
};
const legacyFaceSeed = (name: string) => Array.from(name).reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
const legacyShopSeed = (id: string) => Array.from(id).reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 997, 7) * 97;
const legacyVisitTag = (left: number) => {
  const mins = Math.max(1, Math.ceil(left / 60));
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const NAMES = [
  '',
  'a',
  'downtown',
  'suburbs',
  'waterfront',
  'university',
  'industrial',
  'uptown',
  'boston',
  'deb',
  'noor',
  'dee',
  'anton',
  'Pizza Palace 9',
  'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz',
];

describe('hash32 is the mulberry32 step (scene/looks.ts)', () => {
  const inputs = [0, 1, 2, 7, 131, 7919, 12345, 2 ** 31 - 1, 2 ** 31, 2 ** 32 - 1, 2 ** 40 + 5, 1e9 * 131 + 9 * 7919];
  for (let i = 0; i < 400; i++) inputs.push(i * 131 + (i % 10) * 7919, i * 17 + 3, i * 31 + 9);
  it('matches the old copy and mix32(n + 0x6d2b79f5)', () => {
    for (const n of inputs) {
      expect(hash32(n)).toBe(legacyHash32(n));
      expect(hash32(n)).toBe(mix32(n + 0x6d2b79f5));
    }
  });
  it('keeps known values', () => {
    expect([0, 1, 131, 7919].map(hash32)).toEqual([0, 1, 131, 7919].map(legacyHash32));
    expect(hash32(0)).toBe(legacyHash32(0));
  });
});

describe('hash31 is the 31-multiply string hash', () => {
  it('unsigned 32-bit (head-face seed)', () => {
    for (const s of NAMES) expect(hash31(s)).toBe(legacyFaceSeed(s));
    expect(hash31('')).toBe(7);
    expect(hash31('a')).toBe(7 * 31 + 97);
  });
  it('modulo 997 at every step, times 97 (storefront crowd seed)', () => {
    for (const s of NAMES) expect(hash31(s, 997) * 97).toBe(legacyShopSeed(s));
  });
});

describe('visitTag is compactSpan rounded up (scene/cameo.ts)', () => {
  it('reads the same for every span', () => {
    const spans = [-5, 0, 0.4, 1, 59, 60, 61, 119, 120, 3599, 3600, 3601, 5 * 3600 + 12 * 60, 86399, 86400, 86401, 6 * 86400 + 4 * 3600, 30 * 86400];
    for (let s = 0; s < 200000; s += 977) spans.push(s);
    for (const left of spans) {
      expect(visitTag(left)).toBe(legacyVisitTag(left));
      expect(visitTag(left)).toBe(compactSpan(left, true));
    }
    expect(visitTag(0)).toBe('1m');
    expect(visitTag(6 * 86400 + 4 * 3600)).toBe('6d 4h');
  });
});
