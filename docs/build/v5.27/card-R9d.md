# Card R9d — one sheet shell, hood-id chains as tables, the scene's helper copies (v5.27, lanes U, S and T)

**Goal:**
- The report and layer sheets render through one shell.
- The scrim colour lives in the theme.
- The two pairs of components that share a name get distinct names.
- The shop's per-hood `if` chains become tables.
- The scene's hand-copied hash and span helpers use R9b's.

Pixel-identical.

**Read first:** `docs/build/v5.27/VERSION.md` (Defaults); `docs/PLAN-cleanup.md` "Phase 3" items 3, 5, 8, 9 and 10; WAVE-NOTES (R9b's helper paths).

## Files
- Own:
  - `src/components/layers/menu/layer-ui.tsx` (the shell moves out of it)
  - new `src/components/sheet-shell.tsx`
  - `src/components/report/report-sheet.tsx`
  - `src/components/layers/layer-sheet.tsx`, `src/components/layers/layer-chip.tsx` (names only)
  - `src/theme/**` (the scrim colour)
  - the scrim literal in `game-ui.tsx`, `rewards-ui.tsx` and `moment-ui.tsx` (one line each)
  - `src/components/scene/room.tsx`, `src/components/cutscene/backdrops/shop.tsx`
  - `src/components/scene/ladder.ts` (`STEP_BY_ID`), `src/components/scene/piles.ts` (:167)
  - `src/components/scene/looks.ts`, `src/components/scene/head-face.tsx`, `storefront.tsx` (the hash at about :198 only)
  - `src/components/scene/cameo.ts` (`visitTag`)
- Tests to check: `grep -rln "LayerSheet\|LayerChip\|report-sheet\|visitTag\|hash32" src --include=*.test.ts`; the scene and backdrop tests.
- Do not touch: the sheet-state and bus files (R9a runs beside you); `src/lib/**` except to import.

## Steps
- [ ] **1. Sheet shell.**
  - Move `LayerSheet` (scrim, card, title, scrolling body, 44 pt Close) from `layers/menu/layer-ui.tsx` to `components/sheet-shell.tsx` as `SheetShell`.
  - `report/report-sheet.tsx` and `layers/layer-sheet.tsx` render through it.
  - Their `overlay`, `card` and `close` styles are identical today. If any value differs, keep it as a prop, don't change it.
- [ ] **2. Scrim.** `rgba(30,14,8,0.6)` becomes a theme token. `moment-ui.tsx` already exports `scrimStyle`, so reuse it or move it into the theme.
- [ ] **3. Names.**
  - The two components both called `LayerSheet` and the two both called `LayerChip` get names that say what they are.
  - Exported names other files import change only together with every importer.
- [ ] **4. Hood-id chains as tables.**
  - `scene/room.tsx` (16 `id === '<hood>' &&` branches) and `cutscene/backdrops/shop.tsx` (two parallel `if/else` chains) each become a `Record<NeighborhoodId, Component>` with a fallback that draws what an unknown id draws today (nothing).
  - Home pixels stay identical. Boston keeps the fallback.
- [ ] **5. The scene's helper copies.**
  - `scene/looks.ts` `hash32` uses `engine/hash.ts` `mix32`.
  - The 31-multiply string hashes in `head-face.tsx:14` and `storefront.tsx:198` become one shared function. Put it in `engine/hash.ts` if R9b left room, otherwise in `scene/`.
  - `cameo.ts` `visitTag` uses `engine/format.ts` `compactSpan` with its round-up flag.
  - Bit-identical: add golden tests first, as R9b did.
- [ ] **6. Lazy `!`.**
  - `ladder.ts:281,416`: replace `STEPS.find(...)!` with a `STEP_BY_ID` record.
  - `piles.ts:167`: bind a local instead of `plain[kind]!`.
- [ ] **7. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2`
  - `npm test 2>&1 | tail -6`

## Fixtures
- Run `--only 130_p1` (it opens the report sheet) and compare the sheet with `screenshots/v5.27-base` at half size: it must look exactly as before.
- No fixture opens a layer sheet (`layer-sheet-<kind>`). Say so in your report; don't add one.
- Keep every `testID` (`report-sheet`, `layer-sheet-<kind>`, `close-layer-sheet`, …) byte-identical.
- Wave 4's shot check is the full gate.
