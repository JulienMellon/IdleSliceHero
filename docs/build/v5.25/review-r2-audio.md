# Audio review — v5.25 r2 (card A6, medium re-check)

Scope: `docs/AUDIO.md` and the r2 changes in `src/audio/shop-ears.ts`, `director.ts`, `mixer.ts`, `moments.ts`. I can't listen, so this judges routing, code and the cue sheet only.

```
VERDICT: SATISFIED
SUMMARY: Every r1 note is fixed in code and in AUDIO.md, including the major (AU88): the ding and the bell now widen their gaps and vary in pitch and level. I can't listen; this is a check of code and the sheet. One new minor note remains, on the splash tail.
MOMENTS:
- AU94 [minor] Splash tail: `stopStory(SPLASH_TAIL_MS = 5000)` clears `storyNow` at once, so the 5 s fade is no longer tracked. A first scene cue (`story()` stops only `storyNow`), Music off (`musicOff` stops only `storyNow`) or backgrounding (`setAppActive` stops only `storyNow`) cannot cut it. A tutorial scene that opens straight after the card could sit on the fading theme for up to 5 s. Treatment: keep a `splashFade` handle in the mixer and stop it from `story()`, `musicOff()` and `setAppActive(false)`; or shorten the tail to about 3 s.
MUSIC:
- AU90 resolved in substance. The opening phrase is no longer cut at the 600 ms crossfade. The arrival at 7.3 s is still not heard on a 1.2 to 2 s card (card about 1.5 s plus a 5 s fade ends near 6.5 s), and AUDIO.md says so. Accepted.
EFFECTS & MIX:
- AU88 fixed. `Spacing` widens the gap 8, 12, 18, 27 s (x1.5, three steps) after consecutive plays and resets after a quiet spell. `earVoice` gives ±0.4 semitone and ±1.5 dB; the phone keeps its pitch. At most about 130 dings an hour.
- AU89 fixed. The phone rings for a new order, or once when a line forms. `walkout` plays `refused` (0.6 gain, once a minute).
- AU91 fixed. `renovated` is `milestone` at +4 semitones plus `sparkle`; the purchase milestone is unchanged.
- AU92 fixed. `listenToShop` returns early when `moments.covers(now)`. It returns before `ears.step`, so a batch that lands inside the window is still seen on the next poll and rings after it.
COST & PLATFORM:
- AU93 fixed. Section K gives about 3.2 MB for effects (the ears add about 0.5 MB), about 10.5 MB in all, and the steady-state count: 39 effect buffers, 9 stingers, 4 expo-audio players, at most 24 sources.
- AU41, AU39, AU40 [minor, carried]: device checks. Not re-raised in substance.
FIXED SINCE LAST REVIEW: AU88, AU89, AU90, AU91, AU92, AU93
STILL OPEN FROM LAST REVIEW: AU41, AU39, AU40, AU25 (deferred)
```

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| AU94 | minor | A | mixer.ts `stopStory`, director.ts `followSplash` | The 5 s splash fade is untracked; a scene cue, Music off or backgrounding cannot cut it. Track the handle or shorten the tail |
| AU41 | minor | A | native module `SliceAudioSession` | Add `isOtherAudioPlaying()`; until then the other-audio rule never fires |
| AU39 | minor | A | DEVICE-CHECKLIST K | Device: launch hitch, time to title, resident memory of decoded buffers |
| AU40 | minor | A | DEVICE-CHECKLIST L, M | Device: tap-to-sound under about 50 ms; loop-point gap; stinger on the beat |
| AU25 | low | A | `tools/audio/**` | Deferred: v2 arrangements, rush layer, Boston theme and per-city bundles |

Next IDs: AU95
