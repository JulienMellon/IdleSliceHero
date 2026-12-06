# Card R12 — the visible fixes (v5.27, lanes U and E)

**Goal:** fix the layout and copy bugs the cleanup audit found. This is the one card in v5.27 that is *meant* to change pixels, and only on the screens below. Each fix is a bug fix, not a redesign.

**Read first:** `docs/build/v5.27/VERSION.md` (Decisions, Defaults); `docs/PLAN-cleanup.md` "Phase 7"; WAVE-NOTES (R4's split of `game-ui.tsx`, R3's slices, R10's constants).

## Files
- Own:
  - `src/components/title-card.tsx`
  - `src/app/city.tsx`
  - `src/app/shop.tsx` (toast placement)
  - `src/app/index.tsx` (the toast's `top`)
  - the toast component (`toast.tsx` after R4), to add a `bottom` option
  - the offline popup (`offline-popup.tsx` after R4)
  - `SheetShell` and the other centred sheets' `maxHeight` (`reno-ui.tsx`, `moment-ui.tsx`, `game-ui`/`rewards-ui` sheets)
  - `src/components/franchise/flow.tsx` (the list's `maxHeight`)
  - `src/components/order-chip.tsx`
  - the store slice that holds `buyDecor` and `UPGRADE_NAMES` (after R3)
  - `src/components/drawer-model.ts` (the hard-coded titles)
  - fixtures named below
- Tests to check: `src/components/__tests__/drawer-model.test.ts`; the store tests that assert a toast's text (`grep -rln "Walls\|'Prep'" src --include=*.test.ts`); `src/components/endgame/__tests__/stack-model.test.ts`.

## Steps
- [x] **1. Rays about the logo's centre.**
  - `title-card.tsx`: `rays` uses `left` and `top` of `-195`, worked out for the 250 pt `logoBox`. `SoonCard` reuses it inside the 130 pt `soonLogo`, so there the rays turn about 60 pt off centre.
  - Compute the offset from each box: `(RAYS − box) / 2`. The title card stays pixel-identical; the Coming soon card moves.
- [x] **2. City map aspect.**
  - `city.tsx` sizes the map with `width * 0.84` (`MAP_VIEWBOX.h / w`), but `CityMap` draws a viewBox of `h + MAP_PAD_BOTTOM` (0.92), so "meet" scaling leaves side gaps.
  - Use `(MAP_VIEWBOX.h + MAP_PAD_BOTTOM) / MAP_VIEWBOX.w`. Export `MAP_PAD_BOTTOM` from where `city-map.tsx` defines it, or move it beside `MAP_VIEWBOX`.
  - Name the repeated `14` at about :54.
- [x] **3. Safe-area insets instead of iPhone guesses:**
  - `title-card.tsx` `bottom: 34` / `bottom: 78`: use `insets.bottom` plus a named gap. Keep today's position on a 34 pt inset.
  - Offline popup `paddingTop: 64`: use `insets.top` plus a named gap, the same on a 47–59 pt inset.
  - The centred sheets' `maxHeight: '88%'` / `'92%'`: use the window height minus both insets and a margin, so a tall sheet can't slide under the Dynamic Island.
  - `shop.tsx` `TOAST_FROM_BOTTOM = 96` with `top = height − insets.bottom − 96`: anchor the toast from the bottom (`bottom: insets.bottom + gap`). This needs a `bottom` option on the toast.
  - `franchise/flow.tsx` `maxHeight: 360`: a fraction of the window height minus the insets, the same on a 852 pt screen.

  Web shots have zero insets, so state for each of these what it does on a 0 inset vs a 59/34 pt inset.
- [x] **4. The toast under the order chip.** `index.tsx` `<Toast top={10}>` lands on the order chip (`ORDER_VIEW.top` 6, 68 pt tall). Use `stackTop(orderUp)` from `endgame/stack-model.ts`, or the lane the banners use.
- [x] **5. Order chip height.** `order-chip.tsx` uses `minHeight: ORDER_VIEW.height`, but `stackTop`, `idleStripTop`, `bonusLaneTop` and `layerTop` assume exactly 68 pt. Fix the height as the banners do (`height: ORDER_VIEW.height`), making sure Larger Text still fits with the existing font clamp. If it doesn't fit, feed the measured height into the helpers instead, and say which you did.
- [x] **6. Names from the tables.**
  - `buyDecor`'s toast builds the name by capitalising the kind ("Walls"). Use `DECOR[kind].name` ("Wall Decor").
  - `UPGRADE_NAMES` in the store and the drawer's hard-coded titles become reads of `STATIONS[].name` / `HEAD_TITLE` in `content/tuning.ts`. "Prep" becomes the table's "Prep Cooks". List every string that changes in your report.
  - Tests that asserted the old text change with it.
- [x] **7. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2`
  - `npm test 2>&1 | tail -6`

## Fixtures
- `56_u1` and `106_t2` (the Coming soon card)
- `05_midgame` (the city map)
- `06_scrapbook_offline` (the offline popup)
- one shot with a toast while an order chip is up: add `scripts/fixtures/250_r12.py` if no fixture has it, following `scripts/fixtures/README.md`

Run them `--only` and look at each at half size. Your report names every shot that should change, for the verify step's gate.
