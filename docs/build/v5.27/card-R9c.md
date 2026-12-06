# Card R9c — store action repetition; lazy `!` and casts (v5.27, lane E)

**Goal:** the store's copy-pasted action patterns become a few local helpers, and the non-null assertions and double casts that hide a real type get a real type. Same behaviour, same sounds, same toasts.

**Read first:** `docs/build/v5.27/VERSION.md` (Defaults); `docs/PLAN-cleanup.md` "Phase 3" items 7 and 9.

## Files
- Own:
  - `src/store/game-store.ts`
  - `src/app/index.tsx` (`flashToast` only)
  - `src/components/gift-hint.ts` (the toast lines only; R2 changes its clock)
  - `src/engine/features/layers/menu.ts`, `src/components/layers/menu/menu-model.ts`, and the content file that holds `MENU.recipes` (the `RECIPES` record)
  - `src/engine/features/heads.ts` (:175)
  - `src/engine/game.ts` (`STAT_KEYS` typing, the cast at about :558)
  - `src/content/cities/boston/scenes/kit.ts`
  - `src/engine/features/index.ts` (the misplaced eslint comment at about :56)
  - `src/audio/director.ts:29` (the catalog cast; one line)
- Tests to check: the store tests (`grep -rln "useGame\|game-store" src --include=*.test.ts`), `src/components/store/__tests__/store-actions.test.ts`, the menu and heads tests.
- Do not touch:
  - test files other than imports and the ones listed above: R11 runs beside you and owns test cleanup
  - `UPGRADE_NAMES`' text: changing "Prep" to the table's "Prep Cooks" is a visible change, which is R12's

## Steps
- [x] **1. `apply(fn, sound?)`.** One local helper replaces the 8 "apply the engine result if it changed, set, save" bodies (`acceptOrder`, `declineOrder`, `equip`, `ackCritic`, `noteCoach`, `markGiftShown`, `reportOpened`, `missedZeroShown`; re-check the line numbers). Use the same "set if different" helper for the 6 inline copies.
- [x] **2. `CLICK`.** One constant replaces the 4 `() => ({ type: 'click' })` lambdas. `defend` and `startRival` go through `commit(r, undefined, CLICK)` instead of emitting the click by hand. The click must still come before the state change, as today: check the order `commit` uses.
- [x] **3. `showToast(text, ms, extra?)`.**
  - One store helper replaces the 4 toast-then-clear-timer copies: the two in the store, `index.tsx` `flashToast`, and `gift-hint.ts`.
  - Keep each caller's duration and its `at` clock. `gift-hint` uses `Date.now()` today; leave that for R2 and write it in WAVE-NOTES.
- [x] **4. Standing grants.** One `restoreStanding()` replaces the two `standingGrants(...).reduce(applyGrant…)` copies.
- [x] **5. `purchase`.**
  - Hoist `STAGE_UPGRADE` out of the function.
  - Use `isLevelUpgrade` from `engine/buy-many.ts` instead of the inline list.
  - Reuse one helper for the `prep || … || tables` chain that `sidewalk-model.ts:78` also has. Import it there only if that file needs no other change.
- [x] **6. Typed lookups instead of `!`.**
  - A `RECIPES` record keyed by id, in content, replaces `MENU.recipes.find(...)!` in `menu.ts:39` and `menu-model.ts:61`.
  - `heads.ts:175`: map each ask to `{ a, text }` once instead of calling `text()` twice and asserting the second.
  - `STAT_KEYS` typed as `readonly (keyof Stats)[]` removes the `as unknown as Stats`.
  - `kit.ts:17`: fix the tuple type so `as unknown as Cast` goes.
  - `director.ts:29`: type the catalog so its `as unknown as` goes, or say why it can't.
  - `features/index.ts:56`: put the eslint comment on the line it is meant for, or remove it if nothing needs it.
- [x] **7. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2`
  - `npm test 2>&1 | tail -6`
  - `npx tsx scripts/pacing-sim.ts 2>&1 | tail -5`: same as the baseline.

## Report
Standard format, plus `game-store.ts`'s line count before and after.
