import { DECOR_KINDS, type DecorKind } from '../content/tuning';
import { CITIES, cityOf, hoodIds, HOME_ID } from '../content/cities';
import {
  BOOST_MAX_AHEAD_MS,
  DAILY_CHESTS,
  DAILY_TASK_COUNT,
  MAX_BOOSTERS,
  MAX_CONCURRENT_BOOSTS,
  PAID_SLOT_CAP,
  TASK_KINDS,
  WEEKLY_TASK_COUNT,
  type TaskKind,
} from '../content/rewards';
import { BONUS, NIGHT_OVEN, ORDER } from '../content/hooks';
import { SETS } from '../content/catalog';
import { migrateRenovation } from '../content/renovation';
import { cosmeticPart } from '../content/endgame';
import type { NeighborhoodId } from '../content/types';
import { int, nat, num, plainRec, rec } from './coerce';
import { seedOf } from './hash';
import { migrateStory } from './story';
import { CHAPTERS_KEY, migrateChapters, migrateChapterSave } from './chapters';
import { FEATURES } from './features/registry';
import { clampWalkInDebt, emptyLine, LINE, type Line } from './pipeline';
import { assertFeatures, finaleId, levelCap } from './economy';
import {
  type ActiveOrder,
  type BonusState,
  ECONOMY,
  ECONOMY_BEFORE_MARKER,
  type GameState,
  type OrderOffer,
  type OrderState,
  type Rewards,
  STAT_KEYS,
  STORE_INTRO_START,
  type SetDone,
  type Shop,
  type Stats,
  TUTORIAL_DONE,
  type Task,
  allHeads,
  firstHood,
  legacyTutorial,
  newGame,
  newRewards,
  newShop,
  newStats,
  starterOwned,
} from './state';

/** A saved line, checked field by field; anything malformed starts empty (keeping the id counter moving). */
function migrateLine(raw: unknown, queued: number): Line {
  const base = emptyLine();
  const jobOf = (v: unknown) => {
    if (!v || typeof v !== 'object') return null;
    const j = v as Record<string, unknown>;
    const n = nat(j.n);
    const total = num(j.total, 0);
    return n > 0 && total > 0 ? { n, total, left: Math.min(total, Math.max(0, num(j.left, 0))) } : null;
  };
  // v3: queued tap batches become pies on the bench
  if (!raw || typeof raw !== 'object') return { ...base, prepped: Math.min(LINE.prepBuffer, Math.ceil(queued)) };
  const l = raw as Record<string, unknown>;
  const deps = Array.isArray(l.departures) ? (l.departures as Record<string, unknown>[]) : [];
  const departures = deps
    .filter((d) => d && typeof d === 'object' && nat(d.n) > 0)
    .slice(0, LINE.maxDepartures)
    .map((d) => {
      const kind = d.kind === 'walkin' ? ('walkin' as const) : ('driver' as const);
      const max = kind === 'walkin' ? LINE.handoffSeconds : LINE.departSeconds;
      return { id: nat(d.id), kind, n: nat(d.n), cash: Math.max(0, num(d.cash, 0)), left: Math.min(max, Math.max(0, num(d.left, 0))) };
    });
  return {
    prep: jobOf(l.prep),
    oven: jobOf(l.oven),
    counter: jobOf(l.counter),
    prepped: nat(l.prepped),
    baked: nat(l.baked),
    boxed: nat(l.boxed),
    driverBusy: Math.min(LINE.driverLap, Math.max(0, num(l.driverBusy, 0))),
    walkinBusy: Math.min(LINE.walkinLap, Math.max(0, num(l.walkinBusy, 0))),
    departures,
    walkInDebt: clampWalkInDebt(num(l.walkInDebt, 0)),
    // ids only grow, so the scene's "highest id seen" never misses a pop (C69)
    nextId: Math.max(1, nat(l.nextId), ...departures.map((d) => d.id + 1)),
  };
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const dateKey = (v: unknown) => (typeof v === 'string' && DATE_KEY.test(v) ? v : '');
const MAX_MULT = 100;

function migrateTasks(v: unknown, max: number): Task[] {
  if (!Array.isArray(v)) return [];
  const out: Task[] = [];
  for (const x of v.slice(0, max)) {
    if (!x || typeof x !== 'object') continue;
    const t = x as Record<string, unknown>;
    if (!TASK_KINDS.includes(t.kind as TaskKind)) continue;
    const target = int(t.target, 0, 0);
    if (target < 1) continue;
    out.push({ kind: t.kind as TaskKind, target, base: Math.max(0, num(t.base, 0)), claimed: !!t.claimed });
  }
  return out;
}

/** Saved `setsDone`: known set ids only, each once, in saved order (v5.24); anything else is dropped. */
function migrateSetsDone(raw: unknown, now: number): SetDone[] {
  if (!Array.isArray(raw)) return [];
  const out: SetDone[] = [];
  for (const x of raw as unknown[]) {
    const e = rec(x) ?? {};
    if (typeof e.set === 'string' && SETS.some((s) => s.id === e.set) && !out.some((o) => o.set === e.set))
      out.push({ set: e.set, at: Math.min(now + 400 * 86400_000, Math.max(0, num(e.at, 0))) });
  }
  return out;
}

/** Saved rewards, checked field by field; anything malformed falls back to its empty value (v4 saves have none). */
function migrateRewards(raw: unknown, now: number): Rewards {
  const base = newRewards();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  const daily = migrateTasks(r.daily, DAILY_TASK_COUNT);
  const weekly = migrateTasks(r.weekly, WEEKLY_TASK_COUNT);
  const g = rec(r.gift) ?? {};
  const chests = Array.isArray(r.chests) ? (r.chests as unknown[]) : [];
  const boosters = (Array.isArray(r.boosters) ? (r.boosters as unknown[]) : []).slice(0, MAX_BOOSTERS).flatMap((x) => {
    const b = rec(x) ?? {};
    const seconds = num(b.seconds, 0);
    return seconds > 0 ? [{ mult: Math.min(MAX_MULT, Math.max(1, num(b.mult, 1))), seconds: Math.min(30 * 86400, seconds) }] : [];
  });
  const boosts = (Array.isArray(r.boosts) ? (r.boosts as unknown[]) : []).slice(0, MAX_CONCURRENT_BOOSTS).flatMap((x) => {
    const b = rec(x) ?? {};
    const until = num(b.until, 0);
    return until > 0
      ? [
          {
            mult: Math.min(MAX_MULT, Math.max(1, num(b.mult, 1))),
            until: Math.min(until, now + BOOST_MAX_AHEAD_MS),
            source: typeof b.source === 'string' ? b.source.slice(0, 40) : 'boost',
          },
        ]
      : [];
  });
  const cosmetics = Array.isArray(r.cosmetics)
    ? [...new Set((r.cosmetics as unknown[]).filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 40))].slice(0, 200)
    : [];
  // worn: a save from before worn cosmetics wore everything it owned, so it keeps doing so (the latest of each part)
  const savedWorn = Array.isArray(r.worn) ? (r.worn as unknown[]).filter((x): x is string => typeof x === 'string' && cosmetics.includes(x)) : cosmetics;
  const worn: string[] = [];
  for (const id of savedWorn) if (!worn.includes(id)) worn.splice(0, worn.length, ...worn.filter((w) => cosmeticPart(w) !== cosmeticPart(id)), id);
  return {
    // a set with no usable tasks is dropped with its day, so the next refresh rolls a fresh one
    day: daily.length ? dateKey(r.day) : '',
    daily: dateKey(r.day) ? daily : [],
    points: int(r.points, 0, 0, 1000),
    chests: DAILY_CHESTS.map((_, i) => chests[i] === true),
    rerollUsed: !!r.rerollUsed,
    week: weekly.length ? dateKey(r.week) : '',
    weekly: dateKey(r.week) ? weekly : [],
    weeklyChest: !!r.weeklyChest,
    gift: { streak: int(g.streak, 0, 0, 30), last: dateKey(g.last), saveUsed: !!g.saveUsed, cycle: int(g.cycle, 0, 0, 100000) },
    giftShownDay: dateKey(r.giftShownDay),
    diamonds: int(r.diamonds, 0, 0, 1e9),
    boosters,
    boosts,
    // a corrupt far-future value would be a free boost for good: the slot holds at most PAID_SLOT_CAP
    paidUntil: Math.min(now + PAID_SLOT_CAP * 1000, Math.max(0, num(r.paidUntil, 0))),
    cosmetics,
    setsDone: migrateSetsDone(r.setsDone, now),
    worn,
    // a corrupt far-future value would lock rewards for good; a year of rollback headroom is plenty
    lastSeen: Math.min(now + 400 * 86400_000, Math.max(0, num(r.lastSeen, 0))),
  };
}

function migrateStats(raw: unknown): Stats {
  const r = rec(raw) ?? {};
  const stats = newStats();
  for (const k of STAT_KEYS) stats[k] = int(r[k], 0, 0);
  return stats;
}

/**
 * The golden pizza's saved schedule. A new session starts its first pizza BONUS.firstAtPlay seconds in (never sooner,
 * and a saved value far in the future is pulled back to the longest gap). The one on screen when the game closed is
 * kept for its remaining flight; bonus.ts `bonusAway` takes the time away off it.
 */
function migrateBonus(raw: unknown, play: number, now: number): BonusState {
  const b = rec(raw) ?? {};
  const until = num(b.until, 0);
  return {
    seed: int(b.seed, seedOf(now), 0, 2147483647),
    spawned: int(b.spawned, 0, 0, 1e9),
    next: Math.min(play + Math.max(BONUS.gapMax, BONUS.firstAtPlay), Math.max(play + BONUS.firstAtPlay, num(b.next, 0))),
    until: until > play ? Math.min(until, play + BONUS.visibleSeconds) : 0,
  };
}

/**
 * The saved orders: the next-offer time (a new session waits ORDER.firstOfferAtPlay), the order in progress and the
 * offer on the table, each with the seconds it has left. Anything malformed is dropped; orders.ts `returnFromAway`
 * takes the time away off them. The result flash is never saved.
 */
function migrateOrders(raw: unknown, play: number, now: number, shops: Record<NeighborhoodId, Shop>): OrderState {
  const o = rec(raw) ?? {};
  const hoodOf = (v: unknown) => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(shops, v) ? v : null);
  const variantOf = (v: unknown): 0 | 1 => (v === 1 ? 1 : 0);
  const offerRaw = rec(o.offer);
  const activeRaw = rec(o.active);
  const offerHood = offerRaw ? hoodOf(offerRaw.hood) : null;
  const activeHood = activeRaw ? hoodOf(activeRaw.hood) : null;
  const offer: OrderOffer | null =
    offerRaw && offerHood && shops[offerHood].built && num(offerRaw.left, 0) > 0 && int(offerRaw.target, 0, 0) >= 1
      ? {
          hood: offerHood,
          target: int(offerRaw.target, 0, 0, 1e15),
          left: Math.min(ORDER.offerWaitSeconds, num(offerRaw.left, 0)),
          variant: variantOf(offerRaw.variant),
        }
      : null;
  const active: ActiveOrder | null =
    activeRaw && activeHood && shops[activeHood].built && num(activeRaw.left, 0) > 0 && int(activeRaw.target, 0, 0) >= 1
      ? {
          hood: activeHood,
          target: int(activeRaw.target, 0, 0, 1e15),
          // never ahead of the shop's own count, so a corrupt value can't finish the order for free
          startSold: Math.min(shops[activeHood].sold, int(activeRaw.startSold, 0, 0)),
          left: Math.min(ORDER.windowSeconds, num(activeRaw.left, 0)),
          variant: variantOf(activeRaw.variant),
        }
      : null;
  return {
    seed: int(o.seed, seedOf(now + 7919), 0, 2147483647),
    made: int(o.made, 0, 0, 1e9),
    nextAt: Math.min(play + Math.max(ORDER.gapSeconds, ORDER.firstOfferAtPlay), Math.max(play + ORDER.firstOfferAtPlay, num(o.nextAt, 0))),
    // one thing at a time: an order in progress wins over an offer
    offer: active ? null : offer,
    active,
    result: null,
  };
}

/** C217: does `migrate` replace this save with a new game? True for a save that is not an object and for one made under an older economy (v5.25: a full reset). The store's `load` asks it too, to return the standing IAP grants. */
export function isEconomyReset(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object') return true;
  return int((raw as Record<string, unknown>).economy, ECONOMY_BEFORE_MARKER, 0) < ECONOMY;
}

/** Load any save (v1 single-shop, v2, v3, v4, v5 or v6) over a fresh game so missing fields get defaults. */
export function migrate(raw: unknown, now: number): GameState {
  if (isEconomyReset(raw)) return newGame(now);
  const r = raw as Record<string, unknown>;
  // a save from before cities has no `city`: it is the home city's. An id this build does not know loads as home too.
  const city = cityOf({ city: typeof r.city === 'string' && Object.prototype.hasOwnProperty.call(CITIES, r.city) ? r.city : HOME_ID });
  const base = newGame(now, city.id);
  const ids = hoodIds(city);
  const first = firstHood(city);
  const seen = Array.isArray(r.seenScenes) ? (r.seenScenes as unknown[]).filter((x): x is string => typeof x === 'string') : [];
  const game: GameState = {
    ...base,
    economy: int(r.economy, ECONOMY, 0),
    cash: Math.max(0, num(r.cash, 0)),
    totalEarned: Math.max(0, num(r.totalEarned, 0)),
    vehicle: int(r.vehicle, 0, 0, city.fit.vehicles.length - 1),
    active: ids.includes(r.active as NeighborhoodId) ? (r.active as NeighborhoodId) : first,
    dronesUnlocked: !!r.dronesUnlocked,
    cityComplete: !!r.cityComplete,
    seenScenes: seen,
    // Saves from before the badge existed: treat everything already seen as viewed.
    scrapbookViewed: int(r.scrapbookViewed, seen.length, 0),
    lastSavedAt: num(r.lastSavedAt, now),
    playSeconds: Math.max(0, num(r.playSeconds, 0)),
    sceneAt:
      r.sceneAt && typeof r.sceneAt === 'object'
        ? Object.fromEntries(
            Object.entries(r.sceneAt as Record<string, unknown>).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1])),
          )
        : {},
    rewards: migrateRewards(r.rewards, now),
    stats: migrateStats(r.stats),
    renovation: migrateRenovation(r.renovation, city),
  };
  if (r.shops && typeof r.shops === 'object') {
    for (const id of ids) {
      const s = (r.shops as Record<string, Record<string, unknown>>)[id];
      if (!s || typeof s !== 'object') continue;
      const managed = !!s.managed;
      const h = (s.heads ?? {}) as Record<string, unknown>;
      game.shops[id] = {
        built: id === first || !!s.built,
        managed,
        // v3 saves: a managed shop already ran every station, so it keeps all three heads
        heads: managed ? allHeads() : { prep: !!h.prep, oven: !!h.oven, counter: !!h.counter },
        prep: int(s.prep, 1, 1),
        ovens: int(s.ovens, 1, 1),
        grade: int(s.grade, 0, 0, city.fit.ovenGrades.length - 1),
        counter: int(s.counter, 1, 1),
        drivers: int(s.drivers, 1, 1),
        tables: int(s.tables, 1, 1),
        footprint: int(s.footprint, 0, 0, city.fit.footprints.length - 1),
        line: migrateLine(s.line, Math.max(0, num(s.queued, 0))),
        decor: Object.fromEntries(DECOR_KINDS.map((k) => [k, int((s.decor as Record<string, unknown> | undefined)?.[k], 0, 0, 3)])) as Record<
          DecorKind,
          number
        >,
        sold: Math.floor(Math.max(0, num(s.sold, 0))),
        // v2 saves: a finale already seen earns its perk (v3.7)
        perk: !!s.perk || (!!city.perks[id] && seen.includes(finaleId(id))),
      };
    }
  } else {
    // v1 save: one shop delivering to several neighborhoods. Its oven and drivers become Downtown's,
    // and every neighborhood it delivered to gets a starter pizzeria.
    const unlocked = Array.isArray(r.unlocked) ? (r.unlocked as string[]) : [];
    const delivered = (r.delivered ?? {}) as Record<string, number>;
    for (const id of ids) {
      if (id === first || unlocked.includes(id)) game.shops[id] = { ...newShop(true), sold: Math.floor(Math.max(0, num(delivered[id], 0))) };
    }
    const d = game.shops[first];
    d.ovens = Math.min(levelCap(d), int(r.ovenLevel, 1, 1));
    d.drivers = int(r.drivers, 1, 1);
    d.managed = !!r.autoBake;
    if (d.managed) d.heads = allHeads();
  }
  game.shops[first].built = true;
  if (!game.shops[game.active].built) game.active = first;
  // saves from before the tutorial: anyone who has sold pizza (or has Nonna running Downtown) skips it
  const veteran = game.shops[first].sold > 0 || game.shops[first].managed;
  // a save from before v7 counts the old nine steps: renumber it; a v7 save keeps its own
  const oldSteps = num(r.saveVersion, 0) < 7;
  game.tutorial = oldSteps ? legacyTutorial(int(r.tutorial, veteran ? 10 : 0, 0, 10)) : int(r.tutorial, veteran ? TUTORIAL_DONE : 0, 0, TUTORIAL_DONE);
  // a first shop that runs itself is past the shop's steps, whatever step the save was at (no overlay is drawn on it, so a look step could never end): on to the Store intro
  if (game.tutorial >= 1 && game.tutorial < STORE_INTRO_START && game.shops[first].managed) game.tutorial = STORE_INTRO_START;
  // v5.23 (E6): a save done before the Store intro existed (16 = done) sees the intro once, unless it already owns the Starter Pack. The Shop is not open on a
  // load, so a save closed in the middle of the Starter card (17) lights the Store chip again.
  if (game.tutorial >= STORE_INTRO_START && game.tutorial < TUTORIAL_DONE) game.tutorial = starterOwned(game) ? TUTORIAL_DONE : STORE_INTRO_START;
  game.bonus = migrateBonus(r.bonus, game.playSeconds, now);
  game.order = migrateOrders(r.order, game.playSeconds, now, game.shops);
  // saves from before the night oven have none: the base cap
  game.nightOven = int(r.nightOven, 0, 0, NIGHT_OVEN.capSeconds.length - 1);
  // feature slices: a save without `x` (or without a feature's key) gets that feature's defaults. A key no feature owns is kept as it
  // was (C117): a registry that is empty or short (a module loaded in the wrong order, a feature behind a flag) must not delete a
  // player's saved layer state at the next save.
  const savedX = plainRec(r.x) ?? {};
  assertFeatures();
  game.x = { ...savedX, ...Object.fromEntries(FEATURES.map((f) => [f.key, f.migrate(savedX[f.key], now, city)])) };
  // the chapters' progress (v5.21) is no feature's slice: it is there once there is something to keep, checked field by field
  const chapters = migrateChapterSave(savedX[CHAPTERS_KEY]);
  if (chapters) game.x[CHAPTERS_KEY] = chapters;
  else delete game.x[CHAPTERS_KEY];
  const fromVersion = num(r.saveVersion, 0);
  return migrateChapters(migrateStory(game, fromVersion), fromVersion);
}
