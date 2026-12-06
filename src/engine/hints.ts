import { type DecorKind } from '../content/tuning';
import { cityOf, hoodIds } from '../content/cities';
import type { NeighborhoodId } from '../content/types';
import { FEATURES } from './features/registry';
import { type Upgrade, counterRate, demandRate, isHeadUpgrade, ovenRate, prepRate, shopEarnings, upgradeCostOf, upgradeLock } from './economy';
import { buildShop, buyDecor, buyUpgrade, buyVehicle } from './purchases';
import { type GameState, allHeads, withShop } from './state';

/** Cash for "what would this purchase add?" checks: above any price in the game (MAX_SAFE_INTEGER was not: Uptown prices pass 9e15). */
const WHAT_IF_CASH = 1e300;

// ---------- Advice ----------

/** Cash/sec this pizzeria gains from an upgrade (counting it as running), or null if unavailable. */
export function upgradeGain(s: GameState, id: NeighborhoodId, what: Upgrade): number | null {
  if (upgradeLock(s, id, what)) return null;
  const r = buyUpgrade({ ...s, cash: WHAT_IF_CASH }, id, what);
  if (!r.ok) return null;
  // a head adds no steady-state rate (the shop is counted as running); it's worth the shop's earnings in time saved
  if (isHeadUpgrade(what)) return shopEarnings(s, id);
  return shopEarnings(r.state, id) - shopEarnings(s, id);
}

/** Cash/sec the whole city gains from the next fleet tier. */
export function vehicleGain(s: GameState): number | null {
  const r = buyVehicle({ ...s, cash: WHAT_IF_CASH });
  if (!r.ok) return null;
  return hoodIds(cityOf(s)).reduce((t, id) => t + (s.shops[id].built ? shopEarnings(r.state, id) - shopEarnings(s, id) : 0), 0);
}

/** A starting pizzeria's earnings once it runs itself (heads + a GM, so with the GM boost). */
export function buildGain(s: GameState, id: NeighborhoodId): number {
  const r = buildShop({ ...s, cash: WHAT_IF_CASH }, id);
  return r.ok ? shopEarnings(withShop(r.state, id, { managed: true, heads: allHeads() }), id) : 0;
}

export interface Bundle {
  /** Upgrades to buy, in order (may repeat, may include an expansion). */
  steps: Upgrade[];
  cost: number;
  gain: number;
}

/**
 * The cheapest set of upgrades that actually raises a pizzeria's output. When stages are tied
 * (e.g. prep and ovens both at 3.1/sec), upgrading one alone gains nothing, so this upgrades every
 * stage at the minimum, expanding the footprint first if a station is capped.
 */
export function bottleneckBundle(s: GameState, id: NeighborhoodId, maxSteps = 8): Bundle | null {
  if (!s.shops[id].built) return null;
  let st: GameState = { ...s, cash: WHAT_IF_CASH };
  const fit = cityOf(s).fit;
  const start = shopEarnings(s, id);
  const steps: Upgrade[] = [];
  let cost = 0;
  for (let i = 0; i < maxSteps; i++) {
    const shop = st.shops[id];
    const rates: [Upgrade, number][] = [
      ['prep', prepRate(shop)],
      ['ovens', ovenRate(shop, fit)],
      ['counter', counterRate(shop)],
      ['drivers', demandRate(shop, st.vehicle, fit)],
    ];
    const min = Math.min(...rates.map((r) => r[1]));
    const tied = rates.filter((r) => r[1] <= min * (1 + 1e-9)).map((r) => r[0]);
    let progressed = false;
    for (let what of tied) {
      // Ovens are cheapest to speed up via a grade when one is available and the level is capped.
      if (what === 'ovens' && upgradeLock(st, id, 'ovens') && !upgradeLock(st, id, 'grade')) what = 'grade';
      if (upgradeLock(st, id, what)) {
        if (upgradeLock(st, id, 'expand')) return null; // fully maxed
        const ex = buyUpgrade(st, id, 'expand');
        if (!ex.ok) return null;
        cost += upgradeCostOf(st, id, 'expand')!;
        steps.push('expand');
        st = ex.state;
      }
      const c = upgradeCostOf(st, id, what);
      const r = buyUpgrade(st, id, what);
      if (!r.ok || c === null) return null;
      cost += c;
      steps.push(what);
      st = r.state;
      progressed = true;
    }
    if (!progressed) return null;
    const gain = shopEarnings(st, id) - start;
    if (gain > start * 1e-9 + 1e-12) return { steps, cost, gain };
  }
  return null;
}

/** One key for what a shop's levels, fleet and decor decide, and nothing a feature adds: a price ladder keys on it (M65). */
export function shopBuildKey(s: GameState, id: NeighborhoodId): string {
  const sh = s.shops[id];
  return `${id}|${sh.built}|${sh.managed}|${sh.heads.prep}${sh.heads.oven}${sh.heads.counter}|${sh.prep}|${sh.ovens}|${sh.counter}|${sh.drivers}|${sh.tables}|${sh.grade}|${sh.footprint}|${sh.perk}|${s.vehicle}|${Object.values(sh.decor).join(',')}`;
}

/** One key for everything a shop's upgrade levels decide (not cash, sales or the line): shared caches key on it (A18). */
export function shopLevelKey(s: GameState, id: NeighborhoodId): string {
  // the features' part (an event running, an attack on this shop, recipe cards owned) moves every "+$X/s" without a purchase (C112)
  const fx = FEATURES.map((f) => f.shopKey?.(s, id) ?? '').join(',');
  return `${shopBuildKey(s, id)}|${fx}`;
}

/** Cash/sec this pizzeria gains from the next decor tier (counting it as running). */
export function decorGain(s: GameState, id: NeighborhoodId, kind: DecorKind): number | null {
  const r = buyDecor({ ...s, cash: WHAT_IF_CASH }, id, kind);
  return r.ok ? shopEarnings(r.state, id) - shopEarnings(s, id) : null;
}
