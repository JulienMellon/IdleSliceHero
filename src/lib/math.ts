// The small maths every model re-typed: clamps, a straight line between two numbers and the two easings. Pure.

/** `x` held to `lo..hi` (the lower bound is applied first, so `hi` wins when the range is inverted). */
export const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** `x` held to 0..1. */
export const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

/** The number `t` of the way from `a` to `b` (`t` is not clamped). */
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Fast then slow: 0 at 0, 1 at 1 (`k` is not clamped). */
export const easeOutCubic = (k: number): number => 1 - Math.pow(1 - k, 3);

/** Slow at both ends: 0 at 0, 1 at 1 (`k` is not clamped). */
export const smoothstep = (k: number): number => k * k * (3 - 2 * k);
