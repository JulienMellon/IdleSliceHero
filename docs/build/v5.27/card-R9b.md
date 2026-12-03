# Card R9b — shared maths, hash, coercion, time and feature-state helpers (v5.27, lane E)

**Goal:** one copy of each small helper the engine and the models re-type: clamp/lerp/easing, hashes and seeds, migration coercion, `m:ss`, and a feature-module's `read`/`write`. Every output stays identical, and golden tests prove it.

**Read first:** `docs/build/v5.27/VERSION.md` (Defaults: golden tests first); `docs/PLAN-cleanup.md` "Phase 3" items 2–6.

## Files
- Own:
  - new `src/lib/math.ts`, `src/engine/hash.ts`, `src/engine/coerce.ts`, `src/engine/features/slot.ts`, and their tests
  - `src/engine/**` (including `format.ts`)
  - `src/content/renovation.ts` (inline coercion)
  - the math call sites outside the engine:
    - `src/components/moment-model.ts`
    - `src/components/game-ui.tsx` (the ease at about :81 only)
    - `src/components/offline-model.ts`
    - `src/components/layers/game-day/gameday-model.ts`
    - `src/components/layers/zones-model.ts` (or wherever `zones-model` lives)
    - `src/components/layers/*/critic-model.ts`
    - `src/components/layers/boats/boats-model.ts`
  - the `m:ss` call sites:
    - `src/components/layers/layer-model.ts` (`mmss`)
    - `src/components/order-model.ts` (`clockText`)
    - `src/components/rewards-model.ts` (`clockText`)
- Tests to check: the engine tests; `grep -rln "clockText\|mmss\|seedOf\|seededUnit" src --include=*.test.ts`; `src/engine/__tests__/game.test.ts` (migration).
- Do not touch:
  - `src/components/scene/**`, `storefront.tsx`: R8c runs beside you. The scene hash sites and `cameo.visitTag` are R9d's.
  - `src/store/**` (R9c).

## Steps
- [ ] **1. Golden tests first.** Before any swap, write tests that pin today's outputs:
  - every hash and seed function over a fixed list of inputs;
  - every migration coercer over odd inputs (`NaN`, `-1`, `1.5`, `'3'`, `null`, `undefined`, `Infinity`, a huge number);
  - `mmss` and each `clockText` over `0`, `59`, `60`, `3599`, `3600`, `-1`, `NaN`.

  Commit nothing yet; keep them as the proof.
- [ ] **2. `src/lib/math.ts`:** `clamp(x, lo, hi)`, `clamp01`, `lerp`, `easeOutCubic`, `smoothstep`.
  - They replace the local copies at `moment-model` (`clamp01`), `chapters.ts` (`clamp`), `gameday-model`, `zones-model` and `critic-model` (lerp), `game-ui.tsx:81` and `offline-model.ts:90` (ease), and `boats-model.ts:34` (smoothstep).
  - Replace inline `Math.min(1, Math.max(0, x))` clamps only in files you already edit.
- [ ] **3. `engine/hash.ts`:** `fnv1a`, `mix32`, `seededUnit`, `seededPick(arr, seed, …)`, `seedOf`.
  - They replace the copies at `game.ts:310` / `features/layers/game-day.ts:39` (`seedOf`), `offers.ts:58` / `rewards.ts:136` (FNV-1a), `rewards.ts:139-144` (the mulberry32 step), and the seeded picks in `features/heads.ts:50` and `counterattack.ts:73`.
  - **Bit-identical**, because saved schedules replay.
  - Leave `scene/looks.ts`, `scene/head-face.tsx` and `storefront.tsx` alone (R9d).
- [ ] **4. `engine/coerce.ts`:** `num(v, d, min?, max?)`, `int`, `nat`, `rec(raw)`.
  - They replace the private copies: `game.ts:423-424`, `nat` in `counterattack`, `franchise` and `layers/rival`, `num` in `free-gift`, `boats`, `game-day`, `shifts`, `stars` and `chapters`, `pct` in `menu`, and the inline ones in `heads`, `franchise`, `boats` and `content/renovation.ts`.
  - **Keep each site's rule:** some return the default below the minimum, others clamp up to it. Give the helper an option, or keep two named functions, rather than change a site.
- [ ] **5. Time.**
  - Move `mmss` into `engine/format.ts` and use it in `layer-model`, `order-model` (which gains the `isFinite` guard) and `rewards-model`.
  - Add `compactSpan` there too, with a round-up flag for R9d's `visitTag`.
  - `duration`, `offline-model.clock` and `spanText` keep their own spacing. Add a one-line comment saying why there are three.
- [ ] **6. `engine/features/slot.ts`:** `slot<S>(key, fresh)` returns `{ read, write }`, and `layerShop(kind)` returns `{ hoodOf, shopOf, built }`.
  - Use them in the feature modules that re-declare these: counterattack, free-gift, heads, franchise, events, mastery, recipes, service, and `layers/{boats,game-day,menu,shifts,stars,rival}`.
  - It must be a leaf module: no import of `features/index.ts`.
  - Same save shapes and keys.
- [ ] **7. Checks.**
  - `npx tsc --noEmit 2>&1 | tail -3`
  - `npx expo lint 2>&1 | tail -2` (no new `import/no-cycle`)
  - `npm test 2>&1 | tail -6`
  - `npx tsx scripts/pacing-sim.ts 2>&1 | tail -5`: same as the WAVE-NOTES baseline.

## Report
Standard format, plus each helper's path and how many copies it replaced, and any site you left because its rule differs.
