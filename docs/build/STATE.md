# STATE

Keep this file under 40 lines. It is the only file the orchestrator edits by hand.

```
version: 5.26                   # v5.25 closed 2026-11-29 at r3 (critic SATISFIED 0 bug 0 major 3 minor U; code APPROVED 29 low; story advisory 6 minor; audio SATISFIED 4 minor)
step: review                         # setup | waves | verify | review | fix | close
round: r2              # r1 | r2 | r3
last_shots: v5.26-r2             # r2 verify: True 0, layout 0 new; 35 changed, 6 noted vs v5.26
codecritic_range_start: 09a19ac   # v5.26 start (v5.25 closed commit)
cards:                 # todo | running | done | partial | blocked
  E11 done, W7 done, S8 done, T4 done, U8 done, N4 done, U9 done, A7 done
reviews:               # latest review file per critic, with verdict and counts
  critic: docs/build/v5.26/review-r2-critic.md (r2 SATISFIED; bug 0 major 0 minor 2; U2)
  code:   docs/build/v5.26/review-r1-code.md (r1 APPROVED; blocker/high 0 medium 1 low 9; E5 U2 S1 N1 A1)
  story:  docs/build/v5.26/review-r1-story.md (r1 SATISFIED advisory; bug 0 major 0 minor 3; E1 U1 T1)
  audio:  docs/build/v5.26/review-r1-audio.md (r1 SATISFIED; bug 0 major 0 minor 4; A5)
open: Julien 2026-11-23: things may cover the WELCOME mat transiently (protected check: only static/parked elements count); scrolling wide shops are fine, no scroll cue needed. ON HOLD (Julien 2026-11-18): every city beyond Boston; cards in docs/build/v5.19/later/ (W4b W4s E4 E4f CITY A3) and the deferred refactor (R2 R2b R3 R4 R5f R6s) are not launched. Economy refit and pacing: now v5.25 (docs/build/v5.25/VERSION.md, Julien 2026-11-28; ECONOMY 4 full reset, hood ladder 20K-1.5M, shop renovation, free gifts). Carried: A2 + audio notes AU41 AU39 AU40 AU25 AU82 (music round waits on Julien's R1 listen), SliceAudioSession native module not built; Boston heads need a writer pass (5 barks per head, one per trigger; their script has 4 numbered); Boston GMs placeholder; v5.17/v5.18 critic minors D481 D505 D512 D514 (D493 D495 owned by v5.25 E8/E9). Tools: expo install is refused by the proxy (use npm install with the version from node_modules/expo/bundledNativeModules.json); loop_stats.py cannot read loop: commits; programmer --only takes the fixture name without .py; seam-noise shots 00/24/104/105 and 29-31b. App Store privacy label must say Tracking = Yes; native paths unverified until DEVICE-CHECKLIST.
next: v5.26 planned; run S15-v5.26.md from wave 1
```

## Log (one line per event, newest last; trim to the last 10)
- 2026-11-29 S14 r2 E10 done (no rows in its files; E low rows U42 T147 T148 C203 C154 M75 A45 C179 carry). T3 launched.
- 2026-11-29 S14 r2 T3 done (S110-S113, D588 pieLine, C177 + copy keys). Waiting S6.
- 2026-11-29 S14 r2 S6 partial (D587 surfaces, D597, gift footprint; D595 D577 D572 open). Verify v5.25-r2.
- 2026-11-29 S14 verify v5.25-r2 pass (True 0, layout 0). r2 re-checks launched.
- 2026-11-29 S14 r2 gate: code APPROVED, critic NOT SATISFIED (G124 bug 2nd time, 7 minors). Fix round r3: U7 (G124 test-first) + S6.
- 2026-11-29 S14 r3 U7 done (G124 test-first fixed, shots 175c 178i; D596 245b; 10 code rows). Carried: task.gate.* copy keys (T, English fallback in place).
- 2026-11-29 S14 r3 S6 partial (D597 D577 D598 D572 M80 fixed; C207 M70 carry). Verify v5.25-r3.
- 2026-11-29 S14 verify v5.25-r3 pass. r3 critic + code re-checks launched.
- 2026-11-29 S14 v5.25 closed at r3 (critic SATISFIED 3 minor; code APPROVED 29 low). Ladder: Sub 20.5 min, Wf d0.68, Univ d1.02, Ind d4.09, Up d4.77, finale d6.98; old-shop min DT 18.9% / Sub 52.1%.
- 2026-11-29 S15 v5.26 planned (8 cards; Julien: splash title card +50%, 1.8/3 s).
- 2026-11-29 S15 W1 W7 done (COPY-v5.26.md). Waiting E11.
- 2026-11-29 S15 W2 T4 done (C221 S111 fixed; S110 needs unlessSeen, routed to E11).
- 2026-11-29 S15 W1 E11 done (unlessSeen added for T4; tsc+4261 tests green). S8 launched, T4 resumed.
- 2026-11-29 S15 W2 T4 done (C221 S110 S111; Unverified S110 S111). N4 launched beside S8.
- 2026-11-29 S15 W2 S8 done (C207 C218 T151 M70 C154; D481 Unverified). U8 launched beside N4.
- 2026-11-29 S15 W3 N4 done (M71 left by design). U9 launched beside U8.
- 2026-11-29 S15 W4 U9 done (C219 C220 T140 A41 U27; C151 already). Waiting U8.
- 2026-11-29 S15 W4 A7 done (AU94; U38 needs index.tsx → U8, storefront → S8 resumed).
- 2026-11-29 S15 W4 S8 follow-up done (storefront sharedReportView, U38). Waiting U8.
- 2026-11-29 S15 W3 U8 done (S89 → E11 resumed).
- 2026-11-29 S15 verify v5.26 fail: True 10 errors (192_e4 report coach + 178_u1b goal → E11; 220_u8 story-next → U9), layout 0. 3 new 41 changed.
- 2026-11-29 S15 verify v5.26 pass (True 0, layout 0; 3 new 49 changed). r1 reviews launched.
- 2026-11-29 S15 r1 gate: code APPROVED, critic NOT SATISFIED (G126 bug franchise multiplier, 7 minor). Fix round r2: U8 + E11, then U9.
- 2026-11-29 S15 r2 U8 done (G126 D586 C223 T153 D600; D505 finishing in index.tsx).
- 2026-11-29 S15 r2 U8 done (D505 wired in index.tsx; Unverified D505). U9 resumed (D599 D601). Queued: S8 (D573).
- 2026-11-29 S15 r2 E11 done (C222 U45 T154 T152 D602 S97). S8 resumed (D573 + S rows).
- 2026-11-29 S15 r2 U9 done (D599 D601). Waiting S8.
- 2026-11-29 S15 r2 S8 partial (C224; D573 needs shop-view nowMs → A7 resumed).
- 2026-11-29 S15 r2 A7 done (D573 clock; shot 214 unchanged). Verify v5.26-r2.
- 2026-11-29 S15 verify v5.26-r2 pass (True 0, layout 0; 35 changed). r2 critic + code re-checks launched.
- 2026-11-29 S15 r2 critic SATISFIED (0 bug, 0 major, 2 minor U: D505 D599). Waiting code.
