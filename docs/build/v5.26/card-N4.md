# Card N4 — native, money and test-build lows (v5.26, lane N)

**Goal:** close C187 T136 C159 C160 M71 T115 T117.

**Read first:** `docs/build/v5.26/VERSION.md` (Defaults); WAVE-NOTES; the "## Open notes" table of `docs/build/v5.25/review-r3-code.md`.

## Files
- Own: `src/services/**`, `src/dev/*.ts` (not `*.tsx`, U9), `src/components/store/**`, `scripts/check-no-test-mode.sh`, `src/store/game-store.ts` (:55 import of `TEST_SAVE_KEY` only).
- Tests to check: `src/services/__tests__/grants.test.ts` (redeem), `src/components/store/__tests__/store-model.test.ts`, `src/services/__tests__/stubs.test.ts` (pack_card_seen), `src/dev/__tests__/money.test.ts` (setTestBuyAnswer), `src/dev/__tests__/jumps.test.ts`, `src/dev/__tests__/story-save.test.ts` (TEST_SAVE_KEY, rebase).
- Do not touch: `src/dev/*.tsx` (U9), other store code (E11).

## Steps
- [x] **1. C187.** No IAP build has shipped (Defaults): add one line to WAVE-NOTES and a comment at `grants.ts:85`.
- [x] **2. T136.** A store-tab switch re-sends `pack_card_seen` the way Shop close and reopen does; test.
- [x] **3. C159.** `dev/cheat-prefs.ts:8` imports `setTestBuyAnswer` from `@/services`, with a native no-op.
- [x] **4. C160.** One `TEST_SAVE_KEY` in `dev/test-mode.ts`; `dev/jumps.ts` and the store import it.
- [x] **5. M71.** Split the dev snapshots per city if it stays one import per city (Defaults); otherwise say why. Left: two cities, generator is scripts/test-snapshots.ts (out of scope).
- [x] **6. T115.** `check-no-test-mode.sh` also greps normal bundles for `test-cheats-v1` and a snapshot string. Run it.
- [x] **7. T117.** `dev/jumps.ts:53` rebase shifts every wall stamp in every snapshot row; test.
- [ ] **8. Checks.** `npx tsc --noEmit 2>&1 | tail -3`, `npm test 2>&1 | tail -6`, `bash scripts/check-no-test-mode.sh 2>&1 | tail -3`.
