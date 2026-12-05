// The game itself: its state, load and save, the tick, the shop taps, the return popup and the resets.
import AsyncStorage from '@react-native-async-storage/async-storage';

import { emitAudio } from '../../audio/bus';
import { collectSize } from '../../audio/logic';
import { cityOf } from '../../content/cities';
import { TUNING } from '../../content/tuning';
import * as B from '../../engine/bonus';
import { gameNow, gameSpeed } from '../../engine/clock';
import { resumeSceneEnd } from '../../engine/cutscene-input';
import * as G from '../../engine/purchases';
import * as GEconomy from '../../engine/economy';
import * as GMigrate from '../../engine/migrate';
import * as GOffline from '../../engine/offline';
import * as GState from '../../engine/state';
import { offerWaits, parsePrefs } from '../../engine/monetization';
import * as O from '../../engine/orders';
import * as R from '../../engine/rewards';
import { tutorialAdvance } from '../../engine/tutorial';
import { TEST_SAVE_KEY } from '../../dev/test-mode';
import { onGrant, startServices } from '../../services';
import { getBannerOpen } from '../banner-open';
import { beginLoad, bonusBlocked, endLoad, gameCovered, PREFS_KEY, restoreStanding, type Helpers, type SetStore, type GetStore } from '../helpers';
import { RUSH_TAPS_KEPT, type OfflineSummary, type Store } from '../types';

// X1 (v5.19-test): the test build saves under its own keys, so a cheated save can never become a real one. The comparison is written out
// in full on purpose (src/dev/README.md): the normal build folds it to the v1 keys.
const SAVE_KEY = process.env.EXPO_PUBLIC_TEST_MODE === '1' ? TEST_SAVE_KEY : 'slice-empire/save/v1';
// end X1

// X2 (v5.19-test): the test cheats (free buys, clock offset, speed, store answer) saved on the last visit are put back before the first save loads.
// The require is inside the literal env check (src/dev/README.md): the normal build folds it away. The game speed is applied in `tick` below
// (`gameSpeed()` is 1 in the normal build); Away for / Play forward / Next day use the public `save`, `load` and `tick` (src/dev/time.ts).
let restoreTestCheats: () => Promise<void> = async () => {};
if (process.env.EXPO_PUBLIC_TEST_MODE === '1') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  restoreTestCheats = require('../../dev/cheat-prefs').restoreCheats;
}
// end X2

/** Serialises saves so a resume never reads a save that is still being written. */
let pendingSave: Promise<void> = Promise.resolve();
/** When rewards were last refreshed in a tick (ms): a day change or a boost ending needs at most a second's wait. */
let lastRewardsRefresh = 0;
/** The services' grants are wired to the game once, after the first load (a grant made earlier is held by the bus). */
let grantsWired = false;

export type CoreKeys =
  | 'game'
  | 'loaded'
  | 'loadGen'
  | 'offline'
  | 'lastKitchenTap'
  | 'rushTaps'
  | 'sceneScroll'
  | 'setSceneScroll'
  | 'tickAt'
  | 'bonusHold'
  | 'setBonusHold'
  | 'layerHold'
  | 'setLayerHold'
  | 'background'
  | 'setBackground'
  | 'toast'
  | 'load'
  | 'save'
  | 'tick'
  | 'tapShop'
  | 'tapStation'
  | 'dismissOffline'
  | 'resetGame'
  | 'testSetGame';

/** Read the save, pay the time away and put the game in place (the body of `load`). */
const loadSaveOf = (set: SetStore, get: GetStore, h: Helpers) => async () => {
  const now = gameNow();
  // On resume, keep in-memory progress if the save can't be read.
  const wasLoaded = get().loaded;
  let game = wasLoaded ? get().game : GState.newGame(now);
  let offline: OfflineSummary | null = null;
  /** C135: the popup open when the app went to the background; its cash is held back from `game` and was saved with it. */
  const open = wasLoaded ? get().offline : null;
  let read = false;
  // a cold launch is always a return; on resume, measure from the last save even if this load fails (C48)
  let awaySeconds = wasLoaded ? Math.max(0, (now - get().game.lastSavedAt) / 1000) : Number.POSITIVE_INFINITY;
  try {
    await pendingSave;
    const raw = await AsyncStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      let saved = GMigrate.migrate(parsed, now);
      // C210: an economy reset (migrate returns a new game) keeps what the player paid for, as resetGame does (the Founder awning)
      if (GMigrate.isEconomyReset(parsed)) saved = restoreStanding(saved, now);
      const r = GOffline.applyOffline(saved, now);
      // an order that ran out while away is over (silently); the pies sold meanwhile don't count toward one that didn't
      game = R.refreshRewards(B.bonusAway(O.returnFromAway(saved, r.state, r.awaySeconds), r.awaySeconds), now);
      awaySeconds = r.awaySeconds;
      if (r.earned >= 1 && r.seconds >= TUNING.offlinePopupSeconds) {
        // Hold the cash back until the player taps Collect.
        offline = {
          seconds: r.seconds,
          capped: r.capped,
          awaySeconds: r.awaySeconds,
          earned: r.earned,
          byShop: r.byShop.map((b) => ({
            name: GEconomy.def(b.id, cityOf(saved)).name,
            earned: b.earned,
            managed: b.managed,
            headsOnly: b.headsOnly,
            pies: b.pies,
          })),
          idle: r.idle.map((id) => GEconomy.def(id, cityOf(saved)).name),
          boost: r.boost,
        };
        game = { ...game, cash: game.cash - r.earned, totalEarned: game.totalEarned - r.earned };
      }
      read = true;
    }
  } catch {
    // Corrupt or unreadable save: start fresh rather than crash.
  }
  // C135: a short background keeps the popup the player had not collected yet (the save carried its cash, so hold it back again)
  if (open && read && !offline) {
    offline = open;
    game = { ...game, cash: game.cash - open.earned, totalEarned: game.totalEarned - open.earned };
  }
  // a launch or a real return may play one waiting story beat straight away; a short interruption keeps the gap (C39)
  set({
    game,
    loaded: true,
    // C222: a resume reload (the app came back from the background) is the same game: it keeps `loadGen`, so a waiting set flourish survives it
    loadGen: wasLoaded ? get().loadGen : get().loadGen + 1,
    offline,
    lastSceneEndPlay: resumeSceneEnd(wasLoaded ? get().lastSceneEndPlay : null, awaySeconds, game.playSeconds),
  });
  if (!grantsWired) {
    grantsWired = true;
    onGrant((grant) => get().receiveGrant(grant));
    void startServices().then(() => get().syncPlus());
    void AsyncStorage.getItem(PREFS_KEY)
      .then((raw) => set({ prefs: parsePrefs(raw) }))
      .catch(() => {});
  }
  if (!offline) h.queueScene();
};

export const core = (set: SetStore, get: GetStore, h: Helpers): Pick<Store, CoreKeys> => {
  const loadSave = loadSaveOf(set, get, h);
  return {
    game: GState.newGame(gameNow()),
    loaded: false,
    loadGen: 0,
    offline: null,
    lastKitchenTap: 0,
    rushTaps: [],
    sceneScroll: {},
    setSceneScroll: (id, x) => {
      if (get().sceneScroll[id] !== x) set({ sceneScroll: { ...get().sceneScroll, [id]: x } });
    },
    toast: null,
    bonusHold: false,
    layerHold: false,
    background: false,
    tickAt: gameNow(),

    setBonusHold: (hold) => h.setIf('bonusHold', hold),

    setLayerHold: (hold) => h.setIf('layerHold', hold),

    setBackground: (background) => h.setIf('background', background),

    load: async () => {
      beginLoad();
      try {
        // X2: the literal check folds the whole line away in a normal build, so its load awaits nothing extra (an extra await moved the boot a tick)
        if (process.env.EXPO_PUBLIC_TEST_MODE === '1' && !get().loaded) await restoreTestCheats();
        await loadSave();
      } finally {
        endLoad();
      }
    },

    save: async () => {
      const game = { ...get().game, lastSavedAt: gameNow() };
      set({ game });
      // Uncollected offline cash is still the player's: include it in the save.
      const pending = get().offline?.earned ?? 0;
      const json = JSON.stringify({ ...game, cash: game.cash + pending, totalEarned: game.totalEarned + pending });
      pendingSave = pendingSave
        .then(() => AsyncStorage.setItem(SAVE_KEY, json))
        .catch(() => {
          // Storage full or unavailable; the next save will retry.
        });
      await pendingSave;
    },

    tick: (realDt) => {
      if (!get().loaded || get().background) return;
      const dt = realDt * gameSpeed(); // X2: 1 in the normal build
      const now = gameNow();
      let g = get().game;
      if (now - lastRewardsRefresh >= 1000 || now < lastRewardsRefresh) {
        lastRewardsRefresh = now;
        g = R.refreshRewards(g, now);
      }
      const st = get();
      let game = tutorialAdvance(GOffline.playTick(g, dt, now));
      game = B.bonusTick(game, dt, bonusBlocked(st));
      const covered = gameCovered(st);
      const before = game;
      // an offer's wait also holds while something ahead of it in the sky strip (an attack banner or chip) hides it
      game = O.orderTick(game, dt, covered || offerWaits(game, getBannerOpen()));
      // a new offer, a finished order: a sound and a save (a failure is quiet)
      if (game.order.offer && !before.order.offer && !before.order.active) emitAudio({ type: 'bubble' });
      if (game.stats.ordersDone > before.stats.ordersDone) {
        emitAudio({ type: 'collect', size: collectSize(game.cash - before.cash, before.cash) });
        setTimeout(() => void get().save(), 0);
      }
      const toast = get().toast;
      const tickAt = now;
      set(toast?.need !== undefined && G.canAfford(game, toast.need) ? { game, toast: null, tickAt } : { game, tickAt });
      h.queueScene();
    },

    tapShop: () => {
      const g = get().game;
      const next = G.tapShop(g, g.active);
      const at = gameNow();
      if (g.shops[g.active].managed) {
        // a rush: remember when (for the HUD), but it isn't a manual station tap
        set({ game: next, rushTaps: [...get().rushTaps, at].slice(-RUSH_TAPS_KEPT) });
      } else if (next !== g) {
        // an unmanaged shop tapped the next station that could start: that is a manual station tap
        set({ game: next, lastKitchenTap: at });
      }
    },

    tapStation: (st) => {
      const g = get().game;
      const r = G.tapStation(g, g.active, st);
      if (r.ok) {
        set({ game: tutorialAdvance(r.state), lastKitchenTap: gameNow() });
        return null;
      }
      return r.reason;
    },

    dismissOffline: () => {
      const o = get().offline;
      if (!o) return;
      const g = get().game;
      emitAudio({ type: 'collect', size: collectSize(o.earned, g.cash) });
      set({
        offline: null,
        game: { ...g, cash: g.cash + o.earned, totalEarned: g.totalEarned + o.earned, stats: { ...g.stats, offline: g.stats.offline + 1 } },
      });
      void get().save();
      h.queueScene();
    },

    resetGame: async () => {
      await AsyncStorage.removeItem(SAVE_KEY).catch(() => {});
      const now = gameNow();
      // C129: what the player paid for is theirs after a reset (Plus is the store's own flag)
      const game = restoreStanding(GState.newGame(now), now);
      set({ game, loadGen: get().loadGen + 1, offline: null, playing: null, lastSceneEndPlay: null, claimed: null });
      h.queueScene();
      void get().save();
    },

    // X4 (v5.19-test): the literal check folds the body away in a normal build (src/dev/README.md)
    testSetGame: (game) => {
      if (process.env.EXPO_PUBLIC_TEST_MODE !== '1') return;
      set({ game, loadGen: get().loadGen + 1, offline: null, playing: null, claimed: null, lastSceneEndPlay: null, lastKitchenTap: 0 });
      h.queueScene();
      void get().save();
    },
    // end X4
  };
};
