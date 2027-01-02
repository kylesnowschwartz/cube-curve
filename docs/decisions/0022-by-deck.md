# 22. A By deck tab sets each card against the average of its decks

Status: accepted, 2027-01-02

## Context

A card's win rate over all decks mixes the card with the decks that play it.
The average card of a red-white deck wins 59.7% of the games in which it is
drawn. The next colour pair is at 58.0% and the weakest is at 52.0%.
Lightning Helix, which mostly red-white decks
play, had the same win rate as Lightning Bolt, which every red deck plays.
Inside red-white decks Bolt was 2.7 points above Helix. A reader argued this
in a chat from experience. The page showed it only to a reader who set the
Decks choice and compared the cards by hand.

The mix of decks alone spreads the cards by 1.3 points of win rate, against
2.3 points for the cards themselves, and a rank order without it moves the
middle card 54 places.

## Decision

The page has a sixth tab, By deck. It is a table with one row for each card
on screen and one column for each kind of deck that plays those cards. A
cell is the card's win rate in that deck minus the average of that deck, in
points, with a tint when the gap is outside the 9-in-10 margin. The head of
a column has the deck's average. Three more columns sum the row: the card's
win rate in the decks that play it, the win rate of the average card in
those decks, and the first minus the second ("Difference"). The hover card and the Compare tab show the last two
for each card.

Three advisers (Claude, Codex and Gemini), each without the others' answers,
proposed this subtraction. Kyle asked for the grid form.

After a design review by the same three advisers, in turn, the tab got these
parts (2027-01-02):

- A box beside each name marks the card, and "Marked cards only" makes the
  marked cards the rows. Before, a reader could only set two cards side by
  side when one search text found both. The marks are a list of their own,
  with no limit. At first the box added the card to Compare, which holds
  four cards because of its wide columns and its four line patterns; a
  table row has no such limit, and Kyle asked for it to go.
- Pointing at a name shows the card's picture beside the table, and a press
  on the name opens the hover card. The full hover card covered six rows.
- The names stay in view when the table moves sideways. The table is as
  high as three quarters of the window.
- A column has the deck's letters and its average. A heading over the deck
  columns says what a cell is.
- Light mode has stronger tints, the weakest tint is 20%, and a figure
  outside the margin is heavier, so the tint is not the only sign.
- A card with less than half of its games covered is labelled "low".
- A second press on a column's name reverses the order.

## Rejected

- **A grid of the win rates themselves.** It shows one bright red-white
  column, which is the problem.
- **"Against its decks" as a fifth measure for every chart.** Two advisers
  proposed it. It covers about two thirds of a card's games and all runs
  only, so it cannot follow the Dates choice, and one number hides a card
  that is strong in one deck and weak in another. It can follow later.
- **A model that fits a value for each card and each deck together.** Its
  order agreed with the subtraction (correlation 0.998 in one adviser's
  test, which was not repeated), and a reader cannot check it by hand.
- **Rates adjusted for sample size.** The adjustment of the other tabs moves
  a rate toward the average of all cards. Here the reference is the deck's
  average, and the margin already marks the cells to trust.
- **The drawing in the Blood module.** The Compare tab is also drawn by
  `web/app.js`. The cost is that these figures have no unit tests.

## Consequences

- `scripts/live.py` writes one more file, `web/data/by-deck.json`.
- The tab does not follow the Dates and Decks choices, and it says so in a
  line above the table.
- `by-deck.json` carries each card's colour group, colours and types, so the
  rows need no other file. The first build took its rows from the Table tab,
  and a Decks choice then removed cards that no deck of those colours played.
  A card that the chosen file does not have keeps its row, and its hover card
  has the picture and the By deck figures only.
- A marked name that is no card of `by-deck.json` is dropped from the list,
  so the count beside "Marked cards only" is the count of rows.
- Decks of three or more colours are not in the data. The table shows the
  share of each card's games that it covers, and marks a card below one half.
- A card that makes its deck good is set against an average that its own
  wins raised.
- 17lands gave permission for the data on the page
  ([record 8](0008-17lands-data.md)). This tab shows figures worked out from
  that data, per kind of deck. Kyle has not asked 17lands about it.
- The three figures were first named "In its decks", "Its decks win" and
  "Against its decks". Kyle could not read the third, and a reader with no
  context read it as a match against an opponent. We tested 12 other labels
  on readers that saw one label each. No label was understood when the
  difference stood alone; each was understood beside the two win rates. So
  the names are plain ("Card win rate", "Average card in those decks",
  "Difference"), the heading says which decks, and the three always stand
  together. "Deckmates" was not a known word. "Average card wins" was read as
  the average of the whole cube.
- "How to read this" is one question, one worked example with example
  values, and one rule for a pick. The first text explained the formulas and
  the controls and had no example.
- The first build gave a colour only to a cell outside the margin, at 20% to
  45% strength. Kyle could not see the steps: +1.2 and +2.3 looked the same,
  and a small gap above the average looked like one below it. Now each cell
  has a colour, from 12% to 75% over 4 points, and the weight of the figure
  carries the certainty. A gap inside the margin has a weak colour, at most
  28%, so that a large gap from few games does not look like a finding.
- The first builds had three controls that changed each other: the Cards
  choice gave the rows, "Find a card" filtered them, and "Marked cards only"
  changed what both did. Kyle marked a card of another colour and could not
  see it beside the others. Now the tab has its own "Add a card" box, the
  reader's cards are the first rows whatever the Cards choice, and "Find a
  card" is hidden here so that the page never shows two boxes for names.
  "Marked cards only" is now "Hide the other cards".
