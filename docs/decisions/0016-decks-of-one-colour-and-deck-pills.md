# 16. Decks of one colour are included, and deck colours are chosen with pills

Status: accepted, 2027-01-01

## Context

The Decks choice was a drop-down list of the ten colour pairs. It had no
decks of one colour, because the download stopped at the pairs. Decks of one
colour are common enough to chart: over all runs, a card in blue decks has up
to 28,973 games, and a card in red decks up to 5,713. A list of fifteen
entries is also slow to read, and the page already uses pills for the cards'
colours.

## Decision

The download also gets the decks of each single colour, over all runs. The
Decks choice is a row of pills: All, White, Blue, Black, Red, Green. A press
turns a colour on or off. One colour shows the decks of that colour, and two
colours show the pair. A third colour replaces the colour that was chosen
first. "All" is on when no colour is.

A choice of deck colours also sets Cards to All. A deck plays cards of every
group, and the group that was chosen before can have no card with enough
games in those decks.

## Rejected

- **Fifteen pills, one for each kind of deck.** They fill two rows, and a
  pair still needs a search through the row.
- **Shift-click for the second colour, as on the Cards pills.** A pair is the
  usual choice for decks, so it must not need a key.
- **Decks of three colours.** Ten more requests to 17Lands for each update,
  and no reader has asked for them.

## Consequences

- An update makes 20 requests to 17Lands: five date choices, five colours
  and ten pairs.
- Decks of one colour have fewer games. With win rate in hand, the ranked
  cards and the Auto tiers are: white 105 and 6, blue 228 and 10, black 73
  and 4, red 68 and 3, green 159 and 8.
- The Decks pills and the Cards pills look the same and work differently:
  Decks turns colours on and off, Cards needs Shift for a second group. The
  hint under each row says which.
