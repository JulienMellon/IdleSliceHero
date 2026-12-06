import { DECOR_TIER_COST, type DecorKind, type NeighborhoodDef } from '../content/tuning';
import { t } from '../content/copy';
import { cityOf } from '../content/cities';
import type { Chapter } from '../content/cities/types';
import { auctionMult, LAYER_KEYS } from '../content/layers';
import type { NeighborhoodId } from '../content/types';
import { buildChapter, chapterNumber } from './chapters';
import { nextTap, rushLine, tapStation as lineTap, type Station } from './pipeline';
import { HEAD_OF, type Upgrade, automationOf, def, featureMults, founderCountdownText, isHeadUpgrade, lineRates, upgradeCostOf, upgradeLock } from './economy';
import { type GameState, type Shop, allHeads, bump, withShop } from './state';

// ---------- Purchases ----------

export type BuyResult = { ok: true; state: GameState } | { ok: false; reason: string };

/**
 * X2 (v5.19-test): free buys. Module state like the clock offset: `setFreeBuys` does nothing unless the test build's switch is on (written out in
 * full so the normal build folds it to a no-op), so in the normal build the flag is always false and `canAfford`/`pay` are exactly the A36 rule.
 */
let freeBuys = false;
export function setFreeBuys(on: boolean): void {
  if (process.env.EXPO_PUBLIC_TEST_MODE === '1') freeBuys = on;
}
/** Whether free buys are on (the test panel's toggle reads it; always false in the normal build). */
export const freeBuysOn = (): boolean => freeBuys;

/** A36: the one affordability rule, for every model and view. A null cost (maxed, locked, nothing to buy) is never affordable. With free buys on (test build) any cost is. */
export const canAfford = (s: Pick<GameState, 'cash'>, cost: number | null | undefined): boolean => cost != null && (freeBuys || s.cash >= cost);

/** A36: the one way cash is spent: the state with the price taken out, or the refusal. With free buys on, the state comes back as it was (`totalEarned` and `stats` are never touched either way). */
export function pay(s: GameState, cost: number): BuyResult {
  if (!canAfford(s, cost)) return { ok: false, reason: 'Not enough cash' };
  if (freeBuys) return { ok: true, state: s };
  return { ok: true, state: { ...s, cash: s.cash - cost } };
}

/** X2: the diamonds' affordability rule, beside the cash one (diamonds live at `rewards.diamonds`); free buys apply to it too. */
export const canAffordDiamonds = (s: Pick<GameState, 'rewards'>, n: number | null | undefined): boolean => n != null && (freeBuys || s.rewards.diamonds >= n);

/** X2: spend `n` diamonds: the state with them taken out, or the refusal. With free buys on, the state comes back as it was. */
export function payDiamonds(s: GameState, n: number): BuyResult {
  if (!canAffordDiamonds(s, n)) return { ok: false, reason: 'Not enough diamonds' };
  if (freeBuys) return { ok: true, state: s };
  return { ok: true, state: { ...s, rewards: { ...s.rewards, diamonds: s.rewards.diamonds - n } } };
}

export function buyUpgrade(s: GameState, id: NeighborhoodId, what: Upgrade): BuyResult {
  const lock = upgradeLock(s, id, what);
  if (lock) return { ok: false, reason: lock };
  const cost = upgradeCostOf(s, id, what);
  if (cost === null) return { ok: false, reason: 'Maxed out' };
  const r = pay(s, cost);
  if (!r.ok) return r;
  const shop = s.shops[id];
  const patch: Partial<Shop> =
    what === 'grade'
      ? { grade: shop.grade + 1 }
      : what === 'expand'
        ? { footprint: shop.footprint + 1 }
        : what === 'manager'
          ? { managed: true, heads: allHeads() }
          : isHeadUpgrade(what)
            ? { heads: { ...shop.heads, [HEAD_OF[what]]: true } }
            : { [what]: shop[what] + 1 };
  const hired = what === 'manager' || isHeadUpgrade(what);
  return { ok: true, state: bump(withShop(r.state, id, patch), { upgrades: 1, ovens: what === 'ovens' || what === 'grade' ? 1 : 0, hires: hired ? 1 : 0 }) };
}

export function nextToBuild(s: GameState): NeighborhoodDef | null {
  return cityOf(s).neighbourhoods.find((n) => !s.shops[n.id].built) ?? null;
}

/** A45: why a lot cannot be built now. `kind` says which rule holds it, so a caller switches on it and never matches the words. */
export type BuildLockReason =
  | { kind: 'foreign'; text: string }
  | { kind: 'built'; text: string }
  | { kind: 'previous'; text: string }
  | { kind: 'founder'; text: string }
  | { kind: 'chapter'; text: string; chapter: Chapter };

/** The rule that holds a lot back (null: it can be built). The words are `buildLock`'s. */
export function buildLockReason(s: GameState, id: NeighborhoodId): BuildLockReason | null {
  const hoods = cityOf(s).neighbourhoods;
  const idx = hoods.findIndex((n) => n.id === id);
  // an id from another city (a caller that walks the home list with a Boston save in hand) has no shop here: it is not buildable, and must not throw
  if (idx < 0) return { kind: 'foreign', text: 'Not in this city' };
  if (s.shops[id].built) return { kind: 'built', text: 'Built' };
  if (idx > 0 && !s.shops[hoods[idx - 1].id].built) return { kind: 'previous', text: `Build in ${hoods[idx - 1].name} first` };
  // The first shop stops earning once the founder's tutorial is skipped past; keep the player there until she takes over (the second shop is the one that waits).
  if (idx === 1 && !s.seenScenes.includes(cityOf(s).fit.takeover.sceneId)) return { kind: 'founder', text: founderCountdownText(s) };
  // v5.21 (E1b): the next shop waits for the story of the one before it (the chapter whose tasks need that shop), so a chapter never stalls behind a shop built too early
  const held = buildChapter(s, id);
  if (held) return { kind: 'chapter', text: t('chapter.buildLocked', { n: chapterNumber(s, held) }, s.city), chapter: held };
  return null;
}

export const buildLock = (s: GameState, id: NeighborhoodId): string | null => buildLockReason(s, id)?.text ?? null;

export function buildShop(s: GameState, id: NeighborhoodId): BuyResult {
  const lock = buildLock(s, id);
  if (lock) return { ok: false, reason: lock };
  const r = pay(s, def(id, cityOf(s)).buildCost);
  if (!r.ok) return r;
  return { ok: true, state: bump({ ...withShop(r.state, id, { built: true }), active: id }, { builds: 1 }) };
}

// ---------- The bid (the city's finale that is a purchase: Pier 9 at home, `CityDef.bid`) ----------

/** The bid is on offer once "Man Overboard" (waterfront-3b, which plays at the same pizza count) has played and Waterfront has sold enough pizzas. */
export function bidAvailable(s: GameState): boolean {
  const bid = cityOf(s).bid;
  if (!bid) return false;
  const w = s.shops[bid.hood];
  return w.built && !w.perk && s.seenScenes.includes(bid.afterScene) && w.sold >= bid.unlockPizzas;
}

/** What the bid costs now: the base bid times the live auction's multiplier (features/layers/waterfront-boats.ts `pier9AuctionMult`, the same number from the saved state: content/layers.ts). */
export const bidPrice = (s: GameState): number =>
  Math.ceil((cityOf(s).bid?.cost ?? 0) * auctionMult((s.x?.[LAYER_KEYS.boats] as { openedAt?: number } | undefined)?.openedAt ?? -1, s.playSeconds));

/** Place the bid (Pier 9: win the dock for Marisol): spends it and earns the bid shop's perk, which plays the finale. */
export function placeBid(s: GameState): BuyResult {
  const bid = cityOf(s).bid;
  if (!bid) return { ok: false, reason: t('bid.refused.none', {}, cityOf(s).id) };
  const vars = { bid: bid.name };
  if (s.shops[bid.hood].perk) return { ok: false, reason: t('bid.refused.saved', vars, cityOf(s).id) };
  if (!bidAvailable(s)) return { ok: false, reason: t('bid.refused.closed', vars, cityOf(s).id) };
  const r = pay(s, bidPrice(s));
  return r.ok ? { ok: true, state: withShop(r.state, bid.hood, { perk: true }) } : r;
}

/** Why the next delivery vehicle can't be bought yet (other than cash), or null when it can. */
export type VehicleLock = { kind: 'maxed' } | { kind: 'story'; storyOf: 'priya' };

export function nextVehicleLock(s: GameState): VehicleLock | null {
  const next = s.vehicle + 1;
  const vehicles = cityOf(s).fit.vehicles;
  if (next >= vehicles.length) return { kind: 'maxed' };
  if (vehicles[next].id === 'drone' && !s.dronesUnlocked) return { kind: 'story', storyOf: 'priya' };
  return null;
}

/** Player-facing text for a vehicle lock. */
export function vehicleLockLabel(lock: VehicleLock) {
  return lock.kind === 'maxed' ? 'Top tier' : 'Unlocks in Priya’s story';
}

export function buyVehicle(s: GameState): BuyResult {
  const lock = nextVehicleLock(s);
  if (lock) return { ok: false, reason: vehicleLockLabel(lock) };
  const r = pay(s, cityOf(s).fit.vehicles[s.vehicle + 1].cost);
  return r.ok ? { ok: true, state: bump({ ...r.state, vehicle: s.vehicle + 1 }, { fleet: 1 }) } : r;
}

export type TapOutcome = { ok: true; state: GameState } | { ok: false; reason: string };

/** Tap one station of a pizzeria (prep → oven → counter). */
export function tapStation(s: GameState, id: NeighborhoodId, st: Station): TapOutcome {
  const shop = s.shops[id];
  if (!shop.built) return { ok: false, reason: 'Build this pizzeria first' };
  const city = cityOf(s);
  if (automationOf(shop)[st]) return { ok: false, reason: shop.managed ? 'Your manager has it covered' : `${city.heads[id][st]} has it covered` };
  const r = lineTap(shop.line, st, lineRates(id, shop, s.vehicle, 1, featureMults(s, id, s.lastSavedAt), city), automationOf(shop));
  return r.ok ? { ok: true, state: withShop(s, id, { line: r.line }) } : r;
}

/** The station a tap on the shop should run next (null when nothing can start). */
export const nextStation = (shop: Shop): Station | null => nextTap(shop.line, automationOf(shop));

/**
 * A tap on the whole pizzeria. With a GM it's a rush (every running job finishes a little sooner; cash still
 * only arrives with departures). Without one it taps the next station that can start.
 */
export function tapShop(s: GameState, id: NeighborhoodId): GameState {
  const shop = s.shops[id];
  if (!shop.built) return s;
  if (shop.managed) return withShop(s, id, { line: rushLine(shop.line) });
  const st = nextStation(shop);
  if (!st) return s;
  const r = tapStation(s, id, st);
  return r.ok ? r.state : s;
}

// ---------- Decor ----------

export function decorCost(s: GameState, id: NeighborhoodId, kind: DecorKind): number | null {
  const tier = s.shops[id].decor[kind];
  return tier >= 3 ? null : Math.ceil(DECOR_TIER_COST[tier] * def(id, cityOf(s)).costMult);
}

export function buyDecor(s: GameState, id: NeighborhoodId, kind: DecorKind): BuyResult {
  const shop = s.shops[id];
  if (!shop.built) return { ok: false, reason: 'Build this pizzeria first' };
  const cost = decorCost(s, id, kind);
  if (cost === null) return { ok: false, reason: 'Fully decorated' };
  const r = pay(s, cost);
  if (!r.ok) return r;
  return { ok: true, state: bump(withShop(r.state, id, { decor: { ...shop.decor, [kind]: shop.decor[kind] + 1 } }), { decor: 1 }) };
}
