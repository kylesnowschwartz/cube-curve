# How the page works out its figures

## The measures

| Measure | What it counts |
|---|---|
| Win rate in hand | Games won, out of the games where the card was in the opening hand or drawn later |
| Win rate in deck | Games won, out of the games where the card was in the main deck |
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

The page splits the cards on screen into tiers. The strip along the top of
each chart names the tiers.

The Tiers choice starts at Auto. Auto makes each tier as long as it can while
no two cards in it are clearly different: every pair in the tier is inside the
doubt about the two cards (their two 9-in-10 ranges combined). A card that
stands apart gets a tier of its own. Auto gives at most 10 tiers; a view that
needs more gets a slightly wider margin.

A number from 2 to 7 gives that many tiers with the Jenks natural breaks
method, which keeps the cards inside each tier as close together as possible.
It can put clearly different cards in one tier.

The line between two tiers shows how far to trust the boundary:

- A solid line is a clear step. The gap between the two cards beside the
  boundary is larger than the doubt about them (their two 9-in-10 ranges
  combined).
- A dotted line is a soft boundary. The two cards beside it are closer than
  the doubt about them, so more games could swap them. Most boundaries in the
  middle of a colour are soft: the tiers there are a guide, not a fact.

## Decks

"Decks" counts a card's games only in decks of one colour or of one colour
pair, so a card is compared with the other cards of the decks that play it.
The pick figures do not change: they are from all drafts. One kind of deck
has fewer games, so more
cards fall under the 200 games and the likely ranges are wider. The deck files
therefore cover all runs, whatever the Dates choice.

## Underrated/Overrated

Each card is placed by its average pick position (across) and by the chosen
measure (up). When the measure is the pick position itself, the chart uses
the win rate with the card in hand.

- The line is the usual result of a card taken at that point. It comes from
  every card of the cube, also when one colour is on screen. For each point
  it is a straight line fitted to the cards nearby, so it can bend.
- A card far above the line does better than the cards that drafters take at
  the same point: drafters take it too late. A card far below the line is
  taken too early for its results.
- A tint marks each side of the line, "Underrated" above and "Overrated"
  below, and the chart names the five cards furthest from the line on each side.
- A ring marks the cards with the highest wheel value (below).

## The chance to wheel

A card wheels when you see it in a pack, take another card, and find it still
in the pack when the pack comes back eight picks later. A pack has 15 cards
and a pod has eight drafters, so this can happen for picks 1 to 7.

The live card data has no count of wheels. It has two figures for each card
in the chosen dates: the average pick at which drafters take it (17Lands
calls it ATA, average taken at), and the average pick at which a drafter
last sees it in a pack (ALSA, average last seen at). The page estimates
the chance from both:

    chance = 1 / (1 + exp(-(base + taken × average pick + seen × average last seen)))

There is one `base`, one `taken` and one `seen` for each of the seven picks.
They were fitted to real wheels in the 17lands public draft records of the
2025 run of the cube: 48,152 drafts, with 1.2 to 1.9 million sightings for
each pick. The error is measured on cards that the fit did not use.

| Seen at pick | Real wheel rate, all cards | Estimate off by, middle card | Estimate off by, 9 cards in 10 | With the pick position alone: middle card, 9 in 10 |
|---|---|---|---|---|
| 1 | 50% | 2.3 points | 5.1 points or less | 2.9, 7.1 |
| 2 | 46% | 1.7 | 3.7 | 2.4, 5.7 |
| 3 | 42% | 1.1 | 2.8 | 2.6, 6.0 |
| 4 | 36% | 1.1 | 3.2 | 3.0, 6.6 |
| 5 | 30% | 1.6 | 3.9 | 3.3, 7.4 |
| 6 | 22% | 1.9 | 4.5 | 3.2, 7.7 |
| 7 | 13% | 1.4 | 4.1 | 2.5, 6.0 |

- The last-seen figure carries most of the information: a card that wheels
  often is last seen late. With the pick position alone, two cards taken at
  the same point get the same chance, also when one of them goes late in
  most pods and early in a few.
- A simpler model that needs no fitting (each other card in the pack is
  better with a fixed chance) was far too steep: for a card seen at pick 5 it
  gave 11% where the real rate was 30%.
- The curve cannot give 0. For a card that drafters take first it gives
  about 2%, which is inside the error of the estimate. In the 2025 records
  such a card did not wheel: 374 drafters passed a Time Walk at pick 1, and
  it came back to none of them. The page therefore shows a chance below 3%
  as "< 3%", which stands for "probably does not wheel".
- The inputs are from the chosen dates, so the chance changes with the
  Dates choice. The constants come from the 2025 card
  list and drafters. `just wheel-check` counts the real wheels again and
  prints the constants (it needs `just fetch-public`).

## Wheel value

    wheel value = chance to wheel when seen at pick 1 × (win rate − average)

The win rate is the chosen one (in hand or in deck), adjusted when the
adjustment is on. The average is that of the cards on screen. The result is
in points of win rate, and it is 0 for a card at or below the average.

- The Table shows it as a column for the two win rates, and sorts by it when
  the reader presses the column's name.
- The Underrated/Overrated chart rings the five cards with the highest
  value.
- It is a product and not a ratio: a ratio is highest for a weak card that
  always wheels.
- It has no likely range. The page does not combine the error of the wheel
  estimate with the range of the win rate.

## By deck

A card's win rate over all decks mixes the card with the decks that play it.
Red-white decks win far more games than the other colour pairs, so a card
that mostly red-white decks play has a high win rate, also when it is an
average card of that deck. The By deck tab takes the decks out.

    average of a kind of deck = wins / games, summed over the cards of that deck
    cell      = the card's win rate in that deck − the average of that deck
    average card in those decks = Σ (the card's games in a deck × that deck's average) / the card's games
    difference = the card's win rate in those decks − the average card in those decks

- The page names the three figures "Card win rate", "Average card in those
  decks" and "Difference", under the heading "In the decks that play this
  card". The three stay together in the table, the hover card and the Compare
  tab: readers did not understand the difference when it stood alone.
- A card can have a figure in a deck of another colour. Such decks splash
  the card; the cell's note says so.

- The decks are the 15 kinds that 17lands gives figures for: one colour and
  each colour pair, over all runs. `scripts/live.py` writes the games and
  wins of each card in each kind to `web/data/by-deck.json`.
- A cell needs 200 games of the card in that kind of deck, and a win rate
  from 17lands: 17lands gives no rate for some small samples, also above 200
  games. A kind of deck has a column when it holds a tenth of the covered
  games of one card on screen. With
  four cards or fewer on screen, each kind of deck that counts in a row's
  figures has a column.
- Each cell has a colour: one colour above the average and one below it.
  The strength of the colour is the size of the gap, up to 4 points, so the
  cells read as a heat map. The weight of the figure is the certainty: heavy
  when the gap is outside the 9-in-10 margin of the card's rate (1.645
  standard errors), grey when it is inside. A gap inside the margin has less
  than half the strength of colour.
- More cells are below the average than above it. One cause is that a card
  with many games counts more in the average of its deck, and the cards
  with many games are the better cards.
- "Add a card", or the box beside a name, puts a card among the reader's
  cards. Those are the first rows, under "Your cards", whatever the Cards
  choice; the cards of the Cards choice follow under "Other cards". "Hide
  the other cards" leaves the reader's cards only. One of the reader's cards
  with too few games for the chosen win rate keeps its row, with no figures.
  The list has no limit and is apart from the four cards of the Compare
  tab; Shift-click on a
  name adds the card there. The hover card of a marked card outside the
  Cards choice gives its rank among every card. Pointing at
  a name shows the card's picture beside the table, and a press on the name
  opens the hover card under the row: the full hover card would cover the
  rows that the reader compares.
- The tab has one box for names, "Add a card", which looks through every
  card. "Find a card" is hidden here, as in the Compare tab.
- The rows come from `by-deck.json` alone, so the Dates and Decks choices do
  not change them. A card that the chosen file does not have, such as a card
  that no deck of the chosen colours played, still has its row; its hover
  card then has the picture and the By deck figures only.
- An order by a kind of deck stays chosen when a Cards choice takes that
  column away. The table is then in its first order, and goes back
  to the chosen order when the column comes back.
- The rates are not adjusted for sample size. The margin does that job here:
  a cell from few games has a wide margin, a grey figure and a weak colour.
- "Games covered" is the share of the card's games that have a cell. The
  rest are in decks of three or more colours, or in a kind of deck with too
  few games or no rate from 17lands. The middle card has about two thirds of its games covered. Below
  one half, the page marks the figures.
- The measure is the win rate in hand, or the win rate in deck when that is
  the chosen measure. The Dates and Decks choices do not change this tab.
- The hover card and the Compare tab show the three figures of the row for
  each card, on the same measure as this tab.
- A card that makes its deck good counts against itself: its own wins raise
  the average that it is set against. The figures cannot show this.

## Compare

The Compare tab sets two to four cards side by side. Add a card by name, or
hold Shift and click it in a chart or in the table.

- The figures are against every card of the chosen dates and decks, whatever
  colour "Cards" shows. They follow "Adjust for sample size".
- The summary says that one card is clearly higher when the difference in
  win rate in hand is larger than the 9-in-10 margin of that difference, the
  same test as a solid tier line. Otherwise it says that the data does not
  separate the two cards.
- "Seen at pick" sets the pick for the chance to wheel in the summary and
  in the table.

## Dot colours

Each dot has the card's colour identity. A card of several colours is a disc
cut into equal slices, one for each colour. A card of no colour is grey. A
land takes the colours of the mana it makes.

## The curves

- The solid curve shows where the cards bunch up along the axis.
- The dashed curve is the bell curve with the same average and spread as the
  cards. Where the solid curve leaves it, the cards are not spread like a
  bell: for example, a separate bump of very strong cards.

## Where the code is

| File | What it holds |
|---|---|
| `cards.blood` | The data file's format and the four measures |
| `stats.blood` | The adjustment, the tier split, the density curve, the dot stacking, the local line, the wheel estimate |
| `chart.blood` | The summary figures, the three charts and the wheel chart (SVG), and the table (HTML) |
| `web.blood` | The one function that the page calls |
| `web/cubecurve.js` | Loads the WebAssembly module and passes bytes in and out |
| `web/app.js` | The choices, the tabs, the card search, the hover card, the Compare view and the By deck table |
| `scripts/live.py` | Turns the live 17lands card data into the files that the page loads |
| `scripts/wheel_check.py` | Counts real wheels in the public draft records, to check and fit the wheel estimate |
| `scripts/summarize.py` | The same for the 17lands public dataset files |
