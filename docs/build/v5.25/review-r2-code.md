# v5.25 r2 code review (codecritic)

Range: afa3189..HEAD, focus e42caab..HEAD (r2 fix commits). tsc and the full suite were green on this tree, per the orchestrator.

```
VERDICT: APPROVED
SUMMARY: The r1 high (C209, ambient barks stamped while the shop was off screen) is fixed and tested, and most r1 lows are closed cleanly: C210/T148, C211, C212, C213, A49, A50 (moment-ui.tsx split), M79, U43, C208, C200, C178/T131. What is left is all [low]: a moment that replays its side effects when it is covered and then uncovered, a sheet memo that still recomputes on every tick, hard-coded gate copy, and a gift hint that can be lost.
BLOCKERS:
- none
ISSUES:
- C214 [low] moment-ui.tsx:221 MomentLayer: `if (covered) return null` unmounts the moment, so when a scene or the welcome-back popup covers it and then goes away, it remounts. useMoment then fires haptic('success'), three coin flights, emitPayout and a fresh auto-close timer a second time. Backgrounding the app mid-moment is enough to trigger this, because the offline popup covers it on return. → Keep it mounted and hidden while covered (pass `paused` to useMoment), or put a `started` flag in reno-state/giftClaimed so the side effects run once per plan.
- C215 [low] rewards-model.ts:465 rivalGateShut: "Earn N stars in X first" and the star string are hard-coded English, which bypasses the copy system that every other Story row uses. → Add copy keys `task.gate.line` and `task.gate.short` and read them with t(..., g.city).
- C216 [low] storefront.tsx:473 / gift-hint.ts:76: the effect runs only when `giftUp` flips. If a toast is up when the box appears, showGiftHintOnce returns false and nothing retries it until the next gift, even though the doc comment promises "tries again next time". → Retry in the effect while `!shown` (a timer that is cleared on unmount, or a subscription to toast going null), or fix the comment.
- C217 [low] game-store.ts:413 load: the store copies migrate's "economy reset" rule (`typeof economy !== 'number' || < ECONOMY`). It matches today only because ECONOMY_BEFORE_MARKER (2) is below ECONOMY. → Export `G.isEconomyReset(raw)` from game.ts and use it in both places.
- C207 [low, narrowed] storefront.tsx:688 gameReplaced: resets and backward loads now reseed. A forward jump (testSetGame to a later replay set, or a Test-panel snapshot) is still taken as the same game, so its completed sets flourish. → Compare a store `loadGen` counter that is bumped in load, resetGame and testSetGame, instead of playSeconds.
ARCHITECTURE:
- none new. Note: renovation-art.ts surfacesOf detects Downtown as `RENO_SHOPS[0]`, a positional coupling. Name the set (`'trattoria'`) when it next changes.
MEMORY:
- M80 [low, carried] Downtown III now adds wainscot (about 35 nodes), hardwood floor (about 30) and pools. These are static and memoised in buildFurniture (storefront.tsx:450), so there is no per-frame churn, but the full-reno node budget test should count the surfaces.
- The gift "!" badge adds 3 nodes inside the per-frame gift element. This is negligible.
CPU:
- U44 [low, partly fixed] reno-ui.tsx:240: `row = s.game.shops[shop]` is a new object on every tick for a running shop (game.ts:1323/1407). The memo therefore rebuilds renoConfirm 5 times a second while the sheet is open, and since r2 that rebuild includes rateDrop, which runs a full `renovate()` state copy plus two shopEarnings calls, as well as about 15 t() calls. → Key the memo on a station-levels string (prep, oven, counter, drivers, tables, managed) instead of the row.
- U42 [low, carried] playAmbient still scans dueAmbient every tick, with no early-out.
TESTS:
- T150 markNext (rewards-model.ts:229) has to agree with engine nextTask (chapters.ts:296), and the rule now lives in two places. For every HOME chapter, at several progress states, check that the row flagged `next` (or the first open row) has nextTask(g).task.key.
- T149 [carried] Cover and uncover a gift moment: the haptic and the coin flights fire once (this would catch C214).
FIXED SINCE LAST REVIEW: C209, C210, C211, C212, C213, A49, A50, M79, U43, T147, T148, C208, T146 (folded into C207), C200, C178, T131
STILL OPEN FROM LAST REVIEW: C207 (narrowed), M80, U42, U44 (partly), T149, C203, C199, C201, T140, T141, C187, U38, T136, C179, U37, M75, T130, T132, C176, C177, A45, U33, C159, C160, A41, M71, U27, T115, T117, C151, C154, M70
```

Gate: no blocker, no [high], zero [medium]. APPROVED.

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| C214 | low | U | moment-ui.tsx:221 MomentLayer | Covered moment unmounts; remount replays haptic, coins, payout. Keep mounted hidden or flag started per plan |
| C215 | low | U | rewards-model.ts:465 rivalGateShut | Gate line and short via copy keys task.gate.line/short, not hard-coded English |
| C216 | low | U | gift-hint.ts:76, storefront.tsx:473 | Retry the hint while not shown (toast clears), or correct the "tries again" comment |
| C217 | low | E | game-store.ts:413 load | Export G.isEconomyReset(raw) used by migrate and load; no duplicated economy rule |
| C207 | low | S | storefront.tsx:688 gameReplaced | Forward loads missed; compare a store loadGen bumped by load/resetGame/testSetGame |
| U44 | low | U | reno-ui.tsx:240 RenoConfirmSheet | Shop row changes per tick; key memo on station-levels string so renovate() is not rerun at 5 Hz |
| T150 | low | U | rewards-model markNext test | markNext pick equals engine nextTask across HOME chapters and progress states |
| M80 | low | S | renovation-props*.tsx, renovation-surfaces.tsx | Full Downtown III adds about 70 static nodes; include surfaces in node budget test |
| U42 | low | E | store/game-store.ts:297 playAmbient | Early-out when no beat's `after` is seen; cache on seenScenes.length |
| T149 | low | U | moment-ui MomentLayer test | Cover and uncover a gift moment: haptic and coin flights fire once |
| C203 | low | E | engine/vanity.ts:47 setCompleteEvent | Delete unused setCompleteEvent/SET_COMPLETE or wire to analytics |
| C199 | low | U | report-model.ts:268 resetMissedZeroSeen | Wire it into newGame/load, or delete the "should call it too" sentence (closes C196) |
| C201 | low | U | report-model.ts:261 imports | stripModel takes idle from caller; model stops importing sidewalk-model |
| T140 | low | U | coach/overlay.tsx reset effect | Test the real reset: change idKey, then the first outside tap must not skip |
| T141 | low | U | rival-glow.test source regex | Replace the regex with a pure rivalClockRuns helper or a fake-timer render test |
| C187 | low | N | services/grants.ts:85 redeem | Pre-v5.23 ledgers lack first: keys; note in VERSION.md if any IAP build shipped |
| U38 | low | A | audio/director.ts:251 listenToShop | Share per-second reportView cache; gate on game screen focus |
| T136 | low | N | store-tab / shop-screen test | Tab switch does not re-send pack_card_seen; Shop close and reopen does |
| C179 | low | E | game.ts tiedStages/bundleHint, content/service.ts thresholds | Delete dead bundle code and unused service thresholds, and their tests |
| U37 | low | U | drawer-model.ts gradeLine | Cache grade after/now ratio in the level part; no capacityAfter per tick |
| M75 | low | E | features/service.ts senseShop | Keep last rawOn in ShopService; return cur when nothing moved |
| T130 | low | U | sidewalk-model test | stationModels stable over ticks of a hand-tapped shop with decaying made |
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

Next IDs: K6, C218, A51, M81, U45, T151
