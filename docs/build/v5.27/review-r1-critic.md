# v5.27 review r1 (critic)

Review set: 23 shots marked changed/new. Reviewed: 05c, 17, 48, 49, 57, 58, 59b, 84b, 106, 108, 149, 178h2, 180, 221 (changed) and 250 (new), each against `prev/`. The seam-noise shots 24, 104, 105, 29, 30, 30b, 31, 31b were skipped as instructed. Full-size files opened: `57-city-stars-boston.png` in v5.27 and v5.27-base (crop around the Boston label and the Waterfront ring). No reference shots were opened; this build adds no features.
Report: `loaded: true`, `errors: []`, cash after play $3.

VERDICT: SATISFIED
SUMMARY: All four R12 fixes show in the pixels. The rays on the Coming soon card now turn about the crown logo, the city map fills the full 393 pt width, the toast sits under the order or offer chip, and the toast names now come from the content tables. Apart from the sheet height change that the card intended, no shot shows a change outside R12. The only open notes are three minors: two carried and one new, found in code.

BLOCKERS:
- none

BUGS:
- none

VISUAL DESIGN:
- D603 [minor] [index.tsx:563 / banner-stack.tsx:27] The toast now hangs at `stackTop(chipUp) + 4`, and the endgame banner stack (attack banner, event banner) hangs at the same `stackTop(orderUp)`. When a banner is open, the toast sits on it, just as it used to sit on the order chip. No shot shows this. The fix: when the stack holds a banner, add the stack's measured height to the toast's `top`, or place the toast in the lane under the stack.
- D505 [minor] carried (81 and 136 are both `same`).
- D599 [minor] carried (29 and 30b are seam-noise skips and 250-renovation-moment-end is `same`, so the letter-x strings are unchanged).

Checks on what the task asked for:
- **Rays (58-boston-card.png):** In prev, the rays met about 60 pt right of and below the crown, near (258, 290). Now they meet at the logo's centre, about (196, 222), and the burst sits symmetrically behind the crown. The code `raysOffset(box) = -(640 − box)/2` gives −195 for the 250 pt title logo, so the title card is unchanged (00 is `same`), and −255 for the 130 pt Coming soon logo. Fixed.
- **City map (05c, 17, 57, 59b, 106, 108, 178h2, 180, 221):** The map now runs edge to edge, so the side gaps of about 10 pt in prev are gone. The scaling is uniform and nothing moved relative to anything else (I checked the Boston label against the Waterfront ring at full size; their spacing is the same as in base). The cost is that the list below starts about 33 pt lower, so in 05c the Uptown row is now below the fold. The list scrolls, so this is acceptable. Fixed.
- **Toast and chip (48, 49, 149, 250):** In prev 48, "A gift box waits in your shop. Tap it!" covered Coach Dale's offer text and the Accept button. Now it sits 4 pt under the chip, over the roof line and clear of the "Rosa's · Suburbs" sign. `chipPhase` counts an offer as well as an active order, so both cases are covered. In 250, "Oven grade: need $21.6K" sits under the active chip. Fixed. See D603 for the case of the banner stack.
- **Table names (code):** `buyDecor` now uses `DECOR[kind].name`, so the toast says "Wall Decor" instead of "Walls". `UPGRADE_NAMES` now reads `STATIONS[].name` and `HEAD_TITLE`, so "Prep" becomes "Prep Cooks". The drawer titles were already "Prep Cooks" and the rest, so 05a is correctly `same`. Fixed. No reviewed shot shows a decor or station toast, so this is confirmed from code only.
- **84b-zones-drones.png:** This is the change R12 step 3 asked for (`sheetMaxHeight` replaces 88%), not an unexplained change. With 0 insets the sheet now spans y 62–838, so the line "Drones fly straight. Every zone is next door." is fully visible; in prev it was clipped under the Close button. On a phone with 59/34 pt insets, the sheet is capped about 93 pt shorter and stays clear of the Dynamic Island. This is an improvement.

DESIGN NOTES:
- None new. This is a cleanup build with no flow or economy changes.

FUN AND RETENTION:
- No change this round. This build adds no features and changes no flow or economy, so last round's assessment stands. The only change a player will notice is that the Coming soon finale now reads as a centred burst behind the crown. That is closer to the celebration framing in *Monopoly GO!*, where the reward stays at the exact centre of the radial burst. The first-session hook and first reward remain parked (D493, D495) until v5.25.

FIXED SINCE LAST REVIEW: n/a (no open note was a target of this card; R12's four fixes were audit findings with no note IDs)
STILL OPEN FROM LAST REVIEW: D505, D599 (D493, D495 parked)

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| D603 | minor | U | index.tsx:563 / banner-stack.tsx:27 | Toast and endgame banner stack both hang at stackTop; drop the toast below the open banner's measured height |
| D505 | minor | U | 81, 136 / stack-model.ts | Golden pizza and banner still peek around the recipe card edges; hide them fully while the card is up |
| D599 | minor | U | 250, 29, 30b / moment-ui.tsx:143 | "4x income" and "2x 13m" still use a letter x; route through multiplierText ("×4") |
| D493 | parked | E | first session | Hook in the first 60 s (parked until the economy refit) |
| D495 | parked | E | first session | First reward (parked until the economy refit) |

Next IDs: G127, D604
