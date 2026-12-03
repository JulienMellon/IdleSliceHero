# v5.27 wave notes
- Plan S16 (2026-11-30): baseline commit ba2ff35. Audit numbers at that commit: lint 278 warnings (0 errors), tsc --noUnusedLocals/Parameters 36 hits, 33 exports referenced nowhere, ~30 functions referenced only by tests. Wave 0 adds the shot, pacing-sim and test-count baselines below.

## Wave 0 — baseline (S17, 2026-12-03, commit ac817b5)
- baseline tests: 212 suites, 4311 tests passed (npm test).
- baseline lint: 0 errors, 278 warnings (npx expo lint). Must not rise wave to wave.
- baseline shots: screenshots/v5.27-base (report True 0 [], layout 0 new / 9 allowed).
- baseline pacing-sim (npx tsx scripts/pacing-sim.ts | tail -5):
    longest interlude timer gap 11.0 min (industrial-3b); longest of the others 3689.7 min
    
    EAGER player, University built as early as the gate lets him: University built 99.0 min, bid open 108.0 min, waterfront-4 2788.6 min, university-3 2818.1 min
      scenes 53/53 · city complete true
    longest wait between main beats: tuned 3689.7 min (uptown-2) · EAGER 3727.1 min (uptown-2)

## Wave 1
- R8a removed exports: MASTERY_TEXT, RECIPE_TITLES, SHOP_POS, HEAD_ROLE, ingredientsTier, renoMult, edgeRider, freeGiftIn, barkShowing, nextMilestone, buildAllIn, weeklyCosmetic, shouldAutoOpenGift. Dropped args: `demandFactor(m)` (and its `read(g)` caller), `upgradeCost` growth default (callers pass 1.15). Deleted files: scripts/review/{facts,rush}.ts, scripts/review/{seeded,visual,play}.py, assets/expo.icon/.
- For R11: src/engine/__tests__/city-r2.test.ts:3,11 and test-city-smoke.test.ts:4,6 still raise import/no-duplicates (side-effect `import '../features'` + named import; --fix can't merge).
- R8b removed: countLabel, START_LINE_MS, UpgradeRow (+ its styles), ManagerIcon, WhooshIcon, floorPt, RIVAL_BELOW, openLayerSheetKind, reportIsOpen, capacityNow, timeBusy, storiesCount, sceneTexts, boostChip, goalHidesOwnHire, SHELF_EMPTY, vanityViews (tests use a local helper over `lookView` + LOOKS), jamEdge, onGameDay, emitGameDay. Deleted files: cutscene/story-hint-model.ts (+ test, `hintForHood`), layers/shifts/jam-pulses.tsx, jam-bus.ts (onJam, onJamFixed, emitJam, emitJamFixed). Copy key removed: `shop.boosters.empty` (COPY-v5.15.md + regenerated endgame.ts). Kept: `boosterLabel` (rewards-model, live).
- Lint after wave 1: 0 errors, 243 warnings (baseline 278).
- For R8c (tsc --noUnusedLocals leftovers in its scope): scene/background.tsx:128 `i`; cosmetic-props.tsx:9 `JAR_H`; crew.ts:111 `sceneW`; facade.tsx:20 `Sidewalk`, :30 `name`; ladder-props.tsx:15-16 `WOOD`, `WOOD_DK`; people.tsx:9 `HAIR_COLORS`, `Mood`, :387 `sitting`, :415 `shirt`, :642 `front`; props.tsx:134 `ay`, :175 `mh`; renovation-props.tsx:461 `sag`; cities/boston/portraits.tsx:32 `shirt`; storefront.tsx:61 `CREST_R`; unused eslint-disable directives in storefront.tsx at 453, 767, 863.
- For R11 (unused locals in tests): scene/__tests__ cosmetics.test:15 `NEIGHBORHOODS`, crowd.test:46 `stationRects`, looks-budget.test:50 `mineSet`, ovens.test:4 `ROOM_W`, scene.test:31 `unprojectX`, shop-layout.test:5 `HOME_CITY`, stations.test:68 `SCENE_W`; audio/__tests__/logic.test.ts:223 `a`, shop-ears.test.ts:3 `EARS`.
