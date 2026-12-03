# Card R11 — tests that protect nothing (v5.27, test cleanup)

**Goal:** delete or replace tests that pass whatever the code does: source-text greps that pin implementation text, tautologies the type checker already guarantees, and pin-only tests. Merge the copy-pasted crowd simulation. Quiet the test-only lint noise. No source change, except `eslint.config.js` and one test helper.

**Read first:** `docs/build/v5.27/VERSION.md` (Defaults); `docs/PLAN-cleanup.md` "Phase 5".

## Files
- Own: test files under `src/**/__tests__/` (the ones named below), `src/components/scene/__tests__/draw-layout.ts`, a new shared crowd-sim helper in `src/components/scene/__tests__/`, and `eslint.config.js`.
- Do not touch:
  - any non-test source
  - the store tests and `store-actions.test.ts` lines that R9c's card lists. R9c runs beside you, so for `store-actions.test.ts` remove only lines :229–239.

## Rules
- A test you remove must not be the only check of a live behaviour. Before deleting, ask what bug it would catch. If the answer is "one in live code", replace it with a test of the behaviour, not the text.
- **Keep the guards that enforce rules types can't express:**
  - `a11y-source`, `button-tone-source`, `home-ids-guard`, `pack-ids-guard`
  - `dev/source-guard`, `env-files`, `whole-numbers`, `copy-system`
  - `z-order`, `wiring`, the layering check in `report-model`, the font-size check in `renovation-art` (:80–82), `gift.test` (:108–111), `site.test`
  - every docs/COPY sync test
- **Keep the pins of persisted values:** `purchases-core.test` (:58–59), `tutorial.test` (:40).

## Steps
- [ ] **1. Source-text greps that pin implementation text.** Delete, or replace with a behaviour test where the behaviour is live:
  - `src/components/endgame/__tests__/shop-screen.test.ts` (all of it: JSX order by `indexOf`)
  - `src/engine/__tests__/tutorial.test.ts` (about :284–296, :344–348: "the file mentions `hintsAllowed(`")
  - `src/components/store/__tests__/store-actions.test.ts` (about :229–239: a regex on `setInterval` text)
  - `src/components/store/__tests__/store-model.test.ts` (about :293–294)
  - `src/components/report/__tests__/report-model.test.ts` (about :74–80, :190–197: the absence of deleted names, which tsc catches)
  - `src/components/scene/__tests__/renovation-art.test.ts` (about :41–57)

  Re-find each by content, not line number: waves 1–3 moved lines.
- [ ] **2. Tautologies the types guarantee:**
  - `src/services/__tests__/grants.test.ts` (about :6–8: `GRANTS[id]` is defined on a `Record<ProductId, Grant>`)
  - `manager-faces.test.ts` (about :79–81, the same on `ARM_UPPER`)
  - `rewards-story.test.ts` (about :252–255: re-typed `CoachTargetId` strings)
- [ ] **3. Pin-only tests.**
  - Delete the tests whose whole body is `expect(CONST).toBe(<the same literal>)`: `cutscene-boston.test` (about :74–76, `SHOP_OBJECT`), `goal-model.test` (about :295–298, `GOAL_CHEVRON`), and the colour pins in `patio-deck.test:15`, `cameo.test:107`, `founder-awning.test:30` and `cutscene-backdrop-layout.test:77`.
  - Where one constant is pinned in several files, keep one pin, in the owner's test: `DRIVER_SPOTS` and `DRIVER_QUEUE_PITCH` (scene, shop-state, crowd), `LUCKY_MULT` (bonus, content/hooks), `TAP.min` (tap-targets, rival-model).
  - A pin inside a behavioural test stays.
- [ ] **4. The duplicated crowd simulation.** `frame.test.ts` (about :290–335) and `wide.test.ts` (about :352–400) copy the same simulation, with two tests of the same name. Move the simulation into one helper in `scene/__tests__/` and call it from both files with their own parameters (the 640 frame and the mirrored shop). Same assertions, same cases.
- [ ] **5. Lint noise.**
  - In `eslint.config.js`, turn off `import/first` for `**/__tests__/**`, because `jest.mock` must come before the imports there. Add a one-line comment saying so.
  - Fix the double `layout` export in `scene/__tests__/draw-layout.ts`: export the plan's other names explicitly, or rename one.
  - Fix the `no-unused-expressions` hit in `pack-ids-guard.test.ts:50`.
  - Turn the `require()` calls in `registry.test.ts` and `tutorial.test.ts` into imports where they aren't deliberate re-loads. Where they are (`jest.isolateModules`), keep them with a disable comment that says why.
- [ ] **6. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2` (write the warning count in your report)
  - `npm test 2>&1 | tail -6`

## Report
Standard format, plus tests removed / replaced / merged (counts), and the suite's test count before and after.
