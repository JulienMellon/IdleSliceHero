// The two reward moments (v5.25, card U7): a renovation, and a free gift opened. Each is a plan (the words and the numbers, fixed when it starts) and a frame
// (what is on screen `ms` into it). Pure: unit-tested in node; the drawing and the timers are reno-ui.tsx. Every number a frame shows is a whole number.
import { t } from '../content/copy';
import { RENO_NUMERALS, type RenoVars } from '../content/copy/home/renovation';
import { cityOf } from '../content/cities';
import { RENO_MULT } from '../content/renovation';
import type { HeadKind } from '../content/tuning';
import type { NeighborhoodId } from '../content/types';
import { money } from '../engine/format';
import { firstHood, type GameState } from '../engine/game';
import { countUpValue } from './offline-model';
import { hoodName } from './reno-model';

/** The beats of a moment, in ms from its start. */
export const MOMENT = {
  /** The renovation plaque drops in over this long. */
  plaqueMs: 600,
  /** The multiplier starts to count after the plaque has landed, one whole step every `stepMs`. */
  countAt: 800,
  stepMs: 420,
  /** After the count: the coins leave, then the bark, then the button. */
  coinsAfter: 250,
  barkAfter: 450,
  buttonAfter: 600,
  /** The gift: the lid is off by `openMs`, then the cash (and the diamonds) count up over `giftCountMs`. */
  openMs: 500,
  giftCountMs: 1200,
  /** A moment closes itself this long after its button appears (the button is always there to take it sooner). */
  autoCloseMs: 9000,
} as const;

/** Coins sent to the cash display, and the gap between them (the layer shows three at a time). */
export const MOMENT_COINS = 3;
export const COIN_GAP_MS = 140;

// C214: a moment covered by a story scene or the welcome-back popup unmounts, and uncovering it mounts it again. Its one-shot effects (the haptic, each coin,
// the cash kick) are recorded here by key, so the second mount does not replay them; the key is forgotten when the moment closes.
const fired = new Set<string>();
const MAX_FIRED = 64;
/** True the first time `key`'s `part` ("haptic", "coin0") is asked for, false after: the caller does the effect only on true. */
export function fireOnce(key: string, part: string): boolean {
  const id = `${key}:${part}`;
  if (fired.has(id)) return false;
  fired.add(id);
  // C219: gift keys are one per claim and are only forgotten on a close; a moment that never closed does not grow the set without end
  if (fired.size > MAX_FIRED) fired.delete(fired.values().next().value as string);
  return true;
}
/** A moment is over: its one-shots may fire again for the next moment with the same key. */
export function forgetMoment(key: string): void {
  for (const id of [...fired]) if (id.startsWith(`${key}:`)) fired.delete(id);
}
/** C219: forget every moment whose key starts with `prefix` ("reno-"). A moment that went away without closing (the game was replaced under it) leaves its keys behind; the reno key
 * is the same for the same shop and level, so the next such renovation would play silent. A new renovation's plan clears them, so its key is stamped per moment. */
export function forgetMoments(prefix: string): void {
  for (const id of [...fired]) if (id.startsWith(prefix)) fired.delete(id);
}

/** Who speaks a bark: a head of the first shop (by station), or Nonna. */
export type Speaker = { who: 'nonna'; name: string } | { who: 'head'; kind: HeadKind; name: string };
export interface Bark {
  speaker: Speaker;
  text: string;
}

/** Barks 1 to 3 of a renovation: Marco (prep), Lucia (oven), Benny (counter). Barks 1 to 3 of a gift: Nonna (always), Marco (prep), Benny (counter). */
const RENO_BARK_HEAD: readonly HeadKind[] = ['prep', 'oven', 'counter'];
const GIFT_BARK_HEAD: readonly (HeadKind | null)[] = [null, 'prep', 'counter'];

function headBark(g: GameState, key: string, kind: HeadKind): Bark | null {
  const city = cityOf(g);
  const first = firstHood(city);
  // a head speaks only once it is hired
  if (!g.shops[first]?.heads[kind]) return null;
  const name = city.heads[first]?.[kind];
  return name ? { speaker: { who: 'head', kind, name }, text: t(key, {}, g.city) } : null;
}

/** The renovation's bark for `level`: the head of that number, once hired (null before). */
export const renoBark = (g: GameState, level: number): Bark | null => {
  const i = Math.max(1, Math.min(3, level));
  return headBark(g, `reno.bark.${i}`, RENO_BARK_HEAD[i - 1]);
};

/** The gift's bark for the gift that was just claimed (`count`th): Nonna's, Marco's, Benny's in turn; a head not hired yet hands it to Nonna. */
export function giftBark(g: GameState, count: number): Bark {
  const i = (((Math.max(1, Math.floor(count)) - 1) % 3) + 1) as 1 | 2 | 3;
  const kind = GIFT_BARK_HEAD[i - 1];
  const head = kind ? headBark(g, `gift.bark.${i}`, kind) : null;
  return head ?? { speaker: { who: 'nonna', name: 'Nonna' }, text: t('gift.bark.1', {}, g.city) };
}

// ---------- the renovation ----------

export interface RenoPlan {
  kind: 'reno';
  shop: NeighborhoodId;
  shopName: string;
  level: 1 | 2 | 3;
  numeral: RenoVars['numeral'];
  /** The plaque's own words ("Downtown · I · Built by hand"). */
  plaque: string;
  /** "Bronze plaque up! 2x income". */
  banner: string;
  /** The multiplier counts from `from` to `to` (x1 to xN). */
  from: number;
  to: number;
  bark: Bark | null;
  done: string;
}

/** The plan of a renovation that just happened (`g` is the state after it, so the heads it speaks through are the shop's now). */
export function renoPlan(g: GameState, shop: NeighborhoodId, level: 1 | 2 | 3): RenoPlan {
  const name = hoodName(g, shop);
  const to = RENO_MULT[level];
  // C219: a renovation starts only when no moment is up, so any reno key still recorded is a stale one from a moment that never closed
  forgetMoments('reno-');
  return {
    kind: 'reno',
    shop,
    shopName: name,
    level,
    numeral: RENO_NUMERALS[level],
    plaque: t(`reno.plaque.${level}`, { shop: name }),
    banner: t(`reno.banner.${level}`, { mult: to, shop: name }),
    from: 1,
    to,
    bark: renoBark(g, level),
    done: t('reno.button.done'),
  };
}

// ---------- the gift ----------

export interface GiftPlan {
  kind: 'gift';
  cash: number;
  diamonds: number;
  /** "Free gift! +$120" (or with the diamonds): shown once the count has landed. */
  banner: string;
  bark: Bark;
  done: string;
}

/** The plan of a gift that was just claimed (`count`: how many gifts the player has claimed, this one included). */
export function giftPlan(g: GameState, claimed: { cash: number; diamonds: number }, count: number): GiftPlan {
  const cash = Math.max(0, Math.floor(claimed.cash));
  const diamonds = Math.max(0, Math.floor(claimed.diamonds));
  return {
    kind: 'gift',
    cash,
    diamonds,
    banner: diamonds > 0 ? t('gift.banner.both', { cash: money(cash), diamonds }, g.city) : t('gift.banner.cash', { cash: money(cash) }, g.city),
    bark: giftBark(g, count),
    done: t('reno.button.done'),
  };
}

// ---------- frames ----------

/** What is on screen `ms` into a moment. */
export interface Frame {
  /** The plaque / the lid, 0 (not there) to 1 (landed). */
  entry: number;
  /** The multiplier shown (renovation) as a whole number, or the cash and diamonds counted so far (gift). */
  mult: number;
  cash: number;
  diamonds: number;
  /** The coins have left. */
  coins: boolean;
  /** The bark's bubble is up. */
  bark: boolean;
  /** The words under the numbers ("Bronze plaque up!", "Free gift! +$120") are up. */
  banner: boolean;
  /** The button is up: the moment can be closed. */
  button: boolean;
}

const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

/** When the count ends (ms from the start). */
export function countEnd(plan: RenoPlan | GiftPlan): number {
  return plan.kind === 'reno' ? MOMENT.countAt + Math.max(0, plan.to - plan.from - 1) * MOMENT.stepMs : MOMENT.openMs + MOMENT.giftCountMs;
}

/** When the button comes up (ms from the start): the moment can be closed from here, and closes itself `MOMENT.autoCloseMs` later. */
export const buttonAt = (plan: RenoPlan | GiftPlan): number => countEnd(plan) + MOMENT.coinsAfter + MOMENT.buttonAfter;

/** The ms at which coin `i` (0 to `MOMENT_COINS - 1`) leaves the moment for the cash display. */
export const coinAt = (plan: RenoPlan | GiftPlan, i: number): number =>
  (plan.kind === 'gift' ? MOMENT.openMs : countEnd(plan) + MOMENT.coinsAfter) + i * COIN_GAP_MS;

/** The frame `ms` into a moment. */
export function frameAt(plan: RenoPlan | GiftPlan, ms: number): Frame {
  const end = countEnd(plan);
  const coinsOut = ms >= coinAt(plan, 0);
  const bark = plan.bark !== null && ms >= end + MOMENT.barkAfter;
  const button = ms >= buttonAt(plan);
  if (plan.kind === 'reno') {
    // x1 until the count starts, then one whole step per `stepMs`: x2, x3, x4
    const steps = Math.max(0, plan.to - plan.from);
    const done = ms < MOMENT.countAt ? 0 : Math.min(steps, Math.floor((ms - MOMENT.countAt) / MOMENT.stepMs) + 1);
    return {
      entry: clamp01(ms / MOMENT.plaqueMs),
      mult: plan.from + done,
      cash: 0,
      diamonds: 0,
      coins: coinsOut,
      bark,
      banner: ms >= end,
      button,
    };
  }
  const into = ms - MOMENT.openMs;
  return {
    entry: clamp01(ms / MOMENT.openMs),
    mult: 0,
    cash: Math.floor(countUpValue(plan.cash, into, MOMENT.giftCountMs)),
    diamonds: Math.floor(countUpValue(plan.diamonds, into, MOMENT.giftCountMs)),
    coins: coinsOut,
    bark,
    banner: ms >= end,
    button,
  };
}

// ---------- motion ----------

/** The scale of a thing dropping in at `entry` (0 to 1): small, past its size, then settled at exactly 1. */
export function popScale(entry: number): number {
  const k = clamp01(entry);
  if (k >= 1) return 1;
  const c = 1.9;
  const x = k - 1;
  return Math.max(0.05, 1 + (c + 1) * x * x * x + c * x * x);
}

/** How long a step of the count kicks the number (ms). */
export const KICK_MS = 200;

/** The kick of the multiplier (1 at the moment it steps up, back to 0 `KICK_MS` later; 0 outside the count). Reno only. */
export function kickAt(plan: RenoPlan, ms: number): number {
  const steps = Math.max(0, plan.to - plan.from);
  if (ms < MOMENT.countAt || ms >= MOMENT.countAt + steps * MOMENT.stepMs) return 0;
  const into = (ms - MOMENT.countAt) % MOMENT.stepMs;
  return into < KICK_MS ? 1 - into / KICK_MS : 0;
}
