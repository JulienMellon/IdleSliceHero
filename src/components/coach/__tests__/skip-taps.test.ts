import { createSkipTaps, stepKeyOf } from '../skip-taps';

describe('the skippable step counts its own taps (C193, T140)', () => {
  test('two taps on one step skip on the second', () => {
    const s = createSkipTaps();
    const step = stepKeyOf('store:chip', 'Tap the Store', true);
    expect(s.tap(step, 1000).skip).toBe(false);
    expect(s.tap(step, 1600).skip).toBe(true);
  });
  test('a tap on the old step does not count on the next: the first outside tap of the new idKey only nudges', () => {
    const s = createSkipTaps();
    const old = stepKeyOf('shop:prep', 'Buy the oven', true);
    const next = stepKeyOf('store:chip', 'Tap the Store', true);
    expect(s.tap(old, 1000).skip).toBe(false);
    // 2 s later the step changed: without the reset this tap would skip the Store intro
    expect(s.tap(next, 3000).skip).toBe(false);
    expect(s.tap(next, 3600).skip).toBe(true);
  });
  test('a change of words or of skippable alone also starts the count over', () => {
    const s = createSkipTaps();
    expect(s.tap(stepKeyOf('a', 'one', true), 1000).skip).toBe(false);
    expect(s.tap(stepKeyOf('a', 'two', true), 1500).skip).toBe(false);
    expect(s.tap(stepKeyOf('a', 'two', false), 2000).skip).toBe(false);
  });
});
