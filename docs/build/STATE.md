# STATE

Keep this file under 40 lines. It is the only file the orchestrator edits by hand.

```
version: 5.27                   # cleanup refactor (docs/build/v5.27/VERSION.md); v5.26 closed 2026-11-29 at r2 (critic SATISFIED 0 bug 0 major 2 minor U; code APPROVED 1 medium 8 low; story SATISFIED 3 minor; audio SATISFIED 4 minor)
step: waves                         # setup | waves | verify | review | fix | close
round: r1              # r1 | r2 | r3
last_shots: v5.27-w2               # w2 shot check: True 0, layout 0; 3 changed = seam noise 24/104/105 only
codecritic_range_start: ac817b5   # v5.27 start (v5.26 closed, S17)
cards:                 # todo | running | done | partial | blocked
  R8a done  R8b done  R8c done  R9a running  R9b done  R9c todo  R9d running
  R10 todo  R11 todo  R2 todo  R3 todo  R4 todo  R2b todo  R12 todo
reviews:               # latest review file per critic, with verdict and counts
  critic: docs/build/v5.26/review-r2-critic.md (r2 SATISFIED; bug 0 major 0 minor 2; U2)
  code:   docs/build/v5.26/review-r2-code.md (r2 APPROVED; blocker/high 0 medium 1 low 8; E2 U4 S1 N1 A1)
  story:  docs/build/v5.26/review-r1-story.md (r1 SATISFIED advisory; bug 0 major 0 minor 3; E1 U1 T1)
  audio:  docs/build/v5.26/review-r1-audio.md (r1 SATISFIED; bug 0 major 0 minor 4; A5)
open: Julien 2026-11-23: things may cover the WELCOME mat transiently (protected check: only static/parked elements count); scrolling wide shops are fine, no scroll cue needed. ON HOLD (Julien 2026-11-18): every city beyond Boston; cards in docs/build/v5.19/later/ (W4b W4s E4 E4f CITY A3) are not launched; R2 R2b R3 R4 R5f moved into v5.27, R6s stays deferred. Economy refit and pacing: now v5.25 (docs/build/v5.25/VERSION.md, Julien 2026-11-28; ECONOMY 4 full reset, hood ladder 20K-1.5M, shop renovation, free gifts). Carried: A2 + audio notes AU41 AU39 AU40 AU25 AU82 (music round waits on Julien's R1 listen), SliceAudioSession native module not built; Boston heads need a writer pass (5 barks per head, one per trigger; their script has 4 numbered); Boston GMs placeholder; v5.17/v5.18 critic minors D481 D505 D512 D514 (D493 D495 owned by v5.25 E8/E9). Tools: expo install is refused by the proxy (use npm install with the version from node_modules/expo/bundledNativeModules.json); loop_stats.py cannot read loop: commits; programmer --only takes the fixture name without .py; seam-noise shots 00/24/104/105 and 29-31b. App Store privacy label must say Tracking = Yes; native paths unverified until DEVICE-CHECKLIST.
next: v5.27 wave 2 R8c ‖ R9b done; then shot check v5.27-w2 vs v5.27-base. Baseline in docs/build/v5.27/WAVE-NOTES.md (4311 tests, lint 278 warnings, pacing in pacing-base.log). Carried from v5.26: critic D505 D599 (U); code r2 rows in docs/build/v5.26/review-r2-code.md; story r1 3 minor, audio r1 4 minor; M71 U33 by design. Julien: diamonds_2600 ($19.99, consumable) in ASC + RevenueCat; paste the Starter Pack description (v5.25 WAVE-NOTES "W1 N3 App Store Connect") into ASC.
```

## Log (one line per event, newest last; trim to the last 10)
- 2026-11-29 S15 r1 gate: code APPROVED, critic NOT SATISFIED (G126 bug franchise multiplier, 7 minor). Fix round r2: U8 + E11, then U9.
- 2026-11-29 S15 r2 U8 done (G126 D586 C223 T153 D600; D505 finishing in index.tsx).
- 2026-11-29 S15 r2 U8 done (D505 wired in index.tsx; Unverified D505). U9 resumed (D599 D601). Queued: S8 (D573).
- 2026-11-29 S15 r2 E11 done (C222 U45 T154 T152 D602 S97). S8 resumed (D573 + S rows).
- 2026-11-29 S15 r2 U9 done (D599 D601). Waiting S8.
- 2026-11-29 S15 r2 S8 partial (C224; D573 needs shop-view nowMs → A7 resumed).
- 2026-11-29 S15 r2 A7 done (D573 clock; shot 214 unchanged). Verify v5.26-r2.
- 2026-11-29 S15 verify v5.26-r2 pass (True 0, layout 0; 35 changed). r2 critic + code re-checks launched.
- 2026-11-29 S15 r2 critic SATISFIED (0 bug, 0 major, 2 minor U: D505 D599). Waiting code.
- 2026-11-29 S15 v5.26 closed at r2 (critic SATISFIED 2 minor; code APPROVED 1 medium 8 low).
- 2026-11-30 S16 plan: v5.27 = cleanup refactor (dead code, dead args, duplication, layout constants, useless tests, R2 R3 R4 R2b; R12 visible fixes last). Cards in docs/build/v5.27/.
- 2026-12-03 S17 wave 0 baseline: shots v5.27-base True 0 layout 0; 4311 tests; lint 278 warnings. Wave 1 R8a ‖ R8b launched.
- 2026-12-03 S17 w1 R8a done (13 exports, 2 args; lint→243 w/ R8b in flight).
- 2026-12-03 S17 w1 R8b done; wave 1 checks: tsc ok, lint 243, 4294 tests. Wave 2 R8c ‖ R9b launched.
- 2026-12-03 S17 w2 R8c done (giftHit swap had no site); resumed with default: delete giftHit + 2 deps-line disables.
- 2026-12-03 S17 w2 R9b done (math/hash/coerce/slot; goldens; pacing = base). Waiting R8c resume.
- 2026-12-03 S17 w2 R8c done; checks tsc ok, lint 208, 4326 tests. Shot check v5.27-w2 running.
- 2026-12-03 S17 shot check v5.27-w2 pass (0 changed but seam noise). Wave 3 R9a ‖ R9d launched.
