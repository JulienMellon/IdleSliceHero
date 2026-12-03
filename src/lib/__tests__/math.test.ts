// The shared maths gives what each local copy it replaced gave, input for input (R9b).
import { clamp, clamp01, easeOutCubic, lerp, smoothstep } from '../math';

const XS = [-Infinity, -1e9, -2, -1, -0.5, -0, 0, 0.001, 0.25, 0.5, 0.999, 1, 1.5, 2, 1e9, Infinity, NaN];

describe('math', () => {
  it('clamp01 is moment-model / critic-model / zones-model clamp', () => {
    for (const x of XS) {
      expect(clamp01(x)).toBe(Math.max(0, Math.min(1, x)));
      expect(clamp01(x)).toBe(Math.min(1, Math.max(0, x)));
    }
  });
  it('clamp is chapters clamp(x, target) with a low bound of 0', () => {
    for (const x of XS) for (const hi of [0, 1, 5, 1e6]) expect(clamp(x, 0, hi)).toBe(Math.min(hi, Math.max(0, x)));
    expect(clamp(7, 2, 5)).toBe(5);
    expect(clamp(1, 2, 5)).toBe(2);
  });
  it('lerp is the local a + (b - a) * t', () => {
    for (const t of XS) expect(lerp(-26, 140.5, t)).toBe(-26 + (140.5 - -26) * t);
  });
  it('easeOutCubic is the count-up ease', () => {
    for (const k of XS) expect(easeOutCubic(k)).toBe(1 - Math.pow(1 - k, 3));
    expect([easeOutCubic(0), easeOutCubic(1)]).toEqual([0, 1]);
  });
  it('smoothstep is the boats ease', () => {
    for (const k of XS) expect(smoothstep(k)).toBe(k * k * (3 - 2 * k));
    expect([smoothstep(0), smoothstep(0.5), smoothstep(1)]).toEqual([0, 0.5, 1]);
  });
});
