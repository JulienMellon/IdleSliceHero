# v5.25 r1 critic review

VERDICT: NOT SATISFIED
SUMMARY: The refit holds where it counts first: the tutorial asks for $22 and then Marco at $150, the first serves pop cash, and no rival, Game Day, boats or cameo turns up in the first minutes. Renovation reads plainly and both reward moments sit centre stage. But chapter 8 now asks the player to beat a rival who isn't there, a decimal "1.5 s" is still on screen, Downtown's renovation barely changes the shop, and the free gift is a 15 pt box with no pointer.

Check first:
- **D586:** 227b is pixel-identical, so it stays open.
- **D573:** 214 still reads "Missed 0/min · Tips up" while a walk-in walks out over the mat. Open.
- **Renovate confirm at 375 wide:** not shot (every shot is 393). In code the columns sit in a ScrollView, so they should fit, but this is unverified.
- **Decor icons at 30 pt (247, opened full size):** readable. Compass-star tiles and the drop-cord globes are thin but still tell apart.
- **240 Industrial III (opened full size):** the gantry, chimney and hex plaque read well. The boiler and anvil table stand in the walk lanes (D595), and the bark covers the pipe run.
- **Ambient bark bubble:** no shot shows an `ambient.wf.*` beat. The barks in 237, 239, 240, 241 and 249 are Head-of-the-Week lines. Unverified.
- **Coin flight:** 246 is shot at "2x" and 248 mid-count, before or between coins, so no coin shows in either. Unverified. In code there are 3 coins, flying into a cash pill that sits dimmed under the scrim (D592).

BLOCKERS: none. report.json: loaded true, errors [].

BUGS:
- **G124** [175c, 178i / goal-model.ts]
  - What's wrong: Ch 8's task "Beat MegaSlice in Suburbs" shows "Go" at Suburbs ★, but `rivalOpen` now needs Suburbs ★★. Go lands on a shop with no van, no band and no card (178i). Nothing says why, and the task cannot progress.
  - Expected: the row shows the gate ("MegaSlice opens at Suburbs ★★: Flagship or Golden oven"), and Go opens that star's card.
- **G125** [238 / engine/pipeline.ts `secs`]
  - What's wrong: the refused-tap toast reads "Still baking · 1.5 s". Julien's rule is whole numbers only.
  - Expected: "Still baking · 2 s" (`Math.ceil`), or "almost ready" under 1 s.

VISUAL DESIGN:
- **D587 [major] Downtown's renovation barely shows (233, 234, 235 against 242 side by side).**
  - Three renovations for 4x add a 14 pt plaque, a wine rack, an espresso machine, an oven arch, a chandelier and a gold marquee sign.
  - The floor, walls, counter and awning read the same as the unrenovated shop at phone size. Suburbs (Cadillac, jukebox) and Uptown (crown, piano) clear the bar; Downtown doesn't.
  - Fix: change one large surface per tier: a wainscot and warmer wall #F3D9B1 at I, a herringbone wood floor at II, brass trim on the counter with pendant light pools at III.
  - Bar: AFK Journey's camp visibly transforms at each tier.
- **D588 [major] The free gift is hard to find (178, 242, 116; 242 opened full size).**
  - The box is about 15 pt, red on a red-and-white checker. In 178 it sits on top of the pizza-box stack; in 116 it sits in the drivers' lane.
  - `gift.hint` is defined but never shown.
  - The golden pizza's bubble "A gift, cara. Tap it!" points at the sky, so the player taps the wrong "gift".
  - Fix: show `gift.hint` once as a toast with a hand pointer, draw the box 1.5x (24 pt) with a #FFE08A halo ring and a "!" tag, and rename the golden-pizza line ("A golden pie, cara!").
  - Bar: Monopoly GO pulses its reward and points at it.
- **D589 [minor] 244, 139b:** at Downtown ★★★, the gold stars sit on the gold active tab and vanish just as they unlock Renovate. Give the stars a #3B1F14 outline or a cream chip behind them.
- **D590 [minor] 05a, 15, 139b:** the locked "Renovate" card takes the top-left grid slot in every shop for days. Make it a slim one-line row under the grid until the shop has ★★★.
- **D591 [minor] 245:** the confirm screen buries the payoff.
  - "2x income in Downtown" is the 5th line of a grey list, and the left column leaves a dead block under it.
  - It never says the rate falls first (for example "$87/s now → about $X/s, climbing to 2x").
  - Fix: put a 28 pt "2x" hero line under the title, and a rate line in the "Starts over" box.
- **D592 [minor] 243, 246, 248:** the moments start as half-empty cream cards ("+$0" on the first frame), and the HUD cash is dimmed under the scrim, so the coins land in the dark.
  - Fix: count from the first frame at a non-zero value, collapse the reserved banner/bark space until it is used, and lift the cash pill above the scrim.
  - Add rotating #FFE08A rays behind the plaque or box (Monopoly GO).
- **D593 [minor] 242, 248, 240:** the sidewalk's COUNTER card reads "2.3→2.3K", so the buy looks worthless. When the abbreviated pair is equal, show the gain instead ("+90/min").
- **D595 [minor] 240:** at Industrial III the boiler and the anvil table stand in the middle of the floor in the walk lanes and read as obstacles. Move them against the back wall beside the pegboard.
- **D597 [minor] 142:** on the Flagship pan, the "×104 · +$84…" pop is cut off at the right edge. Clamp it to [8, width − pill width − 8].
- **Carried:**
  - D577 (230, Uptown side wall still clapboard).
  - D572 (211, van over its sign).
  - D586 (227b, unchanged).

DESIGN NOTES:
- **D573 [minor]:** carried (214).
- **D594 [minor] 101:** the Starter Pack card has rows for diamonds, 2x and the awning but none for its "$7K in cash", the first thing the blurb lists. `store.starter.item.cash` is unused.
- **D570 [minor, needs-owner]:** "≈ $302K at your shop's pace" still makes a value claim on a paid item (101).
- **D596 [minor] fixtures:**
  - Shot 50 is now a Downtown interlude, not the order success (new interludes fire on old saves), so the order moment is unreviewed.
  - Also shoot each moment's end frame (bark, button, a coin mid-flight), an ambient bark, and the confirm screen at 375 wide.
  - Shots 04 and 148 tap under the coach's goal-bar step, so `earned_after_play` ($3) undersells the first 20 s.

FUN AND RETENTION:
1. **[major] D588:** the new 4 h gift is the session's cleanest reason to come back, but the first one (at 2 min) is easy to miss. Monopoly GO never lets a free reward sit unseen.
2. **[minor] Next-gift timer:** `freeGiftIn` is shown nowhere, so a player who has just claimed sees no "next gift in 3 h 58 m". AFK Journey shows a countdown on its chest. Put a small timer on the HUD gift button while the gift is not ready. (Folded into D588's fix; not a separate row.)
3. **[minor] D591:** renovation is a real long-term goal, and the locked card says "Earn all three stars first". The confirm screen should sell the 2x as hard as Balatro sells a multiplier.
4. **First 60 s (holds):** the tutorial reaches the first serve, the cash pop and "Save $22 for a faster oven". Marco at $150 is about 40 s of income at $4/s (249). D495 is closed.
5. **Layer spread (holds):** session 1 shows none of the rival, Game Day, boats or cameo (03, 04, 163, 164, 178, 249). Suburbs ★ has Game Day but no rival (05), and ★★ has the rival (79, 211). D493 is closed. Its side effect is G124.

FIXED SINCE LAST REVIEW: D564 (64b now reads "$811M"; no Qa form), D493, D495.
STILL OPEN FROM LAST REVIEW: D577, D586, D572, D573, D570.

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| G124 | bug | U | 175c, 178i / goal-model.ts | Ch 8 "Beat MegaSlice" at Suburbs ★, rival needs ★★; show the gate on the row, Go opens that star's card |
| G125 | bug | E | 238 / engine/pipeline.ts secs | "Still baking · 1.5 s"; whole seconds (ceil) |
| D587 | major | S | 233-235 vs 242 / renovation-art.ts | Downtown I-III barely changes; one large surface per tier: wainscot, wood floor, brass counter and light pools |
| D588 | major | U | 178, 242, 116 / storefront gift | 15 pt box, gift.hint unused, golden pie also "gift"; show hint and pointer once, box 1.5x with "!", rename line |
| D589 | minor | U | 244, 139b / hood tabs | Gold stars on gold active tab vanish; ink outline or cream chip behind |
| D590 | minor | U | 05a, 15, 139b / reno-ui.tsx | Locked Renovate takes top-left grid slot for days; slim row under the grid until ★★★ |
| D591 | minor | U | 245 / reno-ui.tsx | 2x payoff buried, dead left column, no rate-drop line; 28 pt "2x" hero, rate line in Starts over |
| D592 | minor | U | 243, 246, 248 / reno-ui.tsx | "+$0" first frame, empty card half, HUD dimmed under coins; non-zero start, collapse reserves, lift cash pill, rays |
| D593 | minor | U | 242, 248 / sidewalk-model.ts | "2.3→2.3K" shows no gain; show "+90/min" when abbreviated ends match |
| D594 | minor | N | 101 / store-model.ts | Starter Pack has no cash row; use store.starter.item.cash |
| D595 | minor | S | 240 / renovation-art.ts | Industrial boiler and anvil stand in walk lanes; move against the back wall |
| D596 | minor | U | 50, 246, 248 / fixtures | Shot 50 now an interlude; shoot moment end frames, coin mid-flight, ambient bark, confirm at 375 |
| D597 | minor | U | 142 / floating pops | Flagship pan pop clipped at right edge; clamp to screen |
| D577 | minor | S | 230 / facade-marble | Side wall still clapboard at 1x; gray veins per panel, drop clapboard lines on this theme |
| D586 | minor | U | 227b / tab strip | Half set invisible outside the tab; "2/4" chip on the hood tab |
| D572 | minor | S | 211, 05 / rival-scene.tsx | The van drives behind its sign and reads "MEGASLICE" twice; keep the van out of that segment |
| D573 | minor | U | 187, 214 / report-model.ts | Strip reads "Missed 0/min · Tips up" during a walk-out; count walk-outs as missed |
| D570 | minor | N | 101 / store-model.ts productChips | Paid Starter value claim "≈ $302K"; drop it or use plain words. needs-owner |

Next IDs: G126, D598
