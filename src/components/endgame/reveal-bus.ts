// A recipe card's reveal is a centred card, not a strip in the notice column: the toast (news-toast.tsx) hands the cards of a batch to the
// reveal (recipe-reveal.tsx) through this tiny bus. Pure TS: unit-tested in node.
import { createBus } from '../../lib/bus';
import { createFlag } from '../../lib/flag';

import type { NewsItem } from './news-model';

export type RecipeNews = Extract<NewsItem, { kind: 'recipe' }>;
const reveals = createBus<RecipeNews>();

/** The reveal listens here; returns the unsubscribe. */
export const onReveal = reveals.on;

/** Show one recipe card. Returns false when nothing is listening (the card is then shown by the toast column instead). */
export function emitReveal(item: RecipeNews): boolean {
  if (!reveals.size()) return false;
  reveals.emit(item);
  return true;
}

/** The card is at most this wide (pt) and always leaves 24 pt either side: 220 pt on an iPhone SE (320). */
export const REVEAL_W = 220;
export const revealWidth = (screenW: number): number => Math.min(REVEAL_W, Math.max(0, screenW - 48));

// D505: while a recipe card is up the notices under it (the attack banner, the event banner, the challenge chip) wait, so none covers the card's title.
const up = createFlag(false);

/** The reveal calls this as its queue fills and empties. */
export const setRevealUp = (next: boolean): void => up.set(next);
export const getRevealUp = (): boolean => up.get();
export const useRevealUp = (): boolean => up.useValue();
