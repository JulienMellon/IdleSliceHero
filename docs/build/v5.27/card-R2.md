# Card R2 — split `engine/game.ts` (v5.27, lane E)

**Goal:** `game.ts` (about 1,600 lines) becomes seven modules plus a barrel. **No caller changes:** everything stays importable from `engine/game`. Then finish `canAfford`/`pay`, `gameNow` and the registry guard.

**Read first:**
- `docs/build/v5.27/VERSION.md` (Defaults)
- `docs/build/v5.19/later/card-R2.md`: the original card. Its module map and dependency direction still hold. Its "status" lines are stale; this card's status replaces them.
- `docs/PLAN-cleanup.md` "Phase 6"
- WAVE-NOTES: R9b's helpers (`engine/hash.ts`, `engine/coerce.ts`) and R9c's `gift-hint` note.

**Status at `ba2ff35` (re-check):**
- A33 is done: `story.ts` holds `challengeOffered` and `migrateStory`.
- `canAfford`, `pay` and `payDiamonds` exist in `game.ts` (about :1050). About 8 raw `cash >=` / `.cash -=` sites remain in `src/engine` and `src/components`.
- `engine/clock.ts` has `gameNow()`, plus the test-build offset and speed. About 32 `Date.now()` calls remain outside audio, services and dev; some are animation, which stays.
- `migrate` only *warns* when no feature is registered (about :724). `pacing-fit.ts` imports `engine/features` through `getFeature`; `pacing-sim.ts` and the other scripts may not import it at all.

## Files
- Own:
  - `src/engine/game.ts` (it becomes the barrel)
  - new `src/engine/{state,migrate,economy,purchases,offline,hints}.ts` (`story.ts` and `clock.ts` exist; add to them)
  - the engine spend sites (`night-oven.ts`, `vanity.ts`, `features/**`)
  - `scripts/*.ts` and `scripts/review/*.ts` (the explicit `engine/features` import only)
- Shared: game-time `Date.now()` lines in `src/store/game-store.ts`, `src/components/gift-hint.ts` and the views. Only `Date.now()` → `gameNow()`, and only where the value is game time.
- Tests to check: all engine tests (their imports stay `engine/game`); `src/engine/__tests__/registry.test.ts`; the store tests.
- Do not touch: `features/index.ts` and `registry.ts` beyond the guard in step 4.

## Steps
- [ ] **1. Move.**
  - Split `game.ts` as `card-R2.md` step 1 lists: `state`, `migrate`, `economy`, `purchases`, `offline`, `story` (extend it), `hints`.
  - `game.ts` becomes `export * from './state'` and so on.
  - Move code verbatim. The dependency direction is `state` ← `economy` ← `purchases` / `offline` / `hints`, and `migrate` and `story` depend on `state` and `economy`.
  - `npx expo lint` must show no new `import/no-cycle`; report whether the count fell.
- [ ] **2. Money.**
  - Move `canAfford` and `pay` to `purchases.ts`.
  - Convert the remaining raw spend sites and "can buy" checks (`grep -rn "cash >=\|\.cash -=" src/engine src/components`) to them.
  - Tests: exact cash, `NaN` cost refused.
- [ ] **3. Game time.**
  - Replace the game-time `Date.now()` calls with `gameNow()`. That includes `gift-hint.ts`: today it compares wall time with the store's game time, which disagree in the test build.
  - In the report, list every `Date.now()` you kept as animation.
- [ ] **4. Registry guard.**
  - `playTick`, `featureMults` and `offlineTick` throw `Error('features not registered: import engine/features')` when `FEATURES.length === 0` outside `withFeatures` in dev and test.
  - `migrate`'s warning becomes the same throw.
  - Every script that runs the game (`pacing-sim.ts`, `pacing-fit.ts`, `test-snapshots.ts`, `scripts/review/*.ts`) imports `../src/engine/features` explicitly.
  - Test: the guard throws.
- [ ] **5. M62 / U12.** As `card-R2.md` step 5 says: an early-out in the mastery and recipe settle on a per-shop fingerprint, and the recipe count cached on the `owned` array's identity. Skip either if a measurement shows no gain, and say so.
- [ ] **6. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2`
  - `npm test 2>&1 | tail -6`
  - `npx tsx scripts/pacing-sim.ts 2>&1 | tail -5`: the same days as the WAVE-NOTES baseline.

## Report
Standard format, plus each new module's line count, the `import/no-cycle` count before and after, and the `Date.now()` calls kept.
