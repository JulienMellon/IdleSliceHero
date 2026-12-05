/// <reference types="jest" />
import { attackLite } from '../../components/endgame/attack-model';
import { skyFirst, skyPresence } from '../../components/endgame/stack-model';
import * as G from '../state';
import {
  AD_WINDOW_MS,
  activePrefsKey,
  adCount7,
  attackWantsStrip,
  NO_PREFS,
  offerWaits,
  parsePrefs,
  PREFS_KEY,
  TEST_PREFS_KEY,
  withAdGrant,
  type StorePrefs,
} from '../monetization';

describe('saved prefs', () => {
  test('read back, and a damaged value is the default', () => {
    expect(parsePrefs(JSON.stringify({ starterOffered: true, boosterAdDay: '2026-11-11', adGrants: [5, 'x', 7] }))).toEqual({
      starterOffered: true,
      boosterAdDay: '2026-11-11',
      adGrants: [5, 7],
    });
    expect(parsePrefs(null)).toEqual(NO_PREFS);
    expect(parsePrefs('{"starterOffered":"yes","boosterAdDay":5}')).toEqual(NO_PREFS);
    expect(parsePrefs('nope')).toEqual(NO_PREFS);
  });
  test('the save key bytes do not change', () => {
    expect(PREFS_KEY).toBe('slice-empire/store/v1');
    expect(TEST_PREFS_KEY).toBe('slice-empire/store/test-v1');
    expect(activePrefsKey()).toBe(process.env.EXPO_PUBLIC_TEST_MODE === '1' ? TEST_PREFS_KEY : PREFS_KEY);
  });
});

describe('the rolling 7-day ad count', () => {
  test('a window of stamps', () => {
    const now = 10 * AD_WINDOW_MS;
    // the grants of 8, 6 and 3 days ago and now: the first is outside the window when the last comes in
    const day = 86_400_000;
    let p: StorePrefs = { ...NO_PREFS, adGrants: [now - 8 * day] };
    for (const ago of [6, 3, 0]) p = withAdGrant(p, now - ago * day);
    // the 8-day-old stamp was dropped when a later grant came in
    expect(p.adGrants).toHaveLength(3);
    expect(adCount7(p.adGrants, now)).toBe(3);
    expect(adCount7([now - AD_WINDOW_MS], now)).toBe(0);
    expect(adCount7([now - AD_WINDOW_MS + 1], now)).toBe(1);
    expect(withAdGrant(NO_PREFS, now).adGrants).toEqual([now]);
  });
  test('the ad stamps are a window and a cap, and a stamp from the future counts (T134)', () => {
    const now = 10 * AD_WINDOW_MS;
    // the window is dropped on write: only stamps inside it survive, the new one last
    expect(withAdGrant({ ...NO_PREFS, adGrants: [now - AD_WINDOW_MS - 1, now - AD_WINDOW_MS + 5] }, now).adGrants).toEqual([now - AD_WINDOW_MS + 5, now]);
    // the cap: 200 kept, the newest
    const many = Array.from({ length: 250 }, (_, i) => now - 1000 + i);
    const capped = withAdGrant({ ...NO_PREFS, adGrants: many }, now).adGrants;
    expect(capped).toHaveLength(200);
    expect(capped[capped.length - 1]).toBe(now);
    // a clock set back leaves stamps ahead of now: they still count
    expect(adCount7([now + 3 * 86_400_000], now)).toBe(1);
  });
});

describe('an order offer waits behind the sky strip (the store holds its clock)', () => {
  const NOW = new Date(2026, 10, 11, 12).getTime();
  const base = (): G.GameState => G.newGame(NOW);
  const offer = { hood: 'suburbs', target: 40, left: 45, variant: 0 } as const;
  const active = { hood: 'suburbs', target: 40, startSold: 0, left: 100, variant: 0 } as const;
  const orders = (base0: G.GameState): G.GameState[] => [
    base0,
    { ...base0, order: { ...base0.order, offer } },
    { ...base0, order: { ...base0.order, active } },
    { ...base0, order: { ...base0.order, offer, active } },
    { ...base0, order: { ...base0.order, result: { kind: 'done', hood: 'suburbs', reward: 1, left: 3, variant: 0 } } },
    { ...base0, order: { ...base0.order, offer, result: { kind: 'failed', hood: 'suburbs', reward: 0, left: 3, variant: 0 } } },
  ];
  const attack =
    (patch: Record<string, unknown> | null) =>
    (g: G.GameState): G.GameState =>
      patch === null
        ? g
        : {
            ...g,
            x: {
              ...g.x,
              counterattack: { armedWeek: 1, seenWeek: 1, target: 'downtown', open: true, defended: [], challenge: null, retryAt: 0, news: null, ...patch },
            },
          };
  const attacks = [
    attack(null),
    attack({}),
    attack({ open: false, target: null }),
    attack({ open: false }),
    attack({ challenge: { shopId: 'downtown', left: 60, target: 100, startSold: 0 } }),
    attack({ news: { kind: 'won', shopId: 'downtown' } }),
    attack({ news: { kind: 'lost', shopId: 'downtown' } }),
    attack({ open: false, news: { kind: 'lost', shopId: 'downtown' } }),
  ];

  test('it is the sky strip reading it used to be, for every order and attack state, banner open or not', () => {
    let n = 0;
    for (const o of orders(base()))
      for (const a of attacks) {
        const g = a(o);
        for (const bannerOpen of [false, true]) {
          const p = skyPresence(g, bannerOpen, NOW);
          expect([n, offerWaits(g, bannerOpen)]).toEqual([n, p.offer && skyFirst(p) !== 'offer']);
          n++;
        }
      }
    expect(n).toBe(orders(base()).length * attacks.length * 2);
  });

  test('the attack reading is the attack model face (the banner counts only while it is open in full)', () => {
    for (const a of attacks) {
      const g = a(base());
      const face = attackLite(g).face;
      expect([face, attackWantsStrip(g, true)]).toEqual([face, face !== 'none']);
      expect([face, attackWantsStrip(g, false)]).toEqual([face, face !== 'none' && face !== 'banner']);
    }
  });

  test('an offer in front needs no hold; one behind an open banner or a running order does', () => {
    const o = orders(base());
    expect(offerWaits(o[1], false)).toBe(false);
    expect(offerWaits(attack({})(o[1]), true)).toBe(true);
    expect(offerWaits(attack({})(o[1]), false)).toBe(false);
    expect(offerWaits(o[3], false)).toBe(true);
  });
});
