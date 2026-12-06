// A tiny event bus: `on` adds a listener and returns its unsubscribe, `emit` calls every listener. No React, so the engine may use it too.

export interface Bus<T> {
  /** Add a listener; returns the unsubscribe. */
  on: (fn: (v: T) => void) => () => void;
  /** Call every listener with `v`. A listener may unsubscribe (itself or another) while this runs. */
  emit: (v: T) => void;
  /** How many listeners there are. */
  size: () => number;
  /** Drop every listener. */
  clear: () => void;
}

/** `safe`: a listener that throws is skipped, and the rest are still called (the audio bus: sound must never break gameplay). */
export function createBus<T = void>(options: { safe?: boolean } = {}): Bus<T> {
  const listeners = new Set<(v: T) => void>();
  const safe = options.safe === true;
  return {
    on(fn) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    emit(v) {
      // a snapshot, so a listener added during the emit waits for the next one; one removed during it is not called
      for (const fn of [...listeners]) {
        if (!listeners.has(fn)) continue;
        if (!safe) {
          fn(v);
          continue;
        }
        try {
          fn(v);
        } catch {
          // swallowed on purpose
        }
      }
    },
    size: () => listeners.size,
    clear: () => listeners.clear(),
  };
}
