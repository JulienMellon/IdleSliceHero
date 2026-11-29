# Card T4 — lands W7's copy and the story fixes (v5.26, lane T)

**Goal:** put `docs/story/COPY-v5.26.md` into code and close C221 S110 S111 S112 S113.

**Read first:** `docs/build/v5.26/VERSION.md`; `docs/story/COPY-v5.26.md`; WAVE-NOTES.

## Files
- Own: `src/content/copy/**`, `src/content/cities/home/scenes/waterfront.ts`, `src/content/cities/home/scenes/suburbs.ts` (S113 only if W7 chose 180 s), `src/components/rewards-model.ts` (C221 `rivalGateShut` only), `docs/story/COPY-v5.25.md` (S113 doc line).
- Tests to check: `grep -rln "rivalGateShut\|task.gate\|waterfront-1d\|reno.banner\|reno.confirm\|suburbs-2b" src scripts/fixtures`.
- Do not touch: `src/components/reno-*` beyond reading the key names (U9 owns them).

## Steps
- [x] **1. C221.** Add `task.gate.line` and `task.gate.short`; `rivalGateShut` reads them; drop the English fallbacks.
- [x] **2. S110.** waterfront-1d always plays; with the manager hired, p3 is W7's with-manager line. Test both paths.
- [x] **3. S111 S112.** `reno.banner.*` take `{shop}`; `reno.confirm.gains.2` uses the metal name; `reno.confirm.resets.1` per W7. If a caller in `reno-ui.tsx` must pass `{shop}`, write it in your report as `Needs:` for U9 and keep an English-safe fallback.
- [x] **4. S113.** Doc and code agree on the suburbs-2b delay.
- [x] **5. Checks.** `npx tsc --noEmit 2>&1 | tail -3`, `npm test 2>&1 | tail -6`.
