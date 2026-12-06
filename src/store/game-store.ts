// The game's one store, composed from its slices (store/slices/*). The shape of the whole is store/types.ts; what the slices share is store/helpers.ts.
// Persistence uses AsyncStorage directly (services/kv.ts is the services' own key-value shim, not this save).
import { create } from 'zustand';

import { STARTER_STEP } from '../engine/tutorial';
import '../engine/features'; // registers the features before any game is made
import { bindStore, makeHelpers } from './helpers';
import { core } from './slices/core';
import { layers } from './slices/layers';
import { monetization } from './slices/monetization';
import { rewards } from './slices/rewards';
import { shop } from './slices/shop';
import { story } from './slices/story';
import type { Store } from './types';

export { bonusBlocked, gameCovered, showToast } from './helpers';
export { RUSH_TAPS_KEPT, type OfflineSummary } from './types';

export const useGame = create<Store>((set, get, api) => {
  bindStore(api);
  const h = makeHelpers(set, get);
  return {
    ...core(set, get, h),
    ...shop(set, get, h),
    ...rewards(set, get, h),
    ...monetization(set, get, h),
    ...layers(set, get, h),
    ...story(set, get, h),
  };
});

// v5.23 (E6): the Store intro running in play (the Shop opening on Nonna's cue: step 17) is `prefs.starterOffered`: "the intro has run". The 30-second pop-up is gone.
useGame.subscribe((s, prev) => {
  if (!prev.loaded || !s.loaded || s.prefs.starterOffered) return;
  if (prev.game.tutorial < STARTER_STEP && s.game.tutorial >= STARTER_STEP) s.markStarterOffered();
});
