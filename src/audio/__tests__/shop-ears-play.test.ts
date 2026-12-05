// Card A6: the shop's three ears are heard in play. A real shop (the engine's own ticks and report) feeds ShopEars the way the director does, and what
// it returns goes through a real mixer to a recording output: each moment must reach `play` once, from an effect that is already created, and none
// may repeat inside 8 s.
import { NONNA_TAKEOVER } from '../../content/cities/home/fit';
import * as G from '../../engine/state';
import * as GOffline from '../../engine/offline';
import { withFeatures } from '../../engine/features';
import { reportView, service } from '../../engine/features/service';
import { COMMON_SFX, createMixer, launchPlan, type Catalog } from '../mixer';
import { createSilentOutput, type AudioOutput } from '../output-core';
import { EARS, ShopEars, type ShopSound } from '../shop-ears';
import { ReportViewCache, earsListening } from '../shop-view';

const T0 = 1_800_000_000_000;
const SFX_COUNT: Record<string, number> = {
  tap: 4,
  cash: 5,
  buy: 8,
  rush: 4,
  bubble: 3,
  full: 2,
  refused: 2,
  click: 1,
  sparkle: 1,
  milestone: 1,
  fleet: 5,
  oven_ding: 1,
  phone_ring: 1,
  tip_bell: 1,
};
const CATALOG: Catalog = {
  sfxCount: (id) => SFX_COUNT[id],
  music: () => ({ seconds: 90, bpm: 99, beatsPerBar: 3 }),
  sting: () => ({ seconds: 6, downbeatSeconds: 0.6 }),
  story: () => ({ seconds: 4.7 }),
};

function kit(levels: { prep: number; ovens: number; counter: number }, drivers: number, tables: number): G.GameState {
  let g = G.newGame(T0);
  g = { ...g, seenScenes: [...g.seenScenes, NONNA_TAKEOVER.sceneId] };
  return {
    ...g,
    shops: { ...g.shops, downtown: { ...g.shops.downtown, built: true, managed: true, heads: G.noHeads(), drivers, tables, ...levels } },
  };
}

/** Play `seconds` of a shop, feed the ears like the director's `listenToShop`, send every sound through a mixer; returns what played and when. */
function listen(g: G.GameState, seconds: number) {
  const plays: { id: string; at: number }[] = [];
  const loaded = new Set<string>();
  const out: AudioOutput = {
    ...createSilentOutput(),
    load: (id) => void loaded.add(id),
    isLoaded: (id) => loaded.has(id),
    play: (id) => void plays.push({ id, at: Date.now() }),
  };
  const mixer = createMixer({ out, catalog: CATALOG, prefs: () => ({ music: true, sound: true }), random: () => 0.5 });
  mixer.boot({ unlocked: true });
  mixer.afterFirstFrame();
  jest.advanceTimersByTime(5000); // the effects are created after the first frame
  const ears = new ShopEars();
  for (let i = 1; i <= seconds; i++) {
    g = GOffline.playTick(g, 1, T0 + i * 1000);
    jest.setSystemTime(1_000_000 + i * 1000);
    const view = reportView(g, 'downtown', T0 + i * 1000);
    const shop = g.shops.downtown;
    let order = 0;
    for (const d of shop.line.departures) if (d.kind === 'driver' && d.id > order) order = d.id;
    const heard: ShopSound[] = ears.step(Date.now(), {
      live: true,
      ovens: view.symptoms.ovens,
      floor: view.symptoms.floor,
      tipping: view.state === 'tipping',
      baked: shop.line.baked,
      sold: shop.sold,
      order,
    });
    for (const s of heard) mixer.sfx(s, { jitter: 0 });
  }
  return { plays, loaded };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(1_000_000);
});
afterEach(() => jest.useRealTimers());

describe('the three ears are created with the common effects', () => {
  it('oven_ding, phone_ring and tip_bell are in the launch plan, so the first play finds them ready', () => {
    const { launch, rest } = launchPlan(CATALOG);
    for (const id of ['oven_ding', 'phone_ring', 'tip_bell']) {
      expect(COMMON_SFX).toContain(id);
      expect([...launch, ...rest]).toContain(`sfx:${id}/0`);
    }
  });
});

describe('each moment of a real shop is heard', () => {
  it('a busy, well-run shop plays the ding (a batch landed), the phone (a delivery order) and the bell (tipping) from created effects', () => {
    const { plays, loaded } = withFeatures([service], () => listen(kit({ prep: 10, ovens: 10, counter: 10 }, 10, 1), 240));
    for (const id of ['oven_ding', 'phone_ring', 'tip_bell']) {
      expect(plays.filter((p) => p.id === `sfx:${id}/0`).length).toBeGreaterThanOrEqual(1);
      expect(loaded.has(`sfx:${id}/0`)).toBe(true);
    }
  });

  it('a swamped counter still dings, and a line at the door still rings', () => {
    const { plays } = withFeatures([service], () => listen(kit({ prep: 20, ovens: 20, counter: 1 }, 10, 1), 240));
    expect(plays.some((p) => p.id === 'sfx:oven_ding/0')).toBe(true);
    expect(plays.some((p) => p.id === 'sfx:phone_ring/0')).toBe(true);
  });

  it('no sound repeats inside 8 s', () => {
    for (const levels of [
      { prep: 10, ovens: 10, counter: 10 },
      { prep: 20, ovens: 20, counter: 1 },
    ]) {
      const { plays } = withFeatures([service], () => listen(kit(levels, 10, 1), 600));
      for (const id of ['sfx:oven_ding/0', 'sfx:phone_ring/0', 'sfx:tip_bell/0']) {
        const times = plays.filter((p) => p.id === id).map((p) => p.at);
        for (let i = 1; i < times.length; i++) expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(EARS.minGapMs);
      }
    }
  });
});

describe('U38: the shop report is read once a second, and only with the game screen in focus', () => {
  it('shares one reportView per shop per second, and reads again in the next second, for another shop or another game', () => {
    const g = kit({ prep: 3, ovens: 3, counter: 3 }, 1, 2);
    const read = jest.fn(reportView);
    const cache = new ReportViewCache(read);
    const a = cache.get(g, 'downtown', T0 + 400);
    expect(cache.get(g, 'downtown', T0 + 900)).toBe(a);
    expect(read).toHaveBeenLastCalledWith(g, 'downtown', T0 + 400); // read at the tick's stamp, not the save's
    expect(read).toHaveBeenCalledTimes(1);
    cache.get(g, 'downtown', T0 + 1000);
    expect(read).toHaveBeenCalledTimes(2);
    cache.get(g, 'suburbs', T0 + 1000);
    expect(read).toHaveBeenCalledTimes(3);
    cache.get({ ...g, playSeconds: 50 }, 'suburbs', T0 + 1000);
    expect(read).toHaveBeenCalledTimes(3); // the same game, later
    cache.get(g, 'suburbs', T0 + 1000); // a game with less play time is another game

    expect(read).toHaveBeenCalledTimes(4);
  });

  it('listens only when every condition holds, the screen focus among them', () => {
    const all = { loaded: true, playing: false, offline: false, sound: true, appActive: true, focused: true, live: true };
    expect(earsListening(all)).toBe(true);
    for (const k of Object.keys(all) as (keyof typeof all)[]) {
      expect(earsListening({ ...all, [k]: k === 'playing' || k === 'offline' ? true : false })).toBe(false);
    }
  });
});
