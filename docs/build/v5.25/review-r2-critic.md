# Review r2 (critic), v5.25-r2

VERDICT: NOT SATISFIED
SUMMARY: The report is clean (loaded, no errors), and the gift box, the gold-star chips, the Downtown renovation surfaces, the Starter Pack and the "Still baking" seconds are all fixed in the pixels. G124 is only half fixed: the Suburbs ★★ gate drops off the goal bar whenever the Game Day chip shares the top row, so the bug stays open, and the Flagship pop is still cut off.

Shots opened at half size: 242 (and prev), 178, 244, 245, 139b, 15, 05a, 235, 233, 234, 240, 178i, 175c, 238, 142, 101, 250, 248. Crops of 235 and 244 taken from the full-size files.

## Check first
- **D588 fixed (242, 178, 142).**
  - The in-shop gift box is about 25 pt, with a red "!" badge, and sits where the eye lands.
  - The hint toast "A gift box waits in your shop. Tap it!" shows at the top.
  - The golden pie now says "Hot one, cara. Tap it!" (233, 235), so the two no longer share a word.
- **D589 fixed (244).** The stars sit on a cream chip and read clearly on the gold active tab.
- **D590 fixed in 05a, 15 and 139b.** The locked Renovate card no longer takes the top-left slot. I did not see the slim row, because it is below the fold. At ★★★ (244) the card is first, as intended.
- **D591 fixed (245).** The "2x income in Downtown" hero line is in green, and the Starts-over box says "Income $87/s → $15/s at first". The left column is still a little shorter than the right, which is fine.
- **D592 fixed (248, 250).** The HUD cash is lifted above the scrim and the coin lands on it. The 250 end frame shows the bark and the button.
- **D593 fixed.** COUNTER now reads "+73/min" (242, 235).
- **D594 and D570 fixed (101).** The Starter Pack has a "$7K in cash" row, and the "≈ $302K" claim is gone.
- **D595 fixed (240).** No boiler or anvil stands in the walk lanes.
- **D587 fixed.**
  - 233 adds the green wainscot and a brass plaque.
  - 234 adds a scooter and a new plaque.
  - 235 has the wood floor, brass counter, statue and mosaic, so III is a clear payoff.
  - The lamp pools on the wood in 235 are barely visible (D598).
- **D596 partly fixed.**
  - 250 adds the end frame.
  - The Renovate confirm at 375 wide is not in the set.
  - A coin mid-flight is in 248.
  - I carry the fixture note.
- **G125 fixed (238).** "Still baking · 2 s".
- **D597 still open (142).**
  - The "×104 · +$84…" pop is still cut at the right edge. The pill's right end runs past x=393.
  - The clamp does not use the pill's real width.
- **G124 half fixed.**
  - 242, 238 and 233 show "Ch 8 · Beat MegaSlice ★★ Suburbs ›".
  - 05a, 175c, 178i and 15 show the bar without the gate, because the Game Day or Rating chip takes the room. These are the Suburbs ★ shots, where the gate is shut.
  - 175c's Story row does say "Earn 2 stars in Suburbs first", so the list is right and the bar is wrong.
  - Fix: when the amount does not fit, use `tiny` ("Ch 8 · ★★ Suburbs") or drop "Beat" so the gate always shows.

## BUGS
- G124 [05a, 175c, 178i / goal bar] The gate text is dropped when a Game Day or Rating chip narrows the bar → show the "★★ Suburbs" gate at every width.

## VISUAL DESIGN
- D597 [minor] 142: Flagship pop clipped at the right edge. Clamp the pill with its measured width.
- D598 [minor] 235, 234: Downtown II keeps the red/white checker floor, so I → II is only a plaque and a scooter. The lamp pools on the III wood are faint. Add a warm #FFE08A 25% ellipse under each lamp and a floor tint at II.
- D577 [minor] carried (230): Uptown side wall is still clapboard.
- D572 [minor] carried (211): the van drives behind its sign.
- D586 [minor] carried (227b): the half set is invisible outside the tab.

## DESIGN NOTES
- D573 [minor] carried: "Missed 0/min · Tips up" during a walk-out (214).
- D596 [minor] The confirm screen at 375 wide is not shot yet. Shot 50 is still the interlude, not the order success.

## FUN AND RETENTION
- The next-gift timer is not on the HUD gift button, which only shows a dot. [minor] AFK Journey counts down on its chest. Add "3h 58m" to the button while the gift is not ready. This is the same fix as the old D588 item.
- The gift cadence now holds. The box is visible, the hint is clear and the claim moment pays out with coin flight. [Fine]

FIXED SINCE LAST REVIEW: D587, D588, D589, D590, D591, D592, D593, D594, D595, D570, G125
STILL OPEN FROM LAST REVIEW: G124 (half), D597, D596 (half), D577, D586, D572, D573

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| G124 | bug | U | 05a, 175c, 178i / goal-model.ts, game-ui | Gate "★★ Suburbs" drops from the bar when Game Day/Rating chip narrows it; use tiny text at narrow width |
| D597 | minor | U | 142 / floating pops | Flagship pop still clipped at right edge; clamp with measured pill width |
| D598 | minor | S | 234, 235 / renovation-art.ts | Reno II keeps checker floor; lamp pools on III wood faint; add warm ellipses and a II floor tint |
| D596 | minor | U | 50, 245 / fixtures | Shot 50 an interlude; confirm at 375 wide not shot |
| D577 | minor | S | 230 / facade-marble | Side wall still clapboard at 1x; gray veins per panel, drop clapboard lines |
| D586 | minor | U | 227b / tab strip | Half set invisible outside the tab; "2/4" chip on the hood tab |
| D572 | minor | S | 211, 05 / rival-scene.tsx | The van drives behind its sign and reads "MEGASLICE" twice; keep it out of that segment |
| D573 | minor | U | 187, 214 / report-model.ts | Strip reads "Missed 0/min · Tips up" during a walk-out; count walk-outs as missed |

Next IDs: G126, D599
