/**
 * @jest-environment <rootDir>/src/engine/__tests__/tz-env.js
 */
// Friday Night Rush and Big Game Day (v5.15): on and off at the boundaries, who they apply to, never offline, and how they
// combine with boosts (docs/REWARDS.md: boosts add).
import { EVENTS } from '../../content/endgame';
import type { NeighborhoodId } from '../../content/types';
import { getFeature } from '../features';
import { activeEvent, events, eventView, withoutEvent } from '../features/events';
import * as G from '../state';
import * as GEconomy from '../economy';
import * as GHints from '../hints';
import * as GMigrate from '../migrate';
import * as GOffline from '../offline';
import { sameSlices } from './chapter-helpers';
import * as R from '../rewards';

import { NEIGHBORHOODS } from '../../content/cities/home/data';
const IDS = NEIGHBORHOODS.map((n) => n.id);
const at = (y: number, m: number, d: number, h = 0, mi = 0, s = 0) => new Date(y, m - 1, d, h, mi, s).getTime();
// 2026-11-13 is a Friday, 11-14 a Saturday, 11-15 a Sunday
const FRI = (h: number, mi = 0, s = 0) => at(2026, 11, 13, h, mi, s);
const SUN = (h: number, mi = 0, s = 0) => at(2026, 11, 15, h, mi, s);
const withShop = (g: G.GameState, id: NeighborhoodId, patch: Partial<G.Shop>): G.GameState => ({
  ...g,
  shops: { ...g.shops, [id]: { ...g.shops[id], ...patch } },
});

/** Every shop built, kitchens far ahead of demand so the demand side decides, and a full set of heads. */
function city(now: number): G.GameState {
  let g = G.newGame(now);
  for (const id of IDS)
    g = withShop(g, id, { built: true, managed: true, heads: G.allHeads(), prep: 40, ovens: 40, counter: 40, footprint: 3, tables: 5, drivers: 2 });
  return { ...g, lastSavedAt: now };
}
// the same city at the same moment with no event: every other layer (the service tip, Industrial's shift, Uptown's stars) reads the same in both
const base = (now: number) => withoutEvent(GOffline.playTick(city(now), 1, now));
const running = (now: number) => GOffline.playTick(city(now), 1, now);
/** What the event alone does to a shop's value (the managed shops' recipe cards are in both). */
const eventMult = (g: G.GameState, id: NeighborhoodId, now: number) =>
  GEconomy.featureMults(g, id, now).value / GEconomy.featureMults(base(now), id, now).value;

describe('the schedule', () => {
  it('Friday Night Rush: on at 17:00:00, off at 21:00:00, never the other days', () => {
    expect(activeEvent(FRI(16, 59, 59))).toBeNull();
    expect(activeEvent(FRI(17))?.id).toBe('friday-rush');
    expect(activeEvent(FRI(20, 59, 59))?.id).toBe('friday-rush');
    expect(activeEvent(FRI(21))).toBeNull();
    expect(activeEvent(at(2026, 11, 12, 18))).toBeNull(); // Thursday
    expect(activeEvent(at(2026, 11, 14, 18))).toBeNull(); // Saturday
  });

  it('Big Game Day: on at 13:00:00, off at 16:00:00, Sunday only', () => {
    expect(activeEvent(SUN(12, 59, 59))).toBeNull();
    expect(activeEvent(SUN(13))?.id).toBe('game-day');
    expect(activeEvent(SUN(15, 59, 59))?.id).toBe('game-day');
    expect(activeEvent(SUN(16))).toBeNull();
    expect(activeEvent(at(2026, 11, 16, 14))).toBeNull(); // Monday
    expect(activeEvent(FRI(14))).toBeNull(); // Friday afternoon is not game day
  });

  it('is local time, so a time-zone change moves it', () => {
    const old = process.env.TZ;
    try {
      process.env.TZ = 'America/New_York';
      const instant = FRI(18);
      expect(activeEvent(instant)?.id).toBe('friday-rush');
      process.env.TZ = 'Pacific/Auckland';
      expect(activeEvent(instant)).toBeNull();
    } finally {
      if (old === undefined) delete process.env.TZ;
      else process.env.TZ = old;
    }
  });

  it('eventView: the running event with its time left, or the next one inside 60 minutes with a countdown', () => {
    expect(eventView(FRI(18))).toMatchObject({ active: true, seconds: 3 * 3600, def: { id: 'friday-rush' } });
    expect(eventView(FRI(16, 0, 0))).toMatchObject({ active: false, seconds: 3600, def: { id: 'friday-rush' } }); // exactly 60 min
    expect(eventView(FRI(16, 30))).toMatchObject({ active: false, seconds: 1800 });
    expect(eventView(FRI(15, 59, 59))).toBeNull(); // 60 min and a second
    expect(eventView(FRI(21))).toBeNull();
    expect(eventView(SUN(12, 15))).toMatchObject({ active: false, seconds: 45 * 60, def: { id: 'game-day' } });
    expect(eventView(at(2026, 11, 14, 12))).toBeNull();
    expect(eventView(SUN(15, 59, 59))).toMatchObject({ active: true, seconds: 1 });
  });
});

describe('S22: a rush waits for its opener', () => {
  const young = (now: number): G.GameState => ({ ...G.newGame(now), lastSavedAt: now });
  it('Friday needs Waterfront, the playoffs need the Suburbs', () => {
    const g = young(FRI(18));
    expect(activeEvent(FRI(18), g)).toBeNull();
    expect(eventView(FRI(16, 30), g)).toBeNull();
    expect(activeEvent(FRI(18), withShop(g, 'suburbs', { built: true }))).toBeNull();
    expect(activeEvent(FRI(18), withShop(g, 'waterfront', { built: true }))?.id).toBe('friday-rush');
    expect(activeEvent(SUN(14), g)).toBeNull();
    expect(activeEvent(SUN(14), withShop(g, 'suburbs', { built: true }))?.id).toBe('game-day');
    expect(EVENTS.find((e) => e.id === 'game-day')!.name).toBe('Mudhens Playoff Rush');
  });
  it('no event is stamped or paid before then', () => {
    const g = GOffline.playTick(young(FRI(18)), 1, FRI(18));
    expect(getFeature(g, events).id).toBeNull();
    expect(GEconomy.featureMults(g, 'downtown', FRI(18)).value).toBe(GEconomy.featureMults(withoutEvent(g), 'downtown', FRI(18)).value);
  });
});

describe('while the app is open', () => {
  it("Friday Night Rush multiplies every shop's value by 1.5", () => {
    const g = running(FRI(18));
    for (const id of IDS) expect(eventMult(g, id, FRI(18))).toBeCloseTo(1.5, 12);
    expect(GEconomy.shopEarnings(g, 'uptown', FRI(18)) / GEconomy.shopEarnings(base(FRI(18)), 'uptown', FRI(18))).toBeCloseTo(1.5, 9);
  });

  it('Big Game Day doubles Suburbs and Downtown only', () => {
    const g = running(SUN(14));
    for (const id of IDS) expect(eventMult(g, id, SUN(14))).toBeCloseTo(id === 'suburbs' || id === 'downtown' ? 2 : 1, 12);
  });

  it('it is off again at the boundary on the next tick', () => {
    let g = running(FRI(20, 59, 58));
    expect(eventMult(g, 'uptown', FRI(20, 59, 58))).toBeCloseTo(1.5, 12);
    g = GOffline.playTick(g, 1, FRI(21));
    expect(getFeature(g, events).id).toBeNull();
    expect(eventMult(g, 'uptown', FRI(21))).toBe(1);
  });

  it('a running line pays the event price', () => {
    const paid = (start: number) => {
      let g = city(start);
      for (let i = 0; i < 120; i++) g = GOffline.playTick(g, 1, start + i * 1000);
      return g.totalEarned;
    };
    const ratio = paid(FRI(18)) / paid(at(2026, 11, 12, 18));
    expect(ratio).toBeGreaterThan(1.4);
    expect(ratio).toBeLessThan(1.6);
  });

  it('adds with boosts instead of multiplying: 2x boost + 1.5x event = 2.5x', () => {
    const now = FRI(18);
    const boosted = (g: G.GameState): G.GameState => ({
      ...g,
      rewards: { ...g.rewards, boosts: [{ mult: 2, until: now + 3_600_000, source: 't' }], lastSeen: now },
    });
    const withEvent = boosted(running(now));
    const plain = boosted(base(now));
    const perSecond = (g: G.GameState) => GEconomy.shopEarnings(g, 'uptown', now) * G.boostMult(g, now);
    expect(perSecond(withEvent) / perSecond(plain)).toBeCloseTo((1 + 1 + 0.5) / 2, 9); // (1 + (2-1) + (1.5-1)) / (1 + (2-1))
    const want = GEconomy.shopEarnings(base(now), 'uptown', now) * 2.5;
    expect(Math.abs(perSecond(withEvent) - want) / want).toBeLessThan(1e-12); // v5.25: the numbers are far past 2^53, so a relative bound
  });

  it('the line pays the added price too, through the pipeline', () => {
    const earn = (start: number) => {
      let g = city(start);
      g = { ...g, rewards: { ...g.rewards, boosts: [{ mult: 2, until: start + 9e6, source: 't' }], lastSeen: start } };
      const c = g.totalEarned;
      for (let i = 0; i < 90; i++) g = GOffline.playTick(g, 1, start + i * 1000);
      return g.totalEarned - c;
    };
    const ratio = earn(FRI(18)) / earn(at(2026, 11, 12, 18));
    expect(ratio).toBeGreaterThan(1.2);
    expect(ratio).toBeLessThan(1.3); // 2.5 / 2, not 1.5
  });
});

describe('T86 cash rewards are not inflated by an event (C111)', () => {
  const now = FRI(18);
  it('rewardIncome during an event equals the off-event value, with and without a 2x boost', () => {
    const boosted = (g: G.GameState): G.GameState => ({
      ...g,
      rewards: { ...g.rewards, boosts: [{ mult: 2, until: now + 3_600_000, source: 't' }], lastSeen: now },
    });
    const on = running(now);
    expect(GEconomy.earningsPerSecond(on)).toBeCloseTo(GEconomy.earningsPerSecond(base(now)) * 1.5, 6); // the readout at the stamp does show the event
    expect(R.rewardIncome(on)).toBeCloseTo(R.rewardIncome(base(now)), 6);
    expect(R.rewardIncome(boosted(on))).toBeCloseTo(R.rewardIncome(boosted(base(now))), 6);
    expect(R.minutesToCash(boosted(on), 30)).toBeCloseTo(R.minutesToCash(base(now), 30), 3);
  });

  it('a daily-task claim pays the same in and out of an event', () => {
    const claim = (g: G.GameState) => {
      const s = {
        ...g,
        seenScenes: ['downtown-4'],
        rewards: { ...g.rewards, lastSeen: 0, daily: [{ kind: 'upgrades' as const, target: 1, base: 0, claimed: false }], day: R.dayKey(now) },
        stats: { ...g.stats, upgrades: 5 },
      };
      const r = R.claimDaily(s, 0, now);
      if (!r.ok) throw new Error(r.reason);
      return r.state.cash - s.cash;
    };
    expect(claim(running(now))).toBeCloseTo(claim(base(now)), 3);
  });
});

describe('freshness is 0 <= now - stamp <= 5 s (C111)', () => {
  it('a readout dated before the stamp gets no event', () => {
    const g = running(FRI(18));
    expect(eventMult(g, 'uptown', FRI(18) - 1)).toBe(1);
    expect(eventMult(g, 'uptown', FRI(18))).toBeCloseTo(1.5, 12);
    expect(eventMult(g, 'uptown', FRI(18, 0, 5))).toBeCloseTo(1.5, 12);
    expect(eventMult(g, 'uptown', FRI(18, 0, 5) + 1)).toBe(1);
  });
});

describe('never offline', () => {
  const away = (g: G.GameState, from: number, to: number) => GOffline.applyOffline({ ...g, lastSavedAt: from }, to);

  it('earnings while the app was closed match a day with no event', () => {
    const from = FRI(17, 30);
    const open = running(from); // the app was open and the event running when it closed
    const calm = GOffline.playTick(city(at(2026, 11, 12, 17, 30)), 1, at(2026, 11, 12, 17, 30));
    const inEvent = away(open, from, FRI(19, 30));
    const noEvent = away(calm, at(2026, 11, 12, 17, 30), at(2026, 11, 12, 19, 30));
    expect(inEvent.earned).toBeCloseTo(noEvent.earned, 4);
    expect(inEvent.earned).toBeGreaterThan(0);
  });

  it('a cold start inside the window gets no event until the first foreground tick', () => {
    const saved = JSON.parse(JSON.stringify(running(FRI(18))));
    const loaded = GMigrate.migrate(saved, FRI(18, 10));
    expect(getFeature(loaded, events)).toEqual({ id: null, at: 0 });
    expect(eventMult(loaded, 'uptown', FRI(18, 10))).toBe(1);
    const back = GOffline.playTick(loaded, 1, FRI(18, 10));
    expect(eventMult(back, 'uptown', FRI(18, 10))).toBeCloseTo(1.5, 12);
  });

  it('an in-memory return after the app was away is not boosted either', () => {
    const open = running(FRI(18));
    expect(eventMult(open, 'uptown', FRI(18, 0, 4))).toBeCloseTo(1.5, 12);
    expect(eventMult(open, 'uptown', FRI(18, 0, 30))).toBe(1); // the foreground tick is stale
  });
});

describe('a readout with no clock (C116, T90)', () => {
  it('shows the event steadily: the same before and after a save, which moves lastSavedAt past the stamp', () => {
    const now = FRI(18);
    const g = running(now);
    const saved = { ...g, lastSavedAt: now + 40_000 };
    const quiet = GEconomy.shopEarnings(base(now), 'uptown', now);
    expect(GEconomy.shopEarnings(g, 'uptown') / quiet).toBeCloseTo(1.5, 9);
    expect(GEconomy.shopEarnings(saved, 'uptown')).toBeCloseTo(GEconomy.shopEarnings(g, 'uptown'), 9);
  });

  it('is the save-time price when no event runs', () => {
    const now = at(2026, 11, 12, 18);
    const g = running(now);
    expect(GEconomy.shopEarnings(g, 'uptown')).toBe(GEconomy.shopEarnings(g, 'uptown', g.lastSavedAt));
  });

  it('keys the shop on the boost too, so a cache of "+$X/s" refreshes when a boost starts during an event', () => {
    const now = FRI(18);
    const g = running(now);
    const boosted: G.GameState = { ...g, rewards: { ...g.rewards, boosts: [{ mult: 2, until: now + 3_600_000, source: 't' }], lastSeen: now } };
    expect(GHints.shopLevelKey(boosted, 'uptown')).not.toBe(GHints.shopLevelKey(g, 'uptown'));
  });
});

describe('the state', () => {
  it('stays still between stamps and while no event runs', () => {
    const a = running(FRI(18));
    expect(sameSlices(GOffline.playTick(a, 1, FRI(18) + 500).x, a.x)).toBe(true);
    expect(GOffline.playTick(a, 1, FRI(18) + 2500).x).not.toBe(a.x);
    const calm = GOffline.playTick(city(at(2026, 11, 12, 18)), 1, at(2026, 11, 12, 18));
    // (the other layers keep their own foreground stamps: it is the events' slice that stays put while none runs)
    expect(getFeature(GOffline.playTick(calm, 1, at(2026, 11, 12, 18) + 5000), events)).toBe(getFeature(calm, events));
  });

  it('is never saved as running', () => {
    expect(events.migrate({ id: 'friday-rush', at: FRI(18) }, 0)).toEqual({ id: null, at: 0 });
  });

  it('the schedule is data: two events', () => {
    expect(EVENTS.map((e) => e.id)).toEqual(['friday-rush', 'game-day']);
  });
});
