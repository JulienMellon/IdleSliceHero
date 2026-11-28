# Audio review — v5.25 r1 (card A6, low effort)

Scope: `docs/AUDIO.md` and the A6 changes in `src/audio/moments.ts`, `director.ts`, `shop-ears.ts`, `mixer.ts`. I can't listen, so this judges routing, code and the cue sheet only.

```
VERDICT: NOT SATISFIED
SUMMARY: A6 does what the card asks. The splash theme is wired, the three shop ears are created at launch and fire on any batch, and renovation and gift have their own moment sounds with a 300 ms gate. I can't listen. The gap is that the ears are the most frequent sounds the shop has and play with no variation, and the splash theme is faded out before its arrival.
MOMENTS:
- AU90 [minor] Splash screen: a 10.0 s cue (arrival at 7.3 s) on a title card that is up 1.2 to 2 s, faded over 600 ms, so the arrival is never heard. AUDIO.md admits it. Treatment: let the card hold to the arrival on first launch only, or let the cue run on under the city bed and fade at the payoff, instead of cutting the opening phrase.
- AU91 [minor] Renovation: layers the plain `milestone` chord (jitter 0), the same sound a milestone level plays, so a renovation reads as a second milestone. Treatment: pitch the pair up 3 to 4 semitones, or add the `gavel` or `build` tail, so the two stay apart.
- Free gift: sparkle alone at jitter 0.5 is right in kind (lighter than a renovation).
MUSIC:
- none new (the splash theme is covered by AU90).
EFFECTS & MIX:
- AU88 [major] Oven ding and tip bell: one file each, `jitter: 0` (director `listenToShop`), allowed every 8 s. A running shop hears the identical ding up to about 450 times an hour, which gets tiring inside ten minutes. Treatment: jitter ±0.4 semitone and ±1.5 dB, and widen the gap after consecutive dings (8 s, then 16 s, then 30 s, back to 8 s after a quiet minute).
- AU89 [minor] Phone ring: fires on every 30 s window while the floor says `line` or `walkout`, so a standing queue rings 120 times an hour, and `walkout` is a loss state with no phone in it. Treatment: ring for a new delivery order only. Ring for `line` once per episode, and make `walkout` a different, rarer cue.
- AU92 [minor] The ears skip `MomentGate`. A ding or tip bell inside 300 ms of a renovation or gift is the third sound the card forbids. Treatment: in `listenToShop`, drop the ear if `moments.covers(now)`.
COST & PLATFORM:
- AU93 [minor] AUDIO.md section K still says "all the effects about 2.7 MB" and the 15 MB line. A6 adds `oven_ding`, `phone_ring` (2 s, about 350 KB decoded) and `tip_bell` to the resident set, about 0.5 MB, so about 42 effect players are alive after the first frame. The launch test only caps the first 12. Treatment: update K's figure and add a steady-state player count to the doc.
- AU41, AU39, AU40 [minor, carried] native other-audio probe and device checks. Not re-raised in substance.
FIXED SINCE LAST REVIEW: n/a
STILL OPEN FROM LAST REVIEW: AU41, AU39, AU40, AU25 (deferred)
```

## Checks
- Why the ears were unheard: `oven_ding` fired only while the pass piled, which a shop that keeps up never does; A6 fires it on any batch. The three were not in `COMMON_SFX`, so they were decoded on first play. They are now created after the first frame (`mixer.ts:61-63`).
- `RenoWatch` counts only a +1 step after load, so franchise resets and loaded saves never sound. The Collect is dropped inside the window through `setTimeout(0)`, then asked again. Both are sound.
- Splash: `splashStep` starts once the save is in and the card is up, ends on `titleDone`. The cue is exclusive, so the loop is silent under it and returns on `duck('story', null)`. Muted music means no cue, which is correct.
- No new assets and no changes to loudness tiers.

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| AU88 | major | A | director.ts `listenToShop`, shop-ears.ts | Oven ding and tip bell: jitter 0.4 semitone, ±1.5 dB, widen gap after consecutive plays |
| AU89 | minor | A | shop-ears.ts `phone_ring` | Ring only for new orders; `line` once per episode; `walkout` gets its own rarer cue |
| AU90 | minor | A | director.ts `followSplash`, AUDIO.md row 55 | Splash arrival never heard on a 1.2 to 2 s card; hold the card or let the cue run under the bed |
| AU91 | minor | A | moments.ts `MOMENT_SFX.renovated` | Renovation reuses the milestone chord; pitch it up or add a tail so it differs |
| AU92 | minor | A | director.ts `listenToShop` | Skip an ear if `moments.covers(now)` |
| AU93 | minor | A | AUDIO.md section K | Update resident-effects figure (+0.5 MB for ears) and add a steady-state player count |
| AU41 | minor | A | native module `SliceAudioSession` | Add `isOtherAudioPlaying()`; until then the other-audio rule never fires |
| AU39 | minor | A | DEVICE-CHECKLIST K | Device: launch hitch, time to title, resident memory of decoded buffers |
| AU40 | minor | A | DEVICE-CHECKLIST L, M | Device: tap-to-sound under about 50 ms; loop-point gap; stinger on the beat |
| AU25 | low | A | `tools/audio/**` | Deferred: v2 arrangements, rush layer, Boston theme and per-city bundles |

Next IDs: AU94
