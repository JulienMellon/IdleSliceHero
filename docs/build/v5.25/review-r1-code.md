# v5.25 r1 code review (afa3189..HEAD, src + scripts)

VERDICT: CHANGES REQUESTED
SUMMARY: The engine work holds up well. Renovation, the free gift, the layer gates and the offline boost are pure and tested, and the save path resets old economies on purpose. One store rule breaks T3's ambient beats: a bark for a shop the player is not looking at is stamped as played and never shown, which quietly removes most of the 3-minute pacing the card was built to deliver.

BLOCKERS: none

ISSUES:
- C209 [high] store/game-store.ts:296 `playAmbient`. It takes `dueAmbient(game)[0]` whatever `game.active` is, then calls `markAmbientPlayed` and saves. The storefront only draws a bark when `bark.shop === id` (scene/ambient-bark.ts:28). Of the 13 HOME_AMBIENT beats, 10 are barks spread over Waterfront, Downtown and Suburbs, so a player who stays in one shop loses about two thirds of them forever. The same happens on City, Shop or Scrapbook, under a drawer, or during a reward moment, because the tick runs and `momentUp` hides the toast, which eats banners too. pacing-fit still counts all 13 as played, so the 3.0-minute session-1 gap does not match what the player sees. Fix: pick the first due beat whose `shop === game.active` (banners may play anywhere), and play nothing while `bonusHold` is set. That flag already covers the drawers, `!focused` and `momentUp`.
- C210 [low] store/game-store.ts:410 `load`. Since v5.25, `migrate` replaces any economy<4 save with `newGame`, but this path does not re-apply `standingGrants(purchases.owned())` the way `resetGame` does (C129). Sandbox or TestFlight owners of the Starter Pack lose the Founder awning. Fix: when `migrate` reset the save, fold the standing grants in, as `resetGame` does.
- C211 [low] engine/format.ts:15 `money(n, _fixed)`. The parameter is dead, and the `goalAmount` doc ("$1.50K / $1.50K") is now wrong. Fix: drop the parameter from the call sites and fix the comment.
- C212 [low] components/reno-state.ts:51 `giftCount`. It re-reads `x.freeGift` through a cast that duplicates the engine's `read`, and its `?? 1` default hides a missing slice. Fix: export `freeGiftCount(g)` from engine/features/free-gift.ts.
- C213 [low] services/grants.ts:20 `STARTER_CASH`. The comment still says "placeholder until E8's fitted number lands". Fix: state the fitted value and where it comes from, or link the E8 fit.

ARCHITECTURE:
- A49 [low] storefront.tsx:1302 `renovationPieces`. Magic sort depths (`63.8`, `500`, `D - 5`) live in the drawing file. Fix: move them to renovation-art.ts as named constants next to `SILL_SORT`, so `fixtureSpots` returns `{…, sortY}`.
- A50 [low] reno-ui.tsx (530 lines) holds the view, the confirm sheet, both moments and the moment clock. That is fine for now. Next time it grows, split `useMoment` and the moments into moment-ui.tsx.

MEMORY:
- M79 [low] storefront.tsx:556. The gift item allocates an object, a JSX `<G>`, a transform template string, and an inline `Pressable` with a new style object and closure on every 15 fps frame while a gift waits. That is about 8 allocations a frame. `GiftBox` is memoised on primitives, so its subtree is cheap. Fix: hoist `giftTapRect` into a `useMemo` on `[gift, fit.s]` and use `useCallback` for `onPress`.
- M80 [low] scene/renovation-props*.tsx. A fully renovated shop mounts about 150 to 250 extra static SVG nodes (9 decor items plus fixtures, inside the memoised furniture). They are not rebuilt per frame, but the per-frame `items` sort grows by that many entries. This is acceptable; keep the budget test. If profiling shows sort cost, pre-sort the furniture once.
- M71 (carried): src/dev/snapshots.json is now 284 KB (was 177 KB). It is lazily required in test builds only. The split per city is closer to due.

CPU:
- U42 [low] store/game-store.ts:289. `queueScene` runs `playAmbient` on every 200 ms tick, and until a beat has played (`lastAmbientAt = -Infinity`) it runs `dueAmbient`. Each call builds `gateFacts` (2 closures plus `boatsOpen` → `shopStars`) and filters 13 beats with `seenScenes.includes`. That is about 2 to 5 µs a tick, which is negligible but always on. Fix: return early when no beat's `after` is seen. Cache that check on `seenScenes.length`.
- U43 [low] app/index.tsx:453. `paused` does not include `momentUp`. A reward moment ticks a 30 fps `setInterval` (reno-ui.tsx:263) while the 15 fps scene keeps rendering under it, so for the moment's 3 to 5 s the JS thread carries both. Fix: add `momentUp` to the scene's `paused`.
- U44 [low] reno-ui.tsx:235 `RenoConfirmSheet`. It selects the whole `game`, so while open it re-renders and rebuilds `renoConfirm` copy at 5 Hz. Fix: select `cash`, `renovation[shop]` and `shops[shop]` with `shallow`, or snapshot once per second like the tasks drawer (U1).

TESTS:
- T147 store `playAmbient`: with `active = 'waterfront'` and a due Downtown bark, nothing is stamped in `sceneAt`. Switch to Downtown and the bark plays. With `bonusHold` set, nothing plays.
- T148 store `load`: an economy-3 save for a player who owns `starter_pack` loads as a new game that still wears `awning-founder` (C210).
- T149 reno-ui `MomentLayer`: a scene that covers and uncovers a gift moment does not fire `haptic` or the coin flights twice. Use fake timers and count `emitCoin` calls.

FIXED SINCE LAST REVIEW: U40 (index.tsx:453: `!focused` added to `paused`).
STILL OPEN FROM LAST REVIEW: C207, C208, T146, C203, C199, C200, C201, T140, T141, C187, U38, T136, C178, C179, U37, M75, T130, T131, T132, C176, C177, A45, U33, C159, C160, A41, M71, U27, T115, T117, C151, C154, M70.

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| C209 | high | E | store/game-store.ts:296 playAmbient | Bark only for game.active's shop; nothing while bonusHold; do not stamp a beat the player cannot see |
| C210 | low | E | store/game-store.ts:410 load | Economy reset via migrate keeps standingGrants like resetGame (Founder awning) |
| C211 | low | E | engine/format.ts:15 money | Drop dead `_fixed` param from call sites; fix goalAmount doc |
| C212 | low | U | reno-state.ts:51 giftCount | Use an engine-exported freeGiftCount instead of a cast read of x.freeGift |
| C213 | low | N | services/grants.ts:20 STARTER_CASH | Replace the stale "placeholder" comment with the fitted value's source |
| A49 | low | S | storefront.tsx:1302 renovationPieces | Name the sort depths 63.8, 500, D-5 in renovation-art.ts; fixtureSpots returns sortY |
| A50 | low | U | reno-ui.tsx | When it grows, split useMoment and the moments into moment-ui.tsx |
| M79 | low | S | storefront.tsx:556 gift Pressable | useMemo giftTapRect on gift and fit.s; useCallback the onPress |
| M80 | low | S | renovation-props*.tsx | About 200 static nodes in a full reno; keep budget test; pre-sort furniture if sort shows |
| U42 | low | E | store/game-store.ts:289 playAmbient | Early-out when no beat's `after` is seen; cache on seenScenes.length |
| U43 | low | U | app/index.tsx:453 paused | Add momentUp to the scene's paused prop |
| U44 | low | U | reno-ui.tsx:235 RenoConfirmSheet | Select cash and shop renovation with shallow, not the whole game |
| T147 | low | E | store ambient test | Due bark for a non-active shop is not stamped; plays after switching; nothing under bonusHold |
| T148 | low | E | store load test | Economy-3 save with starter_pack owned resets but keeps awning-founder |
| T149 | low | U | reno-ui MomentLayer test | Cover and uncover a gift moment: haptic and coin flights fire once |
| C207 | low | S | storefront.tsx:631 flourishSeeded | Seed per load (game identity/load generation), not once per process; testSetGame loads replay sets |
| C208 | low | S | storefront.tsx:1035 menuRect | Memoise menuRect(lay) once; reuse in pillAvoid and flourishBubbleRect |
| T146 | low | S | storefront flourish seed | Seed gated on g.loaded and runs before flourishDue; pre-load frame never seeds empty |
| C203 | low | E | engine/vanity.ts:47 setCompleteEvent | Delete unused setCompleteEvent/SET_COMPLETE or wire to analytics |
| C199 | low | U | report-model.ts:268 resetMissedZeroSeen | Wire it into newGame/load, or delete the "should call it too" sentence (closes C196) |
| C200 | low | U | rewards-model.ts:400 markNext | Derive the goal-bar pick from the built rows; no second chapterTasks pass per storyView |
| C201 | low | U | report-model.ts:261 imports | stripModel takes idle from caller; model stops importing sidewalk-model |
| T140 | low | U | coach/overlay.tsx reset effect | Test the real reset: change idKey, then the first outside tap must not skip |
| T141 | low | U | rival-glow.test source regex | Replace the regex with a pure rivalClockRuns helper or a fake-timer render test |
| C187 | low | N | services/grants.ts:85 redeem | Pre-v5.23 ledgers lack first: keys; note in VERSION.md if any IAP build shipped |
| U38 | low | A | audio/director.ts:251 listenToShop | Share per-second reportView cache; gate on game screen focus |
| T136 | low | N | store-tab / shop-screen test | Tab switch does not re-send pack_card_seen; Shop close and reopen does |
| C178 | low | U | app/index.tsx reportCoachLayer | Own Z.reportCoach between sheets and offline, not shared Z.offline |
| C179 | low | E | game.ts tiedStages/bundleHint, content/service.ts thresholds | Delete dead bundle code and unused service thresholds, and their tests |
| U37 | low | U | drawer-model.ts gradeLine | Cache grade after/now ratio in the level part; no capacityAfter per tick |
| M75 | low | E | features/service.ts senseShop | Keep last rawOn in ShopService; return cur when nothing moved |
| T130 | low | U | sidewalk-model test | stationModels stable over ticks of a hand-tapped shop with decaying made |
| T131 | low | U | z-order test | Report coach layer has its own Z between sheets and offline |
| T132 | low | U | sidewalk-model test | stationCap scales machine numbers by made; machineCaps not recomputed when only made changes |
| C176 | low | U | shop-ui.tsx:87-102 | Chapter-held shop tab is a Pressable opening the Story tab, like the City row |
| C177 | low | U | city-model.ts:57, city.tsx:63 | Pin text via copy key chapter.pin; CityMap passes its LotView |
| A45 | low | E | game.ts buildLock, city-model.ts:51 | Export buildLockReason with kind; lotView switches on it |
| U33 | low | E | chapters.ts:305 buildChapter | Optional: cache by city, seen count, built count if it shows in a profile |
| C159 | low | N | dev/cheat-prefs.ts:8 | Import setTestBuyAnswer from @/services with a native no-op |
| C160 | low | N | dev/jumps.ts:9, game-store.ts:55 | One TEST_SAVE_KEY in dev/test-mode.ts, imported by the store |
| A41 | low | U | dev/jumps-section.tsx:14, story-save-section.tsx:30 | One dev/host.ts; set via testSetGame |
| M71 | low | N | dev/jumps.ts:27 | Snapshots now 284 KB resident in test builds; split per city |
| U27 | low | U | dev/story-save-section.tsx:72 | nextBeatReason off the per-set selector; compute on open and after actions |
| T115 | low | N | scripts/check-no-test-mode.sh | Also grep normal bundles for test-cheats-v1 and a snapshot string |
| T117 | low | N | dev/jumps.ts:53 rebase | Every wall stamp in every snapshot row is shifted |
| C151 | low | U | slots.tsx:144 | Night-oven a11y label from nightOvenLines.name, not hard-coded "Nonna's" |
| C154 | low | E | features/layers/*.ts hoodOf | Null instead of '' sentinel; early-out in each tick and hook |
| M70 | low | S | shifts/night-tint.tsx:48 | useMemo nightFeather on L, R, frame width |

Next IDs: K6, C214, A51, M81, U45, T150
