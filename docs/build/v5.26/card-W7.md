# Card W7 — copy for the v5.26 story and gate fixes (v5.26, lane T, writer)

**Goal:** every new line T4 needs, in one file: `docs/story/COPY-v5.26.md`. **Lands in code by:** card T4 (`src/content/copy/**`, `src/content/cities/home/scenes/waterfront.ts`, `src/components/rewards-model.ts`).

**Read first:** `docs/build/v5.26/VERSION.md`; `docs/story/COPY-v5.25.md` (the `reno.*` keys and the suburbs-2b trigger); the "## Open notes" tables of `docs/build/v5.25/review-r1-story.md` and `docs/build/v5.25/review-r3-code.md` (C221 only); `src/components/rewards-model.ts` around `rivalGateShut` (~470, the English fallbacks); `src/content/cities/home/scenes/waterfront.ts` (waterfront-1d); `src/content/cities/home/scenes/suburbs.ts:123`.

## Files
- Own: `docs/story/COPY-v5.26.md` (new). Nothing else.

## Steps
- [x] **1. C221.** Keys `task.gate.line` and `task.gate.short`, in the voice of the English fallbacks they replace; give each its `{placeholders}` and a max length that fits the task row and chip at 393 pt.
- [x] **2. S110.** A with-manager line for waterfront-1d p3 (the feud payoff always plays; when the manager is hired early, p3 swaps to this line). Same speaker, same beat length.
- [x] **3. S111.** `reno.banner.*` with "in {shop}"; `reno.confirm.gains.2` names the metal (Bronze/Silver/Gold, the `reno.metal.1-3` keys).
- [x] **4. S112.** `reno.confirm.resets.1`: "Station levels go back to 1." (or the real reset value); it does not repeat the header.
- [x] **5. S113.** suburbs-2b trigger: the doc says +180 s, code says 135 s. Write the doc line to match the code (135 s) unless the story needs 180; say which.
- [x] **6.** A table at the end: `key | text | where T4 puts it`.
