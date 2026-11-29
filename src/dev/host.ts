// A41: the one jump host over the real store, shared by the Neighbourhoods block (jumps-section.tsx) and the Story & save block (story-save-section.tsx): the game in memory,
// the test save slot, the test clock. A game is put in place with the store's `testSetGame`, which also clears the popups and the scene of the game that was left.
import AsyncStorage from '@react-native-async-storage/async-storage';

import { gameNow } from '../engine/clock';
import { useGame } from '../store/game-store';
import type { JumpHost } from './jumps';
import { TEST_SAVE_KEY } from './test-mode';

export const host: JumpHost = {
  storage: AsyncStorage,
  saveKey: TEST_SAVE_KEY,
  now: gameNow,
  current: () => useGame.getState().game,
  flush: () => useGame.getState().save(),
  set: (game) => useGame.getState().testSetGame(game),
};
