# Card R4 — the game screen and HUD (v5.27, lane U)

**Goal:**
- The HUD subtitle is a pure, tested model.
- `game-ui.tsx` is split by component.
- The game screen re-renders less.

Same words, same order, same pixels.

**Read first:**
- `docs/build/v5.27/VERSION.md` (Defaults)
- `docs/build/v5.19/later/card-R4.md`: the original card. Its steps 3, 5, 6 and 7 still apply.
- WAVE-NOTES: R3's slice names and the `components/monetization` rename.

**Status at `ba2ff35` (re-check):**
- The goal bar is already a model: `components/goal-model.ts` `chapterGoal` / `masteryGoal` (v5.21). The original card's steps 1–2 are done; don't redo them.
- The typed drawer buy is already done: `drawer-model.ts` `DrawerBuy`, `buyKeyOf`, `parseBuyKey`. Step 4 is done.
- Still open:
  - the subtitle chain at `index.tsx` (about :379–395)
  - the `game-ui.tsx` split (about 1,360 lines)
  - `GameScreen` subscribing to the whole `game` (`useGame((s) => s.game)`, about :130)
  - U19 (`layer-stack.tsx` selects more than it needs)

## Files
- Own:
  - `src/app/index.tsx`
  - new `src/components/hud-model.ts` and its test
  - `src/components/game-ui.tsx`, split into new `buy-button.tsx`, `hud.tsx`, `offline-popup.tsx`, `night-oven-sheet.tsx` and `toast.tsx`, with `game-ui.tsx` kept as a re-export
  - `src/components/layers/layer-stack.tsx` (U19 only)
- Tests to check: `grep -rln "game-ui\|hudRateText\|GameScreen" src --include=*.test.ts`; `src/components/__tests__/goal-model.test.ts`.
- Do not touch: `src/store/**` (R3 is done; read its selectors), `goal-model.ts` beyond imports.

## Steps
- [ ] **1. Golden first.** Pin today's subtitle for about 10 seeded saves (fixture saves in `scripts/fixtures`, or the review sims): home early, mid and late game, Boston, a boost running, a coach step up.
- [ ] **2. `hudSubtitle(game, shop, eps, mult, …)`** in `hud-model.ts` replaces the `index.tsx` chain. The golden test passes unchanged.
- [ ] **3. Split `game-ui.tsx`.**
  - Move the code verbatim into the five files.
  - `game-ui.tsx` re-exports them, so no importer changes in this card. R2b doesn't cover this re-export, so leave it, and write it in WAVE-NOTES.
- [ ] **4. Subscription.**
  - `GameScreen` selects what it renders: the active id, a cash bucket, the keys it memoises on, and the fields the goal and HUD read. It does not select the whole `game`.
  - Measure renders per 10 s of idle play with `usePerfMarks('GameScreen')` before and after.
  - If a narrower selector would change what is drawn, keep the field and say so.
- [ ] **5. U19.** `layer-stack.tsx` selects `rivalOpen` plus the challenge fields only.
- [ ] **6. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2`
  - `npm test 2>&1 | tail -6`

## Fixtures
Run `--only 05_midgame,09_lategame,34_sidewalk,47_hooks,56_u1` (check the names with `ls scripts/fixtures`) and compare them with `screenshots/v5.27-base`: **0 changed**.

## Report
Standard format, plus renders per 10 s before and after, and the `index.tsx` and `game-ui.tsx` line counts.
