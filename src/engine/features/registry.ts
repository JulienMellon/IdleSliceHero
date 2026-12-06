// The feature registry's array, on its own so that game.ts can read it without importing any feature (A31): game.ts -> registry
// is a leaf, and features/index.ts fills it. Before this, game -> features -> game was a module-evaluation cycle that threw
// ("Cannot access 'recipes' before initialization") when a feature was imported before game.
import type { Feature } from './types';

/** Every feature, in the order their hooks run. Empty until `features/index.ts` has been imported (the store does it). */
export const FEATURES: Feature<any>[] = [];

/** R2: how many `withFeatures` calls are running. A test that swaps in an empty registry on purpose is not the "forgot to import engine/features" mistake the guard in economy.ts throws on. */
export const registryScope = { depth: 0 };
