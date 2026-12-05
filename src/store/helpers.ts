// What the store's slices share: the toast, the load gate (a grant or an ad benefit waits for a load in flight), the story queue and the
// commit / apply / claim steps every action is built from. `makeHelpers(set, get)` is made once, in game-store.ts.
import type { StoreApi } from 'zustand';

import { emitAudio, type AudioEvent } from '../audio/bus';
import { collectSize, purchaseSting, type Purchase } from '../audio/logic';
import { cityOf } from '../content/cities';
import { t } from '../content/copy';
import { HEAD_BARKS } from '../content/heads';
import { gameNow } from '../engine/clock';
import { pickScene } from '../engine/cutscene-input';
import { money } from '../engine/format';
import * as G from '../engine/state';
import * as GPurchases from '../engine/purchases';
import { activePrefsKey } from '../engine/monetization';
import { applyGrant } from '../engine/offers';
import { anyAmbientSeen, dueAmbient, markAmbientPlayed } from '../engine/story';
import { tutorialAdvance, tutorialHoldsStory } from '../engine/tutorial';
import { purchases } from '../services';
import { standingGrants } from './standing';
import type { Store } from './types';

export type SetStore = StoreApi<Store>['setState'];
export type GetStore = StoreApi<Store>['getState'];
export type Helpers = ReturnType<typeof makeHelpers>;
/** One slice of the store: the keys it owns, built from `set`, `get` and the shared helpers. */
export type Slice<K extends keyof Store> = (set: SetStore, get: GetStore, h: Helpers) => Pick<Store, K>;

/** The key the store's prefs are saved under in this build (engine/monetization.ts). */
export const PREFS_KEY = activePrefsKey();

/** A scene, the return popup or the title card is up: the orders' clocks stop and no offer appears. */
export const gameCovered = (s: Pick<Store, 'playing' | 'offline' | 'titleDone'>): boolean => !!s.playing || !!s.offline || !s.titleDone;
/** The golden pizza also waits behind a drawer or another screen. */
export const bonusBlocked = (s: Pick<Store, 'playing' | 'offline' | 'titleDone' | 'bonusHold' | 'layerHold'>): boolean =>
  s.bonusHold || s.layerHold || gameCovered(s);

/** The sound of a plain tap: a click. */
export const CLICK = (): AudioEvent => ({ type: 'click' });

// ---------- toast ----------

let bound: StoreApi<Store> | null = null;
/** Called once by game-store.ts with the store's own api, so `showToast` can set state without importing the store (that would be a cycle). */
export const bindStore = (api: StoreApi<Store>): void => {
  bound = api;
};

/**
 * Put a toast up and take it down `ms` later, unless another toast has replaced it by then. `at` is the toast's clock (and its identity): the game clock
 * by default. Not saved.
 */
export function showToast(text: string, ms: number, extra: { at?: number; need?: number } = {}): void {
  const api = bound;
  if (!api) return;
  const at = extra.at ?? gameNow();
  api.setState({ toast: { text, at, ...(extra.need !== undefined ? { need: extra.need } : {}) } });
  setTimeout(() => {
    if (api.getState().toast?.at === at) api.setState({ toast: null });
  }, ms);
}

// ---------- the load gate ----------

/** Loads running now (C127). While one reads the save, a grant or an ad benefit waits: the load would put the older save over it. */
let loading = 0;
const afterLoad: (() => void)[] = [];

/** Are loads running? */
export const isLoading = (): boolean => loading > 0;
/** A load starts. */
export const beginLoad = (): void => {
  loading++;
};
/** A load ends; the last one runs what waited for it. */
export const endLoad = (): void => {
  loading--;
  // C139: one callback that throws must not strand the rest (a grant, an ad benefit) behind it
  if (loading === 0)
    for (const fn of afterLoad.splice(0)) {
      try {
        fn();
      } catch {
        // that callback is lost; the next one still runs
      }
    }
};
/** Run `fn` now, or when the load in flight has put its game in place (C127). */
export const whenLoaded = (fn: () => void): void => {
  if (loading > 0) afterLoad.push(fn);
  else fn();
};
/** A benefit the player has already earned (an ad watched): it lands when the load has finished, and says yes now. */
export const benefit = (fn: () => boolean): boolean => {
  if (loading === 0) return fn();
  afterLoad.push(() => void fn());
  return true;
};

/** What the player paid for is theirs after a reset or an economy reset (the Founder awning): the standing part of each owned product. */
export const restoreStanding = (game: G.GameState, now: number): G.GameState =>
  standingGrants(purchases.owned()).reduce((g, grant) => applyGrant(g, grant, now), game);

// ---------- the story queue ----------

/** Wall ms the last ambient beat played (not saved): the next waits a head's bubble gap. */
let lastAmbientAt = Number.NEGATIVE_INFINITY;
/** U42: whether any ambient beat's `after` scene is seen, for the city and seen-scene count in `key`. */
let ambientSeen: { key: string; any: boolean } = { key: '', any: false };

export function makeHelpers(set: SetStore, get: GetStore) {
  /**
   * v5.25 (card T3): the Waterfront stretch's ambient beats (content HOME_AMBIENT, engine `dueAmbient`). One due beat plays at a time, no sooner than a
   * head's bubble gap after the last, while no scene plays: a bark is set for the scene to draw over its head, a banner is a toast. Each is stamped in
   * the save (`sceneAt[key]`) as it plays, so it is never played twice.
   */
  const playAmbient = () => {
    const { game, ambientBark, toast } = get();
    // U42: no beat follows a scene this save has seen, so none can be due: skip the scan (the answer is kept per city and seen-scene count)
    const seenKey = `${game.city}:${game.seenScenes.length}`;
    if (ambientSeen.key !== seenKey) ambientSeen = { key: seenKey, any: anyAmbientSeen(game) };
    if (!ambientSeen.any) return;
    const at = gameNow();
    if (!get().titleDone || tutorialHoldsStory(game) || get().offline || bonusBlocked(get())) return;
    if (ambientBark || (toast && at - toast.at < 3000) || at - lastAmbientAt < HEAD_BARKS.gap * 1000) return;
    // C209: a bark is drawn over its own shop's head, so it waits until that shop is on screen; it is not stamped as played while unseen
    const beat = dueAmbient(game).find((b) => b.kind !== 'bark' || b.shop === game.active);
    if (!beat) return;
    lastAmbientAt = at;
    const text = t(beat.key, {}, cityOf(game).id);
    const next = markAmbientPlayed(game, beat);
    if (beat.kind === 'bark') {
      set({ game: next, ambientBark: { key: beat.key, text, speaker: beat.speaker ?? '', shop: beat.shop, at } });
      setTimeout(() => {
        if (get().ambientBark?.at === at) set({ ambientBark: null });
      }, HEAD_BARKS.seconds * 1000);
    } else {
      set({ game: next });
      showToast(text, 3000, { at });
    }
    void get().save();
  };

  /** After any state change, queue the next story scene if one has triggered. */
  const queueScene = () => {
    const { game, playing, lastKitchenTap, lastSceneEndPlay } = get();
    // the title card is still up, or Nonna is walking the player through the first batch: the story waits
    if (!get().titleDone || tutorialHoldsStory(game)) return;
    const next = pickScene(game, cityOf(game).scenes, gameNow(), lastKitchenTap, !!playing, lastSceneEndPlay);
    if (next) set({ playing: { scene: next, replay: false } });
    else if (!playing) playAmbient();
  };

  /** `sound` describes a successful purchase for the audio director (docs/AUDIO.md); a refusal always bonks. */
  const commit = (result: GPurchases.BuyResult, item?: { name: string; cost: number | null; hint?: string }, sound?: (next: G.GameState) => AudioEvent) => {
    if (!result.ok) {
      emitAudio({ type: 'refused' });
      // name what the player tapped
      const needCash = result.reason === 'Not enough cash' && item && item.cost !== null ? item.cost : undefined;
      const text = needCash !== undefined && item ? `${item.name}: need ${money(needCash)}${item.hint ?? ''}` : result.reason;
      showToast(text, 1800, { need: needCash });
      return false;
    }
    if (sound) emitAudio(sound(result.state));
    set({ game: tutorialAdvance(result.state) });
    queueScene();
    void get().save();
    return true;
  };
  /** Cash claims sound like collecting; the rest just click. */
  const claimSound =
    (before: G.GameState) =>
    (next: G.GameState): AudioEvent =>
      next.cash > before.cash ? { type: 'collect', size: collectSize(next.cash - before.cash, before.cash) } : { type: 'click' };
  /** Run an engine step on the game: when it changed anything, the sound (if any), the new game and a save. An unchanged game is a no-op. */
  const apply = (fn: (g: G.GameState) => G.GameState, sound?: (next: G.GameState) => AudioEvent) => {
    const g = get().game;
    const next = fn(g);
    if (next === g) return;
    if (sound) emitAudio(sound(next));
    set({ game: next });
    void get().save();
  };
  /** Set one plain field of the store only when it differs. */
  const setIf = <K extends 'bonusHold' | 'layerHold' | 'background' | 'buyAmount' | 'plus'>(key: K, value: Store[K]) => {
    if (get()[key] !== value) set({ [key]: value } as Pick<Store, K>);
  };
  /** A claim from the rewards: the toast on a refusal, a collect or a click, one save. */
  const claim = (run: (g: G.GameState, now: number) => GPurchases.BuyResult) => {
    const g = get().game;
    return commit(run(g, gameNow()), undefined, claimSound(g));
  };
  const plain = (what: Purchase) => (): AudioEvent => ({ type: 'buy', what, sting: purchaseSting(what, {}) });
  return { queueScene, commit, claimSound, apply, setIf, claim, plain };
}
