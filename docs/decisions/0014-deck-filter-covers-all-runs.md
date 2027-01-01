# 14. The deck filter covers all runs

Status: accepted, 2027-01-01

## Context

The Decks choice counts a card's games only in decks of one colour pair. The
deck files covered the last two weeks. One colour pair has a small part of the
games, so with red-green decks only 76 cards reached 200 games, a typical
9-in-10 range was ±1.9 points, and the cards differed by ±1.0 points. The
automatic tier count gave one tier.

## Decision

The file of each colour pair covers all runs of the cube, limited to the cards
of the current list. The Dates choice is fixed at "All runs" while a colour
pair is chosen.

## Rejected

- **Keep two weeks.** The ranges are wider than the differences between the
  cards, so the charts show mostly chance.
- **A file for each colour pair and each date choice.** 50 more requests to
  17Lands for each update, against 15 now.
- **A minimum of two tiers.** It draws a boundary that the data does not
  support.

## Consequences

- With red-green decks, 252 cards are ranked, the cards differ by ±2.5
  points, a typical range is ±1.7 points, and Auto gives 4 tiers. The ten
  colour pairs get 3 to 6 tiers.
- The deck figures include older runs, in which the other cards of the cube
  were partly different.
- An update still made 15 requests. The decks of one colour add five
  ([record 16](0016-decks-of-one-colour-and-deck-pills.md)).
