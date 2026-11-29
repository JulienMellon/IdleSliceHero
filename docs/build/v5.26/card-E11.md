# Card E11 — engine and store lows (v5.26, lane E)

**Goal:** close the carried E rows, give the store a `loadGen` for S8 (C207), fix the stale comment, and add the S97 fixtures.

**Read first:** `docs/build/v5.26/VERSION.md` (Defaults); the "## Open notes" tables of `docs/build/v5.25/review-r3-code.md` and `docs/build/v5.25/review-r1-story.md` (S97 only).

## Files
- Own: `src/store/game-store.ts`, `src/engine/**`, `src/content/**` except `scenes/` and `copy/`, `src/content/story.ts` (comment at :81), `src/components/city-model.ts` (A45 `lotView` only), `scripts/review/**`, a new `scripts/fixtures/248_e11.py` (S97).
- Tests to check: `src/engine/__tests__/catalog.test.ts` (setCompleteEvent), `src/engine/__tests__/registry.test.ts`, `src/engine/__tests__/playtest.test.ts` (bundleHint), `src/components/__tests__/city-model.test.ts`, `src/engine/__tests__/chapters.test.ts`, `src/engine/__tests__/teaser.test.ts`, `src/engine/__tests__/boston-load.test.ts`, `src/engine/__tests__/session1-pacing.test.ts`, `src/components/store/__tests__/store-actions.test.ts` (buildLock), `src/components/scene/__tests__/set-flourish.test.ts`, `src/components/layers/__tests__/city-layers.test.ts`, `src/engine/__tests__/city-r2.test.ts` (hoodOf), the store tests (`grep -rln "useGame\|game-store" src --include=*.test.ts`).
- Do not touch: `src/components/scene/**`, `storefront.tsx` (S8), copy (W7, T4).

## Steps
- [ ] **1. C217.** Export `G.isEconomyReset(raw)`; `migrate` and the store's `load` both use it. One rule, one place.
- [ ] **2. C207 (store half).** Add a `loadGen` counter to the store, bumped by `load`, `resetGame` and `testSetGame`. Export it. Write its name in your report (S8 uses it in `storefront.tsx:688`). Test: each of the three bumps it once.
- [ ] **3. U42.** `playAmbient` early-outs when no beat's `after` is in `seenScenes`; cache on `seenScenes.length`.
- [ ] **4. C203.** Delete unused `setCompleteEvent` / `SET_COMPLETE` and their test lines (Defaults).
- [ ] **5. C179.** Delete the dead bundle code (`tiedStages`, `bundleHint`) and the unused `content/service.ts` thresholds, and their tests.
- [ ] **6. M75.** `senseShop`: keep the last `rawOn` in `ShopService`; return `cur` when nothing moved.
- [ ] **7. A45.** Export `buildLockReason` with a `kind`; `city-model.ts:51` `lotView` switches on it.
- [ ] **8. C154.** `hoodOf` returns `null`, not `''`; each tick and hook early-outs on `null`.
- [ ] **9. U33.** Skip unless a profile shows it (Defaults); say so.
- [ ] **10. story.ts:81.** Fix the stale comment (WAVE-NOTES v5.25 "R2 T3 S14").
- [ ] **11. S97.** A fixture `scripts/fixtures/248_e11.py` with one shot each of a symptom bark, a manager line and an Ox line, each after `expect()` on the bubble. Follow `scripts/fixtures/README.md`.
- [ ] **12. Checks.** `npx tsc --noEmit 2>&1 | tail -3`, `npm test 2>&1 | tail -6`, `npx tsx scripts/pacing-sim.ts 2>&1 | tail -3` (if it exists) must pass.

## Fixtures
`248_e11`
