import { HOME_SCENES } from '../../content/scenes/home';
import { TUNING } from '../../content/tuning';
import { goalAmount, money, pizzasLeft, rate } from '../format';
import * as G from '../state';
import * as GEconomy from '../economy';
import * as GHints from '../hints';
import * as GMigrate from '../migrate';
import * as GOffline from '../offline';
import * as GPurchases from '../purchases';
import * as GStory from '../story';
import { withTasksDone } from './chapter-helpers';

import { NONNA_TAKEOVER } from '../../content/cities/home/fit';
const rich = (s: G.GameState): G.GameState => ({ ...s, cash: 1e15 });

describe('formatting (playtest bug 6)', () => {
  it('rates never print "20000.0/s"', () => {
    expect(rate(20000)).not.toMatch(/\.0\//);
    expect(rate(20000)).toBe('$20K/s');
    expect(rate(3.14)).toBe('$3/s');
    expect(rate(9.94)).toBe('$9/s');
    expect(rate(10)).toBe('$10/s');
    expect(rate(1_500_000)).toBe('$1.5M/s');
    expect(rate(NaN)).toBe('<$1/min');
  });
  it('goal bar prints both amounts the same way', () => {
    expect(goalAmount(1500, 1500)).toBe(`${money(1500)} / ${money(1500)}`);
    expect(goalAmount(1500, 1500)).toBe('$1.5K / $1.5K');
  });
});

describe('drivers cap (playtest bug 6)', () => {
  it('drivers stop at the same cap as the other stations', () => {
    let s = rich(G.newGame(0));
    const cap = GEconomy.levelCap(s.shops.downtown);
    s = { ...s, shops: { ...s.shops, downtown: { ...s.shops.downtown, drivers: cap } } };
    expect(GEconomy.upgradeLock(s, 'downtown', 'drivers')).not.toBeNull();
    expect(GPurchases.buyUpgrade(s, 'downtown', 'drivers').ok).toBe(false);
  });
  it('with room to expand, the lock says to expand; at the last footprint it says max', () => {
    const s0 = G.newGame(0);
    const at = (fp: number) => ({ ...s0, shops: { ...s0.shops, downtown: { ...s0.shops.downtown, footprint: fp, drivers: 25 * (fp + 1) } } });
    expect(GEconomy.upgradeLock(at(0), 'downtown', 'drivers')).toMatch(/Expand/);
    expect(GEconomy.upgradeLock(at(4), 'downtown', 'drivers')).toBe('Max drivers');
  });
  it('a save already past the cap quotes its own level, never a lower cap', () => {
    const s0 = G.newGame(0);
    const s = { ...s0, shops: { ...s0.shops, downtown: { ...s0.shops.downtown, footprint: 0, drivers: 30 } } };
    expect(GEconomy.upgradeLock(s, 'downtown', 'drivers')).toBe('Expand to hire past\u00A030');
  });
  it('the bundle advisor never buys drivers past the cap', () => {
    const s0 = G.newGame(0);
    const s = { ...s0, shops: { ...s0.shops, downtown: { ...s0.shops.downtown, managed: true, prep: 25, ovens: 25, counter: 25, drivers: 25 } } };
    const b = GHints.bottleneckBundle(s, 'downtown');
    expect(b === null || b.steps.includes('expand')).toBe(true);
  });
  it('a save over the cap keeps its level', () => {
    let s = G.newGame(0);
    s = { ...s, shops: { ...s.shops, downtown: { ...s.shops.downtown, drivers: 500 } } };
    expect(GMigrate.migrate(JSON.parse(JSON.stringify(s)), 0).shops.downtown.drivers).toBe(500);
  });
});

describe('offline cap note (playtest bug 8)', () => {
  it('reports when time away exceeded the cap', () => {
    const s = { ...G.newGame(0), lastSavedAt: 0 };
    const r = GOffline.applyOffline(s, 9 * 3600 * 1000);
    expect(r.capped).toBe(true);
    expect(r.awaySeconds).toBe(9 * 3600);
    expect(GOffline.applyOffline(s, 3600 * 1000).capped).toBe(false);
    const cap = TUNING.offlineCapSeconds * 1000;
    expect(GOffline.applyOffline(s, cap).capped).toBe(false); // exactly at the cap is not "over" it
    expect(GOffline.applyOffline(s, cap + 1000).capped).toBe(false); // G92: a few seconds over the cap is not "capped" either
    expect(GOffline.applyOffline(s, cap + 60_000).capped).toBe(true); // a minute or more over is
  });
});

describe('frugal path (playtest UX)', () => {
  it('Suburbs stays locked until Nonna takes over Downtown, with a countdown', () => {
    const s = rich(G.newGame(0));
    expect(GPurchases.buildLock(s, 'suburbs')).toBe(`Nonna takes over in ${pizzasLeft(NONNA_TAKEOVER.pizzas)} more pizzas`);
    expect(GPurchases.buildShop(s, 'suburbs').ok).toBe(false);
    const seen = { ...s, seenScenes: ['downtown-4'] };
    expect(GPurchases.buildLock(seen, 'suburbs')).toBeNull();
    expect(GEconomy.founderPizzasLeft({ ...s, shops: { ...s.shops, downtown: { ...s.shops.downtown, sold: NONNA_TAKEOVER.pizzas - 30 } } })).toBe(30);
  });
  it("the tuning constant matches downtown-4's trigger", () => {
    expect(HOME_SCENES.find((x) => x.id === NONNA_TAKEOVER.sceneId)?.trigger).toMatchObject({
      kind: 'deliveries',
      neighborhood: 'downtown',
      count: NONNA_TAKEOVER.pizzas,
    });
  });
  it('a save already past the trigger counts as done (no soft-lock)', () => {
    const s = rich(G.newGame(0));
    const past = withTasksDone({ ...s, shops: { ...s.shops, downtown: { ...s.shops.downtown, sold: NONNA_TAKEOVER.pizzas + 3000 } } });
    expect(GEconomy.founderPizzasLeft(past)).toBe(0);
    expect(GStory.pendingScenes(past, HOME_SCENES).map((x) => x.id)).toContain('downtown-4');
    expect(GEconomy.founderPizzasLeft({ ...past, seenScenes: ['downtown-4'] })).toBe(0);
  });
});

describe('lock copy and thresholds (T40, T41)', () => {
  it('station locks keep "Lv" and its number together', () => {
    const s0 = G.newGame(0);
    for (const what of ['prep', 'ovens', 'counter', 'tables'] as const) {
      const s = { ...s0, shops: { ...s0.shops, downtown: { ...s0.shops.downtown, [what]: 25 } } };
      expect(GEconomy.upgradeLock(s, 'downtown', what)).toBe('Expand to go past Lv 25');
    }
  });
  it('the offline popup threshold is its own setting, pinned at 60 s', () => {
    expect(TUNING.offlinePopupSeconds).toBe(60);
  });
});
