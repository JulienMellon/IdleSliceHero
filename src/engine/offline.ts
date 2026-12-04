import { HEADS_OFFLINE_SHARE } from '../content/tuning';
import { cityOf, hoodIds } from '../content/cities';
import { PAID_BOOST_MULT } from '../content/rewards';
import { NIGHT_OVEN } from '../content/hooks';
import type { NeighborhoodId } from '../content/types';
import { chaptersTick } from './chapters';
import { FEATURES } from './features/registry';
import { advanceLine, emptyLine, piesInFlight, type Line } from './pipeline';
import { assertFeatures, automationOf, featureMults, lineRates, perkOf, runsItself, shopRate, valuePerPizza, walkInFraction } from './economy';
import { type GameState, type Rewards, type Shop, boostMult, bump, firstHood } from './state';

/** Foreground play: run every kitchen line and count the seconds toward story pacing. `now` (wall ms) turns running boosts on. */
export function playTick(s: GameState, dt: number, now?: number): GameState {
  assertFeatures();
  if (!(dt > 0)) return s;
  let next: GameState = { ...lineTick(s, dt, now), playSeconds: s.playSeconds + dt };
  // feature slices tick after the ordinary body, in registry order
  for (const f of FEATURES) if (f.tick) next = f.tick(next, dt, now ?? s.lastSavedAt);
  // the chapters' held tasks (rate, no missed orders) count while the app is open
  return chaptersTick(next, dt, now ?? s.lastSavedAt);
}

/**
 * Advance every pizzeria's kitchen line by dt seconds (foreground). Cash only arrives when a departure reaches
 * the door (a driver) or the register (a walk-in).
 */
export function lineTick(s: GameState, dt: number, now?: number): GameState {
  if (!(dt > 0)) return s;
  const mult = now === undefined ? 1 : boostMult(s, now);
  let cash = s.cash;
  let earned = 0;
  const add = { walkins: 0, deliveries: 0, baked: 0 };
  let shops: Record<NeighborhoodId, Shop> | null = null;
  const city = cityOf(s);
  for (const id of hoodIds(city)) {
    const shop = s.shops[id];
    if (!shop.built) continue;
    const auto = automationOf(shop);
    const l = shop.line;
    // an idle manual line with nobody walking can't change: skip the allocation
    // (carrier laps keep counting down while pies wait or a carrier is still out)
    if (
      !auto.prep &&
      !auto.oven &&
      !auto.counter &&
      !l.prep &&
      !l.oven &&
      !l.counter &&
      l.departures.length === 0 &&
      l.boxed === 0 &&
      l.driverBusy <= 0 &&
      l.walkinBusy <= 0
    )
      continue;
    const a = advanceLine(l, dt, lineRates(id, shop, s.vehicle, mult, featureMults(s, id, now ?? s.lastSavedAt), city), auto);
    shops ??= { ...s.shops };
    shops[id] = { ...shop, line: a.line, sold: shop.sold + a.sold };
    cash += a.paid;
    earned += a.paid;
    add.walkins += a.walkins;
    add.deliveries += a.deliveries;
    add.baked += a.baked;
  }
  return shops ? bump({ ...s, cash, totalEarned: s.totalEarned + earned, shops }, add) : s;
}

/** How many seconds away the player is paid for: the night oven's owned cap. */
export const offlineCapOf = (s: Pick<GameState, 'nightOven'>): number =>
  NIGHT_OVEN.capSeconds[Math.min(NIGHT_OVEN.capSeconds.length - 1, Math.max(0, s.nightOven | 0))];

export interface OfflineResult {
  state: GameState;
  seconds: number;
  /** The cap that applied (the night oven's size), in seconds. */
  cap: number;
  /** True when the player was away longer than the offline cap. */
  capped: boolean;
  /** Real time away, before the cap. */
  awaySeconds: number;
  /** v5.25 (card E9): the multiplier the paid boosts gave the paid time (1 with none): the number the offline ad's factor starts from. */
  boost: number;
  earned: number;
  /** Cash each pizzeria made while away (only those that made any), and the pies it sold. `headsOnly`: no GM, all three heads: it sold at HEADS_OFFLINE_SHARE of its rate (S33). */
  byShop: { id: NeighborhoodId; earned: number; managed: boolean; headsOnly: boolean; pies: number }[];
  /** Built pizzerias (not Downtown) missing a GM and a head: they only finish what was already on the line while you're away. A shop with all three heads and no GM is not idle: it sells HEADS_OFFLINE_SHARE of its rate. */
  idle: NeighborhoodId[];
}

/**
 * Closed-form catch-up for time away. A pizzeria with a GM sells at its rate (whole pies) and everything on its line. One with
 * all three heads and no GM sells HEADS_OFFLINE_SHARE of that rate, without the GM's boost (v5.16: the heads keep it going,
 * at half speed). One missing a head only finishes the jobs already running and pays the carriers already walking out.
 * Each line is settled, so nothing is paid twice.
 */
export function offlineTick(
  s: GameState,
  seconds: number,
  boost = 1,
  now?: number,
): { state: GameState; byShop: { id: NeighborhoodId; pies: number; base: number; extra: number }[] } {
  assertFeatures();
  const shops = { ...s.shops };
  const add = { walkins: 0, deliveries: 0, baked: 0 };
  const rows: { id: NeighborhoodId; pies: number; base: number; extra: number }[] = [];
  let cash = s.cash;
  let earned = 0;
  const city = cityOf(s);
  for (const id of hoodIds(city)) {
    const shop = s.shops[id];
    if (!shop.built) continue;
    let pies: number;
    let paid: number;
    let line: Line;
    const fx = featureMults(s, id, now ?? s.lastSavedAt);
    if (runsItself(shop)) {
      // a GM sells at the full rate; three heads alone sell their share of it (and `valuePerPizza` has no GM boost without one)
      const share = shop.managed ? 1 : HEADS_OFFLINE_SHARE;
      const inFlight = piesInFlight(shop.line);
      const carried = shop.line.departures.reduce((t, d) => t + d.cash, 0);
      const carriedPies = shop.line.departures.reduce((t, d) => t + d.n, 0);
      const rest = Math.floor(shopRate(shop, s.vehicle, city.fit, fx) * share * seconds) + inFlight - carriedPies;
      pies = carriedPies + rest;
      // `carried` was already boosted when it left the shop: only the rest takes the boost
      paid = carried + rest * valuePerPizza(id, shop, s.vehicle, fx, city) * boost;
      // closed form: the walk-in share of the steady state decides the split
      const walk = Math.round(pies * walkInFraction(shop, s.vehicle, city.fit, fx));
      add.walkins += walk;
      add.deliveries += pies - walk;
      add.baked += pies;
      line = { ...emptyLine(), walkInDebt: shop.line.walkInDebt, nextId: shop.line.nextId };
    } else {
      const a = advanceLine(shop.line, seconds, lineRates(id, shop, s.vehicle, 1, fx, city), { prep: false, oven: false, counter: false });
      pies = a.sold;
      paid = a.paid * boost;
      line = a.line;
      add.walkins += a.walkins;
      add.deliveries += a.deliveries;
      add.baked += a.baked;
    }
    // a perk can raise what a pizzeria earns while away (Big Sal's, in Industrial)
    const extra = paid * ((perkOf(id, shop, city)?.offlineMult ?? 1) - 1);
    shops[id] = { ...shop, line, sold: shop.sold + pies };
    cash += paid + extra;
    earned += paid + extra;
    if (pies > 0) rows.push({ id, pies, base: paid, extra });
  }
  return { state: bump({ ...s, cash, totalEarned: s.totalEarned + earned, shops }, add), byShop: rows };
}

/**
 * v5.25 (card E9): the multiplier every paid boost gave a window of `seconds` that began at wall ms `from`: each timed boost (`rewards.boosts`: a
 * booster, a gift, the Starter Pack's, a visit) and the diamond boosters' slot (`rewards.paidUntil`) adds (mult - 1) over the part of the window it
 * still covered, and the sum starts at 1. (The General Manager's boost is not timed: it is in every managed pizza's value.) 1 with no window.
 */
export function offlineBoostOf(r: Pick<Rewards, 'boosts' | 'paidUntil'>, from: number, seconds: number): number {
  if (!(seconds > 0)) return 1;
  const span = seconds * 1000;
  const covered = (until: number) => Math.max(0, Math.min(until, from + span) - from) / span;
  const paid = (PAID_BOOST_MULT - 1) * covered(r.paidUntil);
  return r.boosts.reduce((m, b) => m + (b.mult - 1) * covered(b.until), 1 + paid);
}

/** Away longer than the offline cap by less than this is not "capped": the popup would say "Capped at 4h (away 4h)" (G92). */
export const CAPPED_SLACK_SECONDS = 60;

/** Catch up after the app was closed: GM shops run, three-head shops run at half speed, the others finish what was already on the line. */
export function applyOffline(s: GameState, now: number): OfflineResult {
  const elapsed = Math.max(0, (now - s.lastSavedAt) / 1000);
  const cap = offlineCapOf(s);
  const seconds = Math.min(elapsed, cap);
  // each running boost adds (mult − 1) over the part of the offline window it covers (the paid slot's too, v5.25)
  const boost = offlineBoostOf(s.rewards, s.lastSavedAt, seconds);
  const { state: ticked, byShop } = offlineTick(s, seconds, boost, now);
  let state = ticked;
  // feature slices settle after the ordinary catch-up, in registry order
  for (const f of FEATURES) if (f.onOffline) state = f.onOffline(state, seconds, now, s);
  const rows = byShop
    .map((r) => ({
      id: r.id,
      managed: s.shops[r.id].managed,
      headsOnly: !s.shops[r.id].managed && runsItself(s.shops[r.id]),
      earned: r.base + r.extra,
      pies: r.pies,
    }))
    .filter((x) => x.earned > 0);
  // Downtown's manager is Nonna's story beat, not a hire the player can make, so it is never named as idle
  const idle = hoodIds(cityOf(s)).filter((id) => id !== firstHood(cityOf(s)) && s.shops[id].built && !runsItself(s.shops[id]));
  return {
    state: { ...state, lastSavedAt: now },
    seconds,
    cap,
    capped: elapsed - cap >= CAPPED_SLACK_SECONDS,
    awaySeconds: elapsed,
    boost,
    earned: state.cash - s.cash,
    byShop: rows,
    idle,
  };
}
