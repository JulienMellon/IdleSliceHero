// The store's shape: every field and action of `useGame` (store/game-store.ts composes it from store/slices/*).
import type { NeighborhoodId, Scene } from '../content/types';
import type { DecorKind } from '../content/tuning';
import type { BuyAmount } from '../engine/buy-many';
import type { FreeGiftClaimedEvent } from '../engine/features/free-gift';
import type * as G from '../engine/economy';
import type * as GState from '../engine/state';
import type { ClaimInfo, StorePrefs } from '../engine/monetization';
import type { Station } from '../engine/pipeline';
import type { TutorialNote } from '../engine/tutorial';
import type { Grant } from '../services';

export interface OfflineSummary {
  seconds: number;
  /** Time away exceeded the offline cap. */
  capped: boolean;
  awaySeconds: number;
  earned: number;
  byShop: { name: string; earned: number; managed: boolean; /** No manager, all three heads: it ran at half speed. */ headsOnly: boolean; pies: number }[];
  /** Built pizzerias with no manager: the gift's news line says one waited for the player. */
  idle: string[];
  /** What a timed boost multiplied the window by (1 with none): the offline ad replaces it, never stacks (engine/offers.ts `offlineFactor`). */
  boost: number;
  /** The offline ad (or Nonna's Plus) has made the total 2x. */
  doubled?: boolean;
}

/** How many rush taps the store remembers. */
export const RUSH_TAPS_KEPT = 8;

export interface Store {
  game: GState.GameState;
  loaded: boolean;
  /** C207: counts the times a whole game was put in place (a cold `load`, `resetGame`, `testSetGame`); a screen that holds game-derived state compares it to know the game was replaced, not played. Not saved. */
  loadGen: number;
  offline: OfflineSummary | null;
  /** When the player last made a successful manual station tap (ms): a scene never opens mid-tap. A refused tap or a rush doesn't count. Not saved. */
  lastKitchenTap: number;
  /** Wall-clock ms of the last (up to RUSH_TAPS_KEPT) rush taps on a managed pizzeria, newest last. Replaced, never mutated. Not saved. */
  rushTaps: number[];
  /** Where each shop's wide drawing was last scrolled to (scene px from its left edge), kept for the session so a shop reopens where it was left. Replaced, never mutated. Not saved. */
  sceneScroll: Partial<Record<string, number>>;
  /** Remember a shop's scroll position (no-op when unchanged). */
  setSceneScroll: (id: string, x: number) => void;
  /** Play time (s) when the last story scene ended this session; null after a launch or return (v3.7 pacing). Not saved. */
  lastSceneEndPlay: number | null;
  /** Scene currently playing (or replaying from the Scrapbook). */
  playing: { scene: Scene; replay: boolean } | null;
  /** The title card has finished this launch (not saved): scenes and the offline popup wait for it. */
  titleDone: boolean;
  /** The title card finished: let the story and popups through. */
  finishTitle: () => void;
  /** Wall-clock ms of the last game tick (not saved): the scene interpolates job timers from it between ticks. */
  tickAt: number;
  /** A drawer, the tasks sheet, the gift calendar or another screen is open (set by the main screen, not saved): the golden pizza waits. */
  bonusHold: boolean;
  setBonusHold: (hold: boolean) => void;
  /** v5.16 (G105): a layer notice or the rival's chip is up (set by layers/layer-stack.tsx, not saved): the golden pizza waits, so it never flies over their words. */
  layerHold: boolean;
  setLayerHold: (hold: boolean) => void;
  /** The app is in the background (set by the main screen from AppState, not saved): `tick` does nothing until it is back, so no game time is played unseen (the time away is paid by `load`). */
  background: boolean;
  setBackground: (background: boolean) => void;
  /** Tap the golden pizza. Null when none is on screen; otherwise what it paid. Never counts as a kitchen tap (the story gate). */
  tapBonus: () => { paid: number; lucky: boolean } | null;
  /** The special order on the table: take it, or send it away. */
  acceptOrder: () => void;
  declineOrder: () => void;
  /** v5.15: how many levels a tap on a sidewalk station buys (not saved). */
  buyAmount: BuyAmount;
  setBuyAmount: (a: BuyAmount) => void;
  /** Tap on a sidewalk station for the chosen amount: one purchase, one save, one sound (sidewalk-model `buyPlan`). */
  buyStation: (what: G.Upgrade) => boolean;
  /** Victor's attack: start the defence challenge. */
  defend: () => boolean;
  /** v5.16 (S2a): the rival's challenge in a shop: outsell MegaSlice. */
  startRival: (id: NeighborhoodId) => boolean;
  /** v5.16 (S2a): Waterfront's warming rack: buy the next tier. */
  buyRack: () => boolean;
  /** Put an owned cosmetic on (`on`) or take it off. */
  equip: (id: string, on: boolean) => void;
  /** The vanity shop: buy a cosmetic with diamonds (it is worn at once). */
  buyCosmetic: (id: string) => boolean;
  /** The UI has shown the endgame news: `news` = stars and recipe cards, `attack` = how the last attack ended. Clears it; not saved. */
  ackEndgame: (part: 'news' | 'attack') => void;
  /** v5.16 (S2b): University's menu mix, in whole percents of Pepperoni and Garlic Knots (Cheese is the rest). One save per change. */
  setMenu: (pepperoni: number, knots: number) => boolean;
  /** v5.16 (S2b): Industrial's wrench: fix the jammed oven. */
  fixJam: () => boolean;
  /** v5.16 (S2b): Uptown's Ingredients drawer card: buy the next tier. */
  buyIngredients: () => boolean;
  /** v5.16 (S2b): the UI has shown how the critic's visit went. Clears it; saved with the game. */
  ackCritic: () => void;
  /** v5.20 (C3): what only the screen knows ends some tutorial steps (a look seen, the drawer opened or closed): tell the tutorial. */
  noteCoach: (note: TutorialNote) => void;
  /** Short-lived message, e.g. "Not enough cash". */
  /** `need`: a need-cash toast clears itself once the player can afford it. */
  toast: { text: string; at: number; need?: number } | null;
  /** v5.25 (card T3): an ambient bark: `speaker` says `text` over `shop`'s kitchen for HEAD_BARKS.seconds (the scene draws it; not saved). Its banner twin uses `toast`. */
  ambientBark: { key: string; text: string; speaker: string; shop: NeighborhoodId; at: number } | null;
  /** v5.25 (card S7): the shop's free gift box was tapped and claimed: E9's `free_gift_claimed` event, for U7's reward moment (not saved). `ackGift` clears it. */
  giftClaimed: (FreeGiftClaimedEvent & { at: number }) | null;
  /** v5.25 (card S7): tap the gift box in the shop: claim the waiting gift (engine `claimFreeGift`). False when none waits. */
  claimShopGift: () => boolean;
  /** v5.25 (E10): pay for the shop's next renovation (engine `renovate`): stations start over, the level goes up. False, with the reason in the toast, when it cannot. */
  renovate: (shop: NeighborhoodId) => boolean;
  /** v5.25 (E10): buy one of a renovation's decor items with cash (engine `buyRenoDecor`). False, with the reason in the toast, when it cannot. */
  buyRenoDecor: (shop: NeighborhoodId, item: string) => boolean;
  /** v5.25: the reward moment has shown the claimed gift; clears `giftClaimed`. */
  ackGift: () => void;

  load: () => Promise<void>;
  save: () => Promise<void>;
  tick: (dt: number) => void;
  /** Tap the active pizzeria: the next station that can start (no GM) or a rush (GM). */
  tapShop: () => void;
  /** Tap one station of the active pizzeria. Returns why it was refused (the scene shows it under the badge), or null. */
  tapStation: (st: Station) => string | null;
  buy: (what: G.Upgrade) => boolean;
  buyFleet: () => boolean;
  buyDecor: (kind: DecorKind) => boolean;
  /** Nonna's night oven: buy the next tier of the away meter. */
  buyNightOven: () => boolean;
  build: (id: NeighborhoodId) => boolean;
  /** Waterfront's finale: bid on Pier 9. */
  placeBid: () => boolean;
  /** v5.18 (E3): sell the city for Franchise Stars and start the next one. Not undoable; the confirm sheet (card T2) asks twice. False when no franchise is on offer. */
  franchise: () => boolean;
  setActive: (id: NeighborhoodId) => void;
  finishScene: () => void;
  replayScene: (scene: Scene) => void;
  dismissOffline: () => void;
  /** Rewards (all via `commit`: a toast on refusal, a save on success). */
  claimDaily: (i: number) => boolean;
  claimChest: (i: number) => boolean;
  claimWeekly: (i: number) => boolean;
  claimWeeklyChest: () => boolean;
  startBooster: (i: number) => boolean;
  /** v5.23: buy a diamond booster (PAID_BOOSTERS id) into the paid-boost slot; false (nothing taken) when refused. */
  buyBooster: (id: string) => boolean;
  claimGift: (repair?: boolean) => boolean;
  /** The gift calendar opened by itself today: don't open it again until tomorrow. */
  markGiftShown: () => void;
  markScrapbookViewed: () => void;
  /** v5.22: the shop report sheet opened (the chapter task `report` reads it). */
  reportOpened: () => void;
  /** v5.22 (D556): the sheet played the "Missed reached 0" payoff; saved so it plays once, ever. Read `saveOf(game).missedZero`. */
  missedZeroShown: () => void;
  /** v5.17 (U3): the player owns Nonna's Plus (every ad benefit without the ad). Not saved: `purchases.owned()` is the truth, read again after the services start. */
  plus: boolean;
  syncPlus: () => void;
  /** A paid-out purchase (services `onGrant`): diamonds, a boost, a cosmetic, Plus. */
  receiveGrant: (grant: Grant) => void;
  /** What the last daily, weekly or gift claim paid, for the "double it" sheet (not saved); null once dismissed. */
  claimed: ClaimInfo | null;
  dismissClaim: () => void;
  /** Pay the last claim again (after an ad, or at once for a Plus owner). */
  doubleClaim: () => boolean;
  /** Swap daily task `i` for another kind (once a day, after an ad). */
  rerollDaily: (i: number) => boolean;
  /** The gift's missed day, saved after an ad instead of 20 diamonds (the engine allows it once per 30-day cycle). */
  repairGiftByAd: () => boolean;
  /** The shelf's free booster (once a day, after an ad). */
  freeBooster: () => boolean;
  /** The welcome-back gift's 2x (after an ad, or at once for a Plus owner). */
  doubleOffline: () => boolean;
  /** Small saved prefs of the store (the Starter Pack was offered, the day the shelf's booster was taken). */
  prefs: StorePrefs;
  /** Records that Nonna's Store intro has run (`prefs.starterOffered`). */
  markStarterOffered: () => void;
  /** One more rewarded ad paid (the ad button calls it; a Nonna's Plus owner takes no ad, so none is counted): the rolling 7-day count in the saved prefs. */
  recordAdGrant: () => void;
  resetGame: () => Promise<void>;
  // X4 (v5.19-test): the Test panel's story and save tools. Does nothing in a normal build.
  /** Put `game` in place as if it had just been loaded: the popups and the scene of the old one are gone, the story gap and the kitchen-tap gate are open (a waiting beat plays at once), and it is saved. */
  testSetGame: (game: GState.GameState) => void;
  // end X4
}
