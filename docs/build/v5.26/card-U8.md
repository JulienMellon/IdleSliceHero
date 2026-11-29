# Card U8 — screens: report strip, tabs, goal bar, banner, title card, multipliers (v5.26, lane U)

**Goal:** close D573 C199 C201 D586 D596 S89 D505, lengthen the title card by 50% (Julien), and make multipliers read without a stray decimal.

**Read first:** `docs/build/v5.26/VERSION.md` (Decisions, Defaults); WAVE-NOTES; the "## Open notes" tables of `docs/build/v5.25/review-r3-critic.md`, `docs/build/v5.25/review-r3-code.md` and `docs/build/v5.25/review-r1-story.md` (S89 only).

Quoted v5.17 row: D505 minor U, shot 81 / banner vs recipe card: Dale banner covers the recipe card title; queue the banner after the card or move it below the goal strip.

## Files
- Own: `src/components/report/**` (report-model.ts), `src/components/goal-model.ts`, the hood tab strip, the banner queue, `src/components/title-card.tsx`, `src/components/drawer-model.ts` (:271 multiplier only), `src/components/franchise/franchise-model.ts` (`times`), `src/components/endgame/event-model.ts` (`mult`), `src/components/layers/shifts/shift-model.ts` (`payTag`, `x`), `src/components/layers/menu/menu-model.ts` (`x2`, `Pays ×`), `src/components/endgame/event-banner.tsx` (comment), a new shared multiplier formatter beside the whole-number formatter; fixtures `47_hooks.py` (D596), `227_u6.py`, `00_boot.py` (only if a wait depends on the title-card time).
- Tests to check: `src/components/report/__tests__/report-model.test.ts`, `src/components/__tests__/goal-model.test.ts`, `src/engine/__tests__/chapters.test.ts`, `src/engine/__tests__/tutorial-report.test.ts` (nextTask), `src/components/__tests__/drawer-model.test.ts`, `src/components/__tests__/sidewalk-model.test.ts`, `src/components/franchise/__tests__/franchise-model.test.ts`, `src/engine/__tests__/bonus.test.ts`, `src/components/endgame/__tests__/event-model.test.ts`, `src/components/layers/shifts/__tests__/shift-model.test.ts`, `grep -rln "x2(\|Pays ×" src --include=*.test.ts`.
- Fixtures that show it: `47_hooks` (50), `227_u6` (227b), `186_s3` (187), `211_s6` (214), `175_u2` (175), `74_s2a` (81), `00_boot`.
- Do not touch: `src/store/**`, `src/components/scene/**`, `rewards-model.ts` (T4), `reno-*`, `moment-model.ts`, `slots.tsx` (U9).

## Steps
- [x] **1. D573 C199 C201.** Walk-outs count as missed in the report strip ("Missed 0/min" can't show during a walk-out). Wire `resetMissedZeroSeen` into newGame/load or delete the "should call it too" sentence (closes C196). `stripModel` takes idle from its caller; the model stops importing `sidewalk-model`. Tests for each.
- [x] **2. D586.** A `n/4` chip on the hood tab while a set is part-done.
- [x] **3. D596.** Shot 50 in `47_hooks.py` shows the order-success frame, not the interlude (`expect()` on it first).
- [ ] **4. S89.** The goal bar follows the task list's first row (Defaults). Test.
- [ ] **5. D505.** Queue the Dale banner until the recipe card closes. Test the queue.
- [x] **6. Splash.** `title-card.tsx:47`: 1200 / 2000 ms → 1800 / 3000 ms. Tap still skips. Write the new times in your report (A7 needs them).
- [ ] **7. Multipliers.** One shared formatter: whole values show as `×2` (no `.0`), fractional values as `+50%` (Defaults). `franchise-model.ts` `times`, `drawer-model.ts:271` (×1.5 prep & counter), `event-model.ts` `mult`, `shift-model.ts`, `menu-model.ts` use it. Tests for 1, 1.5, 2, 2.25, 10.
- [ ] **8. Checks.** `npx tsc --noEmit 2>&1 | tail -3`, `npm test 2>&1 | tail -6`.

## Fixtures
`47_hooks`, `227_u6`, `186_s3` (one `--only` run each).
