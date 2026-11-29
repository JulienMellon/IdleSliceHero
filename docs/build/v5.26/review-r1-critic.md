# v5.26 r1 critic review

VERDICT: NOT SATISFIED
SUMMARY: The cleanup mostly holds. Shot 50 is now the real order-success frame, the rival stands on the far kerb, bubbles are clamped, the cold line is frosted, the title card is 1.8 / 3 s, and no multiplier shows ".0". The new shared multiplier formatter breaks the franchise screen ("×1 → +34090%"), and three carried minors (D573, D505, D586) are still not fixed in the pixels.

Shots opened at full size: 76, 05, 227b, 214, 81, 136, 145, 146 (the check-first shots that are `same`, plus details too small at half size).

Check first:
- **D481 (76, 05):** holds. The MegaSlice shop stands on a pale far-pavement slab below the road (76), about 75 pt wide, not on the asphalt. Closed.
- **D586 (227b):** not verified. 227b is pixel-identical and only shows the Shop Style list; no shot shows the hood tab with the "2/4" chip. The code exists (`shop-ui.tsx:186`, `set-chip-model.ts`), but the pixels don't show it yet. Still open.
- **D505 (81):** partly fixed. No Dale banner is shown now. However, the faded golden pizza (box, "Hot one, cara. Tap it!" pill, "0/5" pips) still draws over the recipe card's icon and the "T" of "The Right Net" (81). In 136, a yellow banner pokes out 20 pt on both sides behind the "Manager's Special" card. Still open.
- **D573 (214):** not fixed. 214 is pixel-identical and still reads "Missed 0/min · Tips up" while a guest walks out at the door.
- **S110:** holds in code (`home/scenes/waterfront.ts:146-147` `unlessSeen: 'waterfront-hire'`). **S111:** holds (250: "Gold plaque in Downtown! 4x income"). **C219** (`moment-model.ts:55,117`) and **U27** (`story-save-section.tsx:63-64`) hold in code.
- **Report coach after S89 (192-194):** it runs and spotlights the strip, then the Ovens bar, then the demand block. The goal bar now reads "Serve 941 pies in Downtown" during the lesson (see D602).
- **Title card:** `TITLE_MS = { seen: 1800, first: 3000 }` (title-card.tsx:19). Holds.
- **Multipliers:** no trailing ".0" anywhere in the set (82, 83, 84b, 16, 62b "+50%"). The franchise screen regressed (G126).

BLOCKERS:
- none (report: loaded true, errors []).

BUGS:
- G126 [106, 107 / multiplier.ts, franchise-model.ts] The franchise confirm reads "Every pizza, in every city: ×1 → +34090%", and the moment reads "+34090% on every pizza". The arrow compares a multiplier with a percent, and a five-digit percent with no separator is unreadable on the biggest decision in the game. Last round it read "×1.0 → ×341.9". Expected: `multiplierText` rounds any m ≥ 10 to a whole "×342", keeps the percent only for 1 < m < 10, and never shows a decimal point.

VISUAL DESIGN:
- D573 [minor] (214, report-strip.tsx:50 vs storefront.tsx:369) The strip still says "Missed 0/min · Tips up" while the scene draws a walk-out. The scene builds its view at `game.lastSavedAt` (via `sharedReportView`), and the strip builds its own at `s.tickAt`. The walk-out symptom (and so `missedWhole`'s lift to 1) can differ between the two. Fix: both read one cached view per tick, then reshoot 214.
- D505 [minor] (81, 136) Nothing may sit on or behind a recipe card. The faded golden pizza and its pill draw over the card's title (81), and a yellow banner's ends show behind the card (136). Fix: `skyBehindReveal` hides the golden item and the banner outright (opacity 0, not faded) while the card is up.
- D586 [minor] (227b / fixture 227_u6.py) The "2/4" hood-tab chip is in code but in no shot. Fix: add 227d, a main-screen shot of Suburbs with 2 of 4 Mudhens pieces, framing the tab strip.
- D599 [minor] (250, 29, 30b / moment-ui.tsx:143, booster chips) The renovation moment shows "4x" and "4x income", and the boosters show "2x 13m" and "Start 2x 15m" with a letter x. Every sheet now uses "×". Fix: these pass through `multiplierText` (copy takes the bare number).
- D600 [minor] (82, 83, 84b / multiplier.ts) "Pays -40% · −50% oven time" mixes a hyphen with a true minus. Fix: `multiplierText` emits U+2212 "−" for negatives.
- D601 [minor] (179b, 220 vs prev) The "ON THE GOAL BAR" tag made the list 16 pt taller, so Nonna's step-8 bubble jumped to the top. It now hides the "Close ▼" button and the Story/Daily/Weekly row, and it sits 2 pt above the spotlight's yellow edge. Fix: keep the bubble at the bottom as in v5.25 (drop the chapter card's blurb during step 8 to make room), or leave 8 pt of clear space above the frame.

DESIGN NOTES:
- See D602 under FUN AND RETENTION. The goal-bar rule is a goal-visibility issue.

FUN AND RETENTION:
1. [minor] D602 (175d, 192, 175 / chapters.ts ordering) S89 now puts the first open row on the goal bar, and the first row is often a long grind. 175d shows "Serve 50K pies 901/50K" (2%) on the bar while "Win the Pier 9 auction · Go" sits one row below. 192 teaches the shop report under "Serve 941 pies". *Monopoly GO!* always leads with the nearest reward. Fix within the owner's rule: order each chapter's rows so the actionable or nearest-to-done row comes first (auction before "Serve 50K"), so "first row" is also the best next goal.
2. The first 60 s (D493/D495) stay parked. The tap feel (50: Dale card, coin stream to the cash), the always-something-to-tap loop (gift box, golden pizza, order chips in 248/248b), and the return reasons (Game Day timer, the "2x 13m" booster, the gift dot) are unchanged and adequate. No new [major].

FIXED SINCE LAST REVIEW: D596 (50 is now the order-success frame: Dale's "+$5.61K", coins to the cash), D481, D512 (145: the jam bubble sits inside x 393), D514 (146: the cold guest is inside the door above the strip, with frost marks), S110, S111, C219, U27
STILL OPEN FROM LAST REVIEW: D573, D586, D505 (re-opened: partial), D493 and D495 (parked)

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| G126 | bug | U | 106, 107 / multiplier.ts | "×1 → +34090%": m ≥ 10 reads whole "×342"; percent only below ×10; no decimal point |
| D573 | minor | U | 214 / report-strip.tsx, storefront.tsx:369 | Strip and scene read report at different `now`; share one view per tick so walk-outs never read Missed 0 |
| D505 | minor | U | 81, 136 / stack-model.ts | Golden pizza and banner draw over or behind the recipe card; hide them fully while the card is up |
| D586 | minor | U | 227b / 227_u6.py | Chip is in code but in no shot; add a main-screen shot framing the "2/4" hood tab |
| D599 | minor | U | 250, 29, 30b / moment-ui.tsx:143 | "4x", "2x 13m" use a letter x; route through multiplierText ("×4") |
| D600 | minor | U | 82, 83 / multiplier.ts | "-40%" hyphen next to "−50%"; emit U+2212 for negatives |
| D601 | minor | U | 179b, 220 / coach step 8 | Bubble now covers Close and the tab row; keep it at the bottom, trim the chapter blurb |
| D602 | minor | E | 175d, 192 / chapters.ts | Goal bar shows a 2% grind over an actionable row; order rows actionable/nearest first |
| D493 | parked | E | first session | Hook in the first 60 s (parked until the economy refit) |
| D495 | parked | E | first session | First reward (parked until the economy refit) |

Next IDs: G127, D603
