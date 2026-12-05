/**
 * @jest-environment <rootDir>/src/engine/__tests__/tz-env.js
 */
// R9b golden tests: pin today's outputs of the small helpers the engine and the models re-type (hashes and seeds, migration
// coercion, m:ss clocks) BEFORE they are swapped for shared ones, so the swap is proved identical. Saved schedules replay from
// these hashes and saves load through these coercers: do not edit __snapshots__ to make a refactor pass.
import { createHash } from 'crypto';
import { NONNA_TAKEOVER } from '../../content/cities/home/fit';
import { CITIES } from '../../content/cities';
import { migrateRenovation } from '../../content/renovation';
import { migrateChapterSave } from '../chapters';
import '../features';
import { FEATURES } from '../features';
import { pickHead } from '../features/heads';
import { pickTarget } from '../features/counterattack';
import { criticTarget } from '../features/layers/stars';
import { freshTimed, migrateTimed } from '../features/layers/game-day';
import * as G from '../state';
import * as GMigrate from '../migrate';
import * as GPurchases from '../purchases';
import { bonusGap, bonusPath } from '../bonus';
import { seededUnit } from '../hash';
import { refreshRewards } from '../rewards';
import { rerollTask } from '../offers';
import { mmss as layerMmss } from '../../components/layers/layer-model';
import { clockText as orderClock } from '../../components/order-model';
import { clockText as rewardsClock } from '../../components/rewards-model';

const T0 = 1_700_000_000_000;
const ODD: readonly unknown[] = [NaN, -1, -0, 0, 1.5, '3', null, undefined, Infinity, -Infinity, 1e300, 2 ** 53 + 2, true, [], {}];
const label = (v: unknown): string =>
  v === undefined
    ? 'undefined'
    : Object.is(v, -0)
      ? '-0'
      : typeof v === 'string'
        ? `'${v}'`
        : Array.isArray(v)
          ? '[]'
          : v && typeof v === 'object'
            ? '{}'
            : String(v);

/** A stable text for any value: sorted keys, and the numbers JSON would flatten (NaN, Infinity, -0) and `undefined` spelled out. */
function canon(v: unknown): string {
  if (v === undefined) return 'undefined';
  if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`;
  return `{${Object.keys(v)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canon((v as Record<string, unknown>)[k])}`)
    .join(',')}}`;
}
const digest = (v: unknown): string => createHash('sha1').update(canon(v)).digest('hex').slice(0, 12);

/** Nonna has taken over and Suburbs and Waterfront are built (the way golden.test.ts gets there). */
function builtGame(): G.GameState {
  let g: G.GameState = { ...G.newGame(T0), cash: 1e12, seenScenes: [NONNA_TAKEOVER.sceneId] };
  for (const id of ['suburbs', 'waterfront'] as const) {
    const b = GPurchases.buildShop({ ...g, cash: 1e12, seenScenes: [...g.seenScenes, 'suburbs-3'] }, id);
    if (!b.ok) throw new Error(b.reason);
    g = { ...b.state, cash: 5e5, seenScenes: g.seenScenes };
  }
  return g;
}

describe('golden: hashes and seeds', () => {
  const NOWS = [0, 1, 7, 1_000, 86_400, 1_699_999_999_999, T0, T0 + 7919, -5, -T0, 123.9, 2 ** 31, 2147483647, 2147483648, 1e15, 1e18, 1e300];

  it('a seed from a time (newBonus, newOrders, freshTimed)', () => {
    expect(NOWS.map((n) => [n, G.newBonus(n).seed, G.newGame(n).order.seed, freshTimed(n).seed])).toMatchSnapshot();
  });

  it('the seeded unit and what is built on it', () => {
    const seeds = [0, 1, 42, 7919, 123456789, 2147483646, G.newBonus(T0).seed];
    const out: unknown[] = [];
    for (const s of seeds) {
      for (const a of [0, 1, 2, 5, 9, 31]) for (const salt of [0, 1, 2, 3, 4, 9, 77]) out.push(seededUnit(s, a, salt));
      for (let n = 0; n < 6; n++) out.push(bonusGap(s, n), bonusPath(s, n), criticTarget(s, n));
    }
    expect(out).toMatchSnapshot();
  });

  it('a seeded pick (the head of the week, the week’s attack target)', () => {
    let g = G.newGame(T0);
    const heads = (on: boolean[]) => ({ prep: on[0], oven: on[1], counter: on[2] }) as unknown as G.Shop['heads'];
    const shops = { ...g.shops };
    const ids = Object.keys(shops);
    ids.forEach((id, i) => (shops[id] = { ...shops[id], built: i < 5, heads: heads([i % 2 === 0, i % 3 === 0, true]) }));
    g = { ...g, shops };
    const out: unknown[] = [];
    for (let week = 0; week < 40; week++) {
      out.push(pickHead(g, week));
      let prev: string | null = null;
      out.push(pickTarget(g, week, prev));
      prev = pickTarget(g, week, null);
      out.push(pickTarget(g, week + 1, prev));
    }
    expect(out).toMatchSnapshot();
  });

  it('the reward sets (a seeded shuffle of FNV-1a) and the daily swap (FNV-1a)', () => {
    let g = builtGame();
    const out: unknown[] = [];
    for (let d = 0; d < 21; d++) {
      const r = refreshRewards(g, new Date(2026, 10, 2 + d, 12).getTime());
      out.push(
        r.rewards.daily.map((t) => `${t.kind}:${t.target}`),
        r.rewards.weekly.map((t) => `${t.kind}:${t.target}`),
      );
      out.push(r.rewards.daily.map((_, i) => rerollTask(r, i)?.kind ?? null));
      g = { ...r, rewards: { ...r.rewards, rerollUsed: false } };
    }
    expect(out).toMatchSnapshot();
  });
});

describe('golden: migration coercion', () => {
  const home = CITIES.home;
  /** Every leaf of `v` (a number, string, boolean or null; array items count) as a path. */
  function leaves(v: unknown, path: (string | number)[] = []): (string | number)[][] {
    if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => leaves(x, [...path, Array.isArray(v) ? Number(k) : k]));
    return [path];
  }
  function put(v: unknown, path: (string | number)[], value: unknown): unknown {
    if (!path.length) return value;
    const [k, ...rest] = path;
    const copy = Array.isArray(v) ? [...v] : { ...(v as object) };
    (copy as Record<string | number, unknown>)[k] = put((v as Record<string | number, unknown>)[k], rest, value);
    return copy;
  }
  /** `run(sample)`, then `run` with each leaf replaced by each odd value, one at a time. */
  function sweep(sample: unknown, run: (raw: unknown) => unknown): Record<string, unknown> {
    const out: Record<string, unknown> = { valid: run(sample), none: run(undefined), null: run(null), string: run('x'), number: run(3), array: run([]) };
    for (const path of leaves(sample))
      for (const odd of ODD) {
        const raw = put(sample, path, odd);
        out[`${path.join('.')} = ${label(odd)}`] = digest(run(raw));
      }
    return out;
  }
  const hood = (i: number) => Object.keys(G.newGame(T0).shops)[i];
  const timed = { seed: 123456, n: 4, nextAt: 250.5, until: 30, at: 9 };
  const SAMPLES: Record<string, unknown> = {
    counterattack: {
      armedWeek: 5,
      seenWeek: 4,
      target: hood(0),
      open: true,
      defended: [hood(0), hood(1), 'nope', hood(0)],
      challenge: { target: 20, startSold: 3, left: 200 },
      retryAt: 100,
      news: { kind: 'lost' },
    },
    freeGift: { nextAt: 123456.7, count: 4, ready: true },
    heads: { week: 7, pick: { shopId: hood(0), station: 'oven' } },
    franchise: { count: 2, stars: 3, cityStart: 100.5, masteryBanked: 4 },
    mastery: { announced: ['a', 'b'], granted: [3, 'x', 3], synced: true, summary: { stars: 3, diamonds: 5.5, cosmetics: ['a'] } },
    recipes: { owned: [`${hood(0)}-1`, 'nope'], synced: true, summary: { cards: 2.7 } },
    suburbsGameDay: timed,
    waterfrontBoats: { ...timed, tier: 2, rack: 3.5, carry: 0.5, openedAt: 10 },
    universityMenu: { pepperoni: 30.4, knots: 80 },
    rival: { won: [hood(0), 'nope'], challenge: { hood: hood(0), target: 10, startSold: 2.5, left: 99 }, retryAt: { [hood(0)]: 50.5, [hood(1)]: 7 } },
    industrialShifts: { seed: 99, n: 3, nextAt: 40.5, jam: 12, startAt: 3, at: 8 },
    uptownStars: { seed: 99, n: 3, nextAt: 40.5, tier: 2, sign: 1, result: { target: 3, stars: 2, hit: true, cash: 100.5 } },
  };

  it('every feature slice, over odd values in every field', () => {
    const out: Record<string, unknown> = {};
    for (const f of FEATURES) {
      const sample = SAMPLES[f.key];
      out[`${f.key}/init`] = f.init(T0, home);
      out[`${f.key}/odd root`] = ODD.map((v) => f.migrate(v, T0, home));
      if (sample !== undefined) out[`${f.key}/sweep`] = sweep(sample, (raw) => f.migrate(raw, T0, home));
    }
    // every feature with a saved shape has a sample, so none is skipped
    expect(Object.keys(out).filter((k) => k.endsWith('/sweep')).length).toBeGreaterThanOrEqual(11);
    expect(out).toMatchSnapshot();
  });

  it('the shared timed schedule', () => {
    expect(sweep(timed, (raw) => migrateTimed(raw, T0 + 5))).toMatchSnapshot();
  });

  it('the chapters’ saved slice', () => {
    const sample = {
      done: ['a', 'b', 4],
      best: { a: 3.5, b: 'x', c: NaN, d: -2 },
      run: { k: { lo: 3, secs: 99999 }, j: null, m: { lo: -1, secs: 2.5 } },
      calm: { z: 7, y: Infinity },
      report: true,
      missedZero: true,
      coachDone: ['a', 'a', 5],
      banked: 3.7,
    };
    expect(sweep(sample, migrateChapterSave)).toMatchSnapshot();
  });

  it('the renovation field', () => {
    const ids = Object.keys(G.newGame(T0).shops);
    const sample = Object.fromEntries(ids.slice(0, 3).map((id, i) => [id, { level: i + 1.5, decor: ['a', 'b', 3] }]));
    const out = sweep(sample, (raw) => migrateRenovation(raw, home));
    expect(out).toMatchSnapshot();
    // with real decor ids, so the owned-by-level filter is on the path
    const g = G.newGame(T0);
    const real = JSON.parse(JSON.stringify(g.renovation));
    expect(digest(migrateRenovation(real, home))).toMatchSnapshot();
  });

  it('a whole save, over odd values in each top-level field and each section', () => {
    const g = builtGame();
    const save = JSON.parse(JSON.stringify({ ...g, saveVersion: 40 })) as Record<string, unknown>;
    const out: Record<string, string> = { plain: digest(GMigrate.migrate(save, T0 + 1000)) };
    for (const key of Object.keys(save)) {
      if (key === 'economy') continue;
      for (const odd of ODD) {
        out[`${key} = ${label(odd)}`] = digest(GMigrate.migrate({ ...save, [key]: odd }, T0 + 1000));
        const v = save[key];
        if (v && typeof v === 'object') {
          // every number inside this section at once, and every field of it on its own
          const all = leaves(v).reduce<unknown>((acc, p) => (typeof get(v, p) === 'number' ? put(acc, p, odd) : acc), v);
          out[`${key}.* = ${label(odd)}`] = digest(GMigrate.migrate({ ...save, [key]: all }, T0 + 1000));
        }
      }
    }
    for (const odd of ODD) {
      const all = leaves(save).reduce((acc, p) => (p[0] !== 'economy' && typeof get(save, p) === 'number' ? put(acc, p, odd) : acc), save as unknown);
      out[`** = ${label(odd)}`] = digest(GMigrate.migrate(all, T0 + 1000));
    }
    expect(out).toMatchSnapshot();
  });
  function get(v: unknown, path: (string | number)[]): unknown {
    return path.reduce<unknown>((acc, k) => (acc as Record<string | number, unknown>)[k], v);
  }
});

describe('golden: m:ss clocks', () => {
  const SECONDS = [0, 59, 60, 61, 3599, 3600, 3661, -1, -0.5, 0.2, 59.01, 125.4, 1e6, NaN, Infinity, -Infinity];
  it('layer-model mmss and rewards-model clockText agree on every input', () => {
    const out = SECONDS.map((s) => [label(s), layerMmss(s), rewardsClock(s)]);
    expect(out).toMatchSnapshot();
  });
  it('order-model clockText over finite input', () => {
    expect(SECONDS.filter(Number.isFinite).map((s) => [label(s), orderClock(s)])).toMatchSnapshot();
  });
});
