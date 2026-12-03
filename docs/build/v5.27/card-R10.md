# Card R10 — layout constants instead of re-typed numbers (v5.27, lane U)

**Goal:** wherever a layout number copies the size of another element, or re-types a constant that already exists, use the constant. **No pixel changes.** Values that are wrong today, like an inset guess or a wrong offset, are R12's: leave them and don't "fix" them here.

**Read first:** `docs/build/v5.27/VERSION.md` (Defaults); `docs/PLAN-cleanup.md` "Phase 4"; WAVE-NOTES (R9d's `SheetShell`).

## Files
- Own:
  - `src/app/{city,scrapbook,settings,shop}.tsx` (header blocks only)
  - `src/components/game-ui.tsx`, `rewards-ui.tsx`, `sidewalk-row.tsx`, `slots.tsx`
  - `src/components/tap-targets.ts` (new constants)
  - `src/components/report/report-model.ts`, `report/report-sheet.tsx`
  - `src/components/layers/layer-sheet.tsx`, `layers/menu/layer-ui.tsx`, `layers/layer-stack.tsx`
  - `src/components/endgame/{event-chip,news-toast,challenge-chip}.tsx`
  - `src/components/order-chip.tsx`
  - `src/components/moment-ui.tsx`, `reno-ui.tsx`, `store/claim-sheet.tsx` (the `maxWidth` lines only)
  - `src/components/franchise/past-scrapbook.tsx`
  - new `src/components/screen-header.tsx`
- Tests to check: `src/components/__tests__/tap-targets.test.ts`, `src/components/endgame/__tests__/fit-model.test.ts`, `grep -rln "HUD_PAD\|BUTTON_H\|STACK\b\|SCRAPBOOK_HEAD" src --include=*.test.ts`.
- Do not touch:
  - `src/components/scene/**` and `cutscene/backdrops/**`: draw-space art, whose numbers are drawing, not layout
  - `src/store/**`

## Steps
- [ ] **1. Constants that already exist:**
  - `game-ui.tsx` (about :1099) `hud.paddingHorizontal: 12` → `HUD_PAD` from `tap-targets.ts`. `hudRow()` and `cashWidth()` prove the tap rule assuming the two are equal.
  - `report-model.ts` (about :145, :149) `+ 6` → `STACK.gap` from `endgame/stack-model.ts`.
  - `sidewalk-row.tsx` (about :290) `allIdle` height 44 → `BUTTON_H`.
  - Literal 44 tap sizes → `TAP.min` or `BUTTON_H`, whichever the element is:
    - `game-ui.tsx` (about :1320, :1337)
    - `rewards-ui.tsx` (about :918, :932, :956, :1010, :1024, :1036, :1173)
    - `slots.tsx` (:221)
    - `endgame/event-chip.tsx` (:28)
    - `report/report-sheet.tsx` (:215)
    - `layers/layer-sheet.tsx` (:96, :99)
    - `app/scrapbook.tsx` (:137)

  Re-check each line number; R9d may have moved the sheet styles into `SheetShell`, so follow them there.
- [ ] **2. Numbers that copy another element's size:**
  - `rewards-ui.tsx` (about :329, :1076–1083): `−22`, `52`, `4` and `44` are the chest's half-width, the track height, `(52 − 44) / 2` and `TAP.min`. Make one `CHEST` constant they derive from.
  - `sidewalk-row.tsx` (about :201) `− 24` is `BuyButton`'s padding and border on both sides. Make it a `BUY_CHROME` constant next to `SIDEWALK_ROW.buttonChrome` in `tap-targets.ts`, and use it where `BuyButton`'s styles set them.
  - The coin start points `x + 30` (`order-chip.tsx:49`, `endgame/challenge-chip.tsx:62`, `layers/layer-stack.tsx:166`) and `x + 28` (`endgame/news-toast.tsx:61`) are each "half the portrait". Derive them from the portrait size each chip draws. If 28 and 30 come from two different portrait sizes, keep both, derived.
- [ ] **3. One screen header.**
  - `ScreenHeader` (padding 14, a 70 pt Back button = `SCRAPBOOK_HEAD.back`, a title, an optional right slot, or the 70 pt spacer `settings.tsx` uses) replaces the copied header blocks in `app/city.tsx`, `app/scrapbook.tsx`, `app/settings.tsx`, `app/shop.tsx` and `franchise/past-scrapbook.tsx`.
  - `scrapbook.tsx`'s `width − 28` uses the header's padding constant.
  - Keep each screen's `testID`s and accessibility labels exactly.
- [ ] **4. Sheet widths.** `SHEET_MAX_W = 360` for the sheets that use 360 (`game-ui`, `rewards-ui`, `moment-ui`, `report-sheet`, `layer-sheet`, `layer-ui`, or `SheetShell` after R9d). The reno sheet (380) and the claim sheet (420) get named constants with their own values.
- [ ] **5. Leave for R12, and don't change:**
  - `title-card.tsx`
  - the offline popup's `paddingTop: 64`
  - the sheets' `maxHeight` percentages
  - `shop.tsx`'s `TOAST_FROM_BOTTOM`
  - `index.tsx`'s `<Toast top={10}>`
  - `city.tsx`'s `width * 0.84`
  - `order-chip.tsx`'s `minHeight`
  - `franchise/flow.tsx`'s `maxHeight: 360`
- [ ] **6. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2`
  - `npm test 2>&1 | tail -6`

## Fixtures
- Run `--only 05_midgame,29_rewards,06_scrapbook_offline` (check the names with `ls scripts/fixtures`) and compare them with `screenshots/v5.27-base` at half size.
- Wave 5's full shot check is the gate: 0 changed.
