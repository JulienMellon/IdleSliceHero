# Card U9 — panel and dev-UI lows (v5.26, lane U)

**Goal:** close C219 C220 T140 A41 U27 C151.

**Read first:** `docs/build/v5.26/VERSION.md`; WAVE-NOTES (T4's `reno.*` keys and any `Needs:` for `reno-ui.tsx`); the "## Open notes" table of `docs/build/v5.25/review-r3-code.md`.

## Files
- Own: `src/components/moment-model.ts`, `src/components/reno-ui.tsx`, `src/components/reno-model.ts`, `src/components/coach/overlay.tsx`, `src/dev/*.tsx` (jumps-section, story-save-section), a new `src/dev/host.ts`, `src/components/slots.tsx` (append-only rule: change the one label).
- Tests to check: `src/dev/__tests__/story-save.test.ts` (nextBeatReason), `src/engine/__tests__/city-generic.test.ts` (nightOvenLines), `grep -rln "moment-model\|reno-model\|reno-ui\|coach/overlay" src --include=*.test.ts*`.
- Do not touch: `src/dev/*.ts` other than the new `host.ts` (N4), `src/store/**`.

## Steps
- [ ] **1. C219.** `moment-model.ts:38` clears fired keys when the reno or gift state goes null; the reno key is stamped per moment. Test.
- [ ] **2. C220.** The reno rate line: add grade, managed and boost to its key, or correct the comment (`reno-ui.tsx:240`, `reno-model.ts:92`). Pass `{shop}` to the banner if T4 asked (WAVE-NOTES).
- [ ] **3. T140.** Test the coach overlay's real reset: change `idKey`, then the first outside tap must not skip.
- [ ] **4. A41.** One `src/dev/host.ts`, used by `jumps-section.tsx:14` and `story-save-section.tsx:30`; set via `testSetGame`.
- [ ] **5. U27.** `story-save-section.tsx:72`: compute `nextBeatReason` on open and after actions, not from the per-set selector.
- [ ] **6. C151.** `slots.tsx:144` night-oven a11y label from `nightOvenLines.name`, not a hard-coded "Nonna's".
- [ ] **7. Checks.** `npx tsc --noEmit 2>&1 | tail -3`, `npm test 2>&1 | tail -6`.
