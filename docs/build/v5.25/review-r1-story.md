# v5.25-r1 story review (low effort)

Scope: `docs/story/COPY-v5.25.md`, checked against the scenes already in `src/content/cities/home/scenes/` (downtown, suburbs, waterfront, ambient), plus the carried fixes in `copy/home/*.ts`, `rewards.ts` and `boston/scenes/north-end.ts`. I did not open any shots.

VERDICT: NOT SATISFIED
SUMMARY: The Waterfront stretch (32.5 to 90.5 min) is now the best-hooked part of the game. The Rosa and Marisol feud runs across four interludes, and an ambient beat lands every 3 minutes, so the old 34-minute dead zone is gone. The biggest risk is that the feud's payoff (waterfront-1d) is skipped for any player who hires the Waterfront manager early. Nothing is major; NOT SATISFIED only because six minors are open.

HOOKS:
- S110 [minor] waterfront-1d "Don't Tell Rosa" triggers "only while Waterfront has no manager". A player who hires early gets the setup ("tell Rosa I haven't forgotten the sardine", then Nonna's "She will hate that") and never sees the punchline "Fine. It's good. Don't you dare tell her I said so." → Play 1d always. Keep p3 as written when there is no manager; when there is one, swap p3 for: Captain Marisol: "Got yourself a manager already, kid? Then I'm just the lookout. Pass the pepperoni."

STORY & PACING:
- S113 [minor] `scene.suburbs-2b.trigger` reads "after suburbs-2 +180 s", but `suburbs.ts:123` has `seconds: 135`. Pick one and make the doc and the code match. The pacing rule (90 s of play between beats) allows either.

PLAYER COMMUNICATION:
- S111 [minor] `reno.banner.1-3` "Silver plaque up! {mult}x income" sounds like a boost to all income, but the confirm screen says "{mult}x income in {shop}". The plaque names also disagree: the confirm says "Plaque II by the door", the banner says "Silver plaque". → `reno.banner.2` "Silver plaque up! {mult}x income in {shop}"; `reno.confirm.gains.2` "{metal} plaque by the door" (Bronze / Silver / Gold), with the numeral kept only in `reno.confirm.level`.
- S112 [minor] The "Starts over" header has a single item, "Station levels start over", which repeats the header and doesn't say what the levels reset to. → `reno.confirm.resets.1` "Station levels go back to 1" (if that is what the engine does; otherwise state the real value).
- Clear and fine: `gift.hint`, the gift banners, the Starter Pack lines, `reno.button.short` "Need {cash}", `reno.button.cancel` "Not yet".

VOICE & COMEDY:
- Voices hold. Nonna drops articles and says "cara" ("Is rude to make it wait"). Marisol is salty and sea-proud. Dale says "pal" and is a hopeless optimist. The Trench Coat reports in deadpan. There are no lines here that anyone could have said.
- Optional punch-up: `reno.bark.2` Lucia "New paint, same fire. Nobody touches my oven. Still." ends on a weak "Still." → "New paint, same fire. Touch my oven and you'll need the old paint."

PROTECT:
- The feud chain: downtown-4b "Is there still a woman who shouts at gulls? Tall? Bossy? … Never mind. Tell nobody I asked." → waterfront-1c "Rosa from the bread stall? She's still alive and still nosy?" → downtown-4c "The sardine was fine. A little old. Like her." / "Is a long argument, cara."
- downtown-2b "Under the wobbly table. At last, MegaSlice holds something up." This is paid off in 2c: "The table still wobbles on the other side."
- The Trench Coat arc, from "Requesting nose plugs" to "Nose plugs no longer needed. Requesting more evidence. Daily."
- `reno.plaque.3` "Still not for sale" (a callback to the whole home-city plot).
- suburbs-2b "Sauce is tomatoes, tomatoes grow in dirt, dirt is nature. Next question!" / Kayla "I'm telling his mom you said that."
- `ambient.wf.11` "Harbor's as busy as I've ever seen it. Almost." This sets up the Great Lobster Escape line.

FIXED SINCE LAST REVIEW: S48 (the rush strings now all say "Playoffs"; the layer stays "Game Day"), S67, S105, S106, S107 and S108 (the writer checked: already in copy and capitalised, and the set name already shows), S109.
STILL OPEN FROM LAST REVIEW: S89, S97 (the writer confirmed there are no string changes; both are code and fixture work for U and E).

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| S89 | minor | U | components/goal-model.ts nextTask, shot 175 | Bar says "Hire Lucia" while list leads with "Serve 424 pies"; follow list order or mark the pick |
| S97 | minor | E | scripts/review fixtures | No shot shows a symptom bark, manager line or Ox line; add one fixture each |
| S110 | minor | T | home/scenes/waterfront.ts waterfront-1d trigger | Feud payoff skipped if manager hired early; always play, swap p3 for a with-manager line |
| S111 | minor | T | COPY-v5.25 `reno.banner.*`, `reno.confirm.gains.2` | Banner add "in {shop}"; use the metal name (Bronze/Silver/Gold) on the confirm too |
| S112 | minor | T | COPY-v5.25 `reno.confirm.resets.1` | "Station levels go back to 1" (or the real reset value); don't repeat the header |
| S113 | minor | T | COPY-v5.25 suburbs-2b trigger vs suburbs.ts:123 | Doc says +180 s, code says 135 s; make them match |

Next IDs: S114
