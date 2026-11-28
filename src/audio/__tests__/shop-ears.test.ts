// Card A3: the shop's state by ear. The rate limits are the point: a piled-up oven must not tick like a metronome, a line must not ring the
// phone all night, and a long tip streak must not chime on every sale.
import { EARS, ShopEars, type EarsInput } from '../shop-ears';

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

  it('a long run of batches never exceeds one ding per 8 s', () => {
    const ears = started({ baked: 0 });
    let dings = 0;
    for (let s = 1; s <= 60; s++) dings += ears.step(s * 1000, at({ baked: s * 3 })).length;
    expect(dings).toBe(8);
    expect(dings).toBeLessThanOrEqual(60 / (EARS.dingGapMs / 1000) + 1);
  });

  it('is silent when the pass only shrinks or nothing lands', () => {
    const ears = started({ baked: 9 });
    expect(ears.step(5000, at({ baked: 9 }))).toEqual([]);
    expect(ears.step(15_000, at({ ovens: 'piling', baked: 2 }))).toEqual([]);
  });
});

describe('phone ring', () => {
  it('rings when a line forms, then not again for 30 s', () => {
    const ears = started();
    expect(ears.step(1000, at({ floor: 'line' }))).toEqual(['phone_ring']);
    for (let s = 2; s < 31; s++) expect(ears.step(s * 1000, at({ floor: 'line' }))).toEqual([]);
    expect(ears.step(31_000, at({ floor: 'line' }))).toEqual(['phone_ring']);
  });

  it('a line that comes and goes does not buy a second ring inside 30 s; a walk-out counts as a line', () => {
    const ears = started();
    expect(ears.step(1000, at({ floor: 'line' }))).toEqual(['phone_ring']);
    expect(ears.step(2000, at({ floor: null }))).toEqual([]);
    expect(ears.step(3000, at({ floor: 'line' }))).toEqual([]);
    expect(ears.step(40_000, at({ floor: 'walkout' }))).toEqual(['phone_ring']);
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
    let bells = 0;
    for (let s = 11; s < 71; s++) bells += ears.step(s * 1000, at({ tipping: true, sold: 160 + (s - 10) * 2 })).length;
    expect(bells).toBe(6); // 120 sales over the minute: one per 20 sales, and never closer than 8 s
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
