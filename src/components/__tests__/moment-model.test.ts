/// <reference types="jest" />
// The two reward moments (v5.25, card U7): a renovation (plaque, x1 to xN count, coins, bark) and a free gift opened (cash and diamonds count up, coins, bark).
import '../../engine/features';
import * as G from '../../engine/state';
import {
  buttonAt,
  coinAt,
  countEnd,
  fireOnce,
  forgetMoment,
  forgetMoments,
  frameAt,
  giftBark,
  giftPlan,
  kickAt,
  MOMENT,
  MOMENT_COINS,
  popScale,
  renoBark,
  renoPlan,
} from '../moment-model';

const home = (heads: Partial<Record<'prep' | 'oven' | 'counter', boolean>>): G.GameState => {
  const g = G.newGame(0);
  return { ...g, shops: { ...g.shops, downtown: { ...g.shops.downtown, built: true, heads: { prep: false, oven: false, counter: false, ...heads } } } };
};

describe('the renovation moment', () => {
  const plan = renoPlan(home({ prep: true, oven: true, counter: true }), 'downtown', 3);

  it('carries T3’s words for the level: plaque, banner, button', () => {
    expect(plan.plaque).toBe('Downtown · III · Still not for sale');
    expect(plan.banner).toBe('Gold plaque in Downtown! 4x income');
    expect(plan.done).toBe('Back to work');
    expect(plan.from).toBe(1);
    expect(plan.to).toBe(4);
  });

  it('counts the multiplier up from x1 to xN in whole steps, never past it', () => {
    const seen: number[] = [];
    for (let ms = 0; ms <= buttonAt(plan) + 500; ms += 20) {
      const f = frameAt(plan, ms);
      expect(Number.isInteger(f.mult)).toBe(true);
      if (seen[seen.length - 1] !== f.mult) seen.push(f.mult);
    }
    expect(seen).toEqual([1, 2, 3, 4]);
  });

  it('comes in order: the plaque lands, the count runs, the coins leave, the bark speaks, then the button', () => {
    expect(frameAt(plan, 0).entry).toBe(0);
    expect(frameAt(plan, MOMENT.plaqueMs).entry).toBe(1);
    expect(frameAt(plan, MOMENT.countAt - 1).mult).toBe(1);
    expect(frameAt(plan, countEnd(plan) - 1).coins).toBe(false);
    const coins = coinAt(plan, 0);
    expect(coins).toBeGreaterThanOrEqual(countEnd(plan));
    expect(frameAt(plan, coins).coins).toBe(true);
    const spoke = frameAt(plan, countEnd(plan) + MOMENT.barkAfter);
    expect(spoke.bark).toBe(true);
    expect(frameAt(plan, countEnd(plan) + MOMENT.barkAfter - 1).bark).toBe(false);
    expect(frameAt(plan, buttonAt(plan) - 1).button).toBe(false);
    expect(frameAt(plan, buttonAt(plan)).button).toBe(true);
    expect(coinAt(plan, MOMENT_COINS - 1)).toBeLessThan(buttonAt(plan));
  });

  it('is x2 after a single step for the first renovation, and the count ends with it', () => {
    const one = renoPlan(home({}), 'downtown', 1);
    expect(frameAt(one, MOMENT.countAt - 1).mult).toBe(1);
    expect(frameAt(one, MOMENT.countAt).mult).toBe(2);
    expect(countEnd(one)).toBe(MOMENT.countAt);
  });

  it('kicks the number at each step and is still outside the count', () => {
    expect(kickAt(plan, 0)).toBe(0);
    expect(kickAt(plan, MOMENT.countAt)).toBe(1);
    expect(kickAt(plan, MOMENT.countAt + MOMENT.stepMs)).toBe(1);
    expect(kickAt(plan, MOMENT.countAt + MOMENT.stepMs - 1)).toBeLessThan(0.05);
    expect(kickAt(plan, buttonAt(plan))).toBe(0);
  });

  it('pops the plaque in past its size and settles on exactly 1', () => {
    expect(popScale(0)).toBeLessThan(0.2);
    expect(Math.max(...[0.5, 0.6, 0.7, 0.8, 0.9].map(popScale))).toBeGreaterThan(1);
    expect(popScale(1)).toBe(1);
  });
});

describe('the cast’s barks', () => {
  it('Marco, Lucia and Benny answer a renovation only once hired', () => {
    expect(renoBark(home({}), 1)).toBeNull();
    expect(renoBark(home({ prep: true }), 1)?.speaker).toEqual({ who: 'head', kind: 'prep', name: 'Marco' });
    expect(renoBark(home({ prep: true }), 2)).toBeNull();
    expect(renoBark(home({ oven: true }), 2)?.speaker).toMatchObject({ name: 'Lucia' });
    expect(renoBark(home({ counter: true }), 3)?.speaker).toMatchObject({ name: 'Benny' });
    expect(renoBark(home({ counter: true }), 3)?.text).toBe('Mrs. Russo says the gold plaque is crooked. It isn’t.');
  });

  it('Nonna always answers a gift; Marco and Benny take their turns once hired', () => {
    const none = home({});
    expect(giftBark(none, 1).speaker.who).toBe('nonna');
    expect(giftBark(none, 2).speaker.who).toBe('nonna');
    expect(giftBark(none, 3).speaker.who).toBe('nonna');
    const crew = home({ prep: true, counter: true });
    expect(giftBark(crew, 2).speaker).toMatchObject({ name: 'Marco' });
    expect(giftBark(crew, 3).speaker).toMatchObject({ name: 'Benny' });
    expect(giftBark(crew, 4).speaker.who).toBe('nonna');
  });
});

describe('the gift moment', () => {
  const g = home({});

  it('counts the cash up in whole dollars and lands on exactly the gift', () => {
    const plan = giftPlan(g, { cash: 1234.7, diamonds: 0 }, 1);
    expect(plan.cash).toBe(1234);
    let last = -1;
    for (let ms = 0; ms <= buttonAt(plan); ms += 25) {
      const f = frameAt(plan, ms);
      expect(Number.isInteger(f.cash)).toBe(true);
      expect(f.cash).toBeGreaterThanOrEqual(last);
      expect(f.cash).toBeLessThanOrEqual(1234);
      last = f.cash;
    }
    expect(frameAt(plan, countEnd(plan)).cash).toBe(1234);
    expect(frameAt(plan, MOMENT.openMs).cash).toBe(0);
    expect(frameAt(plan, MOMENT.openMs + MOMENT.giftCountMs / 2).cash).toBeGreaterThan(0);
    expect(frameAt(plan, MOMENT.openMs + MOMENT.giftCountMs / 2).cash).toBeLessThan(1234);
  });

  it('counts the diamonds too when the gift holds some, and says both in the banner', () => {
    const plan = giftPlan(g, { cash: 600, diamonds: 10 }, 3);
    expect(plan.banner).toBe('Free gift! +$600 and 10 💎');
    expect(frameAt(plan, countEnd(plan)).diamonds).toBe(10);
    expect(frameAt(plan, MOMENT.openMs + 100).diamonds).toBeLessThan(10);
    expect(giftPlan(g, { cash: 600, diamonds: 0 }, 1).banner).toBe('Free gift! +$600');
  });

  it('sends the coins as the box opens, and the bark and the button after the count', () => {
    const plan = giftPlan(g, { cash: 90, diamonds: 0 }, 1);
    expect(coinAt(plan, 0)).toBe(MOMENT.openMs);
    expect(frameAt(plan, MOMENT.openMs - 1).coins).toBe(false);
    expect(frameAt(plan, MOMENT.openMs).coins).toBe(true);
    expect(frameAt(plan, countEnd(plan) + MOMENT.barkAfter).bark).toBe(true);
    expect(frameAt(plan, buttonAt(plan)).button).toBe(true);
    expect(plan.bark.text).toBe('A box for you, cara. Open it. Is rude to make it wait.');
  });
});

describe('a covered moment does not replay its one-shots (C214, T149)', () => {
  // useMoment's effect runs once per mount: it asks fireOnce for the haptic at mount and for coin i when its timer goes off
  const mount = (key: string, upTo: number) => {
    const fired: string[] = [];
    if (fireOnce(key, 'haptic')) fired.push('haptic');
    for (let i = 0; i < MOMENT_COINS; i++) if (i < upTo && fireOnce(key, `coin${i}`)) fired.push(`coin${i}`);
    return fired;
  };
  test('cover a gift after its first coin and uncover it: the haptic and each coin fire once in all', () => {
    const key = 'gift-test-1';
    const first = mount(key, 1); // covered after coin 0 left
    const second = mount(key, MOMENT_COINS); // uncovered: it mounts again and runs to the end
    expect([...first, ...second].sort()).toEqual(['coin0', 'coin1', 'coin2', 'haptic']);
    expect(second).not.toContain('haptic');
    expect(second).not.toContain('coin0');
    forgetMoment(key);
  });
  test('a closed moment is forgotten, so the next one with the same key plays whole', () => {
    const key = 'reno-test-2';
    expect(mount(key, MOMENT_COINS)).toHaveLength(1 + MOMENT_COINS);
    expect(mount(key, MOMENT_COINS)).toEqual([]);
    forgetMoment(key);
    expect(mount(key, MOMENT_COINS)).toHaveLength(1 + MOMENT_COINS);
    forgetMoment(key);
  });
});

describe('a moment that never closed does not mute the next one (C219)', () => {
  test('a new renovation plan forgets the reno keys a replaced game left behind', () => {
    const key = 'reno-downtown-1';
    expect(fireOnce(key, 'haptic')).toBe(true);
    expect(fireOnce(key, 'haptic')).toBe(false); // the moment is up, covered, uncovered: once
    // the game was replaced under it: the moment never closed, so forgetMoment was never called
    renoPlan(G.newGame(1_700_000_000_000), 'downtown', 1);
    expect(fireOnce(key, 'haptic')).toBe(true); // the next renovation of that shop and level plays whole
    forgetMoment(key);
  });
  test('a gift key is not forgotten by a renovation, and forgetMoments takes only its prefix', () => {
    expect(fireOnce('gift-77', 'haptic')).toBe(true);
    forgetMoments('reno-');
    expect(fireOnce('gift-77', 'haptic')).toBe(false);
    forgetMoment('gift-77');
  });
  test('the record is bounded', () => {
    for (let i = 0; i < 200; i++) fireOnce(`gift-b${i}`, 'haptic');
    expect(fireOnce('gift-b0', 'haptic')).toBe(true); // the oldest were let go
    expect(fireOnce('gift-b199', 'haptic')).toBe(false);
    forgetMoments('gift-');
  });
});
