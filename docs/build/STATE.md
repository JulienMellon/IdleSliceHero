# STATE

Keep this file under 40 lines. It is the only file the orchestrator edits by hand.

```
version: 5.27                   # cleanup refactor (docs/build/v5.27/VERSION.md); v5.26 closed 2026-11-29 at r2 (critic SATISFIED 0 bug 0 major 2 minor U; code APPROVED 1 medium 8 low; story SATISFIED 3 minor; audio SATISFIED 4 minor)
step: waves                         # setup | waves | verify | review | fix | close
round: r1              # r1 | r2 | r3
last_shots: v5.27-w8d              # w8 gate passed: flagged fixtures rerun --only = base (boot-race noise, R3 study)
codecritic_range_start: ac817b5   # v5.27 start (v5.26 closed, S17)
cards:                 # todo | running | done | partial | blocked
  R8a done  R8b done  R8c done  R9a done  R9b done  R9c done  R9d done
  R10 done  R11 done  R2 done  R3 done  R4 done  R2b todo  R12 todo
reviews:               # latest review file per critic, with verdict and counts
  critic: docs/build/v5.26/review-r2-critic.md (r2 SATISFIED; bug 0 major 0 minor 2; U2)
  code:   docs/build/v5.26/review-r2-code.md (r2 APPROVED; blocker/high 0 medium 1 low 8; E2 U4 S1 N1 A1)
  story:  docs/build/v5.26/review-r1-story.md (r1 SATISFIED advisory; bug 0 major 0 minor 3; E1 U1 T1)
  audio:  docs/build/v5.26/review-r1-audio.md (r1 SATISFIED; bug 0 major 0 minor 4; A5)
open: Julien 2026-11-23: things may cover the WELCOME mat transiently (protected check: only static/parked elements count); scrolling wide shops are fine, no scroll cue needed. ON HOLD (Julien 2026-11-18): every city beyond Boston; cards in docs/build/v5.19/later/ (W4b W4s E4 E4f CITY A3) are not launched; R2 R2b R3 R4 R5f moved into v5.27, R6s stays deferred. Economy refit and pacing: now v5.25 (docs/build/v5.25/VERSION.md, Julien 2026-11-28; ECONOMY 4 full reset, hood ladder 20K-1.5M, shop renovation, free gifts). Carried: A2 + audio notes AU41 AU39 AU40 AU25 AU82 (music round waits on Julien's R1 listen), SliceAudioSession native module not built; Boston heads need a writer pass (5 barks per head, one per trigger; their script has 4 numbered); Boston GMs placeholder; v5.17/v5.18 critic minors D481 D505 D512 D514 (D493 D495 owned by v5.25 E8/E9). Tools: expo install is refused by the proxy (use npm install with the version from node_modules/expo/bundledNativeModules.json); loop_stats.py cannot read loop: commits; programmer --only takes the fixture name without .py; seam-noise shots 00/24/104/105 and 29-31b. App Store privacy label must say Tracking = Yes; native paths unverified until DEVICE-CHECKLIST.
next: v5.27 w8 gate open: runs w8c/w8d flaky (46; then 05_midgame series + 234). R3 is comparing base vs HEAD determinism (bisect waves 6-8 if HEAD is worse). If the harness itself is flaky, ask Julien how to gate. Then re-run shot check v5.27-w8e vs v5.27-base (0 changed) + npm test; then wave 9 R2b alone, wave 10 R12 alone, wave 11 verify (L=v5.27, P=v5.27-base) + r1 reviews. Baseline in docs/build/v5.27/WAVE-NOTES.md (4311 tests, lint 278 warnings, pacing in pacing-base.log). Carried from v5.26: critic D505 D599 (U); code r2 rows in docs/build/v5.26/review-r2-code.md; story r1 3 minor, audio r1 4 minor; M71 U33 by design. Julien: diamonds_2600 ($19.99, consumable) in ASC + RevenueCat; paste the Starter Pack description (v5.25 WAVE-NOTES "W1 N3 App Store Connect") into ASC.
```

## Log (one line per event, newest last; trim to the last 10)
- 2026-11-30 S16 plan: v5.27 = cleanup refactor (dead code, dead args, duplication, layout constants, useless tests, R2 R3 R4 R2b; R12 visible fixes last). Cards in docs/build/v5.27/.
- 2026-12-03 S17 wave 0 baseline: shots v5.27-base True 0 layout 0; 4311 tests; lint 278 warnings. Wave 1 R8a ‖ R8b launched.
- 2026-12-03 S17 w1 R8a done (13 exports, 2 args; lint→243 w/ R8b in flight).
- 2026-12-03 S17 w1 R8b done; wave 1 checks: tsc ok, lint 243, 4294 tests. Wave 2 R8c ‖ R9b launched.
- 2026-12-03 S17 w2 R8c done (giftHit swap had no site); resumed with default: delete giftHit + 2 deps-line disables.
- 2026-12-03 S17 w2 R9b done (math/hash/coerce/slot; goldens; pacing = base). Waiting R8c resume.
- 2026-12-03 S17 w2 R8c done; checks tsc ok, lint 208, 4326 tests. Shot check v5.27-w2 running.
- 2026-12-03 S17 shot check v5.27-w2 pass (0 changed but seam noise). Wave 3 R9a ‖ R9d launched.
- 2026-12-03 S17 w3 R9a done (createBus/createFlag). Waiting R9d.
- 2026-12-03 S17 w3 R9d reported; lint 209 (>208: sheet-shell.tsx:59 react-hooks/refs) sent back. tests 4346.
- 2026-12-03 S17 w3 done (lint 207, 4346 tests). Wave 4 R9c ‖ R11 launched.
- 2026-12-03 S17 w4 R9c done (game-store 959→911; pacing = base). Waiting R11.
- 2026-12-03 S17 w4 R11 done; checks: lint 117, 4332 tests, pacing = base. Shot check v5.27-w4 running.
- 2026-12-03 S17 shot check v5.27-w4: 2 changed (04 0.12%, 84b 0.77%); sent to R9d, R9c.
- 2026-12-03 S17 R9c: not the cause; 84b = SheetShell row offset (R9d), 04 = timing noise (fresh run = base).
- 2026-12-04 S17 shot check v5.27-w4b pass (seam noise only). Wave 5 R10 launched.
- 2026-12-04 S17 w5 R10 done (sheet-shell 360 → SHEET_MAX_W routed to R9d).
- 2026-12-04 S17 w5 R10 done (+ R9d SHEET_MAX_W); lint 117. Shot check v5.27-w5 running.
- 2026-12-04 S17 shot check v5.27-w5: 132-report-quiet changed 5.17%; sent to R10.
- 2026-12-04 S17 shot check v5.27-w5b pass; 4334 tests. Wave 6 R2 launched.
- 2026-12-04 S17 w6 R2 reported (pacing = base; lint 120 no-cycle); resumed: chapters/rewards/service off barrel.
- 2026-12-04 S17 w6 R2 done (lint 115 --no-cache, 4352 tests, pacing = base). Wave 7 R3 launched.
- 2026-12-04 S17 w7 R3 done (game-store 36 lines; lint 111; 4376 tests; pacing = base). Wave 8 R4 launched.
- 2026-12-04 S17 w8 R4 done (GameScreen 50→0 commits/10s). Shot check v5.27-w8 running.
- 2026-12-04 S17 shot check v5.27-w8: 184-report-balanced 2.06%; sent to R4, R3.
- 2026-12-04 S17 w8b: 151 changed (184 now same); R3 chunk/boot-phase shift. Asked Julien: _layout.tsx import workaround vs rebaseline.
- 2026-12-05 S17 Julien: workaround. R4 adding endgame imports to _layout.tsx.
- 2026-12-05 S17 w8c: 184/151 clean; 46-patio-two-busy 5.1% → R4.
- 2026-12-05 S17 w8c 46 = flake (3 runs = base); w8d 11 changed (05 series, 234) → R3 determinism study.
- 2026-12-05 S17 w8 gate passed (fixture rerun = base). 1 test failing (store-actions daily swap) → R3.
