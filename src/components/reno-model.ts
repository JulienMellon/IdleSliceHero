// What the renovation UI says, as plain data (v5.25, card U7): the offer card in the shop's upgrade list, the confirm screen's two columns and the new decor cards.
// Pure: unit-tested in node (the drawing is reno-ui.tsx). Every line is T3's copy (`content/copy/home/renovation.ts`, read with `t`); every number is whole.
import { t } from '../content/copy';
import { RENO_NUMERALS, renoNameKey, type RenoVars } from '../content/copy/home/renovation';
import { cityOf } from '../content/cities';
import { RENO_MAX, RENO_MULT, renoItems, renoShopOf, type RenoShop } from '../content/renovation';
import type { NeighborhoodId } from '../content/types';
import { canRenovate, nextRenoCost, renovate, renoDecorOffer, renoDecorPrice, renoLevel, renovateLock } from '../engine/features/renovation';
import { money, rate } from '../engine/format';
import { perkOf, shopEarnings } from '../engine/economy';
import { type GameState } from '../engine/state';
import { DECOR_BOOST } from '../content/tuning';
import { showPips } from './endgame/mastery-model';

type Numeral = RenoVars['numeral'];
const numeralOf = (level: number): Numeral => RENO_NUMERALS[Math.max(0, Math.min(RENO_MAX, level))];

/** A shop's display name in its city ("Downtown"). */
export const hoodName = (g: Pick<GameState, 'city'>, shop: NeighborhoodId): string => cityOf(g).neighbourhoods.find((n) => n.id === shop)?.name ?? shop;

// ---------- the offer card ----------

/**
 * The card at the top of a shop's upgrade list.
 * hidden: nothing to say yet (the shop has no head, or Nonna is teaching); locked: below three stars, with what is needed; offer: the next renovation, its price on the button;
 * maxed: all three done.
 */
export type RenoOffer =
  | { kind: 'hidden' }
  | { kind: 'locked'; title: string; detail: string }
  | { kind: 'maxed'; title: string; detail: string; label: string }
  | { kind: 'offer'; title: string; level: string; detail: string; label: string; cost: number; canBuy: boolean };

export function renoOffer(g: GameState, shop: NeighborhoodId, teaching = false): RenoOffer {
  const sh = g.shops[shop];
  if (teaching || !sh?.built || !showPips(sh)) return { kind: 'hidden' };
  const level = renoLevel(g, shop);
  const name = hoodName(g, shop);
  if (level >= RENO_MAX) {
    return {
      kind: 'maxed',
      title: t('reno.confirm.level', { numeral: numeralOf(level) }),
      detail: t('reno.confirm.gains.1', { mult: RENO_MULT[level], shop: name }),
      label: t('reno.button.maxed'),
    };
  }
  const cost = nextRenoCost(g, shop);
  const lock = renovateLock(g, shop);
  if (cost === null) return { kind: 'hidden' };
  // the price is the lock's last check: any other lock (the stars, the shop) is a hint, not a button
  if (lock !== null && lock !== 'Not enough cash')
    return { kind: 'locked', title: t('reno.button.offer'), detail: `${t('reno.confirm.level', { numeral: numeralOf(level + 1) })} · ${lock}` };
  return {
    kind: 'offer',
    title: t('reno.offer', { shop: name, mult: RENO_MULT[level + 1] }),
    level: t('reno.confirm.level', { numeral: numeralOf(level + 1) }),
    detail: t('reno.confirm.resets.1'),
    label: `${t('reno.button.offer')} · ${money(cost)}`,
    cost,
    canBuy: canRenovate(g, shop),
  };
}

// ---------- the confirm screen ----------

export interface ConfirmView {
  shop: NeighborhoodId;
  title: string;
  /** "Renovation II". */
  level: string;
  /** D591: the payoff as a hero line: "2x" big, and what it is of ("2x income in Downtown" in full, for the screen reader). */
  hero: { mult: string; line: string };
  /** The left column: what starts over, with each station's level now and after ("Prep 12 → 1"), and what that does to the rate at first ("$12/s → $4/s at first"; null when it does not drop). */
  resets: { head: string; line: string; stations: string[]; rate: string | null };
  /** The right column: what stays, then what the shop gains. */
  keeps: { head: string; lines: string[] };
  gains: { head: string; lines: string[] };
  cost: string;
  /** The confirm button's words: the price, or what is missing. */
  button: string;
  canBuy: boolean;
  cancel: string;
}

const STATIONS = [
  ['prep', 'Prep'],
  ['ovens', 'Ovens'],
  ['counter', 'Counter'],
  ['drivers', 'Drivers'],
  ['tables', 'Tables'],
] as const;

/** U44: the shop's station levels as one string ("12,9,7,5,3"), whole numbers: what the confirm screen reads from the shop's record but the rate line (that is `rateKey`), and it holds still between ticks. */
export const stationLevels = (sh: Pick<GameState['shops'][NeighborhoodId], (typeof STATIONS)[number][0]> | undefined): string =>
  sh ? STATIONS.map(([k]) => Math.floor(sh[k])).join(',') : '';

/** D591: what the shop earns now and right after the renovation (the engine's own reset, priced as if the player could pay), when it is less: "Income $12/s → $4/s at first". */
function rateDrop(g: GameState, shop: NeighborhoodId, cost: number): string | null {
  const r = renovate({ ...g, cash: Math.max(g.cash, cost) }, shop);
  if (!r.ok) return null;
  const now = shopEarnings(g, shop);
  const after = shopEarnings(r.state, shop);
  const [a, b] = [rate(now), rate(after)];
  return after < now && a !== b ? t('reno.confirm.resets.rate', { from: a, to: b }) : null;
}

/** C220: what the confirm screen's rate line reads from the game, as the text it shows ("$12/s"): shopEarnings moves with the grade, a manager and a boost as well as the station levels,
 * so the view's memo is keyed on this too. */
export const rateKey = (g: GameState, shop: NeighborhoodId): string => rate(shopEarnings(g, shop));

/** The confirm screen for the shop's next renovation, or null when it has none (fully renovated, or not in the city). */
export function renoConfirm(g: GameState, shop: NeighborhoodId): ConfirmView | null {
  const sh = g.shops[shop];
  const cost = nextRenoCost(g, shop);
  if (!sh || cost === null) return null;
  const next = renoLevel(g, shop) + 1;
  const items = renoItems(shop, next, cityOf(g));
  const name = hoodName(g, shop);
  const numeral = numeralOf(next);
  const mult = RENO_MULT[next];
  const fixture = items ? t(renoNameKey(items.fixture)) : '';
  const canBuy = canRenovate(g, shop);
  return {
    shop,
    title: t('reno.confirm.title', { shop: name }),
    level: t('reno.confirm.level', { numeral }),
    hero: { mult: `${mult}x`, line: t('reno.confirm.gains.1', { mult, shop: name }) },
    resets: {
      head: t('reno.confirm.resets.head'),
      line: t('reno.confirm.resets.1'),
      stations: STATIONS.map(([k, label]) => `${label} ${Math.floor(sh[k])} → 1`),
      rate: rateDrop(g, shop, cost),
    },
    keeps: { head: t('reno.confirm.keeps.head'), lines: [1, 2, 3, 4].map((i) => t(`reno.confirm.keeps.${i}`)) },
    gains: {
      head: t('reno.confirm.gains.head'),
      lines: [
        t('reno.confirm.gains.1', { mult, shop: name }),
        t('reno.confirm.gains.2', { metal: t(`reno.metal.${next}`) }),
        t('reno.confirm.gains.3', { fixture }),
        t('reno.confirm.gains.4', { n: items?.decor.length ?? 3 }),
      ],
    },
    cost: t('reno.confirm.cost', { cash: money(cost) }),
    button: canBuy ? t('reno.button.confirm', { cash: money(cost) }) : t('reno.button.short', { cash: money(cost) }),
    canBuy,
    cancel: t('reno.button.cancel'),
  };
}

// ---------- the new decor ----------

export interface DecorCardView {
  /** The decor item's id (`reno1-downtown-espresso`). */
  id: string;
  /** Its drawing: the shop's set and the thing's name (`downtown`, `espresso`). */
  set: RenoShop;
  thing: string;
  name: string;
  /** "+10% pizza price": what it adds to this shop. */
  detail: string;
  price: number;
  label: string;
}

/** The decor items a shop can buy now, in the list's order (the ones it has not bought yet). */
export function renoDecorCards(g: GameState, shop: NeighborhoodId): DecorCardView[] {
  const set = renoShopOf(shop, cityOf(g));
  if (!set) return [];
  const out: DecorCardView[] = [];
  const sh = g.shops[shop];
  const pct = Math.round(((sh ? perkOf(shop, sh, cityOf(g))?.decorBoost : undefined) ?? DECOR_BOOST) * 100);
  // the newest level's items first: they are what the player has just earned, and they must be in view when the list opens
  const offer = renoDecorOffer(g, shop);
  const byLevel = [0, 3, 6]
    .filter((i) => i < offer.length)
    .reverse()
    .flatMap((i) => offer.slice(i, i + 3));
  for (const id of byLevel) {
    const price = renoDecorPrice(g, shop, id);
    if (price === null) continue;
    out.push({ id, set, thing: id.split('-').slice(2).join('-'), name: t(renoNameKey(id)), detail: `+${pct}% pizza price`, price, label: money(price) });
  }
  return out;
}
