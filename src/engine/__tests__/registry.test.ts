// T87 (C112): the "+$X/s" caches refresh when an event, an attack or a recipe card moves a shop's value.
// T88 (A31): a feature can be imported before the game, and only importing the features registers them.
/* eslint-disable @typescript-eslint/no-require-imports -- every require() here runs inside jest.isolateModules: it is a deliberate fresh load of the registry, which an import cannot give */
import type { NeighborhoodId } from '../../content/types';
import { getFeature } from '../features';
import { counterattack } from '../features/counterattack';
import { recipes } from '../features/recipes';
import * as G from '../state';
import * as GHints from '../hints';
import * as GOffline from '../offline';

import { NEIGHBORHOODS } from '../../content/cities/home/data';
const IDS = NEIGHBORHOODS.map((n) => n.id);
const at = (y: number, m: number, d: number, h = 0) => new Date(y, m - 1, d, h).getTime();
const FRI = at(2026, 11, 13, 18);
const withShop = (g: G.GameState, id: NeighborhoodId, patch: Partial<G.Shop>): G.GameState => ({
  ...g,
  shops: { ...g.shops, [id]: { ...g.shops[id], ...patch } },
});
/** A running Downtown whose stations are tied, so the bundle hint exists. */
const city = (now: number): G.GameState => {
  let g = G.newGame(now);
  for (const id of IDS) g = withShop(g, id, { built: true, managed: true, heads: G.allHeads(), prep: 10, ovens: 10, counter: 10, tables: 10, drivers: 5 });
  return { ...g, lastSavedAt: now };
};

describe('T87 shopLevelKey follows the features', () => {
  it('an event stamp, an attack and a new recipe card each change the key, and only of the shop they touch', () => {
    const calm = GOffline.playTick(city(at(2026, 11, 12, 18)), 1, at(2026, 11, 12, 18));
    const key = (g: G.GameState, id: NeighborhoodId) => GHints.shopLevelKey(g, id);
    const rush = GOffline.playTick(city(FRI), 1, FRI);
    expect(key(rush, 'uptown')).not.toBe(key(calm, 'uptown'));
    // game day: suburbs and downtown only
    const SUN = at(2026, 11, 15, 14);
    const game = GOffline.playTick(city(SUN), 1, SUN);
    const calmSun = GOffline.playTick(city(at(2026, 11, 14, 14)), 1, at(2026, 11, 14, 14));
    expect(key(game, 'suburbs')).not.toBe(key(calmSun, 'suburbs'));
    expect(key(game, 'uptown')).toBe(key(calmSun, 'uptown'));
    // an attack on one shop
    const attacked = { ...calm, x: { ...calm.x, counterattack: { ...getFeature(calm, counterattack), open: true, target: 'waterfront' as const } } };
    expect(key(attacked, 'waterfront')).not.toBe(key(calm, 'waterfront'));
    expect(key(attacked, 'uptown')).toBe(key(calm, 'uptown'));
    // a card
    const card = { ...calm, x: { ...calm.x, recipes: { ...getFeature(calm, recipes), owned: [...getFeature(calm, recipes).owned, 'recipe.suburbs.1'] } } };
    expect(key(card, 'suburbs')).not.toBe(key(calm, 'suburbs'));
    expect(key(card, 'downtown')).toBe(key(calm, 'downtown'));
  });
});

describe('T88 module order', () => {
  const features = [
    'recipes',
    'mastery',
    'counterattack',
    'events',
    'heads',
    'service',
    'layers/game-day',
    'layers/boats',
    'layers/rival',
    'layers/menu',
    'layers/shifts',
    'layers/stars',
  ];
  for (const f of features) {
    it(`importing features/${f} before the game does not throw`, () => {
      jest.isolateModules(() => {
        expect(() => require(`../features/${f}`)).not.toThrow();
      });
    });
  }

  it('the game alone has no features; importing the features registers them once, in order', () => {
    jest.isolateModules(() => {
      const game = require('../state');
      expect(game.newGame(0).x).toEqual({});
      require('../features');
      expect(Object.keys(game.newGame(0).x)).toEqual([
        'mastery',
        'counterattack',
        'events',
        'recipes',
        'heads',
        'service',
        'suburbsGameDay',
        'waterfrontBoats',
        'rival',
        'universityMenu',
        'industrialShifts',
        'uptownStars',
        'franchise',
        'renovationFx',
        'freeGift',
      ]);
      require('../features');
      expect(Object.keys(game.newGame(0).x)).toHaveLength(15);
    });
  });

  it('importing the features first works too', () => {
    jest.isolateModules(() => {
      const f = require('../features');
      const game = require('../state');
      expect(f.FEATURES).toHaveLength(15);
      expect(Object.keys(game.newGame(0).x)).toHaveLength(15);
    });
  });
});
