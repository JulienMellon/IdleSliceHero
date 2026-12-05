// R9b: the shared feature slot and layer-shop helpers.
import { CITIES } from '../../../content/cities';
import { newGame, type GameState } from '../../state';
import { layerShop, slot } from '../slot';

describe('slot', () => {
  it('reads the saved slice, else the fresh one, and writes a copy', () => {
    const g = newGame(1000);
    const s = slot<{ n: number }>('probe', (game) => ({ n: game.cash }));
    expect(s.read(g)).toEqual({ n: g.cash });
    const w = s.write(g, { n: 5 });
    expect(w).not.toBe(g);
    expect(w.x.probe).toEqual({ n: 5 });
    expect(s.read(w)).toEqual({ n: 5 });
    expect(g.x.probe).toBeUndefined();
    expect(s.read({ ...g, x: undefined } as unknown as GameState)).toEqual({ n: g.cash });
  });
  it('layerShop finds the city’s shop for a layer, or none', () => {
    const g = newGame(1000);
    const boats = layerShop('boats');
    const id = boats.hoodOf(g);
    expect(id).not.toBeNull();
    expect(boats.shopOf(g)).toBe(g.shops[id!]);
    expect(boats.built(g)).toBe(!!g.shops[id!].built);
    // a city whose map has no boats layer: the layer is off
    const other = Object.values(CITIES).find((c) => !Object.values(c.layers).includes('boats'));
    if (other) {
      const off = { ...g, city: other.id } as GameState;
      expect([boats.hoodOf(off), boats.shopOf(off)]).toEqual([null, undefined]);
      expect(boats.built(off)).toBe(false);
    }
  });
});
