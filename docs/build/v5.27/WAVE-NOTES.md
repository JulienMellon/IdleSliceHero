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

## Wave 2
- R9b new helpers: src/lib/math.ts (clamp, clamp01, lerp, easeOutCubic, smoothstep); src/engine/hash.ts (seedOf, fnv1a, mix32, seededUnit — moved from bonus.ts, seededPick); src/engine/coerce.ts (num(v,d,min?,max?), numAtLeast, int, nat, pos, pct, rec, plainRec); src/engine/features/slot.ts (slot(key, fresh), layerShop(kind)); format.ts mmss + compactSpan(seconds, roundUp=false). Golden tests: src/engine/__tests__/golden-helpers.test.ts (+ snapshot), hash.test.ts, coerce.test.ts, lib/__tests__/math.test.ts, features/__tests__/slot.test.ts.
- R9b moved/renamed: `seededUnit` now in engine/hash.ts (not bonus.ts); `seedOf` in engine/hash.ts (not game-day.ts); layer-model.mmss re-exports format.mmss; order-model clockText → mmss (non-finite now "0:00").
- R9b left on purpose: mastery summary.stars/diamonds, recipes summary.cards (typeof number, NaN passes); counterattack/rival `c.left` checks; stars `tier` and timed `seed` keep their floor/min.
- For R9d: scene/looks.hash32(n) === mix32(n + 0x6d2b79f5) (proved in hash.test.ts); visitTag(left) === compactSpan(left, true).
- Layering note (for codecritic): content/renovation.ts now imports ../engine/coerce — the only content→engine import.
- Lint after R9b: 0 errors, 212 warnings.
- R8c removed: DRIVER_EXIT_Y, walkSeconds, MilestoneStation, isMilestone, DRAWN_THINGS, progressStep, driverPhase, driverPose, payoutCrossed, guestPose (+ DRIVER_* constants), giftHit (gift.ts; storefront never hit-tested). scene/timelines.ts now holds only GUEST_WALK_Y and `along`. Dropped arg: `sceneW` from crew.ts buildRoutes/routesFor/seatFor/guestLeg/stepCrew/driverPoseAt/guestPoseAt (and cache key). FrontWall lost its `name` prop. Renamed: audio/mixer.ts useStingKey → activateStingKey. Boston skyline is now named function `Skyline`. kitchen-hud.tsx uses `sayHeight`.
- Lint after wave 2: 0 errors, 208 warnings. Tests: 216 suites, 4326.
- Shot check v5.27-w2: 0 changed vs v5.27-base (seam noise 24, 104, 105 only).

## Wave 3
- R9a new helpers: src/lib/bus.ts createBus<T=void>({safe?}) → on/emit/size/clear; src/lib/flag.ts createFlag(initial, server=initial) → get/set/subscribe/useValue. report/sheet-state, layers/sheet-state, endgame/banner-state, endgame/reveal-bus, pulse-bus, audio/bus (safe), scroll-cues-model, slots (ovenAsks), rival-glow now use them; exported names unchanged. layers/menu/sheet-state createSheetState kept as a thin wrapper over createFlag(false).
- R9a dropped args: emitRivalGlow lost `ms` (keeps `now`); rivalGlowLevel lost `total`.
- Listener sets still hand-rolled (left on purpose): engine/features/service.ts:373 pulseListeners, audio/director.ts:37 suppressedListeners, services/privacy.ts:10 listeners.
- R9d new: src/components/sheet-shell.tsx `SheetShell` (props scrimLabel, closeTestID, closeLabel, closeTarget, footer, titleStyle, titleOneLine, bodyGap); theme `C.scrim` (0.6), `C.scrimDeep` (0.72); engine/hash.ts `hash31(s, modulo?)` (head-face, storefront); scene/ladder.ts `STEP_BY_ID`. Removed: `LayerSheet` from layers/menu/layer-ui.tsx (users now import SheetShell from `../../sheet-shell`). Renamed: layers/layer-sheet.tsx `LayerSheet` → `LayerInfoSheet`, layer-chip.tsx `LayerChip` → `LayerInfoChip` (layer-ui's `LayerChip` unchanged). looks.ts hash32 → mix32; cameo visitTag → compactSpan(left, true). room.tsx tables LOCAL_PROPS, WAINSCOTS, OWN_WINDOWS, WINDOW_VIEWS; backdrops/shop.tsx WINDOW_ART, SHOP_OBJECTS. Goldens: engine/__tests__/scene-helper-copies.test.ts, scene/__tests__/step-table.test.ts.
- R9d unverified by fixture (watch at w4 shot check): layer-sheet-<kind>, University/Industrial/Uptown sheets, room/backdrop tables for hoods not shown in 130_p1.
- R9d: SheetShell `closeTarget` prop is now `closeRef` + `onCloseLayout`.
- Lint after wave 3: 0 errors, 207 warnings. Tests: 220 suites, 4346.
- R9c: game-store.ts exports `showToast(text, ms, {at?, need?})` (index.tsx flashToast and gift-hint use it; gift-hint still passes `at: Date.now()`, for R2's clock change); local `apply`, `setIf`, `CLICK`, `restoreStanding`; game.ts `stationKeyOf(upgrade)` (sidewalk-model.capExpandCost uses it); content/layers.ts `RECIPES` + `Recipe`; kit.ts `Who2` (panel's `who` is now a 0-2 tuple type); director.ts catalog cast removed; migrateStats builds from newStats(). features/index.ts has no eslint comment any more (nothing to move).

## Wave 4
- R9c: store/game-store.ts exports `showToast(text, ms, {at?, need?})` (replaces index.tsx `flashToast`; gift-hint uses it, still Date.now() — R2 owns the clock); engine/game.ts new `stationKeyOf` (purchase, sidewalk-model capExpandCost); content/layers.ts new `RECIPES` record + `Recipe` type (MENU.recipes kept); boston scenes/kit.ts `Who2` tuple type. game-store.ts 959 → 911 lines.
- R11: eslint.config.js `import/first` off for `**/__tests__/**` and `__fixtures__`. Deleted endgame/__tests__/shop-screen.test.ts; 14 tests removed, 2 merged into scene/__tests__/crowd-sim.ts (`simulateCrowd`, `crowdBudgets`). draw-layout.ts now has an explicit re-export list.
- Carried test lint (not routed further): import/no-duplicates in city-r2, test-city-smoke, golden-helpers, stack-model tests; require() warnings in stack-model.test and audio/logic.test.
- Lint after wave 4: 0 errors, 117 warnings. Tests: 219 suites, 4332. Pacing-sim identical to baseline.
- Shot check v5.27-w4b: 0 changed vs v5.27-base (seam noise 24, 104, 105). v5.27-w4 had failed on 84b (SheetShell title cap default, fixed by R9d) and 04 (timing flake, gone on rerun).

## Wave 5
- R10 new: tap-targets.ts BUY_FACE, BUY_CHROME, CHIP_FACE, CHIP_COIN_X, SHEET_MAX_W, RENO_SHEET_MAX_W, CLAIM_SHEET_MAX_W, SCREEN_HEAD_PAD; src/components/screen-header.tsx `ScreenHeader` (city, scrapbook, settings, shop, franchise/past-scrapbook). Shop Back: `minWidth: 70` → `width: 70`. sheet-shell.tsx maxWidth 360 → SHEET_MAX_W routed to R9d.
- R10 found wrong-today literals, left as is (fixing moves pixels; not in R12's card, so for Julien): layer-stack coin point 30 (derives to 27, portrait 34); news-toast coin point 28 (derives to 25); sidewalk-row:201 subtracts 24 (full BuyButton face) for the compact manager button (real chrome SIDEWALK_ROW.buttonChrome = 6).
- Shot check v5.27-w5b: 0 changed vs v5.27-base (seam noise only); v5.27-w5's 132-report-quiet was a timing flake (cash + golden pizza; fresh fixture run = base). Lint after wave 5: 0 errors, 117 warnings. Tests: 219 suites, 4334.

## Wave 6
- R2: engine/game.ts is a 16-line barrel over new src/engine/{state, migrate, economy, purchases, offline, hints}.ts (direction state ← economy ← purchases/offline/hints; migrate, story depend on state + economy). story.ts gained `applyReward`, `markSceneSeen`. Newly exported: `bump`, `withShop`, `assertFeatures` (economy.ts; throws `features not registered: import engine/features` outside withFeatures/production). `canAfford`/`pay` in purchases.ts (buy-many, features/renovation, reno-ui use them). gift-hint.ts and vanity.ts use `gameNow()`. features/registry `registryScope.depth`. scripts/pacing-sim.ts imports '../src/engine/features' explicitly. New test engine/__tests__/purchases.test.ts. Spying: use `jest.spyOn(hints, …)` not `G` (a barrel can't be spied).
- R2 step 5 (M62/U12): already in code (SETTLED WeakMaps in mastery/recipes, COUNTS in ownedIn); nothing changed.
- Date.now() left as animation/timing/ids: scene/clock.ts, coach/overlay.tsx, cutscene-player.tsx, game-ui.tsx, moment-ui.tsx, boats/harbour-scene.tsx, rival/rival-scene.tsx, rival/rival-glow.ts, stars/critic-scene.tsx, app/index.tsx:363, title-card.tsx:44.
- For R2b: chapters.ts, rewards.ts, features/service.ts moved off the barrel in wave 6 (to clear 3 no-cycle warnings).
- R2 also moved every src/engine and src/content file off the `engine/game` barrel (bonus, offers, cutscene-input, paid-boost, teaser, night-oven, orders, vanity, buy-many, tutorial — `TUTORIAL_DONE` via alias — features/*, features/layers/*). For R2b: only components, app, store, dev, audio, services and tests still import `engine/game`.
- Lint: use `npx expo lint --no-cache` from now on (the cache keeps stale import/no-cycle results). After wave 6: 0 errors, 115 warnings uncached; 13 no-cycle lines remain (intrinsic purchases → chapters → rival/service/rewards → purchases). Tests: 220 suites, 4352. Pacing-sim = baseline.

## Wave 7
- R3: src/components/store/ → src/components/monetization/ (no shim). New src/engine/monetization.ts (StorePrefs, parsePrefs, NO_PREFS, PREFS keys, withAdGrant, adCount7, ClaimInfo, ClaimKind, `offerWaits(g, bannerOpen)` — now 2 args, `attackWantsStrip`); store-model, ad-model, stack-model re-export/delegate. New src/store/{types,helpers,banner-open}.ts and src/store/slices/{core,shop,rewards,monetization,layers,story}.ts; game-store.ts is a 36-line create() (was 911). endgame/banner-state.ts re-exports the banner flag from store/banner-open.ts. eslint store → components is now `error`. Persistence still uses AsyncStorage directly (services/kv.ts has no AsyncStorage backend).
- R3 fixture 29–31b differ from base in cash digits only (seam-noise list).
- Lint after wave 7: 0 errors, 111 warnings (--no-cache). Tests: 221 suites, 4376. Pacing = baseline.

## Wave 8
- R4: components/game-ui.tsx is now a 6-line re-export (`export *`) of new buy-button.tsx (`haptic`, `EXPAND_AMBER`, `BuyButton`), hud.tsx (`Hud`, `Goal`, `useCountUp`, the TestPill require), offline-popup.tsx, night-oven-sheet.tsx (`MoonIcon`, `NightOvenSheet`, `OVEN_INK`, and `popup` styles the gift shares) and toast.tsx. R2b does not cover the re-export; importers still use `components/game-ui`. Dead styles dropped in the move (modalIcons, hudEmoji, hudIconSmall, ovenCard…slotFull, modalEmoji, `shadow`). Source tests now read buy-button.tsx (a11y-source, button-tone-source ALLOWLIST) and hud.tsx (z-order, dev/source-guard).
- R4: new components/hud-model.ts: `hudSubtitle(shop, eps, mult, boosted)`, `hudView(game, tickAt)` (subtitle, boostText, mult, badge, giftDot, autoGift, ring, newScenes), `goalFields(game, lastSceneEndPlay)` (the goal bar's data with `kind` and `trophy`), `screenClock(game, tickAt)`. GameScreen (app/index.tsx) no longer selects `game`: it uses `useShallow` views of these plus narrow selectors; the parts that need the whole game subscribe themselves (LiveHud for the cash, LiveShopTabs, LiveSidewalkRow, LiveTasks, LiveGift, LiveNightOvenSheet, UpgradeDrawer, all in index.tsx). GameScreen commits in 10 s idle on the flagship save: 50 before, 0 after.
- R4 U19: layer-stack.tsx already selected only derived strings and booleans (`rivalLite` key, `hood`, `layerTop`); nothing changed there.
- Shot checks w8/w8b: R3's store split moved endgame stack-model/banner-state (and order/attack/event models) from the common chunk to the index route chunk; the fixture boot clock shifts ~1 tick, so a rotating timing-sensitive shot differs (w8: 184; w8b: 151-tasks-progress 0.21%, while 29–31b became identical). R4 and R3 found no logic change. R3's workaround (verified for 184): side-effect imports of '@/components/endgame/stack-model' and '@/components/endgame/banner-state' in src/app/_layout.tsx.
- Julien 2026-12-05: apply the _layout.tsx side-effect-import workaround (keep the strict gate vs v5.27-base); routed to R4 (U lane).

## Wave 8
- Shot check w8: full runs w8c (46) and w8d (05_midgame series, 234) each shifted whole fixtures by one boot tick. R3 ran 18 interleaved base/HEAD fixture runs: no reproduction, and HEAD flakes no more than base (the documented seeded_page boot race, ~1 in 50 boots). Gate applied: an `--only` rerun of the flagged fixtures (05_midgame, 233_reno_a) gave 16 same, 0 changed vs v5.27-base, so w8 passes. 05b2-heads-drawer differs from the stored base in every fixture-only run on both commits (stored base image not reproducible here); it was 'same' in full runs.
- Gate rule used from here: a non-noise change that returns to base on an `--only` rerun of its fixture counts as noise; bisect only if the same fixture shifts in two full runs in a row.
- Lint after wave 8: 0 errors, 111 warnings (--no-cache). Tests: 222 suites, 4413 (1 failing: store-actions "daily swap", sent to R3).
- store-actions 'daily swap' test was date-dependent (some days no swap fits; fails at 476c88f too): clock pinned to 2026-11-20 in the test. Tests: 222 suites, 4413 pass.

## Wave 9
- R2b: src/engine/game.ts deleted. Importers now use the modules directly; namespace imports keep `G` for the file's dominant module and add `GEconomy`, `GPurchases`, `GOffline`, `GHints`, `GMigrate`, `GStory`, `GState` for the rest. registry.test requires `../state`; dev time.test builds its module object from state + purchases + offline. Lint 111 (--no-cache); tests 222 suites, 4411; pacing = baseline.
- R2b also fixed stale game.ts strings in scripts/api-digest.ts and src/dev/money.ts; docs/API.md regenerated. 4413 → 4411 = the deleted file's per-file cases in pack-ids-guard and home-ids-guard.
- R12 (wave 10): new src/components/sheet-height.ts (`sheetMaxHeight`, `listMaxHeight`) + __tests__/sheet-height.test.ts; `MAP_PAD_BOTTOM` exported from city-map.tsx; city.tsx `MAP_ASPECT` 0.84 → 0.92, `MAP_TOP_PAD`; toast.tsx gains `bottom` option (`top` optional); title-card `footBottom`, offline-popup `giftTop`; order chip fixed `height: ORDER_VIEW.height` (hooks.ts comment says exactly) + maxFontSizeMultiplier 1.2; UPGRADE_NAMES/buyDecor toast read STATIONS/HEAD_TITLE/DECOR; drawer-model titles read STATIONS[].name. Copy: "Walls: need" → "Wall Decor: need"; "Prep is the bottleneck" → "Prep Cooks is the bottleneck". New fixture 250_r12 (shot 250-toast-under-order-chip).
- R12 expected changed shots: 58-boston-card, 05c-city, 108-boston-city (map + list below), 48/49/50 order chip (minHeight → height 68), new 250. Unverified: insets on device, Larger Text on chip, sheet maxHeight binding.
- Lint after wave 10: 0 errors, 111 warnings (--no-cache). Tests: 223 suites, 4418.
