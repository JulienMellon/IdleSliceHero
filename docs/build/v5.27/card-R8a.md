# Card R8a — unused code in engine, content, scripts and assets (v5.27, lane E)

**Goal:** delete the engine and content exports nothing uses, the functions only tests call, the dead review scripts and the template icon, and drop two dead engine arguments. No behaviour change.

**Read first:** `docs/build/v5.27/VERSION.md` (Defaults); `docs/PLAN-cleanup.md` "Phase 1" and "Phase 2".

## Files
- Own: `src/engine/**`, `src/content/**` except `scenes/` and `copy/` (but see step 2 for one copy key), `scripts/review/{facts,rush}.ts`, `scripts/review/{seeded,visual,play}.py`, `assets/expo.icon/`.
- Tests to check:
  - `src/engine/__tests__/{game,bonus,rewards,boston-smoke}.test.ts`
  - `src/engine/features/__tests__/{franchise,heads,free-gift}.test.ts`
  - `src/engine/features/layers/__tests__/menu.test.ts`
  - and `grep -rln "<symbol>" src scripts` for each symbol you remove.
- Do not touch:
  - `src/components/**`, `src/app/**`, `src/dev/**` (R8b, R8c)
  - `story-hint-model` (R8b deletes it, including its line in `boston-smoke.test.ts`; leave that line to R8b)

## Steps
- [x] **1. Exports nothing references.** Delete:
  - `content/endgame.ts` `MASTERY_TEXT`, `RECIPE_TITLES`
  - `content/tuning.ts` `SHOP_POS`, `HEAD_ROLE`
  - `engine/features/layers/stars.ts` `ingredientsTier`
  - `engine/features/renovation.ts` `renoMult`

  Grep each first: if a script or fixture uses it, keep it and note it in your report.
- [x] **2. Functions only tests call.** Delete each, with the test lines that only test it:
  - `engine/bonus.ts` `edgeRider`
  - `engine/features/free-gift.ts` `freeGiftIn`
  - `engine/features/heads.ts` `barkShowing`
  - `engine/game.ts` `nextMilestone`, `buildAllIn`
  - `engine/rewards.ts` `weeklyCosmetic`, `shouldAutoOpenGift`

  Keep `headOfWeek` (an accessor tests use on purpose).
- [x] **3. Dead arguments.**
  - `engine/features/layers/menu.ts` `demandFactor(m)`: drop `m`, drop the `read(g)` its caller at about :247 computes only to pass it, and update the doc comment, which describes `prepFactor`'s rule.
  - `engine/game.ts` `upgradeCost(growth = TUNING.costGrowth)`: drop the default the only caller repeats.
  - Update the menu tests' calls.
- [x] **4. Unused locals in your test files** (tsc `--noUnusedLocals`):
  - `chapters.test.ts` `NONNA_TAKEOVER`
  - `city-generic.test.ts` `cityOf`
  - `number-ceiling.test.ts` `hoodIds`
  - `service.test.ts` `HOME_BARKS`
- [x] **5. Stale lint in your files.**
  - Remove the unused `eslint-disable` directives in `src/engine/**` and `src/content/**`. Lint lists them as "Unused eslint-disable directive".
  - Merge the duplicate imports: `npx eslint --fix --rule '{"import/no-duplicates":"warn"}' src/engine src/content`, then read the diff.
- [x] **6. Scripts and assets.**
  - `git rm` `scripts/review/{facts,rush}.ts` and `scripts/review/{seeded,visual,play}.py`. Only archived docs mention them; check with `grep -rn` across `scripts`, `.github` and `docs/build` first.
  - Keep `scripts/review/sim2.ts` and `perf.py`.
  - `git rm -r assets/expo.icon/` after `grep -rn "expo.icon" app.json src scripts` is empty.
- [x] **7. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2`
  - `npm test 2>&1 | tail -6`
  - `npx tsx scripts/pacing-sim.ts 2>&1 | tail -5`: same as the baseline in WAVE-NOTES.

## Report
Standard format, plus every symbol removed, and any you kept because they were used.
