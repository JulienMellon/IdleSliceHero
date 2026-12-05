/// <reference types="jest" />
import * as G from '../economy';
import * as GHints from '../hints';
import * as GMigrate from '../migrate';
import * as GOffline from '../offline';
import * as GPurchases from '../purchases';
import * as GState from '../state';
import * as GStory from '../story';
import { DECOR_BOOST, DECOR_TIER_COST, TUNING } from '../../content/tuning';
import { duration, money } from '../format';
import { piesInFlight } from '../pipeline';

import { HOME_FIT, HEAD_COST_DOWNTOWN } from '../../content/cities/home/fit';
import { NEIGHBORHOODS } from '../../content/cities/home/data';
const fresh = () => GState.newGame(1_000_000);
const managed = (s: GState.GameState, id: GState.GameState['active'] = 'downtown') => ({
  ...s,
  shops: { ...s.shops, [id]: { ...s.shops[id], built: true, managed: true, heads: GState.allHeads() } },
});

describe('formulas', () => {
  test('cost grows 15% per level', () => {
    expect(G.upgradeCost(100, 1, 1.15)).toBe(115);
    expect(G.upgradeCost(100, 10, 1.15)).toBe(Math.ceil(100 * 1.15 ** 10));
  });
  test('milestones double output at 25 (v5.25: the only one)', () => {
    expect([24, 25, 50, 100].map(G.milestoneMultiplier)).toEqual([1, 2, 2, 2]);
  });
  test('a pizzeria sells at the rate of its slowest stage', () => {
    const shop = GState.newShop(true);
    const expected = Math.min(G.prepRate(shop), G.ovenRate(shop, HOME_FIT), G.counterRate(shop), G.demandRate(shop, 0, HOME_FIT));
    expect(G.shopRate(shop, 0, HOME_FIT)).toBeCloseTo(expected);
    expect(G.bottleneck(shop, 0, HOME_FIT)).toBe('customers'); // one bike driver + one table at the start
  });
  test('walk-ins pay full price by default, so a pie is worth the same either way', () => {
    expect(TUNING.walkInShare).toBe(1);
    const shop = { ...GState.newShop(true), drivers: 1, tables: 1 };
    expect(G.valuePerPizza('downtown', shop, 0)).toBeCloseTo(G.def('downtown').orderValue * G.decorMult(shop, 'downtown') * G.gmMult(shop), 9);
  });
  describe('walk-ins are seated first (v5.10)', () => {
    // a fast kitchen with 20 seats and 3 drivers: the kitchen outruns the tables, so drivers get the rest
    const busy = { ...GState.newShop(true), prep: 60, ovens: 60, counter: 60, footprint: 4, grade: 4, drivers: 3, tables: 5 };
    test('walk-ins take pies up to the seating rate and the drivers deliver the rest', () => {
      const sold = G.shopRate(busy, 0, HOME_FIT);
      expect(sold).toBeGreaterThan(G.walkInRate(busy)); // the kitchen is the faster side
      expect(G.walkInFraction(busy, 0, HOME_FIT)).toBeCloseTo(G.walkInRate(busy) / sold, 9);
      expect(G.walkInFraction(busy, 0, HOME_FIT)).toBeLessThan(1);
      // the drivers only get what the seats can't take
      expect(sold - G.walkInRate(busy)).toBeLessThanOrEqual(G.deliveryRate(busy, 0, HOME_FIT) + 1e-9);
    });
    test('when the kitchen is slower than the seating, every pie is a walk-in', () => {
      const slow = { ...GState.newShop(true), tables: 60, drivers: 3 };
      expect(G.shopRate(slow, 0, HOME_FIT)).toBeLessThan(G.walkInRate(slow));
      expect(G.walkInFraction(slow, 0, HOME_FIT)).toBe(1);
    });
    test('revenue splits walk-ins first: price × (walk-ins + delivered)', () => {
      const sold = G.shopRate(busy, 0, HOME_FIT);
      const walk = Math.min(sold, G.walkInRate(busy));
      const price = G.def('downtown').orderValue * G.decorMult(busy, 'downtown') * G.gmMult(busy);
      expect(G.shopRevenue('downtown', busy, 0)).toBeCloseTo(price * sold, 9); // both at full price
      expect(G.valuePerPizza('downtown', busy, 0) * sold).toBeCloseTo(G.shopRevenue('downtown', busy, 0), 9);
      expect(walk).toBeCloseTo(G.walkInRate(busy), 9);
    });
    test('lineRates: the line pays exactly shopRevenue (price × shop rate)', () => {
      for (const sh of [busy, { ...GState.newShop(true), tables: 60, drivers: 3 }]) {
        const r = G.lineRates('suburbs', sh, 0);
        expect(r.price * r.shop).toBeCloseTo(G.shopRevenue('suburbs', sh, 0), 9);
        expect(r.walkInFraction).toBe(G.walkInFraction(sh, 0, HOME_FIT));
      }
    });
    test('Suburbs perk: walk-in pies pay x1.15, delivered pies stay at full price', () => {
      const plain = { ...busy, perk: false };
      const perked = { ...busy, perk: true };
      const sold = G.shopRate(busy, 0, HOME_FIT);
      const walk = G.walkInRate(busy);
      const price = G.def('suburbs').orderValue * G.decorMult(busy, 'suburbs') * G.gmMult(busy);
      expect(G.shopRevenue('suburbs', plain, 0)).toBeCloseTo(price * sold, 9);
      expect(G.shopRevenue('suburbs', perked, 0)).toBeCloseTo(price * (sold - walk + walk * 1.15), 9);
      // all walk-ins (slow kitchen): exactly x1.15
      const slow = { ...GState.newShop(true), tables: 60, drivers: 3 };
      expect(G.shopRevenue('suburbs', { ...slow, perk: true }, 0) / G.shopRevenue('suburbs', { ...slow, perk: false }, 0)).toBeCloseTo(1.15, 9);
    });
    test('over a long run the line banks what shopRevenue promises, walk-ins first', () => {
      let s = GState.newGame(0);
      s = { ...s, shops: { ...s.shops, downtown: { ...busy, built: true, managed: true, heads: GState.allHeads(), line: s.shops.downtown.line } } };
      for (let i = 0; i < 100; i++) s = GOffline.lineTick(s, 0.2);
      const c0 = s.cash;
      const w0 = s.stats.walkins;
      const d0 = s.stats.deliveries;
      for (let i = 0; i < 3000; i++) s = GOffline.lineTick(s, 0.2);
      expect((s.cash - c0) / 600 / G.shopEarnings(s, 'downtown')).toBeGreaterThan(0.99);
      expect((s.cash - c0) / 600 / G.shopEarnings(s, 'downtown')).toBeLessThan(1.01);
      const walks = s.stats.walkins - w0;
      const drives = s.stats.deliveries - d0;
      expect(walks / (walks + drives)).toBeGreaterThan(G.walkInFraction(busy, 0, HOME_FIT) - 0.03);
      expect(walks / (walks + drives)).toBeLessThan(G.walkInFraction(busy, 0, HOME_FIT) + 0.03);
    });
  });
  describe('queues and the patio (v5.11)', () => {
    const base = GState.newShop(true);
    test('a kitchen that keeps up with the seats leaves no diner waiting', () => {
      // one bike driver + one table: the seats (0.3/s) are all served, the one driver is busy
      expect(G.queueSizes(base, 0, HOME_FIT)).toEqual({ diners: 0, drivers: 0 });
      const fastKitchen = { ...GState.newShop(true), prep: 60, ovens: 60, counter: 60, footprint: 4, grade: 4, drivers: 3, tables: 5 };
      expect(G.queueSizes(fastKitchen, 0, HOME_FIT).diners).toBe(0);
    });
    test('diners queue in quarters of the unmet seating rate, ceiling, 0..4', () => {
      const slow = { ...base, tables: 60, drivers: 3 }; // 36 seats/s against a 0.7/s kitchen
      expect(G.queueSizes(slow, 0, HOME_FIT).diners).toBe(4);
      // seats 0.75/s (level 4) against a 0.7/s kitchen: a sliver unmet still shows one diner
      const sliver = { ...base, tables: 4, drivers: 0 };
      const seats = G.walkInRate(sliver);
      const sold = G.shopRate(sliver, 0, HOME_FIT);
      expect(sold).toBeLessThan(seats);
      expect(G.queueSizes(sliver, 0, HOME_FIT).diners).toBe(1);
      expect(G.queueSizes(sliver, 0, HOME_FIT).diners).toBe(Math.ceil((4 * (seats - sold)) / seats));
      // every count is within 0..4 across a sweep of kitchens and seatings
      for (const prep of [1, 5, 30, 80])
        for (const tables of [1, 4, 10, 40, 90])
          for (const drivers of [0, 1, 4, 20]) {
            const q = G.queueSizes({ ...base, prep, ovens: prep, counter: prep, tables, drivers }, 0, HOME_FIT);
            expect(q.diners).toBeGreaterThanOrEqual(0);
            expect(q.diners).toBeLessThanOrEqual(4);
          }
    });
    test('drivers wait when the walk-ins and the kitchen leave their capacity idle; the count is not capped', () => {
      // a kitchen as fast as its seats leaves the whole fleet idle only when nothing is left to deliver
      const idleFleet = { ...base, prep: 1, ovens: 1, counter: 1, tables: 60, drivers: 3 }; // kitchen 0.7/s, all walk-ins
      expect(G.queueSizes(idleFleet, 0, HOME_FIT).drivers).toBe(3);
      const many = { ...idleFleet, drivers: 12 };
      expect(G.queueSizes(many, 0, HOME_FIT).drivers).toBe(12); // > 3: the scene adds a "×N waiting" tag
      expect(G.queueSizes({ ...base, drivers: 0 }, 0, HOME_FIT).drivers).toBe(0);
    });
    test('both counts come from the same split: idle drivers = drivers × (1 − delivered / fleet)', () => {
      for (const drivers of [1, 2, 5, 9])
        for (const tables of [1, 7, 19, 40]) {
          const shop = { ...base, prep: 30, ovens: 30, counter: 30, footprint: 3, drivers, tables };
          const sold = G.shopRate(shop, 1, HOME_FIT);
          const walk = Math.min(sold, G.walkInRate(shop));
          const expected = Math.max(0, Math.round(drivers * (1 - (sold - walk) / G.deliveryRate(shop, 1, HOME_FIT))));
          expect(G.queueSizes(shop, 1, HOME_FIT).drivers).toBe(expected);
          expect(G.queueSizes(shop, 1, HOME_FIT).diners).toBe(Math.max(0, Math.min(4, Math.ceil((4 * (G.walkInRate(shop) - walk)) / G.walkInRate(shop)))));
        }
    });
    test("patio tables: levels past the footprint's indoor cap, 0..2, and never a change to the seating rate", () => {
      const at = (footprint: number, tables: number) => ({ ...base, footprint, tables });
      // footprint 0 holds 2 indoors: level 13 is the third table, level 19 the fourth
      expect([1, 7, 12, 13, 18, 19, 25].map((t) => G.patioTables(at(0, t), HOME_FIT))).toEqual([0, 0, 0, 1, 1, 2, 2]);
      expect(G.patioTables(at(4, 25), HOME_FIT)).toBe(0); // 5 shown, 6 indoors fit
      expect(G.patioTables(at(4, 37), HOME_FIT)).toBe(1);
      expect(G.patioTables(at(4, 125), HOME_FIT)).toBe(2);
      for (let fp = 0; fp < 5; fp++)
        for (const t of [1, 6, 7, 30, 60, 125])
          expect(G.patioTables(at(fp, t), HOME_FIT)).toBe(Math.max(0, Math.min(2, 1 + Math.floor((t - 1) / 6) - [2, 3, 4, 5, 6][fp])));
      expect(G.walkInRate(at(0, 19))).toBe(G.walkInRate({ ...base, tables: 19 }));
    });
  });
  test('seating never lowers income, even when the kitchen is the limit', () => {
    for (const prep of [1, 10, 40, 104]) {
      for (const drivers of [1, 5, 30]) {
        for (const tables of [1, 20, 70]) {
          let s = managed(fresh());
          s = { ...s, shops: { ...s.shops, downtown: { ...s.shops.downtown, prep, ovens: 100, counter: 100, drivers, tables, footprint: 4, grade: 4 } } };
          expect(GHints.upgradeGain(s, 'downtown', 'tables') ?? 0).toBeGreaterThanOrEqual(-1e-9);
        }
      }
    }
  });
  test('expanding speeds up prep and the counter', () => {
    const shop = GState.newShop(true);
    const big = { ...shop, footprint: 2 };
    expect(G.prepRate(big) / G.prepRate(shop)).toBeCloseTo(TUNING.footprintBoost ** 2);
    expect(G.counterRate(big) / G.counterRate(shop)).toBeCloseTo(TUNING.footprintBoost ** 2);
    expect(G.ovenRate(big, HOME_FIT)).toBeCloseTo(G.ovenRate(shop, HOME_FIT));
  });
  test('oven grades multiply bake speed', () => {
    const shop = GState.newShop(true);
    expect(G.ovenRate({ ...shop, grade: 2 }, HOME_FIT) / G.ovenRate(shop, HOME_FIT)).toBeCloseTo(4);
  });
});

describe('managers, heads and tapping', () => {
  const tapAll = (s: GState.GameState) => {
    for (let k = 0; k < 3; k++) {
      const st = GPurchases.nextStation(s.shops.downtown);
      if (!st) break;
      const r = GPurchases.tapStation(s, 'downtown', st);
      if (r.ok) s = r.state;
    }
    return s;
  };
  test('a pizzeria with nobody to run it only makes what you tap for, and pays when pies leave', () => {
    let s = fresh();
    s = GOffline.lineTick(s, 30);
    expect(s.cash).toBe(0);
    s = GPurchases.tapShop(s, 'downtown'); // prep
    expect(s.shops.downtown.line.prep?.n).toBe(G.tapBatch(s.shops.downtown));
    s = GOffline.lineTick(s, 60);
    expect(s.cash).toBe(0); // prepped, but nobody baked or served it
    s = GPurchases.tapShop(s, 'downtown'); // oven
    s = GOffline.lineTick(s, 60);
    expect(s.cash).toBe(0);
    s = GPurchases.tapShop(s, 'downtown'); // counter
    s = GOffline.lineTick(s, 60);
    expect(s.shops.downtown.sold).toBe(1); // v5.25: one pizza per tap
    expect(s.cash).toBeGreaterThan(0);
  });
  test('a station refuses a tap it cannot start, with a reason', () => {
    const r = GPurchases.tapStation(fresh(), 'downtown', 'oven');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/prep/i);
  });
  test('a GM pizzeria earns its rate (with the boost), at any tick size', () => {
    for (const dt of [0.05, 0.2, 1]) {
      let s = managed({ ...fresh() });
      s = { ...s, shops: { ...s.shops, downtown: { ...s.shops.downtown, prep: 60, ovens: 60, counter: 60, drivers: 60, footprint: 2 } } };
      const eps = G.earningsPerSecond(s);
      for (let i = 0; i < Math.round(10 / dt); i++) s = GOffline.lineTick(s, dt); // fill the line
      const c0 = s.cash;
      // cash comes in stacks every carrier lap (~5 s), so measure over two minutes
      for (let i = 0; i < Math.round(120 / dt); i++) s = GOffline.lineTick(s, dt);
      expect((s.cash - c0) / 120 / eps).toBeGreaterThan(0.96);
      expect((s.cash - c0) / 120 / eps).toBeLessThan(1.04);
    }
  });
  test('the GM doubles a pizzeria’s income', () => {
    const shop = { ...GState.newShop(true), prep: 10, ovens: 10, counter: 10, drivers: 10 };
    expect(G.shopRevenue('suburbs', { ...shop, managed: true }, 0) / G.shopRevenue('suburbs', shop, 0)).toBeCloseTo(2);
  });
  test('a rush tap on a GM pizzeria speeds the line up but pays nothing by itself', () => {
    let s = managed(fresh());
    s = GOffline.lineTick(s, 0.5);
    const r = GPurchases.tapShop(s, 'downtown');
    expect(r.cash).toBe(s.cash);
    expect(r.shops.downtown.line.prep!.left).toBeLessThan(s.shops.downtown.line.prep!.left);
  });
  test('T75: a GM tick with no sale keeps the stats identity; a tick that sells replaces it', () => {
    const s = managed(fresh());
    const quiet = GOffline.lineTick(s, 0.05);
    expect(quiet.shops.downtown.line).not.toBe(s.shops.downtown.line); // the line did advance
    expect(quiet.stats).toBe(s.stats);
    let t = s;
    for (let i = 0; i < 300; i++) t = GOffline.lineTick(t, 0.2);
    expect(t.stats).not.toBe(s.stats);
    expect(t.stats.baked).toBeGreaterThan(0);
  });
  test('heads: each one automates its station; the GM needs all three', () => {
    let s = { ...fresh(), cash: 1e9 };
    s = { ...s, shops: { ...s.shops, suburbs: { ...GState.newShop(true) } } };
    expect(G.upgradeLock(s, 'suburbs', 'manager')).toMatch(/heads/);
    expect(G.headCost('suburbs', 'prep')).toBe(Math.ceil(NEIGHBORHOODS[1].headsCost * 0.2));
    expect(G.headCost('downtown', 'counter')).toBe(HEAD_COST_DOWNTOWN.counter);
    for (const u of ['headPrep', 'headOven', 'headCounter'] as const) {
      const r = GPurchases.buyUpgrade(s, 'suburbs', u);
      expect(r.ok).toBe(true);
      if (r.ok) s = r.state;
    }
    expect(G.automationOf(s.shops.suburbs)).toEqual({ prep: true, oven: true, counter: true });
    expect(G.upgradeLock(s, 'suburbs', 'manager')).toBeNull();
    // all three heads run the shop in the foreground without any taps
    for (let i = 0; i < 300; i++) s = GOffline.lineTick(s, 0.2);
    expect(s.shops.suburbs.sold).toBeGreaterThan(0);
  });
  test('one head only: its station runs, the others wait for taps', () => {
    let s = fresh();
    s = { ...s, shops: { ...s.shops, downtown: { ...s.shops.downtown, heads: { prep: true, oven: false, counter: false } } } };
    for (let i = 0; i < 100; i++) s = GOffline.lineTick(s, 0.2);
    expect(s.shops.downtown.line.prepped).toBeGreaterThan(0);
    expect(s.shops.downtown.line.oven).toBeNull();
    expect(s.cash).toBe(0);
  });
  test('Nonna’s recipe scene makes her Downtown’s GM and brings every head', () => {
    const s = GStory.applyReward(fresh(), 'auto-bake');
    expect(s.shops.downtown.managed).toBe(true);
    expect(s.shops.downtown.heads).toEqual({ prep: true, oven: true, counter: true });
  });
  test('one pizza per tap, and the batch grows by 1 pie every 10 prep levels (v5.25)', () => {
    const at = (prep: number) => G.tapBatch({ ...GState.newShop(true), prep });
    expect([1, 9, 10, 19, 20, 100].map(at)).toEqual([1, 1, 2, 2, 3, 11]);
    expect(G.nextBatchLevel({ ...GState.newShop(true), prep: 7 })).toBe(10);
  });
  test('the first head is affordable within about 4 minutes of tapping alone (v5.16: the heads come at about 3, 5 and 7 minutes)', () => {
    let s = fresh();
    let t = 0;
    while (s.cash < Math.min(...Object.values(HEAD_COST_DOWNTOWN)) && t < 400) {
      s = tapAll(s);
      s = GOffline.lineTick(s, 0.5);
      t += 0.5;
    }
    expect(t).toBeLessThanOrEqual(300); // pure tapping, no upgrade bought: about 4 min (the sim, which also buys upgrades, hires it at ~2.7 min)
  });
});

describe('building and upgrading', () => {
  test('pizzerias are built in order and become the active shop', () => {
    // Suburbs opens once Nonna has taken over Downtown (the frugal-path lock)
    const s = { ...fresh(), cash: 1e12, seenScenes: ['downtown-4'] };
    expect(GPurchases.buildShop(s, 'waterfront').ok).toBe(false);
    const r = GPurchases.buildShop(s, 'suburbs');
    expect(r.ok && r.state.shops.suburbs.built).toBe(true);
    expect(r.ok && r.state.active).toBe('suburbs');
  });
  test('footprint caps station levels and tables until you expand', () => {
    let s = { ...fresh(), cash: 1e12 };
    s = { ...s, shops: { ...s.shops, downtown: { ...s.shops.downtown, ovens: 25, tables: 25 } } };
    expect(G.upgradeLock(s, 'downtown', 'ovens')).toMatch(/Expand/);
    expect(G.upgradeLock(s, 'downtown', 'tables')).toMatch(/Expand/);
    const r = GPurchases.buyUpgrade(s, 'downtown', 'expand');
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(G.upgradeLock(r.state, 'downtown', 'ovens')).toBeNull();
      expect(GPurchases.buyUpgrade(r.state, 'downtown', 'ovens').ok).toBe(true);
    }
  });
  test('later pizzerias cost more to upgrade and pay more', () => {
    for (let i = 1; i < NEIGHBORHOODS.length; i++) {
      expect(NEIGHBORHOODS[i].costMult).toBeGreaterThan(NEIGHBORHOODS[i - 1].costMult);
      expect(NEIGHBORHOODS[i].orderValue).toBeGreaterThan(NEIGHBORHOODS[i - 1].orderValue);
    }
  });
  test('Downtown’s manager comes from the story, not the shop', () => {
    expect(G.upgradeLock(fresh(), 'downtown', 'manager')).toMatch(/Nonna/);
  });
  test('drones need Priya’s story', () => {
    const s = { ...fresh(), cash: 1e12, vehicle: 3 };
    expect(GPurchases.buyVehicle(s).ok).toBe(false);
    expect(GPurchases.buyVehicle({ ...s, dronesUnlocked: true }).ok).toBe(true);
  });
  test('advice: tied stages are upgraded together so the bundle always gains', () => {
    let s = managed({ ...fresh(), cash: 0 });
    // prep 0.9*3.5 = 3.15 and ovens 0.7*4.5 = 3.15: an exact tie
    s = { ...s, shops: { ...s.shops, downtown: { ...s.shops.downtown, prep: 6, ovens: 8, counter: 20, drivers: 30 } } };
    expect(GHints.upgradeGain(s, 'downtown', 'prep')!).toBeCloseTo(0);
    const b = GHints.bottleneckBundle(s, 'downtown')!;
    expect(b.steps.sort()).toEqual(['ovens', 'prep']);
    expect(b.gain).toBeGreaterThan(0);
  });
  test('advice: a capped bottleneck bundles an expansion', () => {
    let s = managed(fresh());
    s = { ...s, shops: { ...s.shops, downtown: { ...s.shops.downtown, prep: 25, ovens: 25, counter: 25, drivers: 100, grade: 4 } } };
    const b = GHints.bottleneckBundle(s, 'downtown')!;
    expect(b.steps).toContain('expand');
    expect(b.gain).toBeGreaterThan(0);
  });
  test('advice: an upgrade on the bottleneck gains, others gain nothing', () => {
    const s = managed(fresh());
    expect(GHints.upgradeGain(s, 'downtown', 'drivers')!).toBeGreaterThan(0);
    expect(GHints.upgradeGain(s, 'downtown', 'ovens')!).toBeCloseTo(0);
  });
});

describe('decor', () => {
  test('each decor tier raises prices by DECOR_BOOST and is bought in order', () => {
    let s = managed({ ...fresh(), cash: 1e9 });
    const base = G.shopEarnings(s, 'downtown');
    for (let i = 0; i < 3; i++) {
      const r = GPurchases.buyDecor(s, 'downtown', 'plants');
      expect(r.ok).toBe(true);
      if (r.ok) s = r.state;
    }
    expect(GPurchases.buyDecor(s, 'downtown', 'plants').ok).toBe(false);
    expect(s.shops.downtown.decor.plants).toBe(3);
    expect(G.shopEarnings(s, 'downtown') / base).toBeCloseTo(1 + 3 * DECOR_BOOST);
  });
  test('decor costs scale with the neighborhood', () => {
    const s = fresh();
    expect(GPurchases.decorCost(s, 'downtown', 'walls')).toBe(DECOR_TIER_COST[0]);
    expect(GPurchases.decorCost(s, 'suburbs', 'walls')).toBe(DECOR_TIER_COST[0] * NEIGHBORHOODS[1].costMult);
  });
  test('saves without decor load with bare decor', () => {
    const m = GMigrate.migrate({ shops: { downtown: { built: true, prep: 3 } } }, 5);
    expect(m.shops.downtown.decor).toEqual(GState.newDecor());
  });
});

describe('offline and saves', () => {
  test('managed shops earn offline, capped at TUNING.offlineCapSeconds; unmanaged only finish their queue', () => {
    let s = managed(fresh());
    s = GPurchases.buildShop({ ...s, cash: 1e9 }, 'suburbs').ok
      ? (GPurchases.buildShop({ ...s, cash: 1e9 }, 'suburbs') as { state: GState.GameState }).state
      : s;
    s = { ...s, cash: 0 };
    const eps = G.earningsPerSecond(s);
    const r = GOffline.applyOffline(s, s.lastSavedAt + 10 * 3600_000);
    expect(r.seconds).toBe(TUNING.offlineCapSeconds);
    expect(r.earned).toBeCloseTo(eps * TUNING.offlineCapSeconds, 0);
    expect(r.state.shops.suburbs.sold).toBe(0);
    expect(r.byShop.map((b) => b.id)).toEqual(['downtown']);
    expect(r.byShop[0].managed).toBe(true);
    expect(r.byShop[0].earned).toBeCloseTo(r.earned, 0);
  });
  test('C97: a GM shop boosts only the rest, not the cash already carried by departures', () => {
    const base = managed(fresh());
    const line = {
      ...base.shops.downtown.line,
      boxed: 0,
      departures: [
        { id: 1, kind: 'driver' as const, n: 2, cash: 500, left: 5 },
        { id: 2, kind: 'walkin' as const, n: 1, cash: 100, left: 3 },
      ],
      nextId: 3,
    };
    const s = { ...base, cash: 0, shops: { ...base.shops, downtown: { ...base.shops.downtown, line } } };
    const shop = s.shops.downtown;
    const seconds = 1000;
    const mult = 3;
    const now = s.lastSavedAt + seconds * 1000;
    const boosted = { ...s, rewards: { ...s.rewards, boosts: [{ mult, until: now + 1e6, source: 'x' }] } };
    const inFlight = piesInFlight(shop.line);
    const rest = Math.floor(G.shopRate(shop, s.vehicle, HOME_FIT) * seconds) + inFlight - 3;
    const value = G.valuePerPizza('downtown', shop, s.vehicle);
    const plain = GOffline.applyOffline(s, now).state.cash;
    expect(plain).toBeCloseTo(600 + rest * value, 3);
    expect(GOffline.applyOffline(boosted, now).state.cash).toBeCloseTo(600 + rest * value * mult, 3);
  });
  test('clock going backwards earns nothing', () => {
    const s = managed(fresh());
    expect(GOffline.applyOffline(s, s.lastSavedAt - 5000).earned).toBe(0);
  });
  test('v1 saves (no economy marker) are replaced by a new game (v5.25: ECONOMY 4 is a full reset)', () => {
    const v1 = {
      cash: 500,
      ovenLevel: 18,
      drivers: 9,
      vehicle: 1,
      autoBake: true,
      unlocked: ['downtown', 'suburbs', 'atlantis'],
      delivered: { suburbs: 620 },
      seenScenes: ['a', 'b'],
    };
    const m = GMigrate.migrate(v1, 5);
    expect(m).toEqual(GState.newGame(5));
    expect(m.cash).toBe(0);
    expect(m.shops.downtown.ovens).toBe(1);
    expect(m.shops.downtown.managed).toBe(false);
    expect(m.shops.suburbs.built).toBe(false);
    // the same save stamped with the current economy still migrates the old way, so the v1 → v2 steps stay covered
    const kept = GMigrate.migrate({ ...v1, economy: GState.ECONOMY }, 5);
    expect(kept.cash).toBe(500);
    expect(kept.shops.downtown.ovens).toBe(18);
    expect(kept.shops.downtown.drivers).toBe(9);
    expect(kept.shops.downtown.managed).toBe(true);
    expect(kept.shops.suburbs.built).toBe(true);
    expect(kept.shops.suburbs.sold).toBe(620);
    expect(kept.shops.waterfront.built).toBe(false);
    expect(kept.scrapbookViewed).toBe(2);
  });
  test('v2 saves round-trip and reject junk', () => {
    const s = managed({ ...fresh(), cash: 42 });
    expect(GMigrate.migrate(JSON.parse(JSON.stringify(s)), 5)).toEqual({ ...s });
    expect(GMigrate.migrate(null, 5).cash).toBe(0);
    expect(GMigrate.migrate({ cash: 'lots' }, 5).cash).toBe(0);
  });
});

describe('format', () => {
  test('money', () => {
    expect(money(0)).toBe('$0');
    expect(money(7.5)).toBe('$7'); // v5.25: whole numbers, rounded down
    expect(money(1234)).toBe('$1.23K');
    expect(money(60_000)).toBe('$60K');
    expect(money(3_900)).toBe('$3.9K');
    expect(money(NaN)).toBe('$0');
  });
  test('duration', () => {
    expect(duration(4 * 3600 + 120)).toBe('4h 2m');
  });
});
