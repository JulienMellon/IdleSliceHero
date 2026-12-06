// The store's own pure rules (A34): what the Store tab saves apart from the game (its prefs and the rolling 7-day ad count), what a claim
// paid for the "double it" sheet, and when an order offer's wait is held. The claim double, the reroll, the repair, the booster, the offline
// doubling and the grant are in offers.ts. The screens re-export from here (components/monetization/*-model.ts); the store calls it directly.
import { KEY as ATTACK_KEY, type AttackState } from './features/counterattack';
import type { ClaimDelta } from './offers';
import type { GameState } from './state';

// ---------- the claim the "double it" sheet is about ----------

export type ClaimKind = 'daily' | 'weekly' | 'gift';

export interface ClaimInfo {
  kind: ClaimKind;
  /** What the claim paid (once). */
  delta: ClaimDelta;
  /** The claim has been doubled (by an ad or by Nonna's Plus). */
  doubled: boolean;
  /** Ms; the sheet's key. */
  at: number;
}

// ---------- prefs ----------

/** Saved on their own (not in the game save), so Start over doesn't offer a bought pack again. */
export interface StorePrefs {
  starterOffered: boolean;
  /** The local day the shelf's free booster was last taken ('' = never). */
  boosterAdDay: string;
  /** Ms stamps of the rewarded ads that paid, the last 7 days of them (Plus's card counts them). */
  adGrants: number[];
}
export const PREFS_KEY = 'slice-empire/store/v1';
/** The test build's prefs key (EXPO_PUBLIC_TEST_MODE). */
export const TEST_PREFS_KEY = 'slice-empire/store/test-v1';
/** The key the prefs are saved under in this build. */
export const activePrefsKey = (): string => (process.env.EXPO_PUBLIC_TEST_MODE === '1' ? TEST_PREFS_KEY : PREFS_KEY);
export const NO_PREFS: StorePrefs = { starterOffered: false, boosterAdDay: '', adGrants: [] };

export function parsePrefs(raw: string | null): StorePrefs {
  try {
    const v = JSON.parse(raw ?? '') as Partial<StorePrefs>;
    return {
      starterOffered: v.starterOffered === true,
      boosterAdDay: typeof v.boosterAdDay === 'string' ? v.boosterAdDay : '',
      adGrants: Array.isArray(v.adGrants) ? v.adGrants.filter((n): n is number => typeof n === 'number' && Number.isFinite(n)) : [],
    };
  } catch {
    return NO_PREFS;
  }
}

// ---------- the 7-day ad count ----------

export const AD_WINDOW_MS = 7 * 24 * 3600 * 1000;
/** The most stamps kept: a window can't hold more than this many ads a person watches. */
const AD_KEEP = 200;

/** Rewarded ads that paid in the 7 days up to `now` (a stamp from the future, a clock set back, counts as now). */
export const adCount7 = (stamps: readonly number[], now: number): number => stamps.filter((t0) => now - t0 < AD_WINDOW_MS).length;

/** The prefs with one more rewarded-ad grant at `now`; stamps older than the window are dropped. */
export const withAdGrant = (prefs: StorePrefs, now: number): StorePrefs => ({
  ...prefs,
  adGrants: [...prefs.adGrants.filter((t0) => now - t0 < AD_WINDOW_MS), now].slice(-AD_KEEP),
});

// ---------- the sky strip's hold on an order offer ----------

/**
 * Victor's attack wants the sky strip: its challenge chip or a result is up, or its banner is open in full (a collapsed badge is a 44 pt dot
 * that holds nothing). The same reading as `attackLite(g).face` in components/endgame/attack-model.ts (proved equal in the test).
 */
export function attackWantsStrip(g: GameState, bannerOpen: boolean): boolean {
  const st = g.x?.[ATTACK_KEY] as AttackState | undefined;
  if (!st) return false;
  const id = st.open ? st.target : null;
  if (id && st.challenge) return true;
  if (st.news?.kind === 'won' || st.news?.kind === 'lost') return true;
  return !!id && bannerOpen;
}

/**
 * An order offer is on the table but something ahead of it in the sky strip shows (a running order or its result, the attack's banner or
 * chip), so its 45 s wait must not run down unseen. `bannerOpen`: the attack banner is open in full (store/banner-open.ts).
 */
export const offerWaits = (g: GameState, bannerOpen: boolean): boolean => !!g.order.offer && (!!g.order.active || attackWantsStrip(g, bannerOpen));
