# 17. Wheel value is the chance to wheel times the win rate above average

Status: accepted, 2027-01-01

## Context

A drafter who sees two good cards in one pack wants to know which of them
will come back around the table (wheel). The page had the two facts apart:
the win rate, and the chance to wheel
([record 7](0007-wheel-estimate.md)). No figure joined them, so a reader
could not list the strong cards that are safe to pass.

## Decision

The page computes a wheel value for each card:

    wheel value = chance to wheel when seen at pick 1 × (win rate − average)

The win rate is the chosen one, in hand or in deck. The average is that of
the cards on screen. The result is in points of win rate. A card at or below
the average has the value 0.

The Table shows it as a column, and a press on the column's name sorts by
it. The Underrated/Overrated chart has a second scale with the chance to
wheel, and rings the five cards with the highest value.

## Rejected

- **A ratio of the chance to wheel to the win rate.** It is highest for a
  weak card that always wheels.
- **Negative values for cards below the average.** They carry no decision,
  and their order misleads: the weak card that wheels most often gets the
  lowest value.
- **A fifth entry in the Measure list.** Each measure there gets an
  adjustment for sample size, a likely range and tiers. The wheel value is a
  product of an estimate and a difference, and the page has no honest range
  for it.
- **A tab of its own.** The chance to wheel comes from the average pick
  position alone, so a chart of it against the win rate is the
  Underrated/Overrated chart with another scale.
- **The pick from the Compare tab.** One more control for a small change:
  later in a pack every chance is lower, and the order of the cards changes
  little.

## Consequences

- In the last two weeks, with all cards shown, the highest values are
  Lightning Helix 2.7, Unexpectedly Absent 2.2 and Eiganjo, Seat of the
  Empire 2.2. Each is 3 to 4 points above the average and goes near pick 10.
- The value has no likely range. A reader must check the two cards in
  Compare before a close choice.
- The value changes with the cards on screen, because the average does.
- The Table can now be in an order other than rank. Each new view keeps the
  order that the reader chose.
