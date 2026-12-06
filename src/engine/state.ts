import { type DecorKind, type HeadKind } from '../content/tuning';
import { cityOf, hoodIds, HOME_ID, type CityDef } from '../content/cities';
import { DAILY_CHESTS, PAID_BOOST_MULT, type TaskKind } from '../content/rewards';
import { BONUS, ORDER } from '../content/hooks';
import { migrateRenovation, type Renovated } from '../content/renovation';
import type { NeighborhoodId } from '../content/types';
import { seedOf } from './hash';
import { FEATURES } from './features/registry';
import { emptyLine, type Line } from './pipeline';

/** v10 (v5.24): `rewards.setsDone`, the looks sets the player has completed; an older save gets none (a set already complete is not announced late). v9 (v5.23): `rewards.paidUntil`, the diamond boosters' slot; an older save gets 0 (none). v8 (v5.21): the chapters' progress is saved (`x.chapters`, engine/chapters.ts); a v7 save's open chapters are read from its counters on load. v7 (v5.20): the Chapter 1 tutorial has 15 steps (`tutorial` 1..15, done = 16), so a v6 save's step is renumbered on load (`legacyTutorial`). v6 (Todd's story): 40 scenes, interludes that hold main beats back, manager hire scenes; the migration marks skipped scenes seen. v5 was rewards: daily/weekly tasks, the gift calendar, boosts, lifetime `stats`. */
export const SAVE_VERSION = 10;
/**
 * C106: the economy marker. 2 = the v5.13 retune (costMult = orderValue, 4 h offline cap, Pier 9 $120M); 3 = the v5.16 rules
 * (managers and heads priced apart, three heads sell half speed while you are away, station prices grow at their own rates,
 * cash rewards cut); 4 = the v5.25 curve (one pizza per tap, the Home ladder Suburbs $20K .. Uptown $1.5M, whole numbers on screen).
 * v5.25 (Julien, 2026-11-28, pre-launch): a save whose marker is below 4, or that has none, is replaced by `newGame()` in `migrate`.
 * It is a full reset: nothing carries over, standing IAP grants included.
 * Any later retune that changes prices or income must bump this number and decide in the same change what a save with the old
 * number gets (a refund, a bonus, a reset, nothing); it must never silently reprice a save.
 */
export const ECONOMY = 4;
/** The economy of a save that carries no marker (it is older than the marker, so it resets). */
export const ECONOMY_BEFORE_MARKER = 2;

export interface Shop {
  built: boolean;
  /** Has a General Manager: every station runs itself, income ×GM_BOOST, and it earns at full rate while you're away (three heads alone earn HEADS_OFFLINE_SHARE of it away, without the boost). */
  managed: boolean;
  /** Station heads hired here: each runs its station on its own. */
  heads: Record<HeadKind, boolean>;
  prep: number;
  ovens: number;
  /** Index into the city's `fit.ovenGrades`. */
  grade: number;
  counter: number;
  drivers: number;
  tables: number;
  /** Index into the city's `fit.footprints`. */
  footprint: number;
  /** The kitchen line: jobs at each station, pies between them and carriers walking out (pipeline.ts). */
  line: Line;
  /** Lifetime pizzas sold here, a whole number (drives story triggers). */
  sold: number;
  /** Decor tier (0–3) per category; each tier owned adds DECOR_BOOST to prices here. */
  decor: Record<DecorKind, number>;
  /** This neighbourhood's finale perk (CityDef.perks) has been earned. */
  perk: boolean;
}

export interface GameState {
  saveVersion: number;
  /** Which city this save is in (CityDef.id, src/content/cities): every engine function reads its tables with `cityOf(g)`. Saves from before cities are 'home'. */
  city: string;
  /** C106: which economy this save was made under (ECONOMY). */
  economy: number;
  cash: number;
  totalEarned: number;
  /** City-wide fleet tier: index into the city's `fit.vehicles`. */
  vehicle: number;
  shops: Record<NeighborhoodId, Shop>;
  /** Pizzeria shown on the main screen. */
  active: NeighborhoodId;
  dronesUnlocked: boolean;
  cityComplete: boolean;
  seenScenes: string[];
  /** How many scenes had been seen when the Scrapbook was last opened (drives the badge). */
  scrapbookViewed: number;
  lastSavedAt: number;
  /** Seconds of foreground play (offline time doesn't count). Paces the story. */
  playSeconds: number;
  /** playSeconds when each scene was seen. */
  sceneAt: Record<string, number>;
  /** Nonna's guided tutorial step (tutorial.ts): 0 = not started, TUTORIAL_DONE = finished. */
  tutorial: number;
  /** Daily and weekly tasks, the gift calendar, boosts and diamonds (rules in rewards.ts). */
  rewards: Rewards;
  /** Lifetime counters that task progress is measured against (progress = counter − the task's base). */
  stats: Stats;
  /** The golden pizza's schedule (rules in bonus.ts). */
  bonus: BonusState;
  /** Special orders from the cast (rules in orders.ts). */
  order: OrderState;
  /** Nonna's night oven: the tier owned (index into NIGHT_OVEN.capSeconds, 0 = the base cap). Rules in night-oven.ts. */
  nightOven: number;
  /** v5.25: each shop's renovation level (0 to 3) and the decor items it bought (content/renovation.ts; rules in features/renovation.ts). A franchise starts it over. */
  renovation: Record<NeighborhoodId, Renovated>;
  /** Feature slices (features/): each registered feature keeps its state at `x[feature.key]`. */
  x: Record<string, unknown>;
}

/** The golden pizza. Times are play seconds, so the schedule only runs while the game is open. */
export interface BonusState {
  /** Fixes every gap and flight path (hashed with `spawned`), so the schedule is the same on every replay. */
  seed: number;
  /** Golden pizzas that have appeared; the one on screen is number `spawned`. */
  spawned: number;
  /** playSeconds when the next one appears. */
  next: number;
  /** playSeconds when the one on screen leaves; 0 = none on screen. */
  until: number;
}

/** An order on the table, not yet accepted. */
export interface OrderOffer {
  hood: NeighborhoodId;
  /** Pies to sell. */
  target: number;
  /** Seconds the offer still waits. */
  left: number;
  /** Which of the character's two lines. */
  variant: 0 | 1;
}

/** An accepted order: sell `target` pies in `hood`'s shop before `left` runs out. */
export interface ActiveOrder {
  hood: NeighborhoodId;
  target: number;
  /** The shop's lifetime `sold` when it was accepted: progress = sold − startSold. */
  startSold: number;
  /** Seconds left. */
  left: number;
  variant: 0 | 1;
}

/** How the last order ended, shown on the chip for `left` more seconds (not saved). */
export interface OrderResult {
  kind: 'done' | 'failed';
  hood: NeighborhoodId;
  /** Cash paid (0 when failed). */
  reward: number;
  left: number;
  variant: 0 | 1;
}

export interface OrderState {
  seed: number;
  /** Orders offered so far: who asks next and which line they use. */
  made: number;
  /** playSeconds when the next offer appears. */
  nextAt: number;
  offer: OrderOffer | null;
  active: ActiveOrder | null;
  result: OrderResult | null;
}

/** One daily or weekly task. The target is fixed when it is generated. */
export interface Task {
  kind: TaskKind;
  target: number;
  /** The kind's counter when the task was generated. */
  base: number;
  claimed: boolean;
}

export interface Booster {
  mult: number;
  seconds: number;
}

export interface Boost {
  mult: number;
  /** Wall-clock ms when it ends. */
  until: number;
  source: string;
}

/** A completed looks set and when (ms). */
export interface SetDone {
  set: string;
  at: number;
}

export interface Rewards {
  /** Local YYYY-MM-DD of the current daily set ('' = none yet). */
  day: string;
  daily: Task[];
  points: number;
  chests: boolean[];
  rerollUsed: boolean;
  /** The Monday's YYYY-MM-DD of the current weekly set. */
  week: string;
  weekly: Task[];
  weeklyChest: boolean;
  gift: { streak: number; last: string; saveUsed: boolean; cycle: number };
  /** The day the gift calendar last opened by itself. */
  giftShownDay: string;
  diamonds: number;
  /** Boosters waiting to be started. */
  boosters: Booster[];
  /** Boosts running now. */
  boosts: Boost[];
  /** v5.23: the paid-boost slot (diamond boosters, engine/paid-boost.ts) runs until this wall time (ms); 0 = none. It adds one 2× on top of `boosts`, never a second. */
  paidUntil: number;
  cosmetics: string[];
  /** v5.24: the looks sets completed, in order (content/catalog.ts `SETS`); each is raised once, when its last piece is bought (engine/vanity.ts). */
  setsDone: SetDone[];
  /** The owned cosmetics currently worn (rewards.ts `wear`); at most one per part (`cosmeticPart`). */
  worn: string[];
  /** Highest device time (ms) seen: the clock-rollback guard. */
  lastSeen: number;
}

export interface Stats {
  upgrades: number;
  ovens: number;
  hires: number;
  builds: number;
  fleet: number;
  decor: number;
  walkins: number;
  deliveries: number;
  baked: number;
  offline: number;
  boosters: number;
  dailyDone: number;
  days: number;
  /** Golden pizzas tapped (every 5th is the lucky slice). */
  bonusTaps: number;
  /** Special orders finished in time. */
  ordersDone: number;
}
export const STAT_KEYS: readonly (keyof Stats)[] = [
  'upgrades',
  'ovens',
  'hires',
  'builds',
  'fleet',
  'decor',
  'walkins',
  'deliveries',
  'baked',
  'offline',
  'boosters',
  'dailyDone',
  'days',
  'bonusTaps',
  'ordersDone',
];

export const newStats = (): Stats => ({
  upgrades: 0,
  ovens: 0,
  hires: 0,
  builds: 0,
  fleet: 0,
  decor: 0,
  walkins: 0,
  deliveries: 0,
  baked: 0,
  offline: 0,
  boosters: 0,
  dailyDone: 0,
  days: 0,
  bonusTaps: 0,
  ordersDone: 0,
});

/** A starting seed from the clock (a save keeps its own). */
export const newBonus = (now: number): BonusState => ({ seed: seedOf(now), spawned: 0, next: BONUS.firstAtPlay, until: 0 });
export const newOrders = (now: number): OrderState => ({
  seed: seedOf(now + 7919),
  made: 0,
  nextAt: ORDER.firstOfferAtPlay,
  offer: null,
  active: null,
  result: null,
});
export const newRewards = (): Rewards => ({
  day: '',
  daily: [],
  points: 0,
  chests: DAILY_CHESTS.map(() => false),
  rerollUsed: false,
  week: '',
  weekly: [],
  weeklyChest: false,
  gift: { streak: 0, last: '', saveUsed: false, cycle: 0 },
  giftShownDay: '',
  diamonds: 0,
  boosters: [],
  boosts: [],
  paidUntil: 0,
  cosmetics: [],
  setsDone: [],
  worn: [],
  lastSeen: 0,
});

/**
 * 1 + Σ(mult − 1) over the boosts running at `now` (boosts add, they don't multiply), plus the paid slot's one
 * (PAID_BOOST_MULT − 1) while `paidUntil` is ahead of `now`.
 * A clock behind `lastSeen` gets no boost, so winding it back can't stretch one.
 */
export function boostMult(s: GameState, now: number): number {
  const r = s.rewards;
  if (now < r.lastSeen) return 1;
  const paid = r.paidUntil > now ? PAID_BOOST_MULT - 1 : 0;
  return r.boosts.reduce((m, b) => (b.until > now ? m + (b.mult - 1) : m), 1 + paid);
}

/** The tutorial's step after its last (tutorial.ts reads it from here to avoid an import cycle). 16 and 17 are the Store intro (v5.23, card E6). */
export const TUTORIAL_DONE = 18;

/** The Store intro's first step (Nonna lights the Store chip). A save that finished the 15 steps before v5.23 sits here until it has seen the intro. */
export const STORE_INTRO_START = 16;

/** The Founder awning is what the Starter Pack gives; owning it is how the game knows the pack is owned. */
export const starterOwned = (s: Pick<GameState, 'rewards'>): boolean => s.rewards.cosmetics.includes('awning-founder');

/** A tutorial step of a save from before v7 (nine steps, done = 10) as the step of the same moment in the 15-step script: 1..6 keep, 7 (again) → 9, 8 (buy the ovens) → 10, 9 (hire Marco) → 14, 10 (done) → 16. */
export const legacyTutorial = (t: number): number => (t <= 6 ? t : ([9, 10, 14, 16] as const)[Math.min(t, 10) - 7]);

export const newDecor = (): Record<DecorKind, number> => ({ plants: 0, flooring: 0, tables: 0, walls: 0, signage: 0 });

export const noHeads = (): Record<HeadKind, boolean> => ({ prep: false, oven: false, counter: false });
export const allHeads = (): Record<HeadKind, boolean> => ({ prep: true, oven: true, counter: true });

export function newShop(built = false): Shop {
  return {
    built,
    managed: false,
    heads: noHeads(),
    prep: 1,
    ovens: 1,
    grade: 0,
    counter: 1,
    drivers: 1,
    tables: 1,
    footprint: 0,
    line: emptyLine(),
    sold: 0,
    decor: newDecor(),
    perk: false,
  };
}

/** The first neighbourhood of a city: built from the start, its founder takes over in the tutorial. */
export const firstHood = (city: CityDef): NeighborhoodId => city.neighbourhoods[0].id;

export function newGame(now: number, cityId: string = HOME_ID): GameState {
  const city = cityOf({ city: cityId });
  const first = firstHood(city);
  const shops = Object.fromEntries(hoodIds(city).map((id) => [id, newShop(id === first)])) as Record<NeighborhoodId, Shop>;
  return {
    saveVersion: SAVE_VERSION,
    city: city.id,
    economy: ECONOMY,
    cash: 0,
    totalEarned: 0,
    vehicle: 0,
    shops,
    active: first,
    dronesUnlocked: false,
    cityComplete: false,
    seenScenes: [],
    scrapbookViewed: 0,
    lastSavedAt: now,
    playSeconds: 0,
    sceneAt: {},
    tutorial: 0,
    rewards: newRewards(),
    stats: newStats(),
    bonus: newBonus(now),
    order: newOrders(now),
    nightOven: 0,
    renovation: migrateRenovation(undefined, city),
    x: Object.fromEntries(FEATURES.map((f) => [f.key, f.init(now, city)])),
  };
}

/** Add to the lifetime counters. When every count is 0 the `stats` object is kept as is (a quiet tick must not look like a change). */
export const bump = (s: GameState, patch: Partial<Stats>): GameState => {
  const keys = (Object.keys(patch) as (keyof Stats)[]).filter((k) => (patch[k] ?? 0) !== 0);
  if (!keys.length) return s;
  const stats = { ...s.stats };
  for (const k of keys) stats[k] += patch[k] ?? 0;
  return { ...s, stats };
};

export function withShop(s: GameState, id: NeighborhoodId, patch: Partial<Shop>): GameState {
  return { ...s, shops: { ...s.shops, [id]: { ...s.shops[id], ...patch } } };
}
