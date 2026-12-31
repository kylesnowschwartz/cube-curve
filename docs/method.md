# How the page works out its figures

## The measures

| Measure | What it counts |
|---|---|
| Win rate with the card in hand | Games won, out of the games where the card was in the opening hand or drawn later |
| Win rate with the card in the deck | Games won, out of the games where the card was in the main deck |
| Main deck rate | Games with the card in the main deck, out of the games where the drafter owned it |
| Average pick position | The average pick number at which drafters took the card. Lower is better. |

A card needs 200 games (or 50 picks) to appear. The first summary figure says
how many cards were left out.

## Adjusted for sample size

A win rate from few games is mostly chance. The page moves each card toward
the average of all cards in the cube. A card with few games moves far, and a
card with many games hardly moves.

- The page measures how much the win rates differ between cards, and takes
  away the part that chance alone would produce. What remains is the real
  difference between cards.
- Each card keeps a share of its distance from the average. The share is the
  real difference divided by the real difference plus that card's own chance
  error.
- The "likely range" is the range that holds the card's true value 9 times in
  10, after the adjustment.
- The adjustment uses every card in the cube, so a card has the same value
  whichever colour is on screen.

Switch the adjustment off to chart the measured values.

## Tiers

The page splits the cards on screen into tiers so that the cards inside each
tier are as close together as possible (the Jenks natural breaks method). A
tier boundary therefore sits at a gap in the data, not at a fixed rank or a
fixed win rate. The strip along the top of each chart names the tiers.

## Dot colours

Each dot has the card's colour identity. A card of several colours is a disc
cut into equal slices, one for each colour. A card of no colour is grey. A
land takes the colours of the mana it makes. Six digital-only cards are not in
the 17lands card list; the page draws them grey.

## The curves

- The solid curve shows where the cards bunch up along the axis.
- The dashed curve is the bell curve with the same average and spread as the
  cards. Where the solid curve leaves it, the cards are not spread like a
  bell: for example, a separate bump of very strong cards.

## Where the code is

| File | What it holds |
|---|---|
| `cards.blood` | The data file's format and the four measures |
| `stats.blood` | The adjustment, the tier split, the density curve, the dot stacking |
| `chart.blood` | The summary figures, the two charts (SVG) and the table (HTML) |
| `web.blood` | The one function that the page calls |
| `web/cubecurve.js` | Loads the WebAssembly module and passes bytes in and out |
| `web/app.js` | The choices and the hover card |
| `scripts/summarize.py` | Counts the 17lands files into the two files that the page loads |
