# Card R2b — callers off the `engine/game` barrel (v5.27, lane E)

**Run last of the refactor and alone** (wave 9). Every other card's files import the barrel, so nothing else may be in flight.

**Goal:** every importer of `engine/game` imports the real module (`engine/state`, `economy`, `purchases`, …), and the barrel is deleted. Only import lines change.

**Read first:** `docs/build/v5.27/VERSION.md` (Defaults); `docs/build/v5.19/later/card-R2b.md` (the original card; its steps hold); WAVE-NOTES (R2's module names).

## Files
- Own: every `import` line that names `engine/game`, in `src/**` and `scripts/**`; `src/engine/game.ts` itself.
- Not this card: the `game-ui.tsx` re-export R4 left (WAVE-NOTES). Leave it.

## Steps
- [x] **1. Replace imports.** Replace `import * as G from '…/engine/game'` and the named imports with imports from the real modules.
  - A file that needs four or more modules may keep one namespace import per module, one per line.
  - Change no other line. Where `G.x` is used, either import `x` by name or rename the namespace per module. Pick whichever changes fewer lines, and stay consistent within a file.
- [x] **2. Delete `engine/game.ts`.** `npx tsc --noEmit` proves nothing still names it.
- [x] **3. Regenerate the API digest:** `npx tsx scripts/api-digest.ts > docs/API.md` (check the script's usage first; it may write the file itself).
- [x] **4. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2` (no new `import/no-cycle`)
  - `npm test 2>&1 | tail -6`
  - `npx tsx scripts/pacing-sim.ts 2>&1 | tail -5`: same as the baseline.
  - `grep -rn "engine/game'" src scripts | head -3` is empty.

## Report
Standard format, plus the number of files touched.
