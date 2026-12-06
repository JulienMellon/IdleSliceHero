// The rewards: the golden pizza and the orders, the daily and weekly tasks, the gift calendar, the boosters and the chapter marks.
import { collectSize } from '../../audio/logic';
import { emitAudio } from '../../audio/bus';
import * as B from '../../engine/bonus';
import { markMissedZeroShown, markReportOpened } from '../../engine/chapters';
import { gameNow } from '../../engine/clock';
import type * as G from '../../engine/purchases';
import type * as GState from '../../engine/state';
import { claimDelta, claimOffer } from '../../engine/offers';
import * as O from '../../engine/orders';
import { buyBooster as buyPaidBooster } from '../../engine/paid-boost';
import * as R from '../../engine/rewards';
import { analytics, EVENTS } from '../../services';
import type { ClaimKind } from '../../engine/monetization';
import { CLICK, type GetStore, type Helpers, type SetStore } from '../helpers';
import type { Store } from '../types';

export type RewardsKeys =
  | 'tapBonus'
  | 'acceptOrder'
  | 'declineOrder'
  | 'claimDaily'
  | 'claimChest'
  | 'claimWeekly'
  | 'claimWeeklyChest'
  | 'startBooster'
  | 'buyBooster'
  | 'claimGift'
  | 'markGiftShown'
  | 'markScrapbookViewed'
  | 'reportOpened'
  | 'missedZeroShown';

export const rewards = (set: SetStore, get: GetStore, h: Helpers): Pick<Store, RewardsKeys> => {
  /** v5.17 (U3): a claim that paid cash or diamonds is remembered for the "double it" sheet. */
  const claimTracked = (kind: ClaimKind, run: (g: GState.GameState, now: number) => G.BuyResult) => {
    const before = get().game;
    if (!h.claim(run)) return false;
    const delta = claimDelta(before, get().game);
    if (claimOffer(delta)) {
      set({ claimed: { kind, delta, doubled: false, at: gameNow() } });
      // D504: a Nonna's Plus owner is paid double at once; the sheet only says so
      if (get().plus) get().doubleClaim();
    }
    return true;
  };

  return {
    tapBonus: () => {
      const g = get().game;
      const r = B.collectBonus(g);
      if (!r) return null;
      emitAudio({ type: 'collect', size: collectSize(r.paid, g.cash) });
      set({ game: r.state });
      void get().save();
      return { paid: r.paid, lucky: r.lucky };
    },

    acceptOrder: () => h.apply(O.acceptOrder, CLICK),

    declineOrder: () => h.apply(O.declineOrder, CLICK),

    claimDaily: (i) => claimTracked('daily', (g, now) => R.claimDaily(g, i, now)),
    claimChest: (i) => h.claim((g, now) => R.claimChest(g, i, now)),
    claimWeekly: (i) => claimTracked('weekly', (g, now) => R.claimWeekly(g, i, now)),
    claimWeeklyChest: () => h.claim((g, now) => R.claimWeeklyChest(g, now)),
    startBooster: (i) => h.claim((g, now) => R.startBooster(g, i, now)),
    buyBooster: (id) => {
      const ok = h.claim((g, now) => buyPaidBooster(g, id, now));
      if (ok) analytics.track(EVENTS.boosterBought, { booster: id });
      return ok;
    },
    claimGift: (repair = false) => claimTracked('gift', (g, now) => R.claimGift(g, now, { repair })),
    markGiftShown: () => h.apply((g) => R.markGiftShown(g, gameNow())),

    reportOpened: () => h.apply(markReportOpened),

    missedZeroShown: () => h.apply(markMissedZeroShown),

    markScrapbookViewed: () => h.apply((g) => (g.scrapbookViewed !== g.seenScenes.length ? { ...g, scrapbookViewed: g.seenScenes.length } : g)),
  };
};
