# Cleanup refactor plan (review of 2026-11-30, at `ba2ff35`)

Status: approved by Julien 2026-11-30. Built as v5.27 (`docs/build/v5.27/VERSION.md`). Line numbers are as of `ba2ff35`; cards re-check them.


## Context
You asked for a cleanup pass without breaking the app. These scans were run read-only on `ba2ff35`:
- `tsc --noUnusedLocals --noUnusedParameters`: 36 hits.
- An export-reference scan: 33 exports that nothing uses, and about 30 functions used only by tests.
- `expo lint`: 278 warnings.
- Three audits: layout, duplication and lazy code, tests and dead code.

**Decisions (yours):**
- Visible fixes go in a separate final phase.
- The silent jam and Game Day pulse events get deleted.
- The deferred architecture cards R2, R2b, R3 and R4 (`docs/build/v5.19/later/`) are in scope. R5f (one flag store, one bus) is folded into phase 3.

**Ground rules (from docs/PLAN-refactor.md):**
- Phases 1–6 are **behaviour-preserving**. Tests only change where they test deleted code or are themselves being cleaned up.
- Save keys and saved strings stay byte-identical.
- Each phase ends green on `npx tsc --noEmit`, `npx expo lint` (0 errors), `npm run format:check`, `npm test` and `npm run check:no-test-mode`, and is committed on its own.
- Pixel gate: `review_shots.py` against the baseline must report **0 changed** shots (the known seam-noise shots excepted). Only phase 7 may change pixels.

## Phase 0: Baseline
- `npx expo export --platform web` → `python3 scripts/screenshots.py refactor-base --jobs 3` (detached, ~7 min). Check that `report.json` shows no errors.
- Save `npx tsx scripts/pacing-sim.ts | tail -5` and the jest test count, to compare against later.

## Phase 1: Delete unused code (no behaviour change)
**Exports nothing references:**
- `a11y-labels.countLabel`, `endgame/event-model.START_LINE_MS`
- `game-ui.UpgradeRow`, plus its styles `row`, `rowHighlight`, `iconTile` and `iconText`
- `icons.ManagerIcon`, `icons.WhooshIcon`
- `gameday-model.floorPt`, `rival-model.RIVAL_BELOW`
- `layers/sheet-state.openLayerSheetKind`, `report/sheet-state.reportIsOpen`
- `scene/crew.DRIVER_EXIT_Y`, `scene/crew.walkSeconds`
- `scene/ladder.MilestoneStation`, `scene/ladder.isMilestone`
- `renovation-props.DRAWN_THINGS`, `sidewalk-model.capacityNow`
- `content/endgame.MASTERY_TEXT`, `content/endgame.RECIPE_TITLES`
- `tuning.SHOP_POS`, `tuning.HEAD_ROLE`
- `dev/time.timeBusy`, `stars.ingredientsTier`, `renovation.renoMult`

**Functions only tests call**, deleted together with their tests:
- The whole of `cutscene/story-hint-model.ts`, plus its test and the line in boston-smoke.
- `scrapbook-model.storiesCount`, `panel-speech.sceneTexts`
- `rewards-model.boostChip`, `shop-model.SHELF_EMPTY`, plus its copy key, kept in step with the docs/COPY source
- `stations.progressStep`
- `timelines.driverPhase`, `driverPose`, `payoutCrossed`, `guestPose`, and their `DRIVER_*` constants
- `sidewalk-model.goalHidesOwnHire`, `bonus.edgeRider`, `free-gift.freeGiftIn`, `heads.barkShowing`
- `game.nextMilestone`, `game.buildAllIn`
- `rewards.weeklyCosmetic`, `rewards.shouldAutoOpenGift`

**Re-point instead of delete:**
- `vanityViews`: its tests also exercise `lookView`, so point them at `vanitySections` or `lookView`.
- `giftHit`: have `storefront.tsx:467` call it instead of repeating the rect check.
- `sayHeight`: have `kitchen-hud.tsx:284` call it instead of repeating the formula.

**Dead pulses (your call):**
- Delete `layers/shifts/jam-pulses.tsx` and its mount at `slots.tsx:177`.
- Delete `jam-bus` `emitJam`, `emitJamFixed`, `onJam` and `onJamFixed`, and `pulse-bus` `emitGameDay` and `onGameDay`, plus the call at `layer-stack.tsx:67`.
- Keep any `jam-bus` export that something else still reads.

**Everything else that is unused:**
- Every unused import and local from the tsc list. For example: `index.tsx` `BuyButton`, `people.tsx` `HAIR_COLORS`/`Mood`/`sitting`/`shirt`/`front`, `ladder-props` `WOOD`/`WOOD_DK`, `storefront` `CREST_R`, `facade` `Sidewalk`, `cosmetic-props` `JAR_H`, `renovation-props` `sag`, `boston/portraits` `shirt`, `rewards-ui` `boosterLabel`, `gameday-model` `LABELS`, and the test files.
- The 16 stale `eslint-disable` directives.
- The 40 duplicate imports: `eslint --fix` for that rule only, then review the diff.
- `scripts/review/{facts,rush}.ts` and `{seeded,visual,play}.py`, which only archived docs reference.
- `assets/expo.icon/`, the template icon nothing references.
- Then regenerate `docs/API.md` with `npx tsx scripts/api-digest.ts > docs/API.md`.

**Excluded on purpose:** the npm packages `react-native-reanimated`, `react-native-worklets` and `react-native-gesture-handler` have no imports. Removing native modules needs a new dev build, and expo-router can pick them up as optional peers, so it is not safe in this pass. They are listed as a follow-up.

## Phase 2: Dead arguments
**Parameters to drop:**
- `scene/crew.ts` `buildRoutes`/`routesFor(sceneW)`: drop it from the signature and the cache key (routes were rebuilt per width for nothing), then update the callers and tests.
- `facade.tsx` `name`: remove the prop, and the `storefront.tsx:1393` that passes it, since it re-renders the memoised `FrontWall` for nothing.
- `menu.ts` `demandFactor(m)`: drop it, drop the `read(g)` at :247, and fix the doc comment.
- `rival-glow` `emitRivalGlow(shop, now, ms)`: drop `ms`. Keep `now` as the test seam, with its default. Drop `rivalGlowLevel`'s `total`.
- `game.ts:741` `upgradeCost(growth = …)`: drop the default the only caller repeats.

**Unused destructures:** `shop-model.ts:82` `diamonds` and `props.tsx:134,175` `ay` and `mh`.

**Rename:** `audio/mixer.ts` `useStingKey` → `activateStingKey`. It isn't a hook, and the name trips `rules-of-hooks`.

## Phase 3: Remove repetition (shared helpers; outputs identical)
Where an output feeds a save or a replay (hashes, coercion), add a golden test **before** swapping, so the swap is proved bit-identical.

1. **`src/lib/bus.ts` `createBus<T>()` and `src/lib/flag.ts` `createFlag<T>()`, which is card R5f.**
   - Use them for: `report/sheet-state`, `layers/sheet-state`, `endgame/banner-state`, the flag in `reveal-bus`, `layers/menu/sheet-state` (`createSheetState` becomes a wrapper or goes), `pulse-bus`'s four sets, `jam-bus`, `rival-glow`, `slots.tsx:77`, `scroll-cues-model:180`, and `audio/bus` with a `safe` option.
   - Keep every exported name and every named `use…` hook.
   - Leave `grant-bus` (it buffers) and `scene/clock.sharedFlag` (it subscribes lazily) alone.
2. **`src/lib/math.ts`** (`clamp`, `clamp01`, `lerp`, `easeOutCubic`, `smoothstep`) replaces the local copies in `moment-model`, `chapters`, `gameday-model`, `zones-model`, `critic-model`, `game-ui:81`, `offline-model:90` and `boats-model:34`.
3. **`engine/hash.ts`** (`fnv1a`, `mix32`, `seededUnit`, `seededPick`, `seedOf`) replaces the copies in `game.ts:310`, `game-day.ts:39`, `offers.ts:58`, `rewards.ts:136-144`, `scene/looks.ts:26`, `head-face.tsx:14`, `storefront.tsx:198`, `heads.ts:50` and `counterattack.ts:73`. Golden tests come first.
4. **`engine/coerce.ts`** (`num`, `int`, `nat`, `rec`) replaces the roughly 12 private migration copies. Each call site keeps its own clamp-or-default behaviour, and a golden test runs every migration over odd inputs.
5. **Time formatting:**
   - `mmss` moves into `engine/format.ts` and replaces `layer-model.mmss` and both `clockText` copies (`order-model` gains the `isFinite` guard; same output for finite input).
   - `compactSpan` moves there too and replaces `scene/cameo.visitTag`, through a round-up flag.
   - `duration`, `offline-model.clock` and `spanText` have deliberately different spacing, so they stay. A comment notes why.
6. **Feature state boilerplate:** a leaf module `engine/features/slot.ts` with `slot<S>(key, fresh)` → `{read, write}`, and `layerShop(kind)` → `{hoodOf, shopOf, built}`. It replaces the copies in about 13 feature modules (counterattack, free-gift, heads, franchise, events, mastery, recipes, service, boats, game-day, menu, shifts, stars, rival).
7. **Store action repetition** (`store/game-store.ts`):
   - A local `apply(fn, sound?)` replaces the 8 "apply if changed, then set and save" actions.
   - A `CLICK` constant replaces the 4 inline click lambdas.
   - `defend` and `startRival` go through `commit(r, undefined, CLICK)`.
   - One `showToast(text, ms, extra?)` replaces the 4 copies of toast-then-clear-timer (the store, `index.tsx` `flashToast`, `gift-hint`).
   - One `restoreStanding()` replaces the 2 copies.
   - `purchase` reuses `isLevelUpgrade` from `buy-many.ts` and hoists `STAGE_UPGRADE`.
8. **Sheet shell:**
   - Move `layers/menu/layer-ui.tsx` `LayerSheet` to `components/sheet-shell.tsx`.
   - `report/report-sheet.tsx` and `layers/layer-sheet.tsx` render through it; their styles are identical today.
   - The scrim colour `rgba(30,14,8,0.6)` goes into `theme`.
   - Rename the duplicate component names (`LayerSheet` and `LayerChip` exist twice).
9. **Lazy `!` and casts:**
   - Add a typed `RECIPES` record in content (replaces `menu.ts:39` and `menu-model.ts:61`).
   - Add `STEP_BY_ID` (replaces `ladder.ts:281,416`).
   - `heads.ts:175`: compute `text()` once per ask.
   - `piles.ts:167`: bind a local instead of `!`.
   - Type `STAT_KEYS` as `(keyof Stats)[]` and drop the cast at `game.ts:558`.
   - Fix the tuple type behind `boston/scenes/kit.ts:17`'s `as unknown as`.
   - Put the misplaced eslint comment at `features/index.ts:56` on the right line.
10. **Hood-id if-chains:** turn them into `Record<NeighborhoodId, Component>` tables with a fallback. That is `scene/room.tsx` (16 branches) and `cutscene/backdrops/shop.tsx` (two parallel chains). Home pixels stay identical, and Boston keeps today's fallback (nothing).

## Phase 4: Layout constants instead of re-typed numbers (pixel-identical)
**Use the constants that already exist:**
- `game-ui.tsx:1099` `paddingHorizontal: 12` → `HUD_PAD` (the tap-size proof assumes the two are equal).
- `report-model.ts:145,149` `+ 6` → `STACK.gap`.
- `sidewalk-row.tsx:290` `allIdle` height 44 → `BUTTON_H`.

**Name the numbers that copy another element's size:**
- `rewards-ui.tsx:329,1076-1083` (−22, 52, 4, 44) → one `CHEST` constant.
- `sidewalk-row.tsx:201` `− 24` → a `BUY_CHROME` constant next to `SIDEWALK_ROW.buttonChrome` in `tap-targets.ts`.
- Literal 44 tap sizes → `TAP.min` / `BUTTON_H`: `game-ui:1320,1337`, `rewards-ui:918…1173`, `slots:221`, `event-chip:28`, `report-sheet:215`, `layer-sheet:96,99` and `scrapbook:137`.

**Share repeated styles:**
- Pull out a `ScreenHeader` component (header padding 14, Back button 70 = `SCRAPBOOK_HEAD.back`), used by `city.tsx`, `scrapbook.tsx` (and its `width − 28`), `settings.tsx` (and its 70 spacer), `shop.tsx` and `franchise/past-scrapbook.tsx`.
- `SHEET_MAX_W = 360` for the six sheets that use 360. The reno sheet (380) and the claim sheet (420) stay as named values.

**Coin starts:** the coin start offsets (`x + 30`, `x + 28`) come from the portrait-size constant.

## Phase 5: Tests that don't protect anything
**Drop the source-text guards that only pin implementation text:**
- `endgame/__tests__/shop-screen.test.ts` (all of it)
- `tutorial.test.ts:284-296,344-348`
- `store-actions.test:229-239`
- `store-model.test:293-294`
- `report-model.test:74-80,190-197`
- `renovation-art.test:41-57`

Keep the guard tests the audit marked worth keeping: a11y, ids, copy sync, layering, z-order, site.

**Drop the tautologies the type checker already guarantees:** `grants.test:6-8`, `manager-faces.test:79-81`, `rewards-story.test:252-255`.

**Drop the pin-only tests:**
- `cutscene-boston:74-76`, `goal-model:295-298`, and the colour-pin tests.
- Duplicate constant pins (`DRIVER_SPOTS`, `DRIVER_QUEUE_PITCH`, `LUCKY_MULT`, `TAP.min`) keep one pin each, in the owner's test.
- Save-format pins stay: `purchases-core:58-59`, `tutorial:40`.

**Merge** the crowd simulation copied between `frame.test.ts:290-335` and `wide.test.ts:352-400` into one shared helper with parameterised cases.

**Lint noise:** turn off `import/first` for `**/__tests__/**`, because `jest.mock` has to come before the imports there (83 warnings). Fix the duplicate `layout` export in `__tests__/draw-layout.ts`.

## Phase 6: Architecture cards (each its own commit, in this order)
Re-check each card's "status" lines against today's code first. Code moved after the cards were written: `game.ts` is now 1,619 lines and `game-store.ts` is 959.

**R2: split `engine/game.ts`** into `state`, `migrate`, `economy`, `purchases`, `offline`, `story` and `hints`. Move the code verbatim and keep `game.ts` as a barrel.
- Already done: A33, `canAfford`/`pay` (they move to `purchases.ts`), and `clock.ts`.
- To do: convert the remaining raw `cash >=` / `.cash -=` sites to `canAfford`/`pay`.
- To do: game-time `Date.now()` → `gameNow()`. This includes `gift-hint.ts:17,26`, which today compares wall time against the store's game time in the test build.
- To do: turn the registry guard at `game.ts:724` into a throw, and have the scripts import `engine/features` explicitly.
- To do: the M62/U12 early-outs.
- Check: `pacing-sim` gives the same days as the baseline.

**R3: store layering and slices.**
- Move the monetisation maths (`claimDelta`, `applyDouble`, `offlineBoost`/`Extra`/`Factor`, `repairByAd`, `rerollDaily`, `applyGrant`, `parsePrefs`, …) to `engine/monetization.ts`.
- `banner-state` and `offerWaits` become store state or an engine predicate.
- Split `game-store.ts` into `store/slices/{core,shop,rewards,monetization,layers,story}.ts`. The `Store` type stays the same.
- `git mv src/components/store src/components/monetization`.
- The `store → components` lint rule becomes an error.
- C148, C134 and T104 are already fixed: verify them, don't redo them.

**R4: what's left of the game screen work.** The goal-bar model and the typed drawer buys already landed in v5.21 and v5.18.
- Move the subtitle chain at `index.tsx:379-395` into `hud-model.ts` `hudSubtitle()`, with tests.
- Split `game-ui.tsx` (1,360 lines) verbatim into `buy-button`, `hud`, `offline-popup`, `night-oven-sheet` and `toast`, keeping a re-export.
- Narrow `GameScreen`'s `useGame((s) => s.game)` subscription to the fields it renders. Measure renders per 10 s with `usePerfMarks` before and after.
- U19: `layer-stack` selects only what it needs.

**R2b: last and alone.** Move callers off the `engine/game` barrel, delete the barrel, regenerate `docs/API.md`.

Then mark R2, R2b, R3, R4 and R5f done in `docs/build/v5.19/later/README.md` and `docs/PLAN-refactor.md`.

## Phase 7: Visible bug fixes (separate commit; changes in shots are expected and checked)
- `title-card.tsx:132`: the rays offset is computed from its own box. Today SoonCard's 130 pt box reuses the 250 pt offset, so the rays turn about 60 pt off centre.
- `app/city.tsx:36`: the map height uses `(MAP_VIEWBOX.h + MAP_PAD_BOTTOM) / MAP_VIEWBOX.w`. The map draws at 0.92 but is sized at 0.84, which leaves side gaps. Also give the repeated 14 at :54 a name.
- Safe-area insets instead of hard-coded iPhone values:
  - `title-card` `bottom: 34/78` → `insets.bottom + gap`
  - offline popup `paddingTop: 64` → `insets.top + N`
  - sheet `maxHeight: '88%'/'92%'` → window height minus insets
  - `shop.tsx` toast `− 96` → anchored from the bottom (add a `bottom` option to `Toast`)
  - `franchise/flow.tsx:150` `maxHeight: 360` → a fraction of the window
- `index.tsx:566`: `<Toast top={10}>` → `stackTop(orderUp)`, so the toast no longer covers the order chip.
- `order-chip.tsx:168`: fix the chip's height to `ORDER_VIEW.height`, as the banners do, so the helpers that assume 68 pt stay true.
- Copy:
  - `buyDecor`'s toast uses `DECOR[kind].name` ("Wall Decor", not "Walls").
  - `game-store` `UPGRADE_NAMES` and the drawer titles are read from `STATIONS[].name` / `HEAD_TITLE`. This changes "Prep" to "Prep Cooks", so the visible text changes.
- Verify: `review_shots.py` against the phase 6 shots. Every changed shot must be one of these and must be checked by eye. Insets are 0 in the web shots, so note that the inset fixes need a device check.

## Verification (every phase)
- `npx tsc --noEmit`, `npx expo lint` (0 errors, and the warning count falls), `npm run format:check`, `npm test` (full) and `npm run check:no-test-mode`.
- After phases 2, 3, 4 and 6: `npx expo export --platform web && python3 scripts/screenshots.py refactor-pN --jobs 3`, then `python3 scripts/review_shots.py refactor-pN refactor-base` reports **0 changed**.
- After phases 3 and 6: `npx tsx scripts/pacing-sim.ts | tail -5` matches the baseline.
- Commit each phase on `claude/eloquent-wright-sajbem` and push at the end of each phase. No PR unless you ask.
