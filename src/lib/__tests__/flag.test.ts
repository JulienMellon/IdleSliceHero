import { createFlag } from '../flag';

describe('createFlag', () => {
  it('reads the initial value and the last one set', () => {
    const f = createFlag(false);
    expect(f.get()).toBe(false);
    f.set(true);
    expect(f.get()).toBe(true);
  });

  it('notifies subscribers on a change, not after unsubscribing', () => {
    const f = createFlag<string | null>(null);
    const fn = jest.fn();
    const off = f.subscribe(fn);
    f.set('a');
    f.set('b');
    expect(fn).toHaveBeenCalledTimes(2);
    off();
    f.set('c');
    expect(fn).toHaveBeenCalledTimes(2);
    expect(f.get()).toBe('c');
  });

  it('does not notify when the value is the same (Object.is)', () => {
    const f = createFlag(1);
    const fn = jest.fn();
    f.subscribe(fn);
    f.set(1);
    expect(fn).not.toHaveBeenCalled();
    const n = createFlag(Number.NaN);
    const nfn = jest.fn();
    n.subscribe(nfn);
    n.set(Number.NaN);
    expect(nfn).not.toHaveBeenCalled();
  });
});
