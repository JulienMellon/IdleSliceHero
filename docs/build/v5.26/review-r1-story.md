# v5.26-r1 story review (low effort)

Scope: `docs/story/COPY-v5.26.md`, checked against the T4 changes (`src/content/copy/home/chapters.ts`, `renovation.ts`, `src/content/cities/home/scenes/waterfront.ts`, `src/components/rewards-model.ts`). I did not open any shots. I did not check that the engine really resets stations to level 1 (S112 assumes it does).

VERDICT: SATISFIED
SUMMARY: All four v5.25 copy notes (S110 to S113) are fixed in code and match the doc. The feud payoff in waterfront-1d now plays for every player, and the managed variant calls back to Skip's "I counted twice". The one new note is that the managed variant ends on a closed joke, so it has less forward pull than the unmanaged one. Nothing is major.

HOOKS:
- S114 [minor] waterfront-1d, p3, managed variant, last line "Keep them fed, and the pier is yours. Don’t tell Rosa that either." This is a good button, but it closes the loop. The unmanaged variant at least points forward ("I know a fellow or two" sets up the hire). A player who hired early gets no pull toward waterfront-2 (3000 deliveries, "Pizza Night Dockside"). Keep line 2 and put the pull in line 1: "Skip counted this crowd twice, kid. Got two numbers. First time ever." → "Skip counted this crowd twice, kid. Got two numbers. Wait till pizza night." The "Don’t tell Rosa that either" button then stays last.

STORY & PACING:
- S113 is fixed. The doc now says +135 s and `suburbs.ts` says 135.
- The feud payoff now plays whether or not a manager is hired. The scene's trigger is `after downtown-4c +540 s`, and it no longer depends on the manager. `ambient.ts` still has `bark(13, 'waterfront-1d', …, { noManager })` at line 54. Check that this bark does not pre-empt or duplicate the scene. T should confirm, but it is not a note.

PLAYER COMMUNICATION:
- S111 is fixed. The banners read "Bronze/Silver/Gold plaque in {shop}! {mult}x income", and the confirm line reads "{metal} plaque by the door". Metal names are consistent across both.
- S112 is fixed. "Starts over" / "Station levels go back to 1" no longer repeats the header.
- `task.gate.line` "Earn {n} stars in {shop} first" is plain and has no jargon. The rendered length is about 32 chars for Waterfront, within the 36 limit. `task.gate.short` "★★ Waterfront" is 13 chars (`LAYER_GATES.rival.stars` is 2), within the 14 limit. The English fallback is gone and `rivalGateShut` reads copy.
- One thing to watch. The short form puts stars first with no verb. If `stars` is ever raised to 3 or more, "★★★ Waterfront" is 14 chars, which is exactly the limit. Fine for now.

VOICE & COMEDY:
- Marisol's two managed lines are in voice: "kid", short, salty, and a sea-proud sense of her crowd. "Skip counted this crowd twice" is also in Skip's voice ("I counted twice", "Counted the board’s books twice").
- The "either" in "Don’t tell Rosa that either" works because waterfront-1d p2 already set up "Don’t you dare tell her I said so". Keep it.

PROTECT:
- waterfront-1d p2 "Fine. It’s good. Don’t you dare tell her I said so." and the managed button "Don’t tell Rosa that either."
- The Skip callback pair: "Counted the board’s books twice. Broke both times." and "Skip counted this crowd twice, kid. Got two numbers. First time ever."
- Everything under PROTECT in the v5.25 review still stands (the feud chain, downtown-2b/2c wobbly table, the Trench Coat arc, `reno.plaque.3`, suburbs-2b, `ambient.wf.11`).

FIXED SINCE LAST REVIEW: S110, S111, S112, S113.
STILL OPEN FROM LAST REVIEW: S89, S97 (both code and fixture work, not copy).

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| S89 | minor | U | components/goal-model.ts nextTask, shot 175 | Bar says "Hire Lucia" while list leads with "Serve 424 pies"; follow list order or mark the pick |
| S97 | minor | E | scripts/review fixtures | No shot shows a symptom bark, manager line or Ox line; add one fixture each |
| S114 | minor | T | home/scenes/waterfront.ts waterfront-1d p3 managed line 1 | End line 1 on a forward pull: "…Got two numbers. Wait till pizza night." Keep line 2 as is |

Next IDs: S115
