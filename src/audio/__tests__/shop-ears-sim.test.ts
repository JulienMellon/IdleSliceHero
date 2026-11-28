import { NONNA_TAKEOVER } from '../../content/cities/home/fit';
import type { NeighborhoodId } from '../../content/types';
import * as G from '../../engine/game';
import { withFeatures } from '../../engine/features';
import { reportView, service } from '../../engine/features/service';
import { ShopEars } from '../shop-ears';

const T0 = 1_800_000_000_000;
function kit(levels: { prep: number; ovens: number; counter: number }, drivers: number, tables: number, managed = true): G.GameState {
  let g = G.newGame(T0);
  g = { ...g, seenScenes: [...g.seenScenes, NONNA_TAKEOVER.sceneId] };
  const id: NeighborhoodId = 'downtown';
  return { ...g, shops: { ...g.shops, [id]: { ...g.shops[id], built: true, managed, heads: managed ? G.noHeads() : G.allHeads(), drivers, tables, ...levels } } };
}
function run(g: G.GameState, seconds: number) {
  const ears = new ShopEars();
  const heard: Record<string, number> = {};
  let now = T0;
  for (let i = 0; i < seconds; i++) {
    now += 1000;
    g = G.playTick(g, 1, now);
    const view = reportView(g, 'downtown', now);
    const shop = g.shops.downtown;
    for (const s of ears.step(now, { live: true, ovens: view.symptoms.ovens, floor: view.symptoms.floor, tipping: view.state === 'tipping', baked: shop.line.baked, sold: shop.sold }))
      heard[s] = (heard[s] ?? 0) + 1;
  }
  return heard;
}
test('explore', () => {
  withFeatures([service], () => {
    const out: Record<string, unknown> = {};
    out.tipping = run(kit({ prep: 10, ovens: 10, counter: 10 }, 10, 1), 300);
    out.slow = run(kit({ prep: 5, ovens: 5, counter: 5 }, 10, 1), 300);
    out.cold = run(kit({ prep: 5, ovens: 5, counter: 5 }, 10, 10), 300);
    out.ovensShort = run(kit({ prep: 20, ovens: 1, counter: 20 }, 10, 1), 300);
    out.counterShort = run(kit({ prep: 20, ovens: 20, counter: 1 }, 10, 1), 300);
    console.log(JSON.stringify(out));
  });
});
