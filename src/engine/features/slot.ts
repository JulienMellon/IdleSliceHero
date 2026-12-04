// What every feature module re-declared: reading and writing its own slice of `GameState.x`, and (for a layer) finding the one shop it
// plays in. A leaf: it imports no feature and not the registry (`features/index.ts`), so any feature can use it without a cycle.
import { cityOf, layerHood } from '../../content/cities';
import type { LayerKind } from '../../content/cities/types';
import type { NeighborhoodId } from '../../content/types';
import type { GameState, Shop } from '../state';

export interface Slot<S> {
  /** The saved state, or `fresh(g)` when the game has none yet (a save from before the feature, or a registry that was not loaded). */
  read(g: GameState): S;
  /** A copy of `g` with the slice replaced. */
  write(g: GameState, s: S): GameState;
}

/** The slice at `GameState.x[key]`. `fresh` gets the game, for the one state that depends on its city. */
export function slot<S>(key: string, fresh: (g: GameState) => S): Slot<S> {
  return {
    read: (g) => (g.x?.[key] as S | undefined) ?? fresh(g),
    write: (g, s) => ({ ...g, x: { ...g.x, [key]: s } }),
  };
}

/** C154: this city's shop for a layer, or none (the layer is then off: every tick and hook returns early). */
export function layerShop(kind: LayerKind): {
  hoodOf(g: GameState): NeighborhoodId | null;
  shopOf(g: GameState): Shop | undefined;
  built(g: GameState): boolean;
} {
  const hoodOf = (g: GameState): NeighborhoodId | null => layerHood(cityOf(g), kind);
  const shopOf = (g: GameState): Shop | undefined => {
    const id = hoodOf(g);
    return id === null ? undefined : g.shops[id];
  };
  return { hoodOf, shopOf, built: (g) => !!shopOf(g)?.built };
}
