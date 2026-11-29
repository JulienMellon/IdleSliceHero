# v5.26 r1 code review (range 09a19ac..HEAD, src + scripts)

VERDICT: APPROVED
SUMMARY: A cleanup build that closes almost every carried low: dead bundle and set-event code is gone, layer `hoodOf` is null-typed end to end, the store has a `loadGen`, and the report view is shared between the scene and the ears. One new medium: `loadGen` also goes up when the app returns from the background, so a set flourish that is still waiting to play is dropped. M75's "unmoved" early-out almost never fires in a session.

BLOCKERS: none

ISSUES:
- C222 [medium] [store/game-store.ts:461 `loadSave` set; storefront.tsx:693] `loadGen` goes up on every `load()`, and `_layout.tsx:59` calls `load()` on every return from the background (`wasLoaded`, same game). The storefront treats that as "game replaced", so it runs `flourished.clear()` + `seedPlayed(setsDone)`. Repro: finish a set on the Shop route (the flourish waits for the player's return), background the app, come back. The completion is now marked played and never celebrates. The old `playSeconds` check did not fire on a resume. → In `loadSave`, bump only when the game was really replaced: `loadGen: wasLoaded ? get().loadGen : get().loadGen + 1`. Fix the field's doc to say a resume keeps the generation.
- C223 [low] [franchise/franchise-model.ts:59 `multiplierLine`, :152; menu-model.ts:80] `multiplierText` writes a whole value as "×2" and a fractional one as "+30%". Lines that pair two values now mix the two styles: "×2 → +130%", and "Pays ×1 · Prep +20%". An arrow between two notations is hard to compare in the franchise decision. → Add `multiplierPair(a, b)`, which writes both sides in percent when either is fractional, and use it for arrow lines.
- C224 [low] [storefront.tsx:194-195 `flourishPlay`] The variable now holds a `loadGen` but keeps its `playSeconds` name. → Rename it `flourishGen`.

ARCHITECTURE:
- A51 [low] [audio/shop-view.ts `ReportViewCache`, storefront.tsx:100] The scene now imports a report cache from `src/audio/`, so presentation depends on the audio lane. The cache is a plain engine-view memo. → Move `ReportViewCache` and `sharedReportView` to `src/components/report/report-cache.ts` (or `engine/features/service`), and have both the director and the storefront import it from there. `earsListening` stays in audio.

MEMORY:
- No new [medium] or [high]. `fired` is now capped at 64 (C219). The `on` record adds 5 short fields per shop to the service slice. It is saved but `migrate` drops it, so the save payload grows by about 150 B and nothing else changes. `NightTint` feather layers are memoised (M70). With bundleHint gone, its module-level cache is gone too.
- M71 [low] carried: snapshots resident in test builds (2 cities; the author's skip is reasonable).

CPU:
- U45 [low] [engine/features/service.ts:425 `unmoved`, :464 `ease`] M75's `next = cur` early-out needs every running average to stop moving exactly. `ease` only moves toward its target geometrically: at dt 0.2 s a pile (tau 5 s) needs about 900 ticks to reach 1, and a value heading to 0 needs about 18k ticks (1 h) for a pile and about 4 h for `wait`/`made` before the float stops changing. So in a session the early-out almost never fires, and each tick pays for `unmoved` (about 40 compares) plus the `on` object. → Snap inside `ease`: return `value` once `|value - next| < 1e-4`. Settled shops then return `cur` within seconds. Add a test that 60 s of a settled shop returns the same slice object.
- Not a finding: `playAmbient`'s U42 gate costs one template string per store set, and `rateKey` runs one `shopEarnings` per tick only while the confirm sheet is open. Both are fine.
- U33 [low] carried (optional buildChapter cache; skipped by E11).

TESTS:
- T152 Store: a resume `load()` (with `loaded` already true and the same save) leaves `loadGen` unchanged; `resetGame` and `testSetGame` bump it. Also test `gameReplaced` driven by that sequence: a completed set that has not played survives a resume.
- T153 `multiplierPair(1, 1.3)` → ["+0%", "+30%"] (or whatever rule is chosen); `multiplierPair(2, 3)` → ["×2", "×3"].
- T154 `service.tick` on a settled shop: after the snap, the slice returned on the last of 300 ticks is `===` the input slice.

FIXED SINCE LAST REVIEW: C218, C219, C220, C221, T151, C217, C207 (but see C222), U42, C203, C199, C201, T140, C187, U38, T136, C179, M75 (but see U45), A45, C159, C160, A41, U27, T115, T117, C151, C154, M70
STILL OPEN FROM LAST REVIEW: U33, M71

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| C222 | medium | E | store/game-store.ts:461 loadSave | Bump loadGen only when !wasLoaded; a resume reload keeps it, so waiting set flourishes survive backgrounding |
| C223 | low | U | franchise-model.ts:59, menu-model.ts:80 | multiplierPair: both sides of an arrow/list in one notation, never "×2 → +130%" |
| C224 | low | S | storefront.tsx:194 flourishPlay | Rename to flourishGen; it holds loadGen now |
| A51 | low | A | audio/shop-view.ts ReportViewCache | Move the report cache out of audio into components/report; director and storefront import it |
| U45 | low | E | features/service.ts:425 unmoved / ease | Snap ease to its target within 1e-4 so settled shops return cur within seconds |
| T152 | low | E | store load-gen test | Resume load keeps loadGen; reset/testSetGame bump; flourish survives resume |
| T153 | low | U | multiplier.test.ts | multiplierPair cases: whole pair, mixed pair |
| T154 | low | E | service tick test | Settled shop: 300 ticks later the slice is the same object |
| U33 | low | E | chapters.ts:305 buildChapter | Optional: cache by city, seen count, built count if it shows in a profile |
| M71 | low | N | dev/jumps.ts:27 | Snapshots 284 KB resident in test builds; split per city |

Next IDs: K6, C225, A52, M81, U46, T155
