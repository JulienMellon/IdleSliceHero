# v5.27 r1 — code review (codecritic)

Range `ac817b5..HEAD` (54 commits), paths `src scripts eslint.config.js`. tsc and the full suite were green at this tree (223 suites, 4418 tests; baseline 4311). Lint 278 → 111 warnings, 13 of them intrinsic `import/no-cycle`.

```
VERDICT: APPROVED
SUMMARY: The cleanup keeps behaviour. A line-multiset diff of the old engine/game.ts against state/migrate/economy/purchases/offline/hints, and of the old game-store.ts against the slices, leaves only intended deltas: coerce/rec swaps, the registry guard, the deleted exports, and growth passed explicitly. The save goldens, the offerWaits equivalence test and the hash/coerce goldens pin the rest. One new helper collides by name with an older one that formats differently, and a few shims and alias conventions should go before they become the next round's duplication.
BLOCKERS:
- none
ISSUES:
- C228 [medium] components/rewards-model.ts:62 `compactSpan` vs engine/format.ts:82 `compactSpan`. R9b added a second exported `compactSpan` with a different output: "6d23h" / "<1m" in rewards-model, "6d 23h" / "0m" in format. An auto-import can silently pick the wrong one, and visitTag already uses the format one. → Rename the rewards-model one `tightSpan` (it is spanText without spaces). Update hudBoostText, boosterLabel, :294-295 and rewards-model.test. Add it to the "three span texts on purpose" comment at format.ts:90.
- C229 [low] Shims left despite the "delete, don't deprecate" rule: components/game-ui.tsx (a 6-line `export *`), order-model.ts:20 and rewards-model.ts:400 `clockText = mmss`, layers/layer-model.ts:6 `mmss` re-export, endgame/banner-state.ts:3 re-export of store/banner-open, stack-model.ts:100 `offerWaits` (only its own test calls it). → Point the importers at buy-button/hud/toast/format/store/banner-open directly and delete the aliases. Re-point stack-model.test at engine/monetization.
- C230 [low] engine/monetization.ts:73 `attackWantsStrip` re-implements `attackLite(g).face` (attack-model.ts) a second time; a test keeps the two in step. → Have attack-model derive the banner/chip part of `face` from the engine reading, so only one rule exists.
- C231 [low] store/slices/shop.ts:43 `UPGRADE_NAMES: Record<string,string>` with `?? what` at :82. tsc cannot prove that every Upgrade has a name. → Type it `Record<Upgrade, string>` and drop the fallback. (Copy aside for the critic: "Prep Cooks is the bottleneck" now reads plural.)
ARCHITECTURE:
- A52 [low] After R2b, `import * as G` means six different modules depending on the file (state, economy, purchases, story…), with GEconomy/GPurchases/… beside it. Reading `G.x` no longer tells you where x lives. → In app/store/components, use named imports from the owning module; keep namespaces only where a test spies.
- A53 [low] app/_layout.tsx:13-14 side-effect imports exist only to keep the web export's chunk layout, and with it the screenshot boot clock. They are a no-op on native. → Make `seeded_page` wait for a settled clock (the documented boot race), then delete both imports.
- A54 [low] content/renovation.ts:7 imports engine/coerce (the only content→engine edge). → Move `migrateRenovation` into the engine (it is a migration, not data), or move coerce.ts to src/lib beside math.ts.
MEMORY:
- M81 [low] lib/bus.ts:26 `emit` copies the listener Set into a new array on every emit (emitAudio, emitCoin, emitPayout: a few per second when busy, so about 10 small arrays/s). Not GC-relevant today. → Optional: copy-on-write listener array (copy in on/off, iterate the frozen array in emit).
- No new per-frame allocation in the R12 or R4 paths. hudView/goalFields return primitives behind useShallow; STORY_DONE is a WeakMap keyed by seenScenes; the room/backdrop tables are module-level.
CPU:
- U46 [low] Three selectors run the full sky reading on every store set (5 Hz plus taps): app/index.tsx:366 `holdsBonus`, order-chip.tsx:32 `skyOf`, banner-stack.tsx:21 `skyOf`. Each does skyPresence: eventViewNow + attackLite + chipPhase + goldenPending, about 3× per set. This is older code, but R4 made GameScreen's selectors the remaining per-tick work. → Compute `sky` once per tick in core.ts `tick` (beside offerWaits) or memoise skyOf on (game, bannerOpen, second).
- Net CPU improved: GameScreen commits fall from 50 to 0 over 10 s idle (R4), and the per-tick `offerWaits` no longer builds skyPresence (R3). `assertFeatures` in featureMults is one length check on the hot path.
TESTS:
- T158 Toast geometry (R12): for chipUp true/false, `stackTop(chipUp) + TOAST_GAP ≥ ORDER_VIEW.top + (chipUp ? ORDER_VIEW.height : 0)`, and 10 when no chip is up. Export TOAST_GAP or move it to stack-model.
- T159 hud-model: every value of `hudView(g, t)` and `goalFields(g, null)` is a primitive or undefined, across a few saves. A nested object would silently defeat useShallow and bring back the per-tick commit.
- T160 title-card: export `raysOffset`; `raysOffset(box) + RAYS_BOX/2 === box/2` for LOGO_BOX and SOON_LOGO_BOX (the Coming-soon rays fix), and `footBottom(0) === 34`, `footBottom(48) === 48`.
FIXED SINCE LAST REVIEW: n/a (no v5.26 note was in this version's scope)
STILL OPEN FROM LAST REVIEW: C225, C226, C227, A51, U33, M71, T155, T156, T157
```

## Focus checks (what was verified)
- **Save shapes.** Only intended deltas in migrate. `migrateStats` builds from `newStats()`, so the key order may differ but the values are the same. The dev-only warn became the `assertFeatures` throw (card R2); production behaviour is unchanged. SAVE_KEY, PREFS keys and LAYER_KEYS are byte-identical, and the whole-save golden in golden-helpers pins them.
- **Hashes and coercion.** hash31 matches the old storefront reducer for ASCII ids. looks.hash32 is mix32 with the offset. Every `num` site keeps its clamp-up or fallback rule, through `num`/`numAtLeast`. The chapters `clamp(x, 0, target)` matches the old one.
- **offerWaits.** The new rule (order.active, or attack wants the strip) equals the old `skyFirst !== 'offer'`, because chipPhase never reports done/failed while an offer exists. The test enumerates the combinations.
- **Exports.** tsconfig includes scripts, so tsc proves every importer of the deleted barrel moved. Every relative `require()` in src/scripts resolves.
- **Deleted tests.** All 15 removed cases test deleted code (edgeRider, goalHidesOwnHire, story-hint-model…) or grep source text (shop-screen, hintsAllowed/showLockedTabs greps, grants-per-product, which the type already proves). None guarded live behaviour.
- **Behaviour delta in test builds only.** buy-many now counts with `canAfford`, so with free buys on, "Max" runs the whole ladder. Production is unchanged.

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| C225 | medium | U | components/multiplier.ts:24 multiplierList | Whole "×N" only when every value is near-integer or ≥10; else percents for all; fix tests pinning "×2 → ×2", "demand ×1" |
| C228 | medium | U | rewards-model.ts:62 compactSpan | Rename to tightSpan; it clashes with format.compactSpan, which prints differently; update callers and test |
| C226 | low | U | multiplier.ts:21 percent | An exact ×1 in a percent list prints "+0%"; show "±0%"/"same" or drop the clause |
| C227 | low | S | storefront.tsx:370 repAt gate | Gate the once-a-second report refresh on the tickAt second, not the scene's nowSec, so the view never lags a second |
| C229 | low | U | game-ui.tsx, clockText ×2, layer-model mmss, banner-state, stack-model.offerWaits | Point importers at the source modules and delete the shims and aliases |
| C230 | low | E | engine/monetization.ts:73 attackWantsStrip | One rule: attack-model derives its banner/chip face from the engine reading |
| C231 | low | E | store/slices/shop.ts:43 UPGRADE_NAMES | Type as Record<Upgrade,string>; drop the `?? what` fallback |
| A51 | low | A | audio/shop-view.ts ReportViewCache | Move the report cache out of audio into components/report; director and storefront import it |
| A52 | low | E | `import * as G` across app/store/components | G now names six modules; use named imports from the owning module |
| A53 | low | U | app/_layout.tsx:13-14 | Fix the seeded_page boot race, then delete the chunk-pinning side-effect imports |
| A54 | low | E | content/renovation.ts:7 | Move migrateRenovation into engine, or coerce.ts to src/lib |
| U33 | low | E | chapters.ts:338 buildChapter | Optional: cache by city, seen count, built count if it shows in a profile |
| U46 | low | U | index.tsx:366, order-chip.tsx:32, banner-stack.tsx:21 | skyPresence runs 3× per store set; compute once per tick or memoise |
| M71 | low | N | dev/jumps.ts:27 | Snapshots 284 KB resident in test builds; split per city |
| M81 | low | U | lib/bus.ts:26 emit | Optional: copy-on-write listener array instead of a snapshot per emit |
| T155 | low | U | multiplier.test.ts | [1.2, 2] keeps the 20%; multiplierPair(1.5, 2.3) never prints equal sides |
| T156 | low | U | shift-model.test.ts | Real SHIFTS: every row with demand ≠ 1 shows a non-neutral demand clause |
| T157 | low | E | chapters.test.ts visibleTasks | Non-free chapter: non-serve before serve; free keeps content order |
| T158 | low | U | app/index.tsx toast top | Test stackTop(chipUp)+TOAST_GAP clears the order chip; 10 with no chip |
| T159 | low | U | hud-model.test.ts | hudView and goalFields return only primitives, so useShallow holds |
| T160 | low | U | title-card.tsx raysOffset, footBottom | Rays centred on both logo boxes; footBottom(0)=34, footBottom(48)=48 |

Next IDs: K6, C232, A55, M82, U47, T161
