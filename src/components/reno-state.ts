// The renovation UI's own state (v5.25, card U7): which shop's confirm screen is open, the reward moment that is playing, and the shop whose upgrade list should open once
// it ends. Not saved. `renovateShop` and `buyReno` run E10's engine calls on the game store the way the store's own `commit` does (sound, tutorial step, save).
import { create } from 'zustand';

import { emitAudio } from '../audio/bus';
import type { NeighborhoodId } from '../content/types';
import { gameNow } from '../engine/clock';
import { buyRenoDecor, renovate } from '../engine/features/renovation';
import { KEY as GIFT_KEY, type FreeGiftState } from '../engine/features/free-gift';
import type { GameState } from '../engine/game';
import { tutorialAdvance } from '../engine/tutorial';
import { useGame } from '../store/game-store';
import { renoPlan, type RenoPlan } from './moment-model';

interface RenoUi {
  /** The shop whose confirm screen is open. */
  confirm: NeighborhoodId | null;
  /** The renovation moment that is playing (the gift's moment is `useGame.giftClaimed`). */
  moment: RenoPlan | null;
  /** The moment ended: the main screen opens this shop's upgrade list (the new decor is its first rows), then clears it. */
  openList: NeighborhoodId | null;
  openConfirm: (shop: NeighborhoodId) => boolean;
  closeConfirm: () => void;
  endMoment: () => void;
  clearOpenList: () => void;
}

export const useRenoUi = create<RenoUi>()((set) => ({
  confirm: null,
  moment: null,
  openList: null,
  openConfirm: (shop) => {
    set({ confirm: shop });
    return true;
  },
  closeConfirm: () => set({ confirm: null }),
  endMoment: () => set((s) => (s.moment ? { moment: null, openList: s.moment.shop } : s)),
  clearOpenList: () => set({ openList: null }),
}));

/** A refused buy says why in the game's toast, and buzzes. */
function refuse(reason: string) {
  emitAudio({ type: 'refused' });
  const at = gameNow();
  useGame.setState({ toast: { text: reason, at } });
  setTimeout(() => {
    if (useGame.getState().toast?.at === at) useGame.setState({ toast: null });
  }, 1800);
}

/** Pay for the shop's next renovation: its stations start over, the plaque goes up and the moment starts. False (with the reason in the toast) when it cannot. */
export function renovateShop(shop: NeighborhoodId): boolean {
  const r = renovate(useGame.getState().game, shop);
  if (!r.ok) {
    refuse(r.reason);
    return false;
  }
  emitAudio({ type: 'collect', size: 2 });
  useGame.setState({ game: tutorialAdvance(r.state) });
  void useGame.getState().save();
  useRenoUi.setState({ confirm: null, moment: renoPlan(r.state, shop, r.event.level) });
  return true;
}

/** Buy one of a renovation's decor items with cash. */
export function buyReno(shop: NeighborhoodId, item: string): boolean {
  const r = buyRenoDecor(useGame.getState().game, shop, item);
  if (!r.ok) {
    refuse(r.reason);
    return false;
  }
  emitAudio({ type: 'buy', what: 'decor', sting: null });
  useGame.setState({ game: tutorialAdvance(r.state) });
  void useGame.getState().save();
  return true;
}

/** How many free gifts the player has claimed (the one just claimed included). */
export const giftCount = (g: GameState): number => (g.x?.[GIFT_KEY] as FreeGiftState | undefined)?.count ?? 1;
