/// <reference types="jest" />
import '../../engine/features';
import * as G from '../../engine/state';
import * as GEconomy from '../../engine/economy';
import { emptyLine } from '../../engine/pipeline';
import { cityOf } from '../../content/cities';
import { HOME_CHAPTERS } from '../../content/cities/home/chapters';
import { goalFields, hudSubtitle, hudView, screenClock } from '../hud-model';
import { rewardsHud } from '../rewards-model';

const NOW = 1000;
const job = { n: 4, left: 1, total: 2 };
const line = (o: object) => ({ ...emptyLine(), ...o });
const withShop = (g: G.GameState, id: string, patch: Partial<G.Shop>): G.GameState => ({
  ...g,
  shops: { ...g.shops, [id]: { ...g.shops[id as 'downtown'], ...patch } },
});
const boosted = (g: G.GameState, boosts: G.Boost[], paidUntil = 0): G.GameState => ({ ...g, rewards: { ...g.rewards, lastSeen: 500, boosts, paidUntil } });
/** What the game screen passes: the active shop, the city's income, and the running boost (if any). */
const subtitle = (g: G.GameState): string => {
  const hud = rewardsHud(g, NOW);
  return hudSubtitle(g.shops[g.active], GEconomy.earningsPerSecond(g), hud.mult, !!hud.boost);
};

const base = G.newGame(0);
const gm = withShop(base, 'downtown', { managed: true, built: true });
const late = withShop(
  withShop(base, 'uptown', { managed: true, built: true, prep: 60, ovens: 50, counter: 60, drivers: 20, tables: 40, sold: 900000 }),
  'downtown',
  { managed: true, built: true, prep: 40, ovens: 30, counter: 40, drivers: 10, tables: 20, sold: 500000 },
);
const boston = G.newGame(0, 'boston');

// Golden: these strings are what the screen's inline chain showed before it moved here (v5.27 R4). Same words, same order.
const GOLDEN: [string, G.GameState, string][] = [
  ['home, nothing started', base, 'Tap the prep table'],
  ['home, pies prepped', withShop(base, 'downtown', { line: line({ prepped: 3 }) }), 'Tap to bake · 3 prepped'],
  ['home, pies baked', withShop(base, 'downtown', { line: line({ baked: 7 }) }), 'Tap to serve · 7 baked'],
  ['home, baked wins over prepped', withShop(base, 'downtown', { line: line({ prepped: 2, baked: 5 }) }), 'Tap to serve · 5 baked'],
  ['home, prep running', withShop(base, 'downtown', { line: line({ prep: job }) }), 'Prepping…'],
  ['home, oven running', withShop(base, 'downtown', { line: line({ prep: job, oven: job }) }), 'Baking…'],
  ['home, counter running', withShop(base, 'downtown', { line: line({ prep: job, oven: job, counter: job }) }), 'Baking…'],
  ['home, three heads hired', withShop(base, 'downtown', { heads: G.allHeads(), built: true }), '$1/s citywide'],
  ['home, a GM, early', gm, '$3/s citywide'],
  ['home, late game', late, '$310/s citywide'],
  ['home, GM with a 2x boost', boosted(gm, [{ mult: 2, until: 100000, source: 'x' }]), '$6/s'],
  ['home, GM with the paid boost', boosted(gm, [], 100000), '$6/s'],
  ['home, late game with a 3x boost', boosted(late, [{ mult: 3, until: 100000, source: 'x' }]), '$932/s'],
  [
    'home, a boost on a shop the player runs',
    boosted(withShop(base, 'downtown', { line: line({ baked: 7 }) }), [{ mult: 2, until: 100000, source: 'x' }]),
    'Tap to serve · 7 baked',
  ],
  ['Boston, nothing started', boston, 'Tap the prep table'],
  ['Boston, a GM', withShop(boston, 'north-end', { managed: true, built: true }), '$3.3K/s citywide'],
];

describe('hudSubtitle (golden)', () => {
  test.each(GOLDEN)('%s', (_name, g, text) => {
    expect(subtitle(g)).toBe(text);
  });

  test('an expired boost shows the plain citywide line', () => {
    const g = boosted(gm, [{ mult: 2, until: 900, source: 'x' }]);
    expect(subtitle(g)).toBe('$3/s citywide');
  });

  test('the boost line drops "citywide" and the rate is the boosted one', () => {
    expect(hudSubtitle(gm.shops.downtown, 10, 2, true)).toBe('$20/s');
    expect(hudSubtitle(gm.shops.downtown, 10, 2, false)).toBe('$20/s citywide');
    expect(hudSubtitle(gm.shops.downtown, 10, 1, false)).toBe('$10/s citywide');
  });
});

describe('hudView', () => {
  test('is the subtitle and the rewards HUD as primitives', () => {
    const g = boosted(gm, [{ mult: 2, until: 100000, source: 'x' }]);
    const v = hudView(g, NOW);
    expect(v.subtitle).toBe('$6/s');
    expect(v.mult).toBe(2);
    expect(v.boostText).toMatch(/^2.* /);
    expect(v.badge).toBe(0);
    expect(v.newScenes).toBe(0);
  });

  test('no boost: no text, the multiplier is 1; the same game gives equal values (a shallow view stays put)', () => {
    const a = hudView(base, NOW);
    const b = hudView(base, NOW);
    expect(a.boostText).toBeUndefined();
    expect(a.mult).toBe(1);
    expect(a).toEqual(b);
  });

  test('new scenes count the seen scenes the scrapbook has not shown', () => {
    expect(hudView({ ...base, seenScenes: ['a', 'b', 'c'], scrapbookViewed: 1 }, NOW).newScenes).toBe(2);
    expect(hudView({ ...base, seenScenes: ['a'], scrapbookViewed: 4 }, NOW).newScenes).toBe(0);
  });

  test('the scrapbook ring shows while a story scene is left, and not after the last', () => {
    expect(typeof hudView(base, NOW).ring).toBe('number');
    const all = { ...base, seenScenes: cityOf(base).scenes.map((sc) => sc.id) };
    expect(hudView(all, NOW).ring).toBeUndefined();
  });
});

describe('screenClock', () => {
  test('the tick is the clock unless lastSeen is ahead of it; a rollback shows past 2 s', () => {
    const at = (lastSeen: number) => ({ ...base, rewards: { ...base.rewards, lastSeen } });
    expect(screenClock(at(500), 1234)).toEqual({ now: 1234, sec: 1000, clockOff: false });
    expect(screenClock(at(1500), 1234)).toEqual({ now: 1500, sec: 1500, clockOff: false });
    expect(screenClock(at(5000), 1000).clockOff).toBe(true);
  });
});

describe('goalFields', () => {
  test('the chapter goal while a chapter is open', () => {
    const g = { ...base, seenScenes: HOME_CHAPTERS.slice(0, 1).map((c) => c.sceneId) };
    const f = goalFields(g, null);
    expect(f.kind).toBe('chapter');
    expect(f.key).toBeTruthy();
    expect(f.trophy).toBeUndefined();
  });

  test('the story count with a trophy once there is no chapter and no mastery line', () => {
    const f = goalFields(G.newGame(0, 'boston'), null);
    expect(f.kind).toBe('story');
    expect(f.trophy).toBe(true);
    expect(f.label).toMatch(/^Story 0\/\d+/);
  });
});
