# v5.27 — cleanup refactor

**Scope (Julien, 2026-11-30):** no new features. Delete unused code, dead arguments and useless tests; remove copy-pasted helpers; replace re-typed layout numbers with the constants they copy; then run the deferred architecture cards R2, R3, R4 and R2b. R5f is folded into R9a. The plan, with the audit's evidence, is `docs/PLAN-cleanup.md`.

## Decisions (Julien, 2026-11-30)
- **Visible fixes come last, in their own card (R12).** Every card before it is behaviour-preserving and pixel-identical.
- **The jam and Game Day pulses are deleted** (nothing listens). They can come back if audio ever wants them.
- **R2, R3, R4 and R2b are in scope.** R6s stays deferred.

**Behaviour-preserving (every card except R12).** Each card passes `npx tsc --noEmit`, `npx expo lint` (0 errors), `npm run format:check` and the full `npm test`. A test changes only when it tests code the card deletes, when the card names it, or for imports. The screenshot gate is **0 changed** against `v5.27-base` (seam-noise shots 00, 24, 104, 105, 29–31b excepted). A changed pixel means it was not a refactor: send it back to the card.

**Out of scope (listed for Julien, no card):**
- Removing the unused native packages `react-native-reanimated`, `react-native-worklets` and `react-native-gesture-handler`. That needs a new dev build, and expo-router may pick them up as optional peers.
- R6s (storefront hooks); everything else in `docs/build/v5.19/later/` that is on hold (cities, E4, A3).
- Carried v5.26 notes (STATE `next:`). A card fixes one only if it already edits that line.

## Cards
| ID | Lane | What | Card |
|---|---|---|---|
| R8a | E | Unused code in engine, content, scripts and assets; engine dead arguments | `card-R8a.md` |
| R8b | U+T | Unused code in app, top-level components, endgame, layers, report, cutscene models and dev; the jam and Game Day pulses | `card-R8b.md` |
| R8c | S+A | Unused code and dead arguments in scene, storefront and the Boston art; the `useStingKey` rename | `card-R8c.md` |
| R9a | U+A | `src/lib/bus.ts` and `src/lib/flag.ts` (was R5f): one bus, one flag store | `card-R9a.md` |
| R9b | E | `src/lib/math.ts`, `engine/hash.ts`, `engine/coerce.ts`, the feature `slot` helper, one `mmss` and `compactSpan` | `card-R9b.md` |
| R9c | E | Store action repetition; lazy `!` and casts | `card-R9c.md` |
| R9d | U+S+T | One sheet shell, the scrim in theme, duplicate component names, hood-id chains as tables | `card-R9d.md` |
| R10 | U | Layout constants instead of re-typed numbers (pixel-identical) | `card-R10.md` |
| R11 | E+U+S | Tests that protect nothing; lint noise in tests | `card-R11.md` |
| R2 | E | Split `engine/game.ts` behind a barrel; `canAfford`/`pay`; `gameNow`; registry guard | `card-R2.md` |
| R3 | E+N | Store slices; monetisation maths to the engine; `components/store` → `components/monetization` | `card-R3.md` |
| R4 | U | HUD subtitle model, `game-ui.tsx` split, narrower `GameScreen` subscription, U19 | `card-R4.md` |
| R2b | E | Callers off the `engine/game` barrel; delete the barrel (run alone) | `card-R2b.md` |
| R12 | U+E | The visible fixes: rays, city map, safe-area insets, toast placement, order chip, decor and upgrade names | `card-R12.md` |

**extra (every card):** `Plan: docs/PLAN-cleanup.md (read only the section your card names). Wave notes: docs/build/v5.27/WAVE-NOTES.md.`

## Waves
At most two programmers at once (README section 3). `‖` = run together; the pairs are disjoint by file.

0. **Baseline.**
   - Record the current commit as `codecritic_range_start` in STATE.
   - `npx expo export --platform web > /tmp/export.log 2>&1 && nohup python3 -u scripts/screenshots.py v5.27-base --jobs 3 > /tmp/shots.log 2>&1 &`. Check `report.json` prints `True 0 []`.
   - `npx tsx scripts/pacing-sim.ts 2>&1 | tail -5 > /tmp/pacing-base.log`, and `npm test 2>&1 | tail -6`. Write both into WAVE-NOTES as "baseline".
   - Commit the label.
1. **R8a ‖ R8b.** Disjoint: engine, content, scripts, assets vs app, top-level components (not `storefront.tsx`), endgame, layers, report, cutscene models, dev.
2. **R8c ‖ R9b.**
   - R8c: `scene/**`, `storefront.tsx`, `components/cities/boston/**`, `src/audio/mixer.ts`.
   - R9b: new `src/lib/math.ts`, `engine/**`, and the helper call sites its card lists. R9b leaves `scene/**` and `storefront.tsx` hash sites to wave 3's R9d.
   - **Shot check:** `L=v5.27-w2`, compared with `v5.27-base`: 0 changed.
3. **R9a ‖ R9d.**
   - R9a: `src/lib/{bus,flag}.ts` and the bus/flag files.
   - R9d: sheet shells, theme, `scene/room.tsx`, `cutscene/backdrops/shop.tsx`, `scene/ladder.ts`, `scene/piles.ts`, and the scene hash sites R9b left.
4. **R9c ‖ R11.**
   - R9c: `src/store/**`, `src/app/index.tsx` (`flashToast` only), `gift-hint.ts`, engine and content files for the `!` fixes.
   - R11: test files and `eslint.config.js` only. R11 doesn't touch a test R9c's card lists.
   - **Shot check:** `L=v5.27-w4` vs `v5.27-base`: 0 changed. Pacing-sim matches baseline.
5. **R10** alone. It touches many top-level screens.
   - **Shot check:** `L=v5.27-w5` vs `v5.27-base`: 0 changed.
6. **R2** alone. Pacing-sim matches baseline.
7. **R3** alone.
8. **R4** alone.
   - **Shot check:** `L=v5.27-w8` vs `v5.27-base`: 0 changed.
9. **R2b** alone (nothing else in flight).
10. **R12** alone.
11. **Verify** (README section 5, `V=5.27`, `L=v5.27`, `P=v5.27-base`).
    - The only changed shots allowed are the ones R12's report names, plus seam noise.
    - Any other changed shot is a bug: send it to the card that touched that screen.
    - Then commit and review.

Each **shot check** is the README section 5 shot commands with that label: `report.json` `True 0 []`, `layout.json` new `0`, then `review_shots.py <label> v5.27-base | tail -3` must say 0 changed. On a changed shot, send the shot names to the card(s) of the waves since the last check; don't move on.

After each wave: `npx tsc --noEmit 2>&1 | tail -3`, `npx expo lint 2>&1 | tail -2`, `npm test 2>&1 | tail -6`. Append WAVE-NOTES (every removed or renamed export, every new helper and its path), update STATE, commit.

## Reviews
- **r1:**
  - `codecritic` at **medium**, range `<codecritic_range_start>..HEAD`, paths `src scripts eslint.config.js`, on the session's model (the paths include `src/store` and the save migration). Extra line: `Focus: behaviour preserved (save shapes, hash and coercion outputs, every exported name the app uses); no helper duplicated again; no test deleted that guarded live code.`
  - `critic` at **medium**, only on the shots R12 changed, reviewed as bug fixes. Review set: `python3 scripts/review_shots.py v5.27 v5.27-base | tail -3`. Extra line: `Focus: the Coming soon rays turn about the logo's centre; the city map fills the width with no side gaps; the toast no longer covers the order chip; the decor and upgrade toasts use the table names. Any other change is a bug.`
  - No storycritic or audiocritic: R12 changes two names to their existing table text, and no sound changes.
- **r2, r3:** medium re-checks, `model: sonnet`. Codecritic keeps the session's model.

## Fix routing
| Owner | Cards |
|---|---|
| E | R8a, R9b, R9c, R2, R2b; R3 (store slices, monetisation maths) |
| U | R8b, R9a, R10, R4, R12 |
| S | R8c, R9d (scene and backdrop tables) |
| T | R8b (cutscene models), R9d (sheet names, backdrops/shop.tsx) |
| N | R3 (`components/store` → `components/monetization`) |
| A | R8c (`useStingKey`), R9a (`audio/bus.ts`) |
| tests | R11 |

## Defaults
- **Delete, don't deprecate.** An export nothing calls goes, together with the tests that only test it. If a test also exercises live code, re-point it at the live code rather than delete it.
- **A "dead" symbol that turns out to be used** (a dynamic lookup, a fixture, a script): keep it, and write it in WAVE-NOTES with where it is used.
- **Golden tests first.** A card that swaps a hash, seed, coercion or formatter writes a test pinning today's outputs before the swap, and keeps it.
- **Save keys stay byte-identical:** `SAVE_KEY`, `LAYER_KEYS` values, `x[...]` keys, persisted strings, fixture `testID`s.
- **Shims:** move first with a re-export at the old path. Only R2b deletes the `engine/game` barrel. R3's rename leaves no shim, because `tsc` proves every importer moved.
- **Comments:** strip review IDs and version tags from the comments on lines you edit, and keep the reason. No sweep of other lines.
- **A card that finds a bug** reports it under `Needs:` with the fix, unless the bug is listed in R12.
- **Lint:** a card leaves no new warning in its files. The warning count must not rise from wave to wave; write it in WAVE-NOTES.
- **`docs/API.md`:** the verify step regenerates it (`npx tsx scripts/api-digest.ts`). Cards don't hand-edit it.

## Close
README section 8. Report to Julien:
- the verdicts;
- the lint warning count before and after;
- the line counts of `engine/game.ts` (gone), `store/game-store.ts`, `game-ui.tsx` and `app/index.tsx`;
- what R12 changed on screen;
- the inset fixes still need a device check, because the web shots have zero insets.

Then mark R2, R2b, R3, R4 and R5f done in `docs/build/v5.19/later/README.md`, and set STATE to `version: 5.28`, `step: waves`, `round: r1`, `next: wait for Julien to set the next scope`.
