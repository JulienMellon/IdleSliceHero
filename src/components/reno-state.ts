// The renovation UI's own state (v5.25, card U7): which shop's confirm screen is open, the reward moment that is playing, and the shop whose upgrade list should open once
// it ends. Not saved. `renovateShop` and `buyReno` call the game store's `renovate` and `buyRenoDecor` actions (E10's engine calls, with sound, tutorial step, save).
import { create } from 'zustand';

import type { NeighborhoodId } from '../content/types';
import { renoLevel } from '../engine/features/renovation';
import { KEY as GIFT_KEY, type FreeGiftState } from '../engine/features/free-gift';
import type { GameState } from '../engine/game';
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

/** Pay for the shop's next renovation (the store's `renovate`: sound, tutorial step, save, the toast on a refusal) and start the moment. False when it cannot. */
export function renovateShop(shop: NeighborhoodId): boolean {
  if (!useGame.getState().renovate(shop)) return false;
  const g = useGame.getState().game;
  useRenoUi.setState({ confirm: null, moment: renoPlan(g, shop, renoLevel(g, shop) as 1 | 2 | 3) });
  return true;
}

/** Buy one of a renovation's decor items with cash. */
export const buyReno = (shop: NeighborhoodId, item: string): boolean => useGame.getState().buyRenoDecor(shop, item);

/** How many free gifts the player has claimed (the one just claimed included). */
export const giftCount = (g: GameState): number => (g.x?.[GIFT_KEY] as FreeGiftState | undefined)?.count ?? 1;
