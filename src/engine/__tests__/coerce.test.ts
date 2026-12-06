// R9b: engine/coerce.ts gives what each private migration copy it replaced gave (the whole-save golden is golden-helpers.test.ts).
import { int, nat, num, numAtLeast, pct, plainRec, pos, rec } from '../coerce';

// The copies as they were, verbatim.
const gameNum = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const gameInt = (v: unknown, d: number, min: number, max = Number.MAX_SAFE_INTEGER) => Math.min(max, Math.max(min, Math.floor(gameNum(v, d))));
const featureNat = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
const gameNat = (v: unknown) => Math.max(0, Math.floor(gameNum(v, 0)));
const giftNum = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0);
const boatsNum = (v: unknown, d: number, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d);
const timedNum = (v: unknown, d: number, min: number) => (typeof v === 'number' && Number.isFinite(v) && v >= min ? v : d);
const menuPct = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : 0);
const renoLevel = (o: Record<string, unknown>, max: number) =>
  typeof o.level === 'number' && Number.isFinite(o.level) ? Math.min(max, Math.max(0, Math.floor(o.level))) : 0;

const ODD: unknown[] = [NaN, -1, -0, 0, 0.5, 1.5, 2.5, 3, 100.5, '3', null, undefined, Infinity, -Infinity, 1e300, 2 ** 53 + 2, true, [], {}, 'x'];
const same = (a: number, b: number) => expect(Object.is(a, b)).toBe(true);

describe('engine/coerce', () => {
  it('num is the game.ts num without bounds and the boats clamp with them', () => {
    for (const v of ODD) {
      same(num(v, 7), gameNum(v, 7));
      for (const [d, lo, hi] of [
        [0, 0, 1],
        [0, 0, 3],
        [-1, -5, 5],
      ])
        same(num(v, d, lo, hi), boatsNum(v, d, lo, hi));
    }
  });
  it('numAtLeast is the timed, shifts and stars num', () => {
    for (const v of ODD)
      for (const [d, min] of [
        [-1, 0],
        [0, 0],
        [2, 1],
        [1, 1],
      ])
        same(numAtLeast(v, d, min), timedNum(v, d, min));
  });
  it('int is the game.ts int, and the renovation level', () => {
    for (const v of ODD) {
      for (const [d, lo, hi] of [
        [0, 0, undefined],
        [5, 0, 3],
        [0, 1, 1e15],
        [2.7, 0, 9],
      ] as const)
        same(int(v, d, lo, hi), gameInt(v, d, lo, hi));
      same(int(v, 0, 0, 3), renoLevel({ level: v }, 3));
    }
  });
  it('nat is every nat, pos is the gift num and chapters num', () => {
    for (const v of ODD) {
      same(nat(v), featureNat(v));
      same(nat(v), gameNat(v));
      same(pos(v), giftNum(v));
      same(Math.floor(pos(v)), Math.floor(giftNum(v)));
      same(Math.floor(pos(v)), nat(v));
    }
  });
  it('pct is the menu share', () => {
    for (const v of ODD) same(pct(v), menuPct(v));
  });
  it('rec and plainRec', () => {
    const o = { a: 1 };
    expect(rec(o)).toBe(o);
    expect(rec([])).toEqual([]);
    for (const v of [null, undefined, 0, '', 'x', 3, true, NaN]) expect(rec(v)).toBeNull();
    expect(plainRec(o)).toBe(o);
    expect(plainRec([])).toBeNull();
    expect(plainRec(null)).toBeNull();
  });
});
