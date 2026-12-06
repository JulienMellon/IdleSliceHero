// v5.25 (E10): the store's `renovate` and `buyRenoDecor` actions: they charge, update the game, toast a refusal and save.
const mem: { save: string | null } = { save: null };
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (k: string) => (k.includes('save') ? mem.save : null),
    setItem: async (k: string, v: string) => {
      if (k.includes('save')) mem.save = v;
    },
    removeItem: async () => {},
  },
}));
jest.mock('../../services', () => ({
  analytics: { track: () => {} },
  EVENTS: {},
  onGrant: () => () => {},
  purchases: { owned: () => [] },
  startServices: async () => {},
}));

import { hoodIds } from '../../content/cities';
import { HOME_CITY } from '../../content/cities/home';
import { FOOTPRINTS, OVEN_GRADES } from '../../content/cities/home/fit';
import { RENO_ITEMS } from '../../content/renovation';
import { nextRenoCost, renoDecorPrice, renoLevel } from '../../engine/features/renovation';
import { allHeads, newGame, type GameState } from '../../engine/state';
import { renoTotal } from '../../audio/moments';
import { useGame } from '../game-store';

const HOME = hoodIds(HOME_CITY);

/** A home game with every shop built; Downtown has all three stars. */
function rich(cash = 1e30): GameState {
  let g = newGame(1_700_000_000_000);
  for (const id of HOME)
    g = { ...g, shops: { ...g.shops, [id]: { ...g.shops[id], built: true, managed: true, prep: 40, ovens: 40, counter: 40, drivers: 40, tables: 40 } } };
  g = { ...g, shops: { ...g.shops, downtown: { ...g.shops.downtown, heads: allHeads(), footprint: FOOTPRINTS.length - 1, grade: OVEN_GRADES.length - 1 } } };
  return { ...g, cash };
}
const put = (g: GameState) => useGame.setState({ game: g, toast: null });
const game = () => useGame.getState().game;

describe('store.renovate', () => {
  it('renovates a three-star shop: pays, resets its stations, bumps the renovation total', () => {
    const g = rich();
    put(g);
    const cost = nextRenoCost(g, 'downtown') as number;
    const before = renoTotal(g.renovation);
    expect(useGame.getState().renovate('downtown')).toBe(true);
    expect(renoLevel(game(), 'downtown')).toBe(1);
    expect(renoTotal(game().renovation)).toBe(before + 1);
    expect(game().cash).toBe(g.cash - cost);
    expect(game().shops.downtown.prep).toBe(1);
    expect(game().shops.downtown.heads).toEqual(g.shops.downtown.heads);
    expect(useGame.getState().toast).toBeNull();
  });

  it('refuses a shop below three stars, and says why', () => {
    put(rich());
    expect(useGame.getState().renovate('suburbs')).toBe(false);
    expect(renoLevel(game(), 'suburbs')).toBe(0);
    expect(useGame.getState().toast?.text).toBe('Earn all three stars first');
  });

  it('refuses a fourth renovation', () => {
    put(rich());
    for (let i = 0; i < 3; i++) expect(useGame.getState().renovate('downtown')).toBe(true);
    const done = game();
    expect(renoLevel(done, 'downtown')).toBe(3);
    expect(useGame.getState().renovate('downtown')).toBe(false);
    expect(game()).toBe(done);
    expect(useGame.getState().toast?.text).toBe('Fully renovated');
  });

  it('refuses when the cash is short, naming the price', () => {
    put(rich(0));
    expect(useGame.getState().renovate('downtown')).toBe(false);
    expect(renoLevel(game(), 'downtown')).toBe(0);
    expect(useGame.getState().toast?.need).toBe(nextRenoCost(game(), 'downtown'));
  });
});

describe('store.buyRenoDecor', () => {
  const item = RENO_ITEMS.downtown[0].decor[0];

  it('buys a decor item of a reached level with cash', () => {
    put(rich());
    expect(useGame.getState().renovate('downtown')).toBe(true);
    const g = game();
    const price = renoDecorPrice(g, 'downtown', item) as number;
    expect(useGame.getState().buyRenoDecor('downtown', item)).toBe(true);
    expect(game().renovation.downtown.decor).toContain(item);
    expect(game().cash).toBe(g.cash - price);
  });

  it('refuses for lack of cash and leaves the game alone', () => {
    put(rich());
    useGame.getState().renovate('downtown');
    put({ ...game(), cash: 0 });
    const g = game();
    expect(useGame.getState().buyRenoDecor('downtown', item)).toBe(false);
    expect(game()).toBe(g);
    expect(useGame.getState().toast?.text).toContain('need');
  });

  it('refuses an item of a level not reached', () => {
    put(rich());
    expect(useGame.getState().buyRenoDecor('downtown', item)).toBe(false);
    expect(useGame.getState().toast?.text).toBe('Not available yet');
  });
});
