# v5.26: cleanup — close the carried tickets

**Scope (Julien, 2026-11-29, S15):** no new features. Close the open tickets carried out of v5.25 and earlier: the r3 critic and code tables, the r1 story table, the r2 audio table, STATE's carried items, and the v5.17/v5.18 critic minors D481 D505 D512 D514.

## Decisions (Julien, 2026-11-29)
- **Splash title card:** give it **50% more time**. Today it is up 1.2 to 2 s; v5.26 makes it 1.8 to 3 s (each bound × 1.5). Tap still skips. It does not hold to the theme's arrival (~7.3 s).

**Needs Julien (carried, not cards):** paste the Starter Pack description (WAVE-NOTES "W1 N3 App Store Connect") into App Store Connect; create `diamonds_2600` ($19.99, consumable) in App Store Connect and RevenueCat.

**Out of scope (listed for Julien, no card):**
- On hold: every city beyond Boston; `docs/build/v5.19/later/` (W4b W4s E4 E4f CITY A3); the deferred refactor R2 R2b R3 R4 R5f R6s; the Boston heads writer pass and Boston GMs (Boston is on hold).
- Julien-only or device-only: the music round (A2, AU25 AU82, waits on Julien's R1 listen); AU39 AU40 (DEVICE-CHECKLIST K, L, M); AU41 and the `SliceAudioSession` native module; DEVICE-CHECKLIST; App Store Connect.
- Already closed: T147 and T148 (fixed in v5.25 r2, review-r2-code.md "FIXED SINCE LAST REVIEW").

## Cards
| ID | Lane | What | Card |
|---|---|---|---|
| E11 | E | Engine and store lows (C217 U42 C203 C179 M75 A45 U33 C154), store `loadGen` for C207, story.ts:81 comment, S97 review fixtures | `card-E11.md` |
| W7 | T | Copy: task.gate line/short, waterfront-1d with-manager line, reno banner/confirm fixes (C221 S110 S111 S112 S113) | `card-W7.md` |
| S8 | S | Scene lows and minors: C207 C218 T151 M70 D481 D512 D514 | `card-S8.md` |
| T4 | T | Lands W7's copy: C221 S110 S111 S112 S113 | `card-T4.md` |
| U8 | U | Screens: D573 C199 C201 D586 D596 S89 D505, splash +50%, multipliers without a stray decimal | `card-U8.md` |
| N4 | N | Native, money and test build lows: C187 T136 C159 C160 M71 T115 T117 | `card-N4.md` |
| U9 | U | Panel and dev-UI lows: C219 C220 T140 A41 U27 C151 | `card-U9.md` |
| A7 | A | AU94 splash fade, U38 listenToShop, splash fade fits the longer title card | `card-A7.md` |

**Copy lands in code:** W7 → T4. T4 owns `src/components/rewards-model.ts` for C221 only.

**extra (every card):** `Carried notes: your ticket IDs are listed in your card; their rows are in the "## Open notes" table of docs/build/v5.25/review-r3-critic.md, docs/build/v5.25/review-r3-code.md, docs/build/v5.25/review-r1-story.md and docs/build/v5.25/review-r2-audio.md (read only each table: sed -n '/^## Open notes/,$p' <file>). The v5.17/v5.18 rows D481 D505 D512 D514 are quoted in the cards. Fix the minors before the lows; say which you left.`

## Waves
1. **E11 ‖ W7.** Disjoint (`src/engine`, `src/store`, `src/content` except scenes and copy, `scripts/review` vs `docs/story/COPY-v5.26.md`).
2. **S8 ‖ T4.** S8 reads E11's `loadGen` (WAVE-NOTES). T4 lands W7. Disjoint (`src/components/scene/**`, `storefront.tsx`, `layers/shifts/night-tint.tsx`, `layers/rival` vs `src/content/scenes/**`, copy, `rewards-model.ts`).
3. **U8 ‖ N4.** Disjoint (top-level `src/components/*`, `report/`, `franchise/`, `title-card.tsx`, fixtures 47/74/175/186/211/227 vs `src/services/**`, `src/dev/*.ts`, `scripts/check-no-test-mode.sh`; N4 touches `game-store.ts` only for the C160 import, after E11).
4. **U9 ‖ A7.** Disjoint (`src/dev/*.tsx`, `coach/`, `reno-*`, `moment-model.ts`, `slots.tsx` vs `src/audio/**`). A7 reads U8's new title-card timing (WAVE-NOTES).
5. **Verify** (`V=5.26`, `L=v5.26`, `P=v5.25-r3`). Commit, review.

After each wave: `npx tsc --noEmit 2>&1 | tail -3` and `npm test 2>&1 | tail -6`, append WAVE-NOTES (E11's `loadGen` and `isEconomyReset` names, U8's title-card times, T4's keys, removed exports), update STATE, commit.

## Reviews
- **r1:**
  - `critic` at **full**. Extra line: `Focus: close D596 D586 D573 D481 D505 D512 D514 if they hold; the title card stays 1.8 to 3 s; no multiplier shows a trailing .0 or a decimal point.`
  - `codecritic` at **medium**, paths `src scripts`, on the session's model (`src/store`, `src/services`).
  - `storycritic` at **low**, `model: sonnet`, on `docs/story/COPY-v5.26.md` and the T4 diff.
  - `audiocritic` at **low**, `model: sonnet`, on `docs/AUDIO.md` and the A7 diff.
- **r2, r3:** medium re-checks, `model: sonnet` (codecritic keeps the session's model if its paths include `src/store` or `src/services`).

## Fix routing
| Owner | Cards |
|---|---|
| E | E11 |
| T | T4 (W7 for a copy row with no line yet) |
| S | S8 |
| U | U8 (screens, report, goal, banner, title card, multipliers), U9 (panels, dev UI, coach, slots) |
| N | N4 |
| A | A7 |

## Defaults
- **Multipliers on screen:** a whole multiplier shows with no decimal (`×2`, not `×2.0`). A fractional one shows as a percent bonus (`+50%` for ×1.5). One shared formatter; event banners and franchise follow it.
- **Splash:** `title-card.tsx:47` goes from 1200 / 2000 ms to 1800 / 3000 ms (seen today / first launch of the day); tap skips as now.
- **D573 walk-outs:** a guest who walks out counts as missed in the report strip.
- **D586 half set:** a `n/4` chip on the hood tab while a set is part-done.
- **S89:** the goal bar follows the task list's first row.
- **D505:** queue the Dale banner until the recipe card closes.
- **C187:** no IAP build has shipped (pre-launch); write that in WAVE-NOTES and close the row.
- **C203 / C179:** delete the dead code and its tests (no analytics wiring).
- **U33:** skip unless a profile shows it; say so.
- **M71:** split the dev snapshots per city only if it stays one import per city; otherwise leave and say why.
- **D481:** MegaSlice store on the far kerb at about 60% scale, shutters visible.
- **AU94:** track the splash fade handle so a scene cue, Music off or backgrounding cuts it.
- A ticket that turns out already fixed: tick it with the commit or test that shows it.

## Close
README section 8. Report: verdicts, bugs and majors only, tickets closed vs carried with why. Remind Julien to paste the Starter Pack description into App Store Connect and to create `diamonds_2600`. Set STATE to `version: 5.27`, `step: waves`, `round: r1`, `next: wait for Julien to set the next scope`.
