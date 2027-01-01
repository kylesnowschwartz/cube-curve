# 2. Rates are adjusted for sample size by default

Status: accepted, 2027-01-01

## Context

In two weeks of cube games, some cards have 6,000 games in hand and some have
300. A win rate from 300 games is partly luck, so a plain ranking puts
rarely played cards at both ends.

## Decision

Each rate moves toward the rate of all cards together, and a rate from few
games moves further (empirical-Bayes shrinkage; the formula is in
[the method notes](../method.md)). The adjustment uses every card of the
cube, so a card has the same value in every colour view. Each card also gets
a range that holds its true value 9 times in 10. A checkbox turns the
adjustment off.

## Rejected

- **Raw rates.** They match the 17Lands site, but the top and the bottom of
  the list fill with small samples.
- **A higher minimum number of games and no adjustment.** It removes cards
  from the page and still treats 1,000 games and 6,000 games as equal.
- **Adjustment inside each colour.** A card's value would change when the
  reader changes the colour choice.

## Consequences

- The figures differ slightly from 17Lands. The checkbox exists to compare
  them.
- The average pick position is not a rate and is not adjusted.
- The model assumes that all cards come from one bell-shaped spread of true
  rates. A card that is truly far from the others is pulled in a little.
