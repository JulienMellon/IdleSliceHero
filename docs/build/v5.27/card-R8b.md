# Card R8b — unused code in screens, panels and cut-scene models; the dead pulses (v5.27, lanes U and T)

**Goal:** delete the UI exports nothing uses, the functions only tests call, the unused `story-hint-model` module and the jam and Game Day pulses nobody listens to. No pixel changes.

**Read first:** `docs/build/v5.27/VERSION.md` (Decisions, Defaults); `docs/PLAN-cleanup.md` "Phase 1".

## Files
- Own:
  - `src/app/**`
  - the top-level `src/components/*.ts(x)` except `storefront.tsx`
  - `src/components/{endgame,layers,report,franchise,store,coach}/**`
  - `src/components/cutscene/*.ts` (models only, not `backdrops/`)
  - `src/dev/**`
  - one line in `src/engine/__tests__/boston-smoke.test.ts` (the `story-hint-model` import and its use)
- Tests to check:
  - `src/components/__tests__/{story-hint-model,scrapbook-model,a11y-model,rewards-model,sidewalk-model,reno-model}.test.ts`
  - `src/components/endgame/__tests__/{shop-model,booster-model}.test.ts`
  - `src/components/store/__tests__/founder-awning.test.ts`
  - `src/dev/__tests__/money.test.ts`
  - `src/components/layers/shifts/__tests__/jam-model.test.ts`
  - and `grep -rln "<symbol>" src scripts/fixtures` for each symbol you remove.
- Do not touch: `src/components/scene/**`, `storefront.tsx`, `src/components/cities/**`, `src/audio/**` (R8c); `src/engine/**` beyond the one line above (R8a).

## Steps
- [x] **1. Exports nothing references.** Delete:
  - `a11y-labels.ts` `countLabel`
  - `endgame/event-model.ts` `START_LINE_MS`
  - `game-ui.tsx` `UpgradeRow`, and the styles only it uses (`row`, `rowHighlight`, `iconTile`, `iconText`: check each)
  - `icons.tsx` `ManagerIcon`, `WhooshIcon`
  - `layers/game-day/gameday-model.ts` `floorPt`
  - `layers/rival/rival-model.ts` `RIVAL_BELOW`
  - `layers/sheet-state.ts` `openLayerSheetKind`
  - `report/sheet-state.ts` `reportIsOpen`
  - `sidewalk-model.ts` `capacityNow`
  - `dev/time.ts` `timeBusy`
- [x] **2. The whole `cutscene/story-hint-model.ts`.** Nothing imports it. Delete it, `components/__tests__/story-hint-model.test.ts`, and its line in `boston-smoke.test.ts`.
- [x] **3. Functions only tests call.**
  - **Delete with their test lines:**
    - `cutscene/scrapbook-model.ts` `storiesCount` (the live one is `franchise/scrapbook-view.ts`)
    - `cutscene/panel-speech.ts` `sceneTexts` (and the tautological length test in `a11y-model.test.ts`)
    - `rewards-model.ts` `boostChip`
    - `sidewalk-model.ts` `goalHidesOwnHire`
    - `endgame/shop-model.ts` `SHELF_EMPTY`
  - **`SHELF_EMPTY`'s copy key:** if `shop.boosters.empty` has no other user, remove it from the generated table *and* its source row in `docs/story/COPY-*.md`, then re-run `scripts/gen-copy.ts` so the copy-sync test stays green. If that isn't clean, keep the key and say so.
  - **`vanityViews`: re-point, don't delete blindly.** Its tests also exercise `lookView`, which is live. Move those tests to `vanitySections` or `lookView`, then delete `vanityViews`.
- [x] **4. The dead pulses (Julien: delete).**
  - Delete `layers/shifts/jam-pulses.tsx`, its slot line in `slots.tsx`, and `layers/shifts/jam-bus.ts`.
  - Delete `jamEdge` in `jam-model.ts` only if `jam-pulses` was its only user.
  - Delete `pulse-bus.ts` `emitGameDay` and `onGameDay`, and the call in `layers/layer-stack.tsx`. Fix the `pulse-bus` header if it says the audio listens.
  - Remove the matching test lines in `jam-model.test.ts`.
- [x] **5. Unused locals and dead destructures:**
  - `app/index.tsx` `BuyButton` import
  - `rewards-ui.tsx` `boosterLabel`
  - `gameday-model.ts` `LABELS`
  - `endgame/shop-model.ts:82` `diamonds`
  - `reno-model.test.ts` `HOME`
- [x] **6. Stale lint in your files.**
  - Remove the unused `eslint-disable` directives (including `src/dev/jumps.ts`).
  - `npx eslint --fix --rule '{"import/no-duplicates":"warn"}'` on your folders, then read the diff.
- [x] **7. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2`
  - `npm test 2>&1 | tail -6`
  - `grep -rn "jam-pulses\|emitGameDay\|onJam\b" src scripts/fixtures` is empty.

## Report
Standard format, plus every symbol removed, any you kept because they were used, and whether the `shop.boosters.empty` key went.
