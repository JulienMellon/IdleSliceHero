// R2: the one affordability rule (`canAfford`/`pay`) and the registry guard (`playTick`, `featureMults`, `offlineTick` and `migrate` refuse to
// run with no features registered, outside `withFeatures`).
import { FEATURES } from '../features/registry';
import { withFeatures } from '../features';
import * as G from '../purchases';
import * as GEconomy from '../economy';
import * as GMigrate from '../migrate';
import * as GOffline from '../offline';
import * as GState from '../state';

const T0 = 1_700_000_000_000;
const withCash = (cash: number): GState.GameState => ({ ...GState.newGame(T0), cash });

describe('canAfford and pay', () => {
  it('exact cash is enough, one cent less is not', () => {
    expect(G.canAfford({ cash: 100 }, 100)).toBe(true);
    expect(G.canAfford({ cash: 99.99 }, 100)).toBe(false);
    expect(G.canAfford({ cash: 0 }, 0)).toBe(true);
  });
  it('a missing or NaN cost is never affordable', () => {
    expect(G.canAfford({ cash: 1e300 }, null)).toBe(false);
    expect(G.canAfford({ cash: 1e300 }, undefined)).toBe(false);
    expect(G.canAfford({ cash: 1e300 }, NaN)).toBe(false);
    expect(G.canAfford({ cash: NaN }, 5)).toBe(false);
  });
  it('pay takes the price out of the cash, and nothing else', () => {
    const s = withCash(250);
    const r = G.pay(s, 250);
    expect(r.ok && r.state.cash).toBe(0);
    expect(r.ok && r.state.totalEarned).toBe(s.totalEarned);
    expect(r.ok && r.state.stats).toBe(s.stats);
  });
  it('pay refuses a short purse and a NaN cost, with the state untouched', () => {
    const s = withCash(99);
    expect(G.pay(s, 100)).toEqual({ ok: false, reason: 'Not enough cash' });
    expect(G.pay(s, NaN)).toEqual({ ok: false, reason: 'Not enough cash' });
    expect(s.cash).toBe(99);
  });
});

describe('the registry guard', () => {
  const MSG = 'features not registered: import engine/features';
  const bare = <T>(fn: () => T): T => {
    const saved = FEATURES.splice(0, FEATURES.length);
    try {
      return fn();
    } finally {
      FEATURES.push(...saved);
    }
  };
  it('playTick, featureMults, offlineTick and migrate throw with an empty registry', () => {
    const g = GState.newGame(T0);
    const raw = JSON.parse(JSON.stringify(g));
    bare(() => {
      expect(() => GOffline.playTick(g, 1, T0)).toThrow(MSG);
      expect(() => GEconomy.featureMults(g, 'downtown', T0)).toThrow(MSG);
      expect(() => GOffline.offlineTick(g, 60)).toThrow(MSG);
      expect(() => GMigrate.migrate(raw, T0)).toThrow(MSG);
    });
  });
  it('they run with the shipped registry, and inside withFeatures even when it is empty', () => {
    const g = GState.newGame(T0);
    expect(FEATURES.length).toBeGreaterThan(0);
    expect(() => GOffline.playTick(g, 1, T0)).not.toThrow();
    withFeatures([], () => {
      expect(() => GOffline.playTick(g, 1, T0)).not.toThrow();
      expect(GEconomy.featureMults(g, 'downtown', T0)).toEqual({ value: 1, demand: 1 });
    });
    expect(() => bare(() => GOffline.playTick(g, 1, T0))).toThrow(MSG);
  });
});
