VERDICT: SATISFIED
SUMMARY: report.json is clean (loaded, no errors). Of the eight open rows, G126, D586, D600, D601 and D602 are fixed in the pixels, and D573 is closed as a stale fixture. D599 and D505 stay open as minors, which is within the gate.

Shots opened (half size): 106-franchise-confirm, 107-franchise-moment, 227d-set-chip-tab, 179b-step8-story-tab, 250-renovation-moment-end, 175d-story-go-bid, 192-report-coach-strip, 214-short-drivers-walkout, 136-tutorial-frame, 83-zones-locked. No full-size opens.

BLOCKERS:
- none

BUGS:
- none. G126 is fixed (below).

CHECK-FIRST VERDICTS
- G126 (106, 107): FIXED. The confirm card reads "Every pizza, in every city: ×1 → ×342" and the moment reads "×342 on every pizza". Both use the real × sign, with no "+34090%". In 107 a confetti piece sits over the "x342" glyph (the "3409" count line). That is transient juice, not a note.
- D586 (new 227d): FIXED. The main screen frames the Suburbs hood tab with the red "2/4" chip under the "$101/s" line, and the shop is visible below it. At half size the chip is about 10 pt, which is legible.
- D601 (179b): FIXED. The coach bubble is now pinned to the bottom. Close, the Story/Daily/Weekly tab row and the "Go" button are all uncovered, and the chapter blurb is one line. The 220 shot is pixel-identical to 179b (both 13.481%), so it shares the fix.
- D599 (250): STILL OPEN. The hero number is "×4", but the sentence under it still reads "Gold plaque in Downtown! 4x income" with a letter x. The moment-ui.tsx:143 path is not routed through multiplierText. I did not re-check shots 29 and 30b ("2x 13m"), which are pixel-identical to last round, so I carry them forward.
- D505 (136): STILL OPEN. With the "New recipe" card up, a gold banner or pizza edge still pokes out behind the card's left edge at about y=210, and the gold-trimmed shape at the right edge peeks out too. The card is not fully hiding them.
- D602 (175d, 192): FIXED. In 175d the goal bar now shows the actionable "Ch 12 · Win the Pier 9 auction" row, not the 2% grind. In 192 it shows "Ch 3 · Read the Downtown shop report". Both rows are actionable.
- D573 (214): CLOSE, fixture premise stale. The shot is named "short drivers walkout", but it shows a normal shop with "Missed 0/min" and no walk-out in the scene. No strip/scene disagreement can be seen, so this fixture cannot demonstrate the row. I am closing D573 as not verifiable from pixels. Fixture note for the owner of 227_u6 or the fixture script: if the share-one-view-per-tick change is wanted tested, the fixture must actually produce a walk-out. That is not a gate item.
- D600 (82, 83): FIXED. 83 shows "−40% · −50%" with a matching minus sign. The "Pays +40% · +30%" rows are consistent.

VISUAL DESIGN:
- D505 [minor] Recipe card still lets the golden pizza and banner show at its edges (136). Carried.
- D599 [minor] Letter "x" in plaque sentence (250) and "2x 13m" boosts (29, 30b). Carried.
- Nothing new on changed shots. The 104/105/23/24/38/82/84b/177/178j/209 diffs are all under 0.5% (header and goal-bar text drift), and I saw no regressions.

DESIGN NOTES:
- Carried, nothing new. Goal-bar copy changed on many shots (0.3-0.5% diffs), and every one still reads cleanly.

FUN AND RETENTION:
- D493 and D495 are parked (first-session hook and first reward). They are not raised again.
- No new retention notes. The Tasks sheet in 175d still gives a clear next goal (Go button) and a "Coming up · Chapter 13" teaser.

FIXED SINCE LAST REVIEW: G126, D586, D600, D601, D602, D573 (closed as stale fixture)
STILL OPEN FROM LAST REVIEW: D505, D599 (parked: D493, D495)

## Open notes
| ID | sev | owner | where | fix |
| --- | --- | --- | --- | --- |
| D505 | minor | U | 81, 136 / stack-model.ts | Golden pizza and banner still peek around the recipe card edges; hide them fully while the card is up |
| D599 | minor | U | 250, 29, 30b / moment-ui.tsx:143 | "4x income" and "2x 13m" still use a letter x; route through multiplierText ("×4") |
| D493 | parked | E | first session | Hook in the first 60 s (parked until the economy refit) |
| D495 | parked | E | first session | First reward (parked until the economy refit) |

Next IDs: G127, D603
