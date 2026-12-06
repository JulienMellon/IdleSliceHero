import {
  BATCH_GROWTH,
  DECOR_BOOST,
  DECOR_KINDS,
  GM_BOOST,
  HEAD_KINDS,
  HEAD_SHARE,
  STATIONS,
  TUNING,
  type HeadKind,
  type NeighborhoodDef,
} from '../content/tuning';
import { cityHolding, cityOf, findHood, hoodIds, type CityDef, type CityFit } from '../content/cities';
import type { NeighborhoodId } from '../content/types';
import { pizzasLeft } from './format';
import { FEATURES, registryScope } from './features/registry';
import { type Automation, type Line, type LineRates } from './pipeline';
import { type GameState, type Shop, firstHood } from './state';

/** Scene ids are `<neighbourhood>-<beat>` (pinned by a test); a neighbourhood's finale is beat 4. */
export const sceneId = (id: NeighborhoodId, beat: 1 | 2 | 3 | 4) => `${id}-${beat}`;
export const finaleId = (id: NeighborhoodId) => sceneId(id, 4);

// ---------- Formulas ----------

export function upgradeCost(baseCost: number, timesBought: number, growth: number): number {
  return Math.ceil(baseCost * Math.pow(growth, timesBought));
}

/** A station's price for its next level: its base cost × the shop's cost multiplier, growing by the station's own `growth` per level bought (STATIONS; else TUNING.costGrowth). */
export const stationCost = (id: NeighborhoodId, key: keyof typeof STATIONS, timesBought: number, city: CityDef = cityOfHood(id)): number =>
  upgradeCost(STATIONS[key].cost * def(id, city).costMult, timesBought, STATIONS[key].growth ?? TUNING.costGrowth);

export function milestoneMultiplier(level: number): number {
  return TUNING.milestones.reduce((m, at) => (level >= at ? m * 2 : m), 1);
}

/** The city whose neighbourhood `id` is (A35): a Boston id never reads the home city's tables. Throws for an id no pack has (`findHood` is the lookup that returns undefined). */
export const cityOfHood = (id: NeighborhoodId): CityDef => {
  const city = cityHolding(id);
  if (!city) throw new Error(`Unknown neighbourhood "${id}": no city has it`);
  return city;
};

/** A neighbourhood's tables: in `city` when one is passed (`def(id, cityOf(g))`), else in the city that has the id. Total over the ids a city has; throws for one it has not. */
export const def = (id: NeighborhoodId, city: CityDef = cityOfHood(id)): NeighborhoodDef => {
  const found = findHood(id, city);
  if (!found) throw new Error(`Unknown neighbourhood "${id}" in ${city.id}`);
  return found;
};

/** Prep, ovens and counter can't level past this until the footprint grows. */
export const levelCap = (shop: Shop) => TUNING.levelsPerFootprint * (shop.footprint + 1);

/** What the registered features multiply in one shop right now (features/types.ts `shopValueMult`, `shopDemandMult`). */
export interface FeatureMults {
  /** × the value per pizza. */
  value: number;
  /** × the demand rate (drivers and walk-ins). */
  demand: number;
  /** × each station's own rate (features/types.ts `stationMult`: a jammed oven, a slower recipe). Absent when no feature touches a station. */
  stations?: StationMults;
}
/** A multiplier per kitchen station (1 = untouched). */
export interface StationMults {
  prep: number;
  oven: number;
  counter: number;
}
const NO_FX: FeatureMults = Object.freeze({ value: 1, demand: 1 });

/**
 * R2: the registry guard. The game's tick, its multipliers and its offline pay all run the features, so an empty registry (a script or a test that never
 * imported `engine/features`) would quietly play a different game. In dev and test it throws; the production bundle keeps the old quiet fallback.
 * Inside `withFeatures` (even with an empty list) it passes: the test asked for that registry.
 */
export function assertFeatures(): void {
  if (!FEATURES.length && !registryScope.depth && process.env.NODE_ENV !== 'production') throw new Error('features not registered: import engine/features');
}

/**
 * The product of every feature's multipliers for one shop (1 and 1 with no features). `now` is wall ms and is required (C111): a
 * hook such as the events' decides by it whether the app has been open. The readouts that have no clock (`shopEarnings(s, id)`)
 * pass `readoutNow`: the event's stamp while one runs (so they show it steadily), else the save time; a screen that wants a later
 * clock in its number passes the store's `tickAt`.
 */
export function featureMults(s: GameState, id: NeighborhoodId, now: number): FeatureMults {
  assertFeatures();
  if (!FEATURES.length) return NO_FX;
  let demand = 1;
  for (const f of FEATURES) if (f.shopDemandMult) demand *= f.shopDemandMult(s, id, now);
  const stations = stationMults(s, id, now);
  // the value hooks come last and see the demand and stations (U17): the service feature prices the flow from them, with no hook run twice
  const seen = { demand, stations };
  let value = 1;
  for (const f of FEATURES) if (f.shopValueMult) value *= f.shopValueMult(s, id, now, seen);
  return stations ? { value, demand, stations } : { value, demand };
}

/** The product of every feature's `stationMult` for one shop, or undefined when none of them changes a station (A32). */
export function stationMults(s: GameState, id: NeighborhoodId, now: number): StationMults | undefined {
  let out: StationMults | undefined;
  for (const f of FEATURES) {
    const m = f.stationMult?.(s, id, now);
    if (!m) continue;
    out ??= { prep: 1, oven: 1, counter: 1 };
    out = { prep: out.prep * (m.prep ?? 1), oven: out.oven * (m.oven ?? 1), counter: out.counter * (m.counter ?? 1) };
  }
  return out;
}

const levelSpeed = (base: number, level: number) => base * (1 + TUNING.speedPerLevel * (level - 1)) * milestoneMultiplier(level);

/** Room to work: each expansion speeds up prep and the counter. */
export const footprintMult = (shop: Shop) => Math.pow(TUNING.footprintBoost, shop.footprint);
export const prepRate = (shop: Shop, fx: FeatureMults = NO_FX) => levelSpeed(STATIONS.prep.speed, shop.prep) * footprintMult(shop) * (fx.stations?.prep ?? 1);
export const ovenRate = (shop: Shop, fit: CityFit, fx: FeatureMults = NO_FX) =>
  levelSpeed(STATIONS.ovens.speed, shop.ovens) * fit.ovenGrades[shop.grade].mult * (fx.stations?.oven ?? 1);
export const counterRate = (shop: Shop, fx: FeatureMults = NO_FX) =>
  levelSpeed(STATIONS.counter.speed, shop.counter) * footprintMult(shop) * (fx.stations?.counter ?? 1);
// R1: the rates that read a city's tables take its `CityFit` (`cityOf(s).fit`), right after the shop and the fleet tier and before the optional `fx`.
export const tripSeconds = (vehicle: number, fit: CityFit) => TUNING.deliveryRoundTrip / fit.vehicles[vehicle].speed;
export const tripCapacity = (shop: Shop, vehicle: number, fit: CityFit) => fit.vehicles[vehicle].capacity * milestoneMultiplier(shop.drivers);
export const deliveryRate = (shop: Shop, vehicle: number, fit: CityFit) => (shop.drivers * tripCapacity(shop, vehicle, fit)) / tripSeconds(vehicle, fit);
export const walkInRate = (shop: Shop) => levelSpeed(STATIONS.tables.speed, shop.tables);
/** Tables drawn in the cutaway: grows with seating level, limited by the footprint. */
export const tablesShown = (shop: Shop, fit: CityFit) => Math.min(fit.footprints[shop.footprint].maxTables, 1 + Math.floor((shop.tables - 1) / 6));
export const demandRate = (shop: Shop, vehicle: number, fit: CityFit, fx: FeatureMults = NO_FX) =>
  (deliveryRate(shop, vehicle, fit) + walkInRate(shop)) * fx.demand;

/** Pizzas per second this pizzeria sells when running. */
export function shopRate(shop: Shop, vehicle: number, fit: CityFit, fx: FeatureMults = NO_FX): number {
  return Math.min(prepRate(shop, fx), ovenRate(shop, fit, fx), counterRate(shop, fx), demandRate(shop, vehicle, fit, fx));
}

/**
 * How the kitchen's pies split at the steady state: walk-ins are seated first, up to the seating rate
 * (walkInRate); the drivers deliver the rest. One rule for revenue, value per pizza and the walk-in fraction.
 */
function pieSplit(shop: Shop, vehicle: number, fit: CityFit, fx: FeatureMults = NO_FX): { sold: number; walkIns: number; delivered: number } {
  const sold = shopRate(shop, vehicle, fit, fx);
  const walkIns = Math.min(sold, walkInRate(shop) * fx.demand);
  return { sold, walkIns, delivered: sold - walkIns };
}

/**
 * Who is left waiting at the steady state, for the street scene (v5.11). Both counts come from the same `pieSplit`:
 *   - diners: walk-ins who want a seat but the kitchen can't feed (the seating rate minus the walk-ins served), as
 *     quarters of a full line, 0..4; 0 when the kitchen keeps up with the seats;
 *   - drivers: drivers with nothing to carry (the delivered share of the fleet's capacity left over). Not capped: the
 *     scene draws up to 3 and a "×N waiting" tag for the rest.
 */
export function queueSizes(shop: Shop, vehicle: number, fit: CityFit): { diners: number; drivers: number } {
  const { walkIns, delivered } = pieSplit(shop, vehicle, fit);
  const seats = walkInRate(shop);
  const fleet = deliveryRate(shop, vehicle, fit);
  const unmet = seats > 0 ? (seats - walkIns) / seats : 0;
  const idle = fleet > 0 ? shop.drivers * (1 - delivered / fleet) : 0;
  return { diners: Math.max(0, Math.min(4, Math.ceil(4 * unmet))), drivers: Math.max(0, Math.round(idle)) };
}

/**
 * Seating levels past the footprint's indoor cap put tables out on the sidewalk, up to two (v5.11). Purely visual:
 * it never changes `walkInRate`.
 */
export const patioTables = (shop: Shop, fit: CityFit) =>
  Math.max(0, Math.min(2, 1 + Math.floor((shop.tables - 1) / 6) - fit.footprints[shop.footprint].maxTables));

/**
 * Cash per second a running pizzeria makes. Walk-ins get the kitchen's pies first, up to the seating rate
 * (they pay walkInShare of the price, 1.0 by default); drivers deliver the rest at full price.
 */
export function shopRevenue(id: NeighborhoodId, shop: Shop, vehicle: number, fx: FeatureMults = NO_FX, city: CityDef = cityOfHood(id)): number {
  const { walkIns, delivered } = pieSplit(shop, vehicle, city.fit, fx);
  const perk = perkOf(id, shop, city);
  return (
    def(id, city).orderValue *
    (perk?.priceMult ?? 1) *
    decorMult(shop, id, city) *
    gmMult(shop) *
    fx.value *
    (delivered + walkIns * (perk?.walkInShare ?? TUNING.walkInShare))
  );
}

/** The General Manager's neighbourhood boost. */
export const gmMult = (shop: Shop) => (shop.managed ? GM_BOOST : 1);

/** This pizzeria's finale perk, once earned. */
export const perkOf = (id: NeighborhoodId, shop: Shop, city: CityDef = cityOfHood(id)) => (shop.perk ? city.perks[id] : undefined);

/** Nicer places charge more: +DECOR_BOOST per decor tier owned (Genevieve's perk raises it in Uptown). */
export const decorMult = (shop: Shop, id: NeighborhoodId, city: CityDef = cityOfHood(id)) =>
  1 + (perkOf(id, shop, city)?.decorBoost ?? DECOR_BOOST) * DECOR_KINDS.reduce((t, k) => t + (shop.decor?.[k] ?? 0), 0);

/** Average cash per pizza sold right now. */
export function valuePerPizza(id: NeighborhoodId, shop: Shop, vehicle: number, fx: FeatureMults = NO_FX, city: CityDef = cityOfHood(id)): number {
  const sold = shopRate(shop, vehicle, city.fit, fx);
  return sold > 0
    ? shopRevenue(id, shop, vehicle, fx, city) / sold
    : def(id, city).orderValue * (perkOf(id, shop, city)?.priceMult ?? 1) * decorMult(shop, id, city) * gmMult(shop) * fx.value;
}

/**
 * The clock of a readout that has none (C116): a feature's stamp (an event running: the last foreground tick) or else the save time.
 * It used to be the save time alone, which jumps ahead of the stamp at every save, so an event's x1.5 showed after each save and
 * went again a moment later.
 */
function readoutNow(s: GameState): number {
  for (const f of FEATURES) {
    const at = f.readoutNow?.(s);
    if (at != null) return at;
  }
  return s.lastSavedAt;
}

/** Cash per second this pizzeria makes while running (managed, or while you keep tapping). */
export function shopEarnings(s: GameState, id: NeighborhoodId, now: number = readoutNow(s)): number {
  const shop = s.shops[id];
  if (!shop.built) return 0;
  return shopRevenue(id, shop, s.vehicle, featureMults(s, id, now), cityOf(s));
}

/** Every station runs on its own (a GM, or all three heads): the shop earns in the foreground without taps. */
export const runsItself = (shop: Shop) => shop.managed || allHeadsHired(shop);

/** Cash per second the city earns on its own in the foreground (pizzerias with a GM or all three heads, C68). */
export function earningsPerSecond(s: GameState): number {
  return hoodIds(cityOf(s)).reduce((t, id) => t + (s.shops[id].built && runsItself(s.shops[id]) ? shopEarnings(s, id) : 0), 0);
}

export type Stage = 'prep' | 'ovens' | 'counter' | 'customers';

/** Each stage's rate (one table for `bottleneck`, A21). */
export function stageRates(shop: Shop, vehicle: number, fit: CityFit): [Stage, number][] {
  return [
    ['prep', prepRate(shop)],
    ['ovens', ovenRate(shop, fit)],
    ['counter', counterRate(shop)],
    ['customers', demandRate(shop, vehicle, fit)],
  ];
}

/** The slowest stage of a pizzeria's pipeline. */
export function bottleneck(shop: Shop, vehicle: number, fit: CityFit): Stage {
  return stageRates(shop, vehicle, fit).reduce((a, b) => (b[1] < a[1] ? b : a))[0];
}

export type HeadUpgrade = 'headPrep' | 'headOven' | 'headCounter';
export type Upgrade = 'prep' | 'ovens' | 'counter' | 'drivers' | 'tables' | 'grade' | 'expand' | 'manager' | HeadUpgrade;
export const HEAD_UPGRADE: Record<HeadKind, HeadUpgrade> = { prep: 'headPrep', oven: 'headOven', counter: 'headCounter' };
export const HEAD_OF: Record<HeadUpgrade, HeadKind> = { headPrep: 'prep', headOven: 'oven', headCounter: 'counter' };
/** The shop level an upgrade raises (`shop[key]`): the four stations and the tables; null for the rest. */
export const stationKeyOf = (u: Upgrade): 'prep' | 'ovens' | 'counter' | 'drivers' | 'tables' | null =>
  u === 'prep' || u === 'ovens' || u === 'counter' || u === 'drivers' || u === 'tables' ? u : null;
export const isHeadUpgrade = (u: Upgrade): u is HeadUpgrade => u in HEAD_OF;
export const headOf = (u: HeadUpgrade): HeadKind => HEAD_OF[u];

/** What hiring a station head costs in this pizzeria. */
export const headCost = (id: NeighborhoodId, k: HeadKind, city: CityDef = cityOfHood(id)) =>
  id === firstHood(city) ? city.fit.headCostFirst[k] : Math.ceil(def(id, city).headsCost * HEAD_SHARE[k]);
export const allHeadsHired = (shop: Shop) => HEAD_KINDS.every((k) => shop.heads[k]);

/** Cost of an upgrade in a pizzeria, or null when it's maxed/not available. */
export function upgradeCostOf(s: GameState, id: NeighborhoodId, what: Upgrade): number | null {
  const shop = s.shops[id];
  const city = cityOf(s);
  const m = def(id, city).costMult;
  const { ovenGrades, footprints } = city.fit;
  switch (what) {
    case 'prep':
      return stationCost(id, 'prep', shop.prep - 1, city);
    case 'ovens':
      return stationCost(id, 'ovens', shop.ovens - 1, city);
    case 'counter':
      return stationCost(id, 'counter', shop.counter - 1, city);
    case 'drivers':
      return Math.ceil(stationCost(id, 'drivers', shop.drivers - 1, city) * (perkOf(id, shop, city)?.driversCostMult ?? 1));
    case 'tables':
      return stationCost(id, 'tables', shop.tables - 1, city);
    case 'grade':
      return shop.grade + 1 < ovenGrades.length ? Math.ceil(ovenGrades[shop.grade + 1].cost * m) : null;
    case 'expand':
      return shop.footprint + 1 < footprints.length ? Math.ceil(footprints[shop.footprint + 1].cost * m) : null;
    case 'manager':
      return shop.managed ? null : def(id, city).managerCost;
    case 'headPrep':
    case 'headOven':
    case 'headCounter':
      return shop.heads[HEAD_OF[what]] ? null : headCost(id, HEAD_OF[what], city);
  }
}

/** Why an upgrade can't be bought right now (ignoring cash), or null if it can. */
export function upgradeLock(s: GameState, id: NeighborhoodId, what: Upgrade): string | null {
  const shop = s.shops[id];
  if (!shop.built) return 'Build this pizzeria first';
  const cap = levelCap(shop);
  const city = cityOf(s);
  const { ovenGrades, footprints } = city.fit;
  switch (what) {
    case 'prep':
    case 'ovens':
    case 'counter':
    case 'tables':
      return shop[what] >= cap ? (shop.footprint + 1 < footprints.length ? `Expand to go past Lv\u00A0${cap}` : 'Max level') : null;
    case 'grade':
      return shop.grade + 1 >= ovenGrades.length ? 'Finest ovens in town' : null;
    case 'expand':
      return shop.footprint + 1 >= footprints.length ? 'Biggest it gets' : null;
    case 'manager':
      if (shop.managed) return 'Hired';
      if (id === firstHood(city)) return founderCountdownText(s);
      return allHeadsHired(shop) ? null : 'Hire all three heads first';
    case 'headPrep':
    case 'headOven':
    case 'headCounter':
      return shop.heads[HEAD_OF[what]] ? 'Hired' : null;
    case 'drivers':
      // a save that already went past the cap (before the cap existed) quotes its own level, not the lower cap
      return shop.drivers >= cap ? (shop.footprint + 1 < footprints.length ? `Expand to hire past\u00A0${shop.drivers}` : 'Max drivers') : null;
  }
}

/** Pizzas the first shop still has to deliver before Nonna takes over the kitchen (0 once it's due or seen). */
export function founderPizzasLeft(s: GameState): number {
  const city = cityOf(s);
  const { sceneId: scene, pizzas } = city.fit.takeover;
  if (s.seenScenes.includes(scene)) return 0;
  return Math.max(0, pizzas - s.shops[firstHood(city)].sold);
}

/** The first shop's founder by the name the countdown uses: the city's `founder` (Nonna at home), else its first manager ("Father Dom" in Boston) (C141). */
export function founderName(s: GameState): string {
  const city = cityOf(s);
  return city.founder?.name ?? city.managers[firstHood(city)]?.name ?? 'The founder';
}

export function founderCountdownText(s: GameState): string {
  const n = founderPizzasLeft(s);
  const who = founderName(s);
  // the scene can wait out the story gap after the count is reached, so the copy doesn't promise "now" (C43)
  return n > 0 ? `${who} takes over in ${pizzasLeft(n)} more pizza${n === 1 ? '' : 's'}` : `${who} takes over soon — keep baking`;
}

// ---------- Simulation ----------

/** Pies per tapped prep batch: one, +BATCH_GROWTH.step every BATCH_GROWTH.every prep levels (v5.25: 1 → 2 at Lv 10 …). */
export const tapBatch = (shop: Shop) => BATCH_GROWTH.base + BATCH_GROWTH.step * Math.floor(shop.prep / BATCH_GROWTH.every);
/** Prep level at which the batch next grows. */
export const nextBatchLevel = (shop: Shop) => (Math.floor(shop.prep / BATCH_GROWTH.every) + 1) * BATCH_GROWTH.every;

/** The next hire for a pizzeria without a GM: the first head not hired, then the GM; null with a GM. */
export function nextHire(shop: Shop): Upgrade | null {
  if (shop.managed) return null;
  const k = HEAD_KINDS.find((h) => !shop.heads[h]);
  return k ? HEAD_UPGRADE[k] : 'manager';
}

/** The line has something happening: a job running or a carrier walking out. */
export const lineBusy = (l: Line) => !!(l.prep || l.oven || l.counter || l.departures.length || l.boxed);

/** Which stations run on their own: the GM runs all of them, otherwise each hired head runs theirs. */
const ALL_AUTOMATIC: Automation = Object.freeze({ prep: true, oven: true, counter: true });
/** One frozen object for GM shops, so the scene doesn't allocate it every frame (M44). */
export const automationOf = (shop: Shop): Automation => (shop.managed ? ALL_AUTOMATIC : shop.heads);

/** Share of pies that go to walk-ins at the steady state (walk-ins are seated first, up to walkInRate). */
export function walkInFraction(shop: Shop, vehicle: number, fit: CityFit, fx: FeatureMults = NO_FX): number {
  const { sold, walkIns } = pieSplit(shop, vehicle, fit, fx);
  return sold > 0 ? walkIns / sold : 0;
}

/** The first Downtown batch runs this much faster (tutorial pacing). */
export const FIRST_BATCH_SPEED = 2.5;

/**
 * Everything the kitchen line needs from one pizzeria. An automated counter serves at min(counter, demand), so
 * the steady state matches `shopRate`; a tapped counter hands over at the counter's own speed (the player is
 * already the slow part of a serial prep → bake → serve).
 */
export function lineRates(id: NeighborhoodId, shop: Shop, vehicle: number, mult = 1, fx: FeatureMults = NO_FX, city: CityDef = cityOfHood(id)): LineRates {
  // the very first batch Downtown is quick, so Nonna's "watch the timer" step lasts seconds, not half a minute
  const first = id === firstHood(city) && shop.sold === 0 && !shop.managed ? FIRST_BATCH_SPEED : 1;
  return {
    prep: prepRate(shop, fx) * first,
    oven: ovenRate(shop, city.fit, fx) * first,
    serve: (automationOf(shop).counter ? Math.min(counterRate(shop, fx), demandRate(shop, vehicle, city.fit, fx)) : counterRate(shop, fx)) * first,
    shop: shopRate(shop, vehicle, city.fit, fx),
    // a running boost raises what every pie pays, so departures, pops and revenue agree
    price: valuePerPizza(id, shop, vehicle, fx, city) * mult,
    walkInFraction: walkInFraction(shop, vehicle, city.fit, fx),
    tapBatch: tapBatch(shop),
  };
}
