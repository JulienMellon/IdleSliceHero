// A tiny external store for one value: read it anywhere, set it anywhere, and a component reads it with `useValue` without props or a context.
import { useSyncExternalStore } from 'react';

import { createBus } from './bus';

export interface Flag<T> {
  get: () => T;
  /** Does nothing (no notify) when `next` is the same value (`Object.is`). */
  set: (next: T) => void;
  subscribe: (fn: () => void) => () => void;
  /** The hook. Wrap it in a named `use…` function for export: React Compiler only treats a function so named as a hook. */
  useValue: () => T;
}

/** `server` is the value a server render sees (default: `initial`). */
export function createFlag<T>(initial: T, server: T = initial): Flag<T> {
  let value = initial;
  const changed = createBus();
  const get = () => value;
  const getServer = () => server;
  const subscribe = (fn: () => void) => changed.on(fn);
  const set = (next: T) => {
    if (Object.is(value, next)) return;
    value = next;
    changed.emit();
  };
  return { get, set, subscribe, useValue: () => useSyncExternalStore(subscribe, get, getServer) };
}
