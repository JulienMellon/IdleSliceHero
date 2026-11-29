# STATE

Keep this file under 40 lines. It is the only file the orchestrator edits by hand.

```
version: 5.25                   # v5.24 closed 2026-11-27 at r3 (critic 0 bug 0 major 6 minor carried; code APPROVED 1 medium U40; story advisory 9 minor)
step: review                        # setup | waves | verify | review | fix | close
round: r3              # r1 | r2 | r3
last_shots: v5.25-r3                # r3 verify: True 0, layout 0 new; 67 changed vs r2
codecritic_range_start: afa3189   # v5.25 start (v5.24 closed commit)
cards:                 # todo | running | done | partial | blocked
  E8 done | N3 done | E10 done | W6 done | E9 done | S6 done | S7 done | T3 done | U7 done | A6 done
reviews:               # latest review file per critic, with verdict and counts
  critic: docs/build/v5.25/review-r2-critic.md (r2 NOT SATISFIED; bug 1 major 0 minor 7; U5 S3; G124 bug survives r2)
  code:   docs/build/v5.25/review-r2-code.md (r2 APPROVED; blocker/high 0 medium 0 low 37; E8 U18 S3 N7 A1)
  story:  docs/build/v5.25/review-r1-story.md (r1 NOT SATISFIED advisory; bug 0 major 0 minor 6; E1 U1 T4)
  audio:  docs/build/v5.25/review-r2-audio.md (r2 SATISFIED; bug 0 major 0 minor 4; A5)
open: Julien 2026-11-23: things may cover the WELCOME mat transiently (protected check: only static/parked elements count); scrolling wide shops are fine, no scroll cue needed. ON HOLD (Julien 2026-11-18): every city beyond Boston; cards in docs/build/v5.19/later/ (W4b W4s E4 E4f CITY A3) and the deferred refactor (R2 R2b R3 R4 R5f R6s) are not launched. Economy refit and pacing: now v5.25 (docs/build/v5.25/VERSION.md, Julien 2026-11-28; ECONOMY 4 full reset, hood ladder 20K-1.5M, shop renovation, free gifts). Carried: A2 + audio notes AU41 AU39 AU40 AU25 AU82 (music round waits on Julien's R1 listen), SliceAudioSession native module not built; Boston heads need a writer pass (5 barks per head, one per trigger; their script has 4 numbered); Boston GMs placeholder; v5.17/v5.18 critic minors D481 D505 D512 D514 (D493 D495 owned by v5.25 E8/E9). Tools: expo install is refused by the proxy (use npm install with the version from node_modules/expo/bundledNativeModules.json); loop_stats.py cannot read loop: commits; programmer --only takes the fixture name without .py; seam-noise shots 00/24/104/105 and 29-31b. App Store privacy label must say Tracking = Yes; native paths unverified until DEVICE-CHECKLIST.
next: S13 stopped at the 5-hour limit mid-wave 4 (tree tsc pass, npm test 4 red in the scene pins T3 was refitting). Resume: (a) relaunch T3 with README s9 Resume line + task: land suburbs-1a (COPY-v5.25.md s5.5) in scenes/suburbs.ts, refit pacing-fit session1 to longest active gap <= 3 min, update SESSION1_MISSES, scenes-golden hash, scene counts; S67 (city-schema.test.ts:48, cutscene-boston.test.ts:29 allow home backdrops; boston-0 p1 'downtown' in north-end.ts); full npm test green. (b) relaunch S7 (card-S7.md) with the Resume line + task: draw useGame.ambientBark as a bubble over the speaking head (WAVE-NOTES W4 E9). Then wave 5 U7 || A6, verify (L=v5.25, P=v5.24-r3), r1 reviews, gate, fix rounds, close per S13-v5.25.md. Julien: diamonds_2600 ($19.99, consumable) in ASC + RevenueCat; after v5.25 paste the Starter Pack description (WAVE-NOTES line "W1 N3 App Store Connect") into ASC.
```

## Log (one line per event, newest last; trim to the last 10)
- 2026-11-28 S13 E10 done (193 suites / 3617 tests green). Waiting on W6.
- 2026-11-28 S13 W6 done (COPY-v5.25.md; 4 interludes). Wave 2 end. Wave 3 E9 || S6 launched.
- 2026-11-28 S13 E9 partial (gates, gift, offline done; sim/tests red) -> resumed with Needs 1,2,3,5. S6 sent cameo gate + home-ids-guard. 58-min Waterfront gap -> W6 resume after wave 3.
- 2026-11-28 S13 E9 done (3727 tests; Suburbs 19.6, Game Day 26.8, boats 56.2, rival 169; Boston = Home). W6 resumed for Waterfront-gap interludes. scripts/layout_allow.json fails prettier (owner: verify).
- 2026-11-28 S13 S6 done (3839 tests). Wave 3 end. S7 launched; T3 waits for W6's gap interludes.
- 2026-11-28 S13 W6 resume done (6 interludes + 13 ambient beats). Wave 4 S7 || T3 launched.
- 2026-11-28 S13 T3 done (3946 tests; gap 3.92 min; gates data-only). E9 resumed for scene gates + ambient playback; W6/T3 Suburbs interlude queued.
- 2026-11-28 S13 E9 resume done (scene gates + ambient playback; 4152 tests). S7 got ambientBark bubble; W6 resumed for suburbs-1a.
- 2026-11-28 S13 W6 wrote suburbs-1a; T3 resumed (land it, S67).
- 2026-11-28 S13 stopped: 5-hour limit hit with T3 (suburbs-1a, S67) and S7 (renovation art 2, ambient bubble) mid-run. WIP committed; next: resumes wave 4.
- 2026-11-28 S14 merged S13 WIP; T3 and S7 relaunched with Resume line (wave 4).
- 2026-11-28 S14 T3 partial (suburbs-1a, S67 done; gap 3.17 min dl-1 to dl-1b; manager-pacing red -> E10). Queued: W6 2nd Downtown interlude, then T3.
- 2026-11-28 S14 S7 done (gift box + claim, ambient bubble, reno art b; out-of-scope store/storefront edits accepted). W6 launched for 2nd Downtown interlude.
- 2026-11-28 S14 E10 follow-up done (Univ managerCost 60M; 4157 green). Ladder: Sub 20.5 min, Wf d0.68, Univ d1.02, Ind d4.09, Up d4.77, finale d6.98. Old-shop min DT 18.9% / Sub 52.1%. U7 launched (wave 5).
- 2026-11-28 S14 W6 done (downtown-1c). T3 relaunched to land it.
- 2026-11-28 S14 T3 partial (downtown-1c landed, 1b at +126 s; gap 3.08 dl-2b->dl-3). Scene-count tests -> U7. W6 writing downtown-2c.
- 2026-11-28 S14 W6 done (downtown-2c 'The Evidence'). T3 resumed to land it.
- 2026-11-28 S14 T3 done (downtown-1c, 2c; longest session-1 gap 3.0 min; 53 scenes). A6 launched.
- 2026-11-28 S14 U7 done (4199 green; U40 D586 D573 S106 fixed); resumed for whole pizza-capacity text. Store renovate/buyRenoDecor live in reno-state.ts -> E10 later. Unverified: D586 D573.
- 2026-11-28 S14 U7 resume done (whole capacity + trip text; 4212 green; multipliers x1.5 left as factors). E10 store move waits for A6.
- 2026-11-28 S14 A6 done (splash, ears audible, reno/gift moments via store; Jest only). Open for Julien: title card up 1.2-2 s, so splash plays only its first phrase (~7.3 s hold to reach arrival). E10 store move launched.
- 2026-11-28 S14 E10 store move done (renovate, buyRenoDecor in game-store; 4219 green). Waves done; verify.
- 2026-11-28 S14 verify v5.25: True 14 errors (rival/rack/soon-card fixtures, 2 click timeouts), layout 1 new (244 Renovate offer clip). U7 + S6 fixing; 106_t2 (T3) queued.
- 2026-11-28 S14 S6 verify fix done (211_s6, 74_s2a footprints for D493 gates). T3 on 106_t2.
- 2026-11-28 S14 U7 verify fix done (56_u1/62 interludes via scenes_of, 220_u8, 227_u6, 244 clip). Waiting T3 106_t2, then re-verify.
- 2026-11-28 S14 T3 verify fix done (106_t2 seen scenes via scenes_of). Re-verify v5.25.
- 2026-11-28 S14 verify v5.25 pass (True 0, layout 0). r1 reviews launched.
- 2026-11-28 S14 r1 gate not met (critic 2 bug 2 major; code 1 high C209). Fix round r2: U7 + E9 first, then E8 E10 S6 S7 N3 A6.
- 2026-11-28 S14 r2 E9 done (C209 C210 G125 fixed, tests only; G124 -> U7 goal-model). E8 launched.
- 2026-11-28 S14 r2 U7 partial (G124 D588 D589-D593 + 10 more fixed; 4230 green). Routed: C212 D573 -> E8; D597 + D587 -> S6; giftLine rename, chapter.pin, rate-drop copy key -> T3 (queued). Unverified: D588 D589 D590 D593 D596.
- 2026-11-28 S14 r2 E8 done (C211 C212; D573 no engine change). A6 launched.
- 2026-11-29 S14 S6 and A6 r2 died at the 5-hour limit mid-run (tree tsc pass). Resumed.
- 2026-11-29 S14 r2 A6 done (AU88 AU89 AU91 AU92 AU93 fixed, AU90 partial; Jest only). N3 launched.
- 2026-11-29 S14 r2 N3 done (D594 D570 C213). E10 launched.
- 2026-11-29 S14 r2 E10 done (no rows in its files; E low rows U42 T147 T148 C203 C154 M75 A45 C179 carry). T3 launched.
- 2026-11-29 S14 r2 T3 done (S110-S113, D588 pieLine, C177 + copy keys). Waiting S6.
- 2026-11-29 S14 r2 S6 partial (D587 surfaces, D597, gift footprint; D595 D577 D572 open). Verify v5.25-r2.
- 2026-11-29 S14 verify v5.25-r2 pass (True 0, layout 0). r2 re-checks launched.
- 2026-11-29 S14 r2 gate: code APPROVED, critic NOT SATISFIED (G124 bug 2nd time, 7 minors). Fix round r3: U7 (G124 test-first) + S6.
- 2026-11-29 S14 r3 U7 done (G124 test-first fixed, shots 175c 178i; D596 245b; 10 code rows). Carried: task.gate.* copy keys (T, English fallback in place).
- 2026-11-29 S14 r3 S6 partial (D597 D577 D598 D572 M80 fixed; C207 M70 carry). Verify v5.25-r3.
- 2026-11-29 S14 verify v5.25-r3 pass. r3 critic + code re-checks launched.
