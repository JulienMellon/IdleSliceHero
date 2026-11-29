# Card A7 — splash fade and ShopEars cache (v5.26, lane A)

**Goal:** close AU94 and U38, and make the splash fade fit the longer title card.

**Read first:** `docs/build/v5.26/VERSION.md` (Decisions: title card 1.8 / 3 s); WAVE-NOTES (U8's title-card times); the "## Open notes" tables of `docs/build/v5.25/review-r2-audio.md` and `docs/build/v5.25/review-r3-code.md` (U38 only); `docs/AUDIO.md` (splash_theme).

## Files
- Own: `src/audio/**`, `docs/AUDIO.md`.
- Tests to check: `src/audio/__tests__/moments.test.ts` (stopStory), `src/audio/__tests__/mixer.test.ts`, `src/audio/__tests__/shop-ears-play.test.ts` (listenToShop).
- Do not touch: `src/components/title-card.tsx` (U8), `tools/audio/**`, `assets/audio/**` (no render).

## Steps
- [ ] **1. AU94.** `mixer.ts` `stopStory` / `director.ts` `followSplash`: track the 5 s splash fade handle, so a scene cue, Music off or backgrounding cuts it. Test each of the three.
- [ ] **2. Splash fit.** With the title card at 1.8 / 3 s, check the fade still starts when the card goes and lands under the game; adjust only `followSplash` timing if needed. Update the `splash_theme` row in `docs/AUDIO.md`.
- [ ] **3. U38.** `director.ts:251` `listenToShop` shares the per-second `reportView` cache and runs only while the game screen has focus. Test.
- [ ] **4. Checks.** `npx tsc --noEmit 2>&1 | tail -3`, `npm test 2>&1 | tail -6`.
