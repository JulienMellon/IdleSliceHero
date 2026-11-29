/// <reference types="jest" />
// The renovation UI's words and numbers (v5.25, card U7): the offer, the locked hint, the confirm screen's two columns, the new decor.
import '../../engine/features';
import { HOME_CITY } from '../../content/cities/home';
import { FOOTPRINTS, OVEN_GRADES } from '../../content/cities/home/fit';
import { hoodIds } from '../../content/cities';
import * as G from '../../engine/game';
import { renovate } from '../../engine/features/renovation';
import { rateKey, renoConfirm, renoDecorCards, renoOffer, stationLevels } from '../reno-model';

const HOME = hoodIds(HOME_CITY);

/** A home game whose Downtown has three stars (and a head, so its stars show); `cash` is what the player holds. */
function game(cash: number, stars = true): G.GameState {
  const g = G.newGame(1_700_000_000_000);
  const sh = g.shops.downtown;
  const full = { ...sh, built: true, managed: true, prep: 40, ovens: 40, counter: 40, drivers: 40, tables: 40, heads: G.allHeads() };
  const shop = stars ? { ...full, footprint: FOOTPRINTS.length - 1, grade: OVEN_GRADES.length - 1 } : full;
  return { ...g, cash, shops: { ...g.shops, downtown: shop } };
}
const ok = <T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> => {
  expect(r.ok).toBe(true);
  return r as Extract<T, { ok: true }>;
};

describe('renoOffer', () => {
  it('offers the first renovation with its price on the button, and says so in T3’s words', () => {
    const o = renoOffer(game(1e9), 'downtown');
    expect(o.kind).toBe('offer');
    if (o.kind !== 'offer') return;
    expect(o.title).toBe('Renovate Downtown for 2x income');
    expect(o.level).toBe('Renovation I');
    expect(o.label).toBe('Renovate · $250K');
    expect(o.canBuy).toBe(true);
  });

  it('keeps the offer, greyed, while the player is short of cash', () => {
    const o = renoOffer(game(1000), 'downtown');
    expect(o.kind).toBe('offer');
    expect(o.kind === 'offer' && o.canBuy).toBe(false);
  });

  it('says what is needed below three stars, and shows no button', () => {
    const o = renoOffer(game(1e9, false), 'downtown');
    expect(o.kind).toBe('locked');
    expect(o.kind === 'locked' && o.detail).toContain('Earn all three stars first');
  });

  it('shows nothing for a shop with no head yet, a shop not built, or while Nonna teaches', () => {
    expect(renoOffer(G.newGame(0), 'downtown').kind).toBe('hidden');
    expect(renoOffer(game(1e9), 'suburbs').kind).toBe('hidden');
    expect(renoOffer(game(1e9), 'downtown', true).kind).toBe('hidden');
  });

  it('moves on to the next level, then says it is done', () => {
    let g = game(1e12);
    g = ok(renovate(g, 'downtown')).state;
    const two = renoOffer(g, 'downtown');
    expect(two.kind === 'offer' && two.title).toBe('Renovate Downtown for 3x income');
    g = ok(renovate(g, 'downtown')).state;
    g = ok(renovate(g, 'downtown')).state;
    const done = renoOffer(g, 'downtown');
    expect(done.kind).toBe('maxed');
    expect(done.kind === 'maxed' && done.label).toBe('Fully renovated');
  });
});

describe('stationLevels (U44)', () => {
  it('is one string of whole levels that a tick of sales does not change, so the confirm view is not rebuilt at 5 Hz', () => {
    const g = game(1e9);
    expect(stationLevels(g.shops.downtown)).toBe('40,40,40,40,40');
    const ticked = { ...g.shops.downtown, sold: g.shops.downtown.sold + 3, made: 7.5 };
    expect(stationLevels(ticked)).toBe(stationLevels(g.shops.downtown));
    expect(stationLevels({ ...g.shops.downtown, ovens: 41 })).toBe('40,41,40,40,40');
    expect(stationLevels(undefined)).toBe('');
  });
});

describe('renoConfirm', () => {
  it('has a column of what starts over and a column of what is kept and gained', () => {
    const c = renoConfirm(game(1e9), 'downtown')!;
    expect(c.title).toBe('Renovate Downtown?');
    expect(c.resets.stations).toEqual(['Prep 40 → 1', 'Ovens 40 → 1', 'Counter 40 → 1', 'Drivers 40 → 1', 'Tables 40 → 1']);
    expect(c.keeps.lines).toEqual(['Your cash', 'Your whole staff', 'Every neighborhood you’ve opened', 'Decor you’ve already bought']);
    expect(c.gains.lines[0]).toBe('2x income in Downtown');
    expect(c.gains.lines[1]).toBe('Bronze plaque by the door');
    expect(c.gains.lines[2]).toBe('New fixture: Scalloped awning');
    expect(c.gains.lines[3]).toBe('3 new decor items to buy');
  });

  it('leads with the payoff as a hero, and says what the reset does to the rate (D591)', () => {
    const c = renoConfirm(game(1e9), 'downtown')!;
    expect(c.hero).toEqual({ mult: '2x', line: '2x income in Downtown' });
    expect(c.resets.rate).toMatch(/^Income \$\S+\/s → \$\S+\/s at first$/);
  });

  it('puts the price on the button, with "Not yet" always there; short of cash, the button says what it needs', () => {
    const c = renoConfirm(game(1e9), 'downtown')!;
    expect(c.button).toBe('Renovate for $250K');
    expect(c.canBuy).toBe(true);
    expect(c.cancel).toBe('Not yet');
    const poor = renoConfirm(game(10), 'downtown')!;
    expect(poor.canBuy).toBe(false);
    expect(poor.button).toBe('Need $250K');
  });

  it('is null once the shop is fully renovated', () => {
    let g = game(1e12);
    for (let i = 0; i < 3; i++) g = ok(renovate(g, 'downtown')).state;
    expect(renoConfirm(g, 'downtown')).toBeNull();
  });

  it('writes whole numbers only', () => {
    const c = renoConfirm({ ...game(1e9), shops: { ...game(1e9).shops, downtown: { ...game(1e9).shops.downtown, prep: 12.7 } } }, 'downtown')!;
    expect(c.resets.stations[0]).toBe('Prep 12 → 1');
    expect(JSON.stringify(c)).not.toMatch(/\d\.\d/);
  });
});

describe('renoDecorCards', () => {
  it('lists the three new decor items of the level reached, named and priced, none before the first renovation', () => {
    expect(renoDecorCards(game(1e9), 'downtown')).toEqual([]);
    const g = ok(renovate(game(1e9), 'downtown')).state;
    const cards = renoDecorCards(g, 'downtown');
    expect(cards.map((c) => c.thing)).toEqual(['espresso', 'wine-rack', 'chalkboard']);
    expect(cards.every((c) => c.name.length > 0 && !c.name.startsWith('reno.') && c.price > 0 && /^\$/.test(c.label))).toBe(true);
    expect(cards[0].detail).toMatch(/^\+\d+% pizza price$/);
  });

  it('puts the newest level first, so the three new items are in view when the list opens', () => {
    let g = ok(renovate(game(1e12), 'downtown')).state;
    g = ok(renovate(g, 'downtown')).state;
    expect(renoDecorCards(g, 'downtown').map((c) => c.thing)).toEqual(['pendant-lamps', 'vespa', 'herb-box', 'espresso', 'wine-rack', 'chalkboard']);
  });
});

describe('rateKey: the rate line’s own key (C220)', () => {
  it('moves with the shop’s grade and its manager, which the station levels do not show', () => {
    const g = game(1e9);
    const sh = g.shops.downtown;
    const base = { ...g, shops: { ...g.shops, downtown: { ...sh, managed: false, grade: 0 } } };
    const graded = { ...base, shops: { ...base.shops, downtown: { ...base.shops.downtown, grade: 2 } } };
    const managed = { ...base, shops: { ...base.shops, downtown: { ...base.shops.downtown, managed: true } } };
    expect(stationLevels(graded.shops.downtown)).toBe(stationLevels(base.shops.downtown));
    expect(rateKey(graded, 'downtown')).not.toBe(rateKey(base, 'downtown'));
    expect(rateKey(managed, 'downtown')).not.toBe(rateKey(base, 'downtown'));
  });
});
