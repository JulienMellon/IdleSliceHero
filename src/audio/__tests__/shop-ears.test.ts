// Card A3: the shop's state by ear. The rate limits are the point: a piled-up oven must not tick like a metronome, a line must not ring the
// phone all night, and a long tip streak must not chime on every sale.
import { EAR_VARIATION, EARS, ShopEars, earVoice, type EarsInput } from '../shop-ears';

const base: EarsInput = { live: true, ovens: null, floor: null, tipping: false, baked: 0, sold: 0, order: 0 };
const at = (i: Partial<EarsInput>): EarsInput => ({ ...base, ...i });
/** A started listener: the first look only takes a baseline. */
function started(first: Partial<EarsInput> = {}) {
  const ears = new ShopEars();
  expect(ears.step(0, at(first))).toEqual([]);
  return ears;
}

describe('oven ding', () => {
  it('dings once for each new baked batch, at most every 8 s, whether or not the pass is piling', () => {
    const ears = started({ baked: 5 });
    expect(ears.step(1000, at({ baked: 5 }))).toEqual([]); // nothing new on the pass
    expect(ears.step(2000, at({ baked: 10 }))).toEqual(['oven_ding']);
    expect(ears.step(3000, at({ baked: 15 }))).toEqual([]); // 1 s later: too soon
    expect(ears.step(9900, at({ baked: 20 }))).toEqual([]); // 7.9 s
    expect(ears.step(10_000, at({ baked: 25 }))).toEqual(['oven_ding']); // 8 s
  });

  it('a long run of batches widens the gap (8, 12, 18, 27 s) instead of ticking every 8 s (AU88)', () => {
    const ears = started({ baked: 0 });
    const at_: number[] = [];
    for (let s = 1; s <= 120; s++) if (ears.step(s * 1000, at({ baked: s * 3 })).length) at_.push(s);
    expect(at_).toEqual([1, 9, 21, 39, 66, 93, 120]);
  });

  it('an hour of constant batches stays well under the old 450 dings (AU88)', () => {
    const ears = started({ baked: 0 });
    let dings = 0;
    for (let s = 1; s <= 3600; s++) dings += ears.step(s * 1000, at({ baked: s * 3 })).length;
    expect(dings).toBeLessThanOrEqual(135);
  });

  it('a quiet spell sets the gap back to 8 s', () => {
    const ears = started({ baked: 0 });
    for (let s = 1; s <= 40; s++) ears.step(s * 1000, at({ baked: s * 3 })); // dings at 1, 9, 21, 39: the gap is now 27 s
    expect(ears.step(100_000, at({ baked: 500 }))).toEqual(['oven_ding']);
    expect(ears.step(108_000, at({ baked: 510 }))).toEqual(['oven_ding']); // quiet spell: back to the base gap
  });

  it('is silent when the pass only shrinks or nothing lands', () => {
    const ears = started({ baked: 9 });
    expect(ears.step(5000, at({ baked: 9 }))).toEqual([]);
    expect(ears.step(15_000, at({ ovens: 'piling', baked: 2 }))).toEqual([]);
  });
});

describe('phone ring', () => {
  it('rings once when a line forms, not for as long as it lasts (AU89)', () => {
    const ears = started();
    expect(ears.step(1000, at({ floor: 'line' }))).toEqual(['phone_ring']);
    for (let s = 2; s < 200; s++) expect(ears.step(s * 1000, at({ floor: 'line' }))).toEqual([]);
  });

  it('a line that comes and goes does not buy a second ring inside 30 s; a new line after that rings again', () => {
    const ears = started();
    expect(ears.step(1000, at({ floor: 'line' }))).toEqual(['phone_ring']);
    expect(ears.step(2000, at({ floor: null }))).toEqual([]);
    expect(ears.step(3000, at({ floor: 'line' }))).toEqual([]);
    expect(ears.step(40_000, at({ floor: null }))).toEqual([]);
    expect(ears.step(41_000, at({ floor: 'line' }))).toEqual(['phone_ring']);
  });

  it('a walk-out is its own, rarer cue (the soft refusal), never the phone, at most once a minute (AU89)', () => {
    const ears = started();
    expect(ears.step(1000, at({ floor: 'walkout' }))).toEqual(['refused']);
    expect(ears.step(2000, at({ floor: 'walkout' }))).toEqual([]); // the same episode
    expect(ears.step(3000, at({ floor: null }))).toEqual([]);
    expect(ears.step(30_000, at({ floor: 'walkout' }))).toEqual([]); // under a minute
    expect(ears.step(31_000, at({ floor: null }))).toEqual([]);
    expect(ears.step(62_000, at({ floor: 'walkout' }))).toEqual(['refused']);
  });

  it('rings when a delivery order goes out (a newer driver departure), at most every 30 s', () => {
    const ears = started({ order: 3 });
    expect(ears.step(1000, at({ order: 3 }))).toEqual([]); // the same order still on the road
    expect(ears.step(2000, at({ order: 4 }))).toEqual(['phone_ring']);
    expect(ears.step(3000, at({ order: 5 }))).toEqual([]);
    expect(ears.step(31_000, at({ order: 0 }))).toEqual([]); // the road is empty: not an order
    expect(ears.step(32_000, at({ order: 6 }))).toEqual(['phone_ring']);
  });

  it('is silent without a line', () => {
    const ears = started();
    for (let s = 1; s < 100; s++) expect(ears.step(s * 1000, at({ floor: null, ovens: 'idle' }))).toEqual([]);
  });
});

describe('tip bell', () => {
  it('chimes once per 20 sales while tipping, and not twice inside 8 s', () => {
    const ears = started({ tipping: true, sold: 100 });
    expect(ears.step(1000, at({ tipping: true, sold: 110 }))).toEqual([]);
    expect(ears.step(2000, at({ tipping: true, sold: 120 }))).toEqual(['tip_bell']);
    expect(ears.step(3000, at({ tipping: true, sold: 160 }))).toEqual([]); // 40 more sales, but the bell rang 1 s ago
    expect(ears.step(9900, at({ tipping: true, sold: 160 }))).toEqual([]);
    expect(ears.step(10_000, at({ tipping: true, sold: 160 }))).toEqual(['tip_bell']); // the waiting sales ring as soon as the gap is up
    const rang: number[] = [];
    for (let s = 11; s < 71; s++) if (ears.step(s * 1000, at({ tipping: true, sold: 160 + (s - 10) * 2 })).length) rang.push(s);
    expect(rang).toEqual([22, 40, 67]); // AU88: the gap widens after consecutive bells (8, 12, 18, 27 s)
  });

  it('counts only sales made while tipping', () => {
    const ears = started({ tipping: false, sold: 0 });
    expect(ears.step(1000, at({ tipping: false, sold: 50 }))).toEqual([]);
    expect(ears.step(2000, at({ tipping: true, sold: 60 }))).toEqual([]);
    expect(ears.step(3000, at({ tipping: false, sold: 75 }))).toEqual([]);
    expect(ears.step(4000, at({ tipping: true, sold: 85 }))).toEqual([]); // the 10 before the break are gone
    expect(ears.step(5000, at({ tipping: true, sold: 105 }))).toEqual(['tip_bell']);
  });
});

describe('reset and live', () => {
  it('after a reset the next look is a baseline: a jump in the counts is not a batch or a sale', () => {
    const ears = started({ ovens: 'piling', tipping: true, baked: 5, sold: 10, order: 2 });
    ears.reset();
    expect(ears.step(10_000, at({ ovens: 'piling', tipping: true, baked: 50, sold: 500, order: 9 }))).toEqual([]);
  });

  it('a reset does not clear the rate limits', () => {
    const ears = started();
    expect(ears.step(1000, at({ floor: 'line' }))).toEqual(['phone_ring']);
    ears.reset();
    expect(ears.step(2000, at({ floor: 'line' }))).toEqual([]); // baseline
    expect(ears.step(3000, at({ floor: 'line' }))).toEqual([]); // 2 s after the ring
  });

  it('a shop that is not live says nothing and forgets the counts', () => {
    const ears = started({ ovens: 'piling', baked: 5 });
    expect(ears.step(6000, at({ live: false, ovens: 'piling', floor: 'line', tipping: true, baked: 9, sold: 99 }))).toEqual([]);
    expect(ears.step(7000, at({ ovens: 'piling', floor: 'line', baked: 20, sold: 99 }))).toEqual([]); // baseline again
  });
});

describe('variation (AU88)', () => {
  it('the ding and the bell vary within +-0.4 semitone and +-1.5 dB; the phone keeps its pitch and level', () => {
    for (const sound of ['oven_ding', 'tip_bell'] as const) {
      const lo = earVoice(sound, () => 0);
      const hi = earVoice(sound, () => 1);
      const mid = earVoice(sound, () => 0.5);
      expect(lo.jitter).toBe(EAR_VARIATION.semitones);
      expect(EAR_VARIATION.semitones).toBe(0.4);
      expect(20 * Math.log10(lo.gain)).toBeCloseTo(-1.5, 5);
      expect(20 * Math.log10(hi.gain)).toBeCloseTo(1.5, 5);
      expect(mid.gain).toBeCloseTo(1, 5);
    }
    expect(earVoice('phone_ring', () => 0)).toEqual({ gain: 1, jitter: 0 });
  });

  it('two plays with different draws differ in gain', () => {
    expect(earVoice('oven_ding', () => 0.1).gain).not.toBe(earVoice('oven_ding', () => 0.9).gain);
  });
});
