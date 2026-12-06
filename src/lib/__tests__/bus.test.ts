import { createBus } from '../bus';

describe('createBus', () => {
  it('calls every listener with the value, and unsubscribes', () => {
    const bus = createBus<number>();
    const a = jest.fn();
    const b = jest.fn();
    const offA = bus.on(a);
    bus.on(b);
    bus.emit(1);
    offA();
    bus.emit(2);
    expect(a.mock.calls).toEqual([[1]]);
    expect(b.mock.calls).toEqual([[1], [2]]);
  });

  it('takes no argument when T is void', () => {
    const bus = createBus();
    const fn = jest.fn();
    bus.on(fn);
    bus.emit();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('is safe to unsubscribe during an emit', () => {
    const bus = createBus();
    const calls: string[] = [];
    let offB = () => {};
    bus.on(() => {
      calls.push('a');
      offB();
    });
    offB = bus.on(() => calls.push('b'));
    bus.on(() => calls.push('c'));
    bus.emit();
    expect(calls).toEqual(['a', 'c']);
    bus.emit();
    expect(calls).toEqual(['a', 'c', 'a', 'c']);
  });

  it('does not call a listener added during an emit until the next one', () => {
    const bus = createBus();
    const late = jest.fn();
    bus.on(() => {
      bus.on(late);
    });
    bus.emit();
    expect(late).not.toHaveBeenCalled();
    bus.emit();
    expect(late).toHaveBeenCalledTimes(1);
  });

  it('counts listeners and clears them', () => {
    const bus = createBus();
    expect(bus.size()).toBe(0);
    const off = bus.on(() => {});
    bus.on(() => {});
    expect(bus.size()).toBe(2);
    off();
    expect(bus.size()).toBe(1);
    bus.clear();
    expect(bus.size()).toBe(0);
  });

  it('lets a throwing listener break the emit by default', () => {
    const bus = createBus();
    bus.on(() => {
      throw new Error('boom');
    });
    expect(() => bus.emit()).toThrow('boom');
  });

  it('with safe, swallows a throwing listener and still calls the rest', () => {
    const bus = createBus<number>({ safe: true });
    const after = jest.fn();
    bus.on(() => {
      throw new Error('boom');
    });
    bus.on(after);
    expect(() => bus.emit(7)).not.toThrow();
    expect(after).toHaveBeenCalledWith(7);
  });
});
