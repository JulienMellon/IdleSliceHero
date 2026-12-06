# Card R8c — unused code and dead arguments in the shop scene; `useStingKey` (v5.27, lanes S and A)

**Goal:** delete the scene's unused exports, its functions only tests call and its unused locals; drop the dead `sceneW` and `name` arguments; reuse the two helpers the scene re-types; rename the audio function that looks like a hook. Pixel-identical.

**Read first:** `docs/build/v5.27/VERSION.md` (Defaults); `docs/PLAN-cleanup.md` "Phase 1" and "Phase 2".

## Files
- Own: `src/components/scene/**`, `src/components/storefront.tsx`, `src/components/cities/boston/**`, `src/audio/mixer.ts` (one function name and its callers in `src/audio/**`).
- Tests to check:
  - `src/components/scene/__tests__/{scene,stations,gift,cameo,crowd,cosmetics,looks-budget,ovens,shop-layout}.test.ts`
  - the crew and route tests (`grep -rln "routesFor\|buildRoutes" src`)
  - `src/audio/__tests__/{mixer,logic,shop-ears}.test.ts`
- Do not touch: `src/components/layers/**`, top-level components other than `storefront.tsx` (R8b).

## Steps
- [x] **1. Exports nothing references.** Delete:
  - `scene/crew.ts` `DRIVER_EXIT_Y`, `walkSeconds`
  - `scene/ladder.ts` `MilestoneStation`, `isMilestone`
  - `scene/renovation-props.tsx` `DRAWN_THINGS`
- [x] **2. Functions only tests call.**
  - **Delete with their test lines:**
    - `scene/stations.ts` `progressStep` (the live formula is the one at about :136)
    - `scene/timelines.ts` `driverPhase`, `driverPose`, `payoutCrossed`, `guestPose`, and the `DRIVER_*` constants only they use, with their `scene.test.ts` blocks. `crew.ts` `driverPoseAt` / `guestPoseAt` replaced them, and `crew.ts` and `walkout.ts` import only `GUEST_WALK_Y`.
  - **Keep (test seams):** `ovenOpening`, `surfaceNodes`, `roomSpan`, `wideFit`, `coverFindings`, `newMoments`, `boxInPanel`.
- [x] **3. Use the helper instead of the copy.** (sayHeight in kitchen-hud; storefront never hit-tests, so `giftHit` and its test were deleted instead)
  - `storefront.tsx` (about :467) calls `scene/gift.ts` `giftHit` instead of re-typing the rect check.
  - `scene/kitchen-hud.tsx` (about :284) calls `scene/cameo.ts` `sayHeight` instead of `6 + 12 * lines.length`.
  - Same numbers, so no pixel changes.
- [x] **4. Dead arguments.**
  - `scene/crew.ts` `buildRoutes(lay, sceneW, …)` / `routesFor(lay, sceneW, …)`: `sceneW` is unused, but it is part of the cache key, so routes are rebuilt for every width. Drop it from both signatures and from the key, then update every caller and test.
  - `scene/facade.tsx` `name` prop: drop it, and the `storefront.tsx` line that passes it.
  - Unused destructures: `scene/props.tsx` `ay` (about :134), `mh` (about :175); `scene/renovation-props.tsx` `sag`.
- [x] **5. Unused locals and imports:**
  - `people.tsx` `HAIR_COLORS`, `Mood`, `sitting`, `shirt`, `front`
  - `ladder-props.tsx` `WOOD`, `WOOD_DK`
  - `cosmetic-props.tsx` `JAR_H`
  - `facade.tsx` `Sidewalk`
  - `storefront.tsx` `CREST_R`
  - `background.tsx:128` `i`
  - `cities/boston/portraits.tsx:32` `shirt`
  - the scene test files' unused locals: `cosmetics` `NEIGHBORHOODS`, `crowd` `stationRects`, `looks-budget` `mineSet`, `ovens` `ROOM_W`, `scene` `unprojectX`, `shop-layout` `HOME_CITY`, `stations` `SCENE_W`
  - `shop-ears.test.ts` `EARS`; `logic.test.ts:223` `a`

  If one of these is a value computed for a side effect, keep the call and drop the binding.
- [x] **6. `useStingKey` → `activateStingKey`** in `src/audio/mixer.ts`. It isn't a React hook, and the name trips `react-hooks/rules-of-hooks`. Rename the function and its callers only.
- [x] **7. Stale lint in your files.**
  - Merge the duplicate imports in `storefront.tsx`: `pulse-bus` and `viewport` are each imported twice.
  - Remove the unused `eslint-disable` directives in `storefront.tsx`. Keep every `exhaustive-deps` disable that still suppresses something, with its reason.
  - Give the component in `cities/boston/skyline.tsx:12` a display name.
- [x] **8. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2`
  - `npm test 2>&1 | tail -6`

## Fixtures
None of your own. Wave 2's shot check (`v5.27-w2` vs `v5.27-base`, 0 changed) proves the scene is pixel-identical.
