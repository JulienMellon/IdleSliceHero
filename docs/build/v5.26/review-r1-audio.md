# Audio review — v5.26 r1 (card A7, low effort)

Scope: `docs/AUDIO.md` (splash row, line 55) and the A7 changes in `src/audio/mixer.ts` (`fading`, `cutFading`, `stopStory`), `moments.ts`, `director.ts` `followSplash`, with the title card's new 1.8 s / 3 s stay in `src/components/title-card.tsx` (`TITLE_MS`). I can't listen, so this judges routing, code and the cue sheet only. I had no shell, so I read the files, not the git diff.

```
VERDICT: SATISFIED
SUMMARY: AU94 is fixed in code, tests and the sheet: the 5 s splash tail is tracked as `fading` and a scene cue, Music off, a skip or the background cuts it. I can't listen; the one open question is that the arrival chord (7.3 s) is still barely heard on the longer card and not at all on the shorter one, which the sheet states and leaves to the owner.
MOMENTS:
- AU95 [minor] Splash theme on the title card: `TITLE_MS` is 1.8 s (seen today) or 3 s (first launch of the day), so the tail ends at 6.8 s or 8.0 s of a 10.0 s cue whose ii-V build resolves at 7.3 s (`payoffSeconds`). After a 1.8 s card the theme fades out on the unresolved V; after 3 s the arrival is at about 15% gain. The first-launch moment, the one meant to land, has no payoff. Treatment (owner decision, as AUDIO.md says): hold the first-of-day card about 7.5 s with a tap to skip, or render a 3 s splash sting that goes ii-V-I inside the card, or keep the fade but move the tail's start to the arrival.
MUSIC:
- AU94 fixed. `stopStory(ms > CUE_OUT_MS)` records `fading`; `story()` reaches `cutFading` through `stopStory` (300 ms), `musicOff` (200 ms), `skip` and `setAppActive(false)` (0 ms) all cut it. Tests at moments.test.ts lines 54 to 86 cover each path.
- AU90 stays accepted: the opening phrase now plays on the card and is not cut at the 600 ms crossfade.
EFFECTS & MIX:
- No change this round. Nothing new stacks: the fade runs under the city bed, which returns at once.
COST & PLATFORM:
- No change. Total 26.75 MB (28,054,303 bytes; 1,305,825 bytes under the 28 MB test cap). No new players or buffers.
- AU41, AU39, AU40 [minor, carried]: device checks, not re-raised in substance.
FIXED SINCE LAST REVIEW: AU94
STILL OPEN FROM LAST REVIEW: AU41, AU39, AU40, AU25 (deferred)
```

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| AU95 | minor | A | title-card.tsx `TITLE_MS`, splash_theme | Arrival at 7.3 s is unheard on a 1.8 to 3 s card; owner decides: longer first-day card, or a short resolving splash sting |
| AU41 | minor | A | native module `SliceAudioSession` | Add `isOtherAudioPlaying()`; until then the other-audio rule never fires |
| AU39 | minor | A | DEVICE-CHECKLIST K | Device: launch hitch, time to title, resident memory of decoded buffers |
| AU40 | minor | A | DEVICE-CHECKLIST L, M | Device: tap-to-sound under about 50 ms; loop-point gap; stinger on the beat |
| AU25 | low | A | `tools/audio/**` | Deferred: v2 arrangements, rush layer, Boston theme and per-city bundles |

Next IDs: AU96
