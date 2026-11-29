// The shop's state by ear (card A3, v5.22): three quiet effects that say what the shop is doing without looking.
// Pure rules (no store, no clock of its own); the director feeds it the shop's report about once a second and plays what it returns.
//   oven_ding   a baked batch lands on the pass (card A6: any batch, not only while the pass is piling, which a shop that keeps up never is)
//   phone_ring  a delivery order goes out, or a line forms at the door (once per episode, not while it lasts): two rings, then silence
//   refused     a customer walks out (AU89: its own rarer cue, not the phone; the bank's soft refusal)
//   tip_bell    the shop is tipping: one small bell per 20 sales at most
// Card A6: no sound repeats more than once per 8 s (`EARS.minGapMs`), and the phone ring keeps its 30 s.
// AU88: a ding or a bell that keeps coming widens its own gap (8, 12, 18, 27 s), and every play varies a little in pitch and level.

export type ShopSound = 'oven_ding' | 'phone_ring' | 'tip_bell' | 'refused';

export const EARS = {
  /** The least time between two plays of one sound, ms (card A6). */
  minGapMs: 8000,
  /** Between two oven dings, ms. */
  dingGapMs: 8000,
  /** Between two phone rings, ms (the ring itself is 2 s long). */
  ringGapMs: 30_000,
  /** Sales while tipping that earn a bell. */
  salesPerBell: 20,
  /** Between two tip bells, ms. */
  bellGapMs: 8000,
  /** Between two walk-out cues, ms (AU89: rarer than the phone). */
  walkoutGapMs: 60_000,
  /** AU88: each consecutive ding or bell widens its gap by this factor, up to `maxWiden` steps (8 s, 12, 18, 27: at most about 130 an hour). */
  widen: 1.5,
  maxWiden: 3,
  /** How often the director looks at the shop, ms. */
  pollMs: 1000,
} as const;

/** AU88: the per-play variation of the ding and the bell: pitch in semitones either way, level in dB either way. */
export const EAR_VARIATION = { semitones: 0.4, db: 1.5 } as const;

/** The voice of one play of `sound`: `jitter` (semitones, for the mixer) and a `gain` within +-1.5 dB. `random` is a 0..1 source. The phone keeps its pitch. */
export function earVoice(sound: ShopSound, random: () => number): { gain: number; jitter: number } {
  if (sound === 'phone_ring') return { gain: 1, jitter: 0 };
  const db = (random() * 2 - 1) * EAR_VARIATION.db;
  const quiet = sound === 'refused' ? 0.6 : 1;
  return { gain: Math.pow(10, db / 20) * quiet, jitter: sound === 'refused' ? 0.5 : EAR_VARIATION.semitones };
}

/**
 * One sound's rate limit (AU88). A play is "consecutive" when it comes within twice the gap it waited for, i.e. the shop kept asking for it; each
 * consecutive play widens the next gap (by `EARS.widen`, `EARS.maxWiden` times), and a quiet spell sets it back to the base.
 */
class Spacing {
  private last = -Infinity;
  private streak = 0;
  constructor(private readonly base: number) {}
  private gap(): number {
    return this.base * Math.pow(EARS.widen, Math.min(this.streak, EARS.maxWiden));
  }
  ready(now: number): boolean {
    return now - this.last >= this.gap();
  }
  /** Call when the sound plays at `now`. */
  play(now: number): void {
    this.streak = now - this.last < this.gap() * 2 ? this.streak + 1 : 0;
    this.last = now;
  }
}

/** What the director reads from the shop's report and the shop itself. */
export interface EarsInput {
  /** The report is live for this shop (a head or a manager is in, a scene or a popup is not in the way). */
  live: boolean;
  /** The ovens' symptom (`piling`, `idle` or none) and the floor's (`line`, `walkout` or none). */
  ovens: string | null;
  floor: string | null;
  /** The service state is `tipping`. */
  tipping: boolean;
  /** Baked pies waiting on the pass (the shop's `line.baked`). */
  baked: number;
  /** The shop's whole-number sold count. */
  sold: number;
  /** The newest delivery order on the road (the highest id among the line's driver departures; 0 when none): a bigger number than last time is a new order. */
  order: number;
}

export class ShopEars {
  private ding = new Spacing(EARS.dingGapMs);
  private bell = new Spacing(EARS.bellGapMs);
  private lastRing = -Infinity;
  private lastWalkout = -Infinity;
  private floor: string | null = null;
  private order: number | null = null;
  private baked: number | null = null;
  private sold: number | null = null;
  private tipSales = 0;

  /**
   * Forget what was last seen (another shop, a scene, the popup, sound off): the next step only takes a baseline, so a jump in the counts
   * never reads as a batch or as sales. The rate limits keep their times, so a reset never buys a second ring.
   */
  reset(): void {
    this.baked = null;
    this.sold = null;
    this.order = null;
    this.tipSales = 0;
  }

  /** One look at the shop at `now` (ms): the sounds to play, in order. */
  step(now: number, i: EarsInput): ShopSound[] {
    if (!i.live) {
      this.reset();
      return [];
    }
    const out: ShopSound[] = [];
    const first = this.baked === null || this.sold === null || this.order === null;
    const batch = this.baked !== null && i.baked > this.baked;
    const sales = this.sold !== null ? Math.max(0, i.sold - this.sold) : 0;
    const ordered = this.order !== null && i.order > this.order;
    const was = this.floor;
    this.floor = i.floor;
    this.baked = i.baked;
    this.sold = i.sold;
    this.order = Math.max(i.order, this.order ?? 0);
    if (first) return out;

    if (batch && this.ding.ready(now)) {
      this.ding.play(now);
      out.push('oven_ding');
    }
    // a new order, or a line that has just formed (once per episode); a walk-out is its own, rarer cue
    if ((ordered || (i.floor === 'line' && was !== 'line')) && now - this.lastRing >= EARS.ringGapMs) {
      this.lastRing = now;
      out.push('phone_ring');
    }
    if (i.floor === 'walkout' && was !== 'walkout' && now - this.lastWalkout >= EARS.walkoutGapMs) {
      this.lastWalkout = now;
      out.push('refused');
    }
    if (i.tipping) {
      this.tipSales += sales;
      if (this.tipSales >= EARS.salesPerBell && this.bell.ready(now)) {
        this.bell.play(now);
        this.tipSales = 0;
        out.push('tip_bell');
      }
    } else {
      this.tipSales = 0;
    }
    return out;
  }
}
