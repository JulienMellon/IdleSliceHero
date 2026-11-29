# v5.26 r2 code review (codecritic)

Range: 09a19ac..HEAD. The r1 review covered everything up to 02c33b3, so this re-check reads 02c33b3..HEAD: 29 files, +193/-82.

```
VERDICT: APPROVED
SUMMARY: The r2 fixes do what the r1 notes asked. C222 (loadGen kept on resume), C224, U45 (ease snaps to its target), T152, T153 and T154 are in, coachTask is folded into a cached and reordered visibleTasks, and the report view now reads at tickAt in both callers. One new medium: the "one unit per list" multiplier rule rounds values below ×2 to a whole number, so the night-shift row and some franchise pairs now tell the player something false.
BLOCKERS: none
ISSUES:
- C225 [medium] components/multiplier.ts:15-26 multiplierList / multiplierText. When any value in a list is at least ×2, `whole()` rounds every value to an integer. Real content hits this: the night shift (layers.ts:105, demand 1.2, value 2) now reads "demand ×1 · pays ×2", so its +20% demand disappears. The tests assert multiplierPair(1.5, 2.3) gives "×2 → ×2", which shows a franchise gain as no gain. Single values round too (2.5 reads "×3"). Fix: use the whole form only when every value is within 1% of an integer, or is ≥ 10. Otherwise use percents for the whole list ("demand +20% · pays +100%", "+50% → +130%"). Then fix the three test cases that pin the wrong output.
- C226 [low] multiplier.ts:21 percent(1) is "+0%". Lists now show "pays +0%" (swing shift) and "Prep +0%" (menu) where r1 showed "×1". Fix: in a percent list, print an exact ×1 as "±0%" or "same", or leave out its clause.
- C227 [low] storefront.tsx:370-371. The scene refreshes on its own `nowSec`, but the cache keys on `Math.floor(tickAt/1000)`. In the 0-200 ms after a scene-second rollover, tickAt is still in the previous second, so the scene keeps last second's view for a whole extra second. The store is also read unsubscribed during render. Fix: gate on the tickAt second, i.e. `const s = Math.floor(tickAt/1000)` read once, and compare `repAt.current.sec` with that.
ARCHITECTURE:
- A51 [low] still open. ReportViewCache stays in audio/shop-view.ts, and its doc comment now describes the storefront's contract as well.
MEMORY:
- M71 [low] still open (dev snapshots, test builds only).
- No new churn. visibleTasks' WeakMap is keyed on content-constant Chapter objects, so it is bounded (one entry per chapter) and removes one filter allocation per call. multiplierList allocates two small arrays per sheet row, but only when a sheet renders.
CPU:
- U33 [low] still open (optional). The new visibleTasks cache removes a per-call filter. buildChapter and currentChapter still scan the chapters per call.
- No new hot-path work. holdsBonus returns early on revealUp. useRevealUp re-renders the game screen only on a reveal edge. The overlayLayout `LOW_CARD.includes` check is O(ids) and runs only on layout.
TESTS:
- T155 multiplierList: [1.2, 2] keeps the 20% ("+20%", "+100%"), and multiplierPair(1.5, 2.3) never prints two equal sides (C225).
- T156 shiftRows on the real SHIFTS content: every row whose demand ≠ 1 shows a non-neutral demand clause.
- T157 visibleTasks: in a non-free chapter, every non-serve task comes before every serve task. A free chapter keeps content order. nextTask equals the removed coachTask rule on a fixture.
FIXED SINCE LAST REVIEW: C222, C223 (one unit per list, but see C225), C224, U45, T152, T153, T154
STILL OPEN FROM LAST REVIEW: A51, U33, M71
```

## Notes on the re-check
- coachTask → nextTask (tutorial.ts:258): this is equivalent. The reordered visibleTasks puts open non-serve tasks first outside `free` chapters, which is exactly the old coachTask rule. Nothing indexes tasks by position, so saves are unaffected.
- C222: `wasLoaded ? loadGen : loadGen + 1`. The test now covers a cold load followed by a resume load.
- U45: the snap threshold of 1e-4 is absolute. The readings eased here are rates, shares and seconds, so that is fine. The new service test checks that the slice keeps its object identity after 300 ticks.
- D505: `holdsBonus(..., revealUp)` uses a useSyncExternalStore hook that cleans up its subscription. No leak.
- D601: `cardDock(..., low)` returns `fits: roomBelow >= cardH`. Callers that treat `!fits` as "over a cut-out" will draw the card over the list's last row, which is what the comment intends.

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| C225 | medium | U | components/multiplier.ts:24 multiplierList | Whole "×N" only when every value is near-integer or ≥10; else percents for all; fix tests pinning "×2 → ×2", "demand ×1" |
| C226 | low | U | multiplier.ts:21 percent | An exact ×1 in a percent list prints "+0%"; show "±0%"/"same" or drop the clause |
| C227 | low | S | storefront.tsx:370 repAt gate | Gate the once-a-second report refresh on the tickAt second, not the scene's nowSec, so the view never lags a second |
| A51 | low | A | audio/shop-view.ts ReportViewCache | Move the report cache out of audio into components/report; director and storefront import it |
| U33 | low | E | chapters.ts:338 buildChapter | Optional: cache by city, seen count, built count if it shows in a profile |
| M71 | low | N | dev/jumps.ts:27 | Snapshots 284 KB resident in test builds; split per city |
| T155 | low | U | multiplier.test.ts | [1.2, 2] keeps the 20%; multiplierPair(1.5, 2.3) never prints equal sides |
| T156 | low | U | shift-model.test.ts | Real SHIFTS: every row with demand ≠ 1 shows a non-neutral demand clause |
| T157 | low | E | chapters.test.ts visibleTasks | Non-free chapter: non-serve before serve; free keeps content order |

Next IDs: K6, C228, A52, M81, U46, T158
