# Card R3 — the store's layering and slices (v5.27, lanes E and N)

**Goal:**
- `store/game-store.ts` imports nothing from `components/`.
- Its roughly 960 lines become slice files composed in one `create()`.
- `components/store/` is renamed `components/monetization/`.

The `Store` type and every action's behaviour stay the same.

**Read first:**
- `docs/build/v5.27/VERSION.md` (Defaults)
- `docs/build/v5.19/later/card-R3.md`: the original card. Its steps hold. Ignore its "run after E4" line: E4 is on hold, so there is no `startShowdownRound`.
- WAVE-NOTES: R9c's store helpers and R2's module names.

**Status at `ba2ff35` (re-check):**
- C134 is done: one AppState owner, in `_layout.tsx`.
- C148 (the `franchise` action) and T104 (`store/__tests__/offline-popup.test.ts`) are reported done. Verify them; don't redo them.
- A34 is still open: the store imports `endgame/banner-state`, `endgame/stack-model`, `store/ad-model` and `store/store-model`. The lint rule flags these as 4 warnings.

## Files
- Own:
  - `src/store/**` (new `src/store/slices/`)
  - new `src/engine/monetization.ts` and its test
  - the pure maths in `src/components/store/ad-model.ts` and `store-model.ts`: it moves out; the components keep their view text
  - `src/components/endgame/banner-state.ts` and `stack-model.ts` (only the parts the store reads)
  - `eslint.config.js` (the `store → components` rule becomes an error)
  - the rename of `src/components/store/` → `src/components/monetization/`, with every importer, test and fixture comment that names the path
- Tests to check: `grep -rln "components/store\|game-store\|useGame" src scripts --include=*.ts --include=*.tsx`; `src/components/store/__tests__/**`, which moves with the folder.
- Do not touch: `src/app/index.tsx` beyond import paths (R4 follows you).

## Steps
- [ ] **1. Maths to the engine.**
  - Move `claimDelta`, `applyDouble`, `offlineBoost`, `offlineExtra`, `offlineFactor`, `repairByAd`, `rerollDaily`, `grantDailyBooster`, `claimOffer`, `applyGrant`, `parsePrefs`, `NO_PREFS` and `PREFS_KEY` (re-check the list against today's files) into `engine/monetization.ts`. The components re-export what their views use.
  - The banner's open flag (`banner-state`) and `offerWaits` become store state, or an engine predicate the store calls. Keep the banner's timing identical.
- [ ] **2. Slices.**
  - Split the store into `store/slices/{core,shop,rewards,monetization,layers,story}.ts`, each `(set, get) => Partial<Store>`, composed in `game-store.ts`.
  - The load/save, `whenLoaded`, `benefit`, and R9c's `apply` / `showToast` / `restoreStanding` helpers live in `core` (or a `store/helpers.ts` the slices share).
  - Persistence goes through `services/kv.ts` if it exists; otherwise keep today's `AsyncStorage` use and say so.
- [ ] **3. Verify C148 and T104.** Add the C148 test if it doesn't exist: a franchise during a load returns `false` and the flow stays.
- [ ] **4. Rename.** `git mv src/components/store src/components/monetization`; update every importer. No shim (`tsc` proves it).
- [ ] **5. Lint.** The `store → components` rule in `eslint.config.js` becomes `error` and passes.
- [ ] **6. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2`
  - `npm test 2>&1 | tail -6`
  - `grep -rn "components/store" src scripts | head -3` is empty.

## Fixtures
Run `--only 51_return,98_u3,29_rewards` and compare them with `screenshots/v5.27-base`: **0 changed**.

## Report
Standard format, plus each slice's line count.
