// D586: a half-finished look set shows only inside its own neighbourhood's shop, so nothing outside it says the set exists. The neighbourhood's tab wears a "2/4" chip
// (the pieces owned of the set's total) from the first piece until the set is complete. Pure: unit-tested in node.
import { SETS, type SetId } from '../content/catalog';
import { t } from '../content/copy';
import type { NeighborhoodId } from '../content/types';
import { setProgress } from '../engine/vanity';
import type { GameState } from '../engine/state';

export interface SetChip {
  /** "2/4". */
  text: string;
  /** For a screen reader: "Rosa’s classic set, 2 of 4 pieces". */
  label: string;
}

/** The chip on a neighbourhood's tab: its set's pieces owned out of the total, null with none owned or the set complete (or no set). */
export function setChip(g: Pick<GameState, 'rewards'>, hood: NeighborhoodId): SetChip | null {
  const set = SETS.find((s) => s.hood === hood);
  if (!set) return null;
  const p = setProgress(g, set.id as SetId);
  if (p.owned === 0 || p.done) return null;
  return { text: `${p.owned}/${p.total}`, label: `${t(`set.${set.id}`)}, ${p.owned} of ${p.total}` };
}
