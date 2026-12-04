// The layers: Victor's attack, the rival, the rack, the menu mix, the jam, the ingredients and the critic.
import { gameNow } from '../../engine/clock';
import { ackAttack, startChallenge } from '../../engine/features/counterattack';
import { buyRack as buyRackTier, rackPrice } from '../../engine/features/layers/boats';
import { setMenu as setUniversityMenu } from '../../engine/features/layers/menu';
import { startRivalChallenge } from '../../engine/features/layers/rival';
import { fixJam as fixOvenJam } from '../../engine/features/layers/shifts';
import { ackCritic as ackUptownCritic, buyIngredients as buyUptownIngredients, ingredientsPrice } from '../../engine/features/layers/stars';
import { ackMastery } from '../../engine/features/mastery';
import { ackRecipes } from '../../engine/features/recipes';
import { CLICK, type GetStore, type Helpers, type SetStore } from '../helpers';
import type { Store } from '../types';

export type LayersKeys = 'defend' | 'startRival' | 'buyRack' | 'ackEndgame' | 'setMenu' | 'fixJam' | 'buyIngredients' | 'ackCritic';

export const layers = (set: SetStore, get: GetStore, h: Helpers): Pick<Store, LayersKeys> => ({
  defend: () => h.commit(startChallenge(get().game, gameNow()), undefined, CLICK),

  startRival: (id) => h.commit(startRivalChallenge(get().game, id, gameNow()), undefined, CLICK),

  buyRack: () => h.commit(buyRackTier(get().game), { name: 'Warming rack', cost: rackPrice(get().game) }, h.plain('grade')),

  ackEndgame: (part) => {
    const g = get().game;
    const next = part === 'attack' ? ackAttack(g) : ackRecipes(ackMastery(g));
    if (next !== g) set({ game: next });
  },

  setMenu: (pepperoni, knots) => h.commit(setUniversityMenu(get().game, pepperoni, knots), undefined, CLICK),

  fixJam: () => h.commit(fixOvenJam(get().game), undefined, CLICK),

  buyIngredients: () => h.commit(buyUptownIngredients(get().game), { name: 'Ingredients', cost: ingredientsPrice(get().game) }, h.plain('decor')),

  ackCritic: () => h.apply(ackUptownCritic),
});
