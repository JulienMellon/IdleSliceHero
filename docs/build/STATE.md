# STATE

Keep this file under 40 lines. It is the only file the orchestrator edits by hand.

```
version: 5.27                   # cleanup refactor (docs/build/v5.27/VERSION.md); v5.26 closed 2026-11-29 at r2 (critic SATISFIED 0 bug 0 major 2 minor U; code APPROVED 1 medium 8 low; story SATISFIED 3 minor; audio SATISFIED 4 minor)
step: review                         # setup | waves | verify | review | fix | close
round: r1              # r1 | r2 | r3
last_shots: v5.27                  # r1 verify: 14 R12-named changes + seam noise, 1 new (250)
codecritic_range_start: ac817b5   # v5.27 start (v5.26 closed, S17)
cards:                 # todo | running | done | partial | blocked
  R8a done  R8b done  R8c done  R9a done  R9b done  R9c done  R9d done
  R10 done  R11 done  R2 done  R3 done  R4 done  R2b done  R12 done
reviews:               # latest review file per critic, with verdict and counts
  critic: docs/build/v5.26/review-r2-critic.md (r2 SATISFIED; bug 0 major 0 minor 2; U2)
  code:   docs/build/v5.26/review-r2-code.md (r2 APPROVED; blocker/high 0 medium 1 low 8; E2 U4 S1 N1 A1)
  story:  docs/build/v5.26/review-r1-story.md (r1 SATISFIED advisory; bug 0 major 0 minor 3; E1 U1 T1)
  audio:  docs/build/v5.26/review-r1-audio.md (r1 SATISFIED; bug 0 major 0 minor 4; A5)
open: Julien 2026-11-23: things may cover the WELCOME mat transiently (protected check: only static/parked elements count); scrolling wide shops are fine, no scroll cue needed. ON HOLD (Julien 2026-11-18): every city beyond Boston; cards in docs/build/v5.19/later/ (W4b W4s E4 E4f CITY A3) are not launched; R2 R2b R3 R4 R5f moved into v5.27, R6s stays deferred. Economy refit and pacing: now v5.25 (docs/build/v5.25/VERSION.md, Julien 2026-11-28; ECONOMY 4 full reset, hood ladder 20K-1.5M, shop renovation, free gifts). Carried: A2 + audio notes AU41 AU39 AU40 AU25 AU82 (music round waits on Julien's R1 listen), SliceAudioSession native module not built; Boston heads need a writer pass (5 barks per head, one per trigger; their script has 4 numbered); Boston GMs placeholder; v5.17/v5.18 critic minors D481 D505 D512 D514 (D493 D495 owned by v5.25 E8/E9). Tools: expo install is refused by the proxy (use npm install with the version from node_modules/expo/bundledNativeModules.json); loop_stats.py cannot read loop: commits; programmer --only takes the fixture name without .py; seam-noise shots 00/24/104/105 and 29-31b. App Store privacy label must say Tracking = Yes; native paths unverified until DEVICE-CHECKLIST.
next: v5.27 wave 10: run session setup (README 6), then spawn R12 alone (card-R12.md, standard prompt + VERSION extra line). Waves 0-9 done and committed; last clean shot gate w8 (v5.27-w8d + fixture rerun). Then wave 11 verify (V=5.27, L=v5.27, P=v5.27-base; lint with --no-cache; a non-noise change that returns to base on an --only fixture rerun is noise, see WAVE-NOTES w8), then r1 reviews per VERSION.md (critic only on R12 shots). Baseline in docs/build/v5.27/WAVE-NOTES.md. Carried from v5.26: critic D505 D599 (U); code r2 rows in docs/build/v5.26/review-r2-code.md; story r1 3 minor, audio r1 4 minor; M71 U33 by design. Julien: diamonds_2600 ($19.99, consumable) in ASC + RevenueCat; paste the Starter Pack description (v5.25 WAVE-NOTES "W1 N3 App Store Connect") into ASC.
```

## Log (one line per event, newest last; trim to the last 10)
- 2026-12-05 S17 w8c: 184/151 clean; 46-patio-two-busy 5.1% → R4.
- 2026-12-05 S17 w8c 46 = flake (3 runs = base); w8d 11 changed (05 series, 234) → R3 determinism study.
- 2026-12-05 S17 w8 gate passed (fixture rerun = base). 1 test failing (store-actions daily swap) → R3.
- 2026-12-05 S17 w8 closed (4413 tests; daily-swap test clock pinned). Wave 9 R2b launched.
- 2026-12-05 S17 w9 R2b reported (barrel deleted; lint 111; 4411 tests); resumed for api-digest/money.ts stale game.ts strings.
- 2026-12-06 S17 w9 R2b done (barrel deleted; lint 111; 4411 tests; pacing = base). Stopped at context budget before R12.
- 2026-12-06 S18 setup ok; w10 R12 launched alone.
- 2026-12-06 S18 w10 R12 done (lint 111; 4418 tests). Verify L=v5.27 started.
- 2026-12-06 S18 verify v5.27: True 0 [], layout 0; 55 changed vs base. --only rerun: only 137 = base (noise); 45 unnamed changes (≈1.2% shop/HUD, city map) sent to R12.
- 2026-12-06 S18 R12 fixed toast offsets; verify v5.27 passed: True 0 [], layout 0, 22 changed = 14 R12-named + seam noise, 1 new. r1 reviews launched.
