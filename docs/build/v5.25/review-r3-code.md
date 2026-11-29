VERDICT: APPROVED
SUMMARY: The r3 commits (7b68252, src changes; 9aea098 and eef1cfd touch docs and screenshots only) close ten of the r2 lows. Each fix ships with a pure helper and a test: fireOnce/forgetMoment, the gift-hint retry, stationLevels, gradeRatio, rivalClockRuns, vanOpacity, surfaceNodes and goalLine `keep`. Nothing new rises above [low]. The new items are a hand-kept node count that has drifted from the drawing, moment keys that can outlive their moment, and copy keys that the code reads but that do not exist yet.

BLOCKERS: none

ISSUES:
- C218 [low] [scene/renovation-art.ts surfaceNodes, renovation-surfaces.tsx LightPools] The budget counts 2 nodes per pool. The D598 redraw now mounts a G and 2 Ellipses per pool, plus a wrapper G, Defs, RadialGradient and 3 Stops. So the count is short by pools+6, and it is a hand-made copy of the JSX that will keep drifting → count the pool's real nodes now, or swap the arithmetic for a react-test-renderer node count of the four memo components.
- C219 [low] [moment-model.ts:38 `fired`] Keys are forgotten only by `close()`. Say a covered moment is dropped by load, resetGame or testSetGame and never remounts. Its `reno-<shop>-<level>` keys stay, and the same renovation in a new game then plays with no haptic, coins or payout → MomentLayer clears keys when reno/gift goes null, or the reno key carries a per-moment stamp like the gift's `at`.
- C220 [low] [reno-ui.tsx:240, reno-model.ts:92 stationLevels] The comment says the view reads only the station levels. But `rateDrop` reads `shopEarnings`, which also moves with managers, grade and the boost. If a boost ends while the sheet is open, the "Income $X → $Y" line goes stale → add grade, managed and boost-active to the key, or fix the comment.
- C221 [low] [rewards-model.ts:470 rivalGateShut] `task.gate.line` and `task.gate.short` are not in the copy tables, so the `lineOf` branch is dead and the English fallback is what ships → T adds both keys, then the fallbacks are deleted.

ARCHITECTURE: none new. A45 and A41 stay open.

MEMORY:
- No new [medium] or [high]. Storefront now builds rivalPlace and rivalRect (2 small objects) per frame, only while the rival is open, plus one number per car. FrontWall's marble panels draw about 3 paths per 40 units of height instead of a course every 8, so fewer nodes, and the wall is memoised. LightPools goes from 1 to 3 nodes per pool, static and memoised. The `fired` Set holds at most about 4 strings per open moment (see C219).

CPU:
- No new items. U44 is fixed: the confirm sheet's key is a stable string, so renovate() no longer runs at 5 Hz. U37 is fixed: no capacityAfter runs per tick (spy test). vanOpacity costs about 4 math ops per car per frame. visibleSpan only moved, it is not called twice. `lineOf` runs twice per rivalGateShut call: negligible.

TESTS:
- T151 [low] [storefront.tsx:542 rivalBox vs RivalScene rivalPlace] Storefront places the van gap from `view.fit` and `ovSpan`. RivalScene places itself from `sceneFit(width, height, useShopFrame)` and the context span. Test that both give the same x for a scrolled wide shop, so D572 cannot drift.
- T149 is closed: fireOnce is tested with a simulated mount. A real cover/uncover render test would still be worth having.

FIXED SINCE LAST REVIEW: C214 (one-shots keyed by moment; the visual count-up still replays from 0, accepted), C215 (code side; keys are C221), C216, U44, U37, M80 (budget test, see C218), T149, T141, T150, T130, T132, C176, C177

STILL OPEN FROM LAST REVIEW: C217, C207, U42, C203, C199, C201, T140, C187, U38, T136, C179, M75, A45, U33, C159, C160, A41, M71, U27, T115, T117, C151, C154, M70

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| C218 | low | S | renovation-art.ts surfaceNodes | Pools now G+2 ellipses plus defs; recount, or count rendered nodes of the memo components |
| C219 | low | U | moment-model.ts:38 fired | Clear keys when reno/gift state goes null; stamp reno key per moment |
| C220 | low | U | reno-ui.tsx:240, reno-model.ts:92 | Rate line reads earnings; add grade/managed/boost to key or correct comment |
| C221 | low | T | rewards-model.ts:470 rivalGateShut | Add task.gate.line and task.gate.short copy keys; then drop English fallbacks |
| T151 | low | S | storefront.tsx:542 rivalBox | Test storefront van gap and RivalScene placement agree on a scrolled wide shop |
| C217 | low | E | game-store.ts:413 load | Export G.isEconomyReset(raw) used by migrate and load; no duplicated economy rule |
| C207 | low | S | storefront.tsx:688 gameReplaced | Forward loads missed; compare a store loadGen bumped by load/resetGame/testSetGame |
| U42 | low | E | store/game-store.ts:297 playAmbient | Early-out when no beat's `after` is seen; cache on seenScenes.length |
| C203 | low | E | engine/vanity.ts:47 setCompleteEvent | Delete unused setCompleteEvent/SET_COMPLETE or wire to analytics |
| C199 | low | U | report-model.ts:268 resetMissedZeroSeen | Wire it into newGame/load, or delete the "should call it too" sentence (closes C196) |
| C201 | low | U | report-model.ts:261 imports | stripModel takes idle from caller; model stops importing sidewalk-model |
| T140 | low | U | coach/overlay.tsx reset effect | Test the real reset: change idKey, then the first outside tap must not skip |
| C187 | low | N | services/grants.ts:85 redeem | Pre-v5.23 ledgers lack first: keys; note in VERSION.md if any IAP build shipped |
| U38 | low | A | audio/director.ts:251 listenToShop | Share per-second reportView cache; gate on game screen focus |
| T136 | low | N | store-tab / shop-screen test | Tab switch does not re-send pack_card_seen; Shop close and reopen does |
| C179 | low | E | game.ts tiedStages/bundleHint, content/service.ts thresholds | Delete dead bundle code and unused service thresholds, and their tests |
| M75 | low | E | features/service.ts senseShop | Keep last rawOn in ShopService; return cur when nothing moved |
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

Next IDs: K6, C222, A51, M81, U45, T152
