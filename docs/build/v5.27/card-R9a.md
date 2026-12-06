# Card R9a — one bus, one flag store (v5.27, lanes U and A; was R5f)

**Goal:** replace the hand-written listener sets and `useSyncExternalStore` flag stores with two small helpers in `src/lib/`. Every exported name and signature stays the same.

**Read first:** `docs/build/v5.27/VERSION.md` (Defaults); `docs/PLAN-cleanup.md` "Phase 3" item 1; `docs/build/v5.19/later/card-R5f.md` (the original card; this one replaces it).

## Files
- Own:
  - new `src/lib/bus.ts`, `src/lib/flag.ts`, and their tests in `src/lib/__tests__/`
  - the internals of:
    - `src/components/report/sheet-state.ts`
    - `src/components/layers/sheet-state.ts`
    - `src/components/layers/menu/sheet-state.ts` (`createSheetState`) and its users
    - `src/components/endgame/banner-state.ts`
    - `src/components/endgame/reveal-bus.ts`
    - `src/components/pulse-bus.ts`
    - `src/components/layers/rival/rival-glow.ts`
    - `src/components/scroll-cues-model.ts` (its listener set)
    - `src/components/slots.tsx` (its listener set, about :77)
    - `src/audio/bus.ts`
- Tests to check: `grep -rln "pulse-bus\|reveal-bus\|rival-glow\|sheet-state\|banner-state\|audio/bus" src --include=*.test.ts`.
- Do not touch:
  - `src/services/grant-bus.ts`: it buffers, on purpose.
  - `scene/clock.ts` `sharedFlag`: it subscribes to the OS lazily.
  - `jam-bus.ts`: R8b deleted it.
  - `engine/features/service.ts` and `audio/director.ts` listener sets: leave them, but list them in your report if they fit `createBus`.

## Steps
- [x] **1. `createBus<T = void>()`** returns `{ on(fn): () => void, emit(v: T), size(): number, clear() }`.
  - It must be safe to unsubscribe during an emit.
  - Option `{ safe: true }` wraps each listener in try/catch, as `audio/bus.ts` does today.
  - No React import, so the engine could use it.
- [x] **2. `createFlag<T>(initial: T, server: T = initial)`** returns `{ get, set, subscribe, useValue }`.
  - `set` does nothing when `Object.is(old, next)`.
  - `useValue` wraps `useSyncExternalStore`.
- [x] **3. Re-implement each owned file on the helpers.**
  - Keep every exported name, including the named `use…` hooks: React Compiler needs a function called `use…`, not a method.
  - `reveal-bus`'s "false when nobody listens" uses `size()`.
  - `pulse-bus`'s remaining sets each become one `createBus()`.
  - `rival-glow`: also drop the dead arguments. `emitRivalGlow`'s `ms` is never passed; keep `now` with its default, because the tests pass it. `rivalGlowLevel`'s `total` is never passed.
- [x] **4. `createSheetState`** becomes `createFlag(false)` behind the same name, or goes if its three users read better without it. Say which.
- [x] **5. Tests.**
  - Flag: set, subscribe and unsubscribe; no notify on the same value.
  - Bus: on and emit; unsubscribe during emit; `size`; the `safe` option swallows a throwing listener and still calls the rest.
  - The existing `pulse-bus` and `reveal-bus` tests pass unchanged.
- [x] **6. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2`
  - `npm test 2>&1 | tail -6`
  - `grep -rn "new Set<.*Listener" src --include=*.ts --include=*.tsx | grep -v __tests__` lists only the files you were told to leave.

## Report
Standard format, plus the before and after line counts of the owned files.
