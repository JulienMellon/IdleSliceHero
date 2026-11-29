# Card S8 — scene lows and carried minors (v5.26, lane S)

**Goal:** close C207 C218 T151 M70 and the critic minors D481 D512 D514.

**Read first:** `docs/build/v5.26/VERSION.md` (Defaults); WAVE-NOTES (E11's `loadGen` name); the "## Open notes" table of `docs/build/v5.25/review-r3-code.md`.

The v5.17/v5.18 rows, quoted:
- D481 minor S, shots 13, 76, 05 / layers/rival: MegaSlice store sits on the asphalt, 45 pt; put it on the far kerb at about 60%, shutters visible.
- D512 minor S, shot 145 / scene bubbles: Jam bubble clipped at x 393; clamp bubbles inside the viewport.
- D514 minor S, shot 146 / cold line: guest hidden behind the report strip, no cold visual; queue inside the door, frost tint while cold.

## Files
- Own: `src/components/scene/**`, `src/components/storefront.tsx`, `src/components/layers/shifts/night-tint.tsx`, `src/components/layers/rival/**` (D481), the bubble and cold-line code under `scene/`.
- Tests to check: `src/components/scene/__tests__/set-flourish.test.ts` (gameReplaced), `src/components/scene/__tests__/renovation-art.test.ts` (surfaceNodes), `src/components/layers/shifts/__tests__/shift-model.test.ts` (nightFeather), `grep -rln "rivalBox\|RivalScene\|bubble\|coldLine" src/components --include=*.test.ts*`.
- Fixtures that show it: `09_lategame` (13), `74_s2a` (76), `05_midgame` (05), `140_v2` (145, 146).
- Do not touch: `src/store/**` (E11 adds `loadGen`; you only read it), copy.

## Steps
- [x] **1. C207.** `storefront.tsx:688` `gameReplaced` compares E11's store `loadGen`, so forward loads are not missed. Extend the set-flourish test.
- [x] **2. C218.** `renovation-art.ts` `surfaceNodes`: recount (pools are G+2 ellipses plus defs) or count the rendered nodes of the memo components.
- [x] **3. T151.** Test that the storefront van gap and `RivalScene` placement agree on a scrolled wide shop.
- [x] **4. M70.** `night-tint.tsx:48`: `useMemo` `nightFeather` on L, R and frame width.
- [x] **5. D481.** MegaSlice store on the far kerb at about 60% scale, shutters visible (Defaults). Run the `cover` check (Q8, `src/components/scene/protected.ts`).
- [x] **6. D512.** Clamp every scene bubble inside the 393 pt viewport. Test the clamp at both edges.
- [x] **7. D514.** Cold-line guests queue inside the door, clear of the report strip, with a frost tint while cold (≥ 10 pt state cue, README s11). `cover` check.
- [x] **8. Checks.** `npx tsc --noEmit 2>&1 | tail -3`, `npm test 2>&1 | tail -6`.

## Fixtures
`140_v2`, `09_lategame` (one `--only` run each).
