// The shops: what the player buys and builds with cash, the franchise, the renovation and the vanity shop, and the gift box.
import { purchaseSting, collectSize, type Purchase } from '../../audio/logic';
import { emitAudio, type AudioEvent } from '../../audio/bus';
import { cityOf } from '../../content/cities';
import { t } from '../../content/copy';
import { DECOR, HEAD_TITLE, STATIONS } from '../../content/tuning';
import { gameNow } from '../../engine/clock';
import { buyMany, buyPlan, isLevelUpgrade } from '../../engine/buy-many';
import { canFranchise, franchise as franchiseCity } from '../../engine/features/franchise';
import { claimFreeGift } from '../../engine/features/free-gift';
import { buyRenoDecor as buyDecorReno, nextRenoCost, renoDecorPrice, renovate as renovateShopEngine } from '../../engine/features/renovation';
import * as G from '../../engine/economy';
import * as GPurchases from '../../engine/purchases';
import * as GState from '../../engine/state';
import * as N from '../../engine/night-oven';
import * as R from '../../engine/rewards';
import { buyCosmetic as buyVanity } from '../../engine/vanity';
import { analytics, EVENTS } from '../../services';
import { CLICK, isLoading, whenLoaded, type GetStore, type Helpers, type SetStore } from '../helpers';
import type { Store } from '../types';

export type ShopKeys =
  | 'buyAmount'
  | 'giftClaimed'
  | 'setBuyAmount'
  | 'buy'
  | 'buyStation'
  | 'buyFleet'
  | 'buyDecor'
  | 'buyNightOven'
  | 'build'
  | 'placeBid'
  | 'franchise'
  | 'setActive'
  | 'equip'
  | 'buyCosmetic'
  | 'renovate'
  | 'buyRenoDecor'
  | 'claimShopGift'
  | 'ackGift';

/** The toast's name for an upgrade: the station and head names come from content/tuning's tables; the rest are the row's own words. */
const UPGRADE_NAMES: Record<string, string> = {
  prep: STATIONS.prep.name,
  ovens: STATIONS.ovens.name,
  counter: STATIONS.counter.name,
  drivers: STATIONS.drivers.name,
  tables: STATIONS.tables.name,
  grade: 'Oven grade',
  expand: 'Expand',
  manager: 'Manager',
  headPrep: HEAD_TITLE.prep,
  headOven: HEAD_TITLE.oven,
  headCounter: HEAD_TITLE.counter,
};

/** The station each bottleneck stage is bought with. */
const STAGE_UPGRADE: Record<G.Stage, string> = { prep: 'prep', ovens: 'ovens', counter: 'counter', customers: 'drivers' };

export const shop = (set: SetStore, get: GetStore, h: Helpers): Pick<Store, ShopKeys> => {
  /** A station or hire purchase for the active shop (one level, or several at once): the toast on a refusal, the sound, one save. */
  const purchase = (what: G.Upgrade, result: GPurchases.BuyResult, cost: number | null) => {
    const g = get().game;
    // when the tapped station isn't what's holding the shop back, the toast says so
    const sh = g.shops[g.active];
    const fit = cityOf(g).fit;
    const neck = STAGE_UPGRADE[G.bottleneck(sh, g.vehicle, fit)];
    const hint = isLevelUpgrade(what) && what !== neck ? ` · ${UPGRADE_NAMES[neck]} is the bottleneck` : '';
    // a station level crossing 25/50/100 gets the milestone stinger; a fixed bottleneck gets its own (AU14)
    const sound = (next: GState.GameState): AudioEvent => {
      const after = next.shops[g.active];
      const level = G.stationKeyOf(what);
      const kind: Purchase = G.isHeadUpgrade(what) ? 'head' : what;
      const sting = purchaseSting(kind, {
        levelBefore: level ? sh[level] : undefined,
        levelAfter: level ? after[level] : undefined,
        bottleneckBefore: G.bottleneck(sh, g.vehicle, fit),
        bottleneckAfter: G.bottleneck(after, next.vehicle, fit),
      });
      return { type: 'buy', what: kind, sting };
    };
    return h.commit(result, { name: UPGRADE_NAMES[what] ?? what, cost, hint }, sound);
  };

  return {
    buyAmount: 1,
    giftClaimed: null,

    setBuyAmount: (a) => h.setIf('buyAmount', a),

    buy: (what) => {
      const g = get().game;
      return purchase(what, GPurchases.buyUpgrade(g, g.active, what), G.upgradeCostOf(g, g.active, what));
    },

    buyStation: (what) => {
      const g = get().game;
      const plan = buyPlan(g, g.active, what, get().buyAmount);
      // one level (or a single buy) is the ordinary path
      if (plan.count <= 1) return get().buy(what);
      return purchase(what, buyMany(g, g.active, what, plan.count), plan.total);
    },

    buyFleet: () =>
      h.commit(GPurchases.buyVehicle(get().game), undefined, (next) => ({
        type: 'buy',
        what: 'fleet',
        vehicle: next.vehicle,
        sting: purchaseSting('fleet', { vehicle: next.vehicle }),
      })),

    buyDecor: (kind) =>
      h.commit(
        GPurchases.buyDecor(get().game, get().game.active, kind),
        { name: DECOR[kind].name, cost: GPurchases.decorCost(get().game, get().game.active, kind) },
        h.plain('decor'),
      ),

    buyNightOven: () => {
      const g = get().game;
      const nt = N.nextTier(g);
      return h.commit(N.buyNightOven(g), { name: 'Night oven', cost: nt === null ? null : N.nightOvenPrice(g, nt) }, h.plain('grade'));
    },

    build: (id) => {
      const ok = h.commit(
        GPurchases.buildShop(get().game, id),
        { name: `Build ${G.def(id, cityOf(get().game)).name}`, cost: G.def(id, cityOf(get().game)).buildCost },
        () => ({ type: 'buy', what: 'build', sting: 'build', hood: id }),
      );
      if (ok) analytics.track(EVENTS.shopBuilt, { shop: id });
      return ok;
    },

    placeBid: () => {
      const g = get().game;
      return h.commit(
        GPurchases.placeBid(g),
        { name: t('bid.toast', { bid: cityOf(g).bid?.name ?? '' }, cityOf(g).id), cost: GPurchases.bidPrice(g) },
        h.plain('bid'),
      );
    },

    franchise: () => {
      const run = (): boolean => {
        const g = get().game;
        if (!canFranchise(g)) return false;
        emitAudio({ type: 'click' });
        // the new city's story starts at once (no wait left over from the last scene, no old city's taps or toast), and the offline summary of the old one is moot
        set({ game: franchiseCity(g, gameNow()), lastSceneEndPlay: null, offline: null, rushTaps: [], lastKitchenTap: 0, toast: null, ambientBark: null });
        h.queueScene();
        void get().save();
        return true;
      };
      // a load in flight would put the older (old-city) save over the new city, so the franchise lands after it; and says no
      // for now, so the flow stays on its screen until the new city is really there
      if (isLoading()) {
        whenLoaded(() => void run());
        return false;
      }
      return run();
    },

    setActive: (id) => {
      const g = get().game;
      if (g.shops[id].built && g.active !== id) set({ game: { ...g, active: id } });
    },

    equip: (id, on) => h.apply((g) => (on ? R.wear(g, id) : R.unwear(g, id)), CLICK),

    // v5.24: `now` stamps `rewards.setsDone`, which the set-complete flourish reads (scene/**)
    buyCosmetic: (id) => h.commit(buyVanity(get().game, id, gameNow()), undefined, h.plain('decor')),

    renovate: (sh) =>
      h.commit(renovateShopEngine(get().game, sh), { name: 'Renovation', cost: nextRenoCost(get().game, sh) }, () => ({ type: 'collect', size: 2 })),

    buyRenoDecor: (sh, item) => h.commit(buyDecorReno(get().game, sh, item), { name: 'Decor', cost: renoDecorPrice(get().game, sh, item) }, h.plain('decor')),

    claimShopGift: () => {
      const at = gameNow();
      const r = claimFreeGift(get().game, at);
      if (!r.ok) return h.commit(r);
      const before = get().game.cash;
      h.commit(r, undefined, () => ({ type: 'collect', size: collectSize(r.event.cash, before) }));
      set({ giftClaimed: { ...r.event, at } });
      return true;
    },

    ackGift: () => {
      if (get().giftClaimed) set({ giftClaimed: null });
    },
  };
};
