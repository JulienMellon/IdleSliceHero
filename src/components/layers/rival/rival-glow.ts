// D547: "Go" on a "Beat MegaSlice" row lands on the shop with the rival's pavement band glowing for 2 s, so the eye finds the challenge. Pure module state:
// the screen emits the glow for a shop, the rival scene (mounted for that shop, maybe a moment later) reads how long is left.
import { createBus } from '../../../lib/bus';

export const RIVAL_GLOW_MS = 2000;
/** The glow breathes: a full pulse takes this long (ms). */
export const RIVAL_GLOW_PULSE_MS = 700;

let glow: { shop: string; until: number } | null = null;
const started = createBus();

/** Start the glow on `shop`'s rival band; it runs RIVAL_GLOW_MS from `now`. */
export function emitRivalGlow(shop: string, now: number = Date.now()): void {
  glow = { shop, until: now + RIVAL_GLOW_MS };
  started.emit();
}

/** Milliseconds of glow left on `shop` at `now`; 0 for another shop, or once it is over. */
export const rivalGlowLeft = (shop: string, now: number = Date.now()): number => (glow && glow.shop === shop ? Math.max(0, glow.until - now) : 0);

/** Listen for a glow starting; returns the unsubscribe. */
export const onRivalGlow = started.on;

/** Forget any glow (tests only: a glow lasts 2 s, so a new save never meets one). */
export function resetRivalGlow(): void {
  glow = null;
  started.clear();
}

/** How bright the glow is, 0..1, `left` ms before it ends: a breathing pulse that fades out over the last half second. Zero once over. */
export function rivalGlowLevel(left: number): number {
  if (!(left > 0)) return 0;
  const elapsed = Math.max(0, RIVAL_GLOW_MS - left);
  const breath = 0.65 + 0.35 * Math.sin((elapsed / RIVAL_GLOW_PULSE_MS) * 2 * Math.PI);
  return breath * Math.min(1, left / 500);
}

/**
 * C195, T141: whether the rival scene's 15 fps clock runs: while its result is up (`closedAt` set) or its glow is lit (`glowEnd` set). With neither the scene is still and the
 * clock is paused, so it costs nothing; a glow on a paused clock would never repaint its pulse.
 */
export const rivalClockRuns = (closedAt: number | null, glowEnd: number | null): boolean => closedAt !== null || glowEnd !== null;
