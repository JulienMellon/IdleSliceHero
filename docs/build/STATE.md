# STATE

Keep this file under 40 lines. It is the only file the orchestrator edits by hand.

```
version: 5.26                   # v5.25 closed 2026-11-29 at r3 (critic SATISFIED 0 bug 0 major 3 minor U; code APPROVED 29 low; story advisory 6 minor; audio SATISFIED 4 minor)
step: waves                         # setup | waves | verify | review | fix | close
round: r1              # r1 | r2 | r3
last_shots: v5.25-r3                # r3 verify: True 0, layout 0 new; 67 changed vs r2
codecritic_range_start: 09a19ac   # v5.26 start (v5.25 closed commit)
cards:                 # todo | running | done | partial | blocked
  (none yet)
reviews:               # latest review file per critic, with verdict and counts
  critic: docs/build/v5.25/review-r3-critic.md (r3 SATISFIED; bug 0 major 0 minor 3; U3)
  code:   docs/build/v5.25/review-r3-code.md (r3 APPROVED; blocker/high 0 medium 0 low 29; E8 U8 S5 T1 N6 A1)
  story:  docs/build/v5.25/review-r1-story.md (r1 NOT SATISFIED advisory; bug 0 major 0 minor 6; E1 U1 T4)
  audio:  docs/build/v5.25/review-r2-audio.md (r2 SATISFIED; bug 0 major 0 minor 4; A5)
open: Julien 2026-11-23: things may cover the WELCOME mat transiently (protected check: only static/parked elements count); scrolling wide shops are fine, no scroll cue needed. ON HOLD (Julien 2026-11-18): every city beyond Boston; cards in docs/build/v5.19/later/ (W4b W4s E4 E4f CITY A3) and the deferred refactor (R2 R2b R3 R4 R5f R6s) are not launched. Economy refit and pacing: now v5.25 (docs/build/v5.25/VERSION.md, Julien 2026-11-28; ECONOMY 4 full reset, hood ladder 20K-1.5M, shop renovation, free gifts). Carried: A2 + audio notes AU41 AU39 AU40 AU25 AU82 (music round waits on Julien's R1 listen), SliceAudioSession native module not built; Boston heads need a writer pass (5 barks per head, one per trigger; their script has 4 numbered); Boston GMs placeholder; v5.17/v5.18 critic minors D481 D505 D512 D514 (D493 D495 owned by v5.25 E8/E9). Tools: expo install is refused by the proxy (use npm install with the version from node_modules/expo/bundledNativeModules.json); loop_stats.py cannot read loop: commits; programmer --only takes the fixture name without .py; seam-noise shots 00/24/104/105 and 29-31b. App Store privacy label must say Tracking = Yes; native paths unverified until DEVICE-CHECKLIST.
next: wait for Julien to set the next scope. Carried from v5.25: splash title-card hold (~7.3 s to reach the theme arrival; Julien), C207 loadGen + M70 night-tint memo, task.gate.line/short copy keys (T), E low rows U42 T147 T148 C203 C154 M75 A45 C179, story.ts:81 stale comment. Julien: diamonds_2600 ($19.99, consumable) in ASC + RevenueCat; paste the Starter Pack description (WAVE-NOTES "W1 N3 App Store Connect") into ASC.
```

## Log (one line per event, newest last; trim to the last 10)
- 2026-11-29 S14 r2 N3 done (D594 D570 C213). E10 launched.
- 2026-11-29 S14 r2 E10 done (no rows in its files; E low rows U42 T147 T148 C203 C154 M75 A45 C179 carry). T3 launched.
- 2026-11-29 S14 r2 T3 done (S110-S113, D588 pieLine, C177 + copy keys). Waiting S6.
- 2026-11-29 S14 r2 S6 partial (D587 surfaces, D597, gift footprint; D595 D577 D572 open). Verify v5.25-r2.
- 2026-11-29 S14 verify v5.25-r2 pass (True 0, layout 0). r2 re-checks launched.
- 2026-11-29 S14 r2 gate: code APPROVED, critic NOT SATISFIED (G124 bug 2nd time, 7 minors). Fix round r3: U7 (G124 test-first) + S6.
- 2026-11-29 S14 r3 U7 done (G124 test-first fixed, shots 175c 178i; D596 245b; 10 code rows). Carried: task.gate.* copy keys (T, English fallback in place).
- 2026-11-29 S14 r3 S6 partial (D597 D577 D598 D572 M80 fixed; C207 M70 carry). Verify v5.25-r3.
- 2026-11-29 S14 verify v5.25-r3 pass. r3 critic + code re-checks launched.
- 2026-11-29 S14 v5.25 closed at r3 (critic SATISFIED 3 minor; code APPROVED 29 low). Ladder: Sub 20.5 min, Wf d0.68, Univ d1.02, Ind d4.09, Up d4.77, finale d6.98; old-shop min DT 18.9% / Sub 52.1%.
