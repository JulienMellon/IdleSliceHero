// The store tab's side of the game: Nonna's Plus, a paid-out purchase, the "double it" sheet, the ad benefits and the saved prefs.
import AsyncStorage from '@react-native-async-storage/async-storage';

import { emitAudio } from '../../audio/bus';
import { collectSize } from '../../audio/logic';
import { gameNow } from '../../engine/clock';
import { NO_PREFS, withAdGrant, type StorePrefs } from '../../engine/monetization';
import { applyDouble, applyGrant, grantDailyBooster, offlineExtra, offlineFactor, repairByAd, rerollDaily as rerollDailyTask } from '../../engine/offers';
import * as R from '../../engine/rewards';
import { purchases } from '../../services';
import { benefit, CLICK, PREFS_KEY, whenLoaded, type GetStore, type Helpers, type SetStore } from '../helpers';
import type { Store } from '../types';

export type MonetizationKeys =
  | 'plus'
  | 'claimed'
  | 'prefs'
  | 'syncPlus'
  | 'receiveGrant'
  | 'dismissClaim'
  | 'doubleClaim'
  | 'rerollDaily'
  | 'repairGiftByAd'
  | 'freeBooster'
  | 'doubleOffline'
  | 'markStarterOffered'
  | 'recordAdGrant';

export const monetization = (set: SetStore, get: GetStore, h: Helpers): Pick<Store, MonetizationKeys> => {
  const setPrefs = (patch: Partial<StorePrefs>) => {
    const prefs = { ...get().prefs, ...patch };
    set({ prefs });
    void AsyncStorage.setItem(PREFS_KEY, JSON.stringify(prefs)).catch(() => {});
  };

  return {
    plus: false,
    claimed: null,
    prefs: NO_PREFS,

    syncPlus: () => {
      h.setIf('plus', purchases.owned().includes('nonnas_plus'));
    },

    receiveGrant: (grant) =>
      // C127: a load in flight would put the older save over paid diamonds; the grant lands after it
      whenLoaded(() => {
        set({ game: applyGrant(get().game, grant, gameNow()), ...(grant.plus ? { plus: true } : {}) });
        emitAudio({ type: 'click' });
        void get().save();
      }),

    dismissClaim: () => {
      if (get().claimed) set({ claimed: null });
    },

    // C127: the ad benefits below wait for a load in flight, like a grant
    doubleClaim: () => {
      if (!get().claimed || get().claimed?.doubled) return false;
      return benefit(() => {
        const c = get().claimed;
        if (!c || c.doubled) return false;
        const g = get().game;
        emitAudio({ type: 'collect', size: collectSize(c.delta.cash, g.cash) });
        set({ game: applyDouble(g, c.delta), claimed: { ...c, doubled: true } });
        void get().save();
        return true;
      });
    },

    rerollDaily: (i) => benefit(() => h.commit(rerollDailyTask(get().game, i, gameNow()), undefined, CLICK)),

    repairGiftByAd: () =>
      benefit(() => {
        const g = get().game;
        return h.commit(repairByAd(g, gameNow()), undefined, h.claimSound(g));
      }),

    freeBooster: () =>
      benefit(() => {
        const now = gameNow();
        const ok = h.commit(grantDailyBooster(get().game, now), undefined, CLICK);
        if (ok) setPrefs({ boosterAdDay: R.dayKey(now) });
        return ok;
      }),

    doubleOffline: () => {
      const o = get().offline;
      if (!o || o.doubled) return false;
      if (offlineFactor(o.boost) <= 1) return false;
      return benefit(() => {
        const o2 = get().offline;
        if (!o2 || o2.doubled) return false;
        const f = offlineFactor(o2.boost);
        if (f <= 1) return false;
        set({
          offline: {
            ...o2,
            doubled: true,
            earned: o2.earned + offlineExtra(o2.earned, o2.boost),
            byShop: o2.byShop.map((b) => ({ ...b, earned: b.earned * f })),
          },
        });
        return true;
      });
    },

    markStarterOffered: () => {
      if (!get().prefs.starterOffered) setPrefs({ starterOffered: true });
    },

    recordAdGrant: () => setPrefs(withAdGrant(get().prefs, gameNow())),
  };
};
