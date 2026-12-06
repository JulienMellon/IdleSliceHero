/// <reference types="jest" />
// D586: a half-finished look set wears a "2/4" chip on its neighbourhood's tab.
import { LOOKS } from '../../content/catalog';
import * as G from '../../engine/state';
import { setChip } from '../set-chip-model';

const withOwned = (ids: string[]): G.GameState => {
  const g = G.newGame(0);
  return { ...g, rewards: { ...g.rewards, cosmetics: ids } };
};
const classic = LOOKS.filter((l) => l.set === 'classic').map((l) => l.id);

describe('setChip', () => {
  it('is null with no piece owned, and for a neighbourhood with no set', () => {
    expect(setChip(withOwned([]), 'downtown')).toBeNull();
    expect(setChip(withOwned(classic.slice(0, 2)), 'nowhere')).toBeNull();
  });

  it('shows the pieces owned of the total while the set is half done', () => {
    const chip = setChip(withOwned(classic.slice(0, 2)), 'downtown');
    expect(chip?.text).toBe(`2/${classic.length}`);
    expect(chip?.label).toBe(`Rosa’s classic, 2 of ${classic.length}`);
  });

  it('goes away once the set is complete', () => {
    expect(setChip(withOwned(classic), 'downtown')).toBeNull();
  });
});
