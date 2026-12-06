// The feature registry. A new gameplay feature is a new file in this folder plus one line in FEATURES.
import type { GameState } from '../state';
import { counterattack } from './counterattack';
import { events } from './events';
import { franchiseFeature } from './franchise';
import { freeGiftFeature } from './free-gift';
import { heads } from './heads';
import { mastery } from './mastery';
import { shiftsLayer } from './layers/shifts';
import { rival } from './layers/rival';
import { gameDayLayer } from './layers/game-day';
import { menuLayer } from './layers/menu';
import { starsLayer } from './layers/stars';
import { boatsLayer } from './layers/boats';
import { recipes } from './recipes';
import { renovationFeature } from './renovation';
import { FEATURES, registryScope } from './registry';
import { service } from './service';
import type { Feature } from './types';

export type { Feature } from './types';
export { FEATURES };

// Importing this file registers every feature, in the order their hooks run (the array itself is registry.ts, so game.ts needs
// no feature: A31). A module is evaluated once, so this runs once.
FEATURES.push(
  mastery,
  counterattack,
  events,
  recipes,
  heads,
  service,
  gameDayLayer,
  boatsLayer,
  rival,
  menuLayer,
  shiftsLayer,
  starsLayer,
  franchiseFeature,
  renovationFeature,
  freeGiftFeature,
);

/** A feature's state. Before the feature has ever saved, this is whatever `init`/`migrate` gave it. */
export function getFeature<S>(g: GameState, f: Feature<S>): S {
  return g.x[f.key] as S;
}

/** A copy of `g` with the feature's state replaced. */
export function setFeature<S>(g: GameState, f: Feature<S>, s: S): GameState {
  return { ...g, x: { ...g.x, [f.key]: s } };
}

/** Test helper: run `fn` with `list` as the registry, then put the real one back (even if `fn` throws). */
export function withFeatures<T>(list: Feature<any>[], fn: () => T): T {
  const saved = FEATURES.slice();
  FEATURES.splice(0, FEATURES.length, ...list);
  registryScope.depth++;
  try {
    return fn();
  } finally {
    registryScope.depth--;
    FEATURES.splice(0, FEATURES.length, ...saved);
  }
}
