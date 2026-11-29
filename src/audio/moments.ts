// Card A6 (v5.25): the sounds of the moments the director follows by watching the store (the splash, a renovation, a free gift), as pure rules.
// No expo-audio and no store here, so Jest runs them (__tests__/moments.test.ts); the director reads the store and calls the mixer.

/** Two moment sounds, or a moment and a plain effect, never sound inside this window of each other with a third (card A6: 300 ms). */
export const MOMENT_WINDOW_MS = 300;

export type Moment = 'renovated' | 'free_gift_claimed';

export interface MomentVoice {
  /** An effect in the bank (`SFX`). */
  sfx: 'milestone' | 'sparkle';
  gain: number;
  jitter: number;
  /** A fixed pitch shift in semitones (AU91). */
  semis?: number;
}

/** How long the splash theme fades out under the city's bed once play starts, ms (AU90: longer than the 600 ms crossfade, so the card's short stay does not cut the phrase). */
export const SPLASH_TAIL_MS = 5000;

/**
 * What each moment plays, all from the existing bank (nothing new is rendered).
 * `renovated`: the biggest celebratory effects that stay resident, layered as a pair: the milestone chord (-19 LUFS, peak -6.6) a major third up (AU91: a purchase's own milestone plays it as recorded) with the sparkle on top.
 * `free_gift_claimed`: the lighter one, the sparkle alone. Two voices at most for any moment, so the pair is the only "stack" the window allows.
 */
export const MOMENT_SFX: Readonly<Record<Moment, readonly MomentVoice[]>> = {
  renovated: [
    { sfx: 'milestone', gain: 1, jitter: 0, semis: 4 },
    { sfx: 'sparkle', gain: 1, jitter: 0.5 },
  ],
  free_gift_claimed: [{ sfx: 'sparkle', gain: 1, jitter: 0.5 }],
};

/**
 * The window a moment keeps to itself. The director opens it when a moment sounds; the plain Collect and cash pop that the same tap also emits
 * (`renovateShop`, `claimShopGift`) are asked here first and dropped inside it, so a moment is never stacked with a third sound.
 */
export class MomentGate {
  private at = -Infinity;
  /** A moment sounds at `now` (ms). */
  open(now: number): void {
    this.at = now;
  }
  /** Whether a plain effect at `now` falls inside a moment's window (before or after it) and must stay silent. */
  covers(now: number): boolean {
    return Math.abs(now - this.at) < MOMENT_WINDOW_MS;
  }
}

/** The sum of a renovation record's levels (what `GameState.renovation` holds per shop). */
export function renoTotal(renovation: Readonly<Record<string, { level: number }>> | undefined): number {
  let n = 0;
  for (const id in renovation) n += renovation[id]?.level ?? 0;
  return n;
}

/**
 * Watches the renovation total: `step` returns true when exactly one level was added since the last look. The first look after the save
 * is in only takes the baseline, a franchise (the total falls) or a loaded save (it jumps) never counts as a renovation.
 */
export class RenoWatch {
  private last: number | null = null;
  step(loaded: boolean, total: number): boolean {
    if (!loaded) {
      this.last = null;
      return false;
    }
    const was = this.last;
    this.last = total;
    return was !== null && total === was + 1;
  }
}

/** What the splash theme should do on a store update: start once the title card is up (the save is in), end when play starts. */
export function splashStep(s: { loaded: boolean; titleDone: boolean }, started: boolean): 'start' | 'end' | null {
  if (s.titleDone) return started ? 'end' : null;
  return s.loaded && !started ? 'start' : null;
}
