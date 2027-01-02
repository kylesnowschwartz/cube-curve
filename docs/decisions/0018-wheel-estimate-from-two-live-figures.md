# 18. The chance to wheel uses two figures of the current run: taken at and last seen at

Status: accepted, 2027-01-02

## Context

The page estimated the chance that a card comes back around the table
(wheels) from one figure: the average pick at which drafters take the card
([record 7](0007-wheel-estimate.md)). Two cards taken at the same point got
the same chance, also when one of them goes late in most pods and early in a
few. The live card data of the current run has a second figure that the page
did not use: the average pick at which a drafter last sees the card in a
pack. 17Lands calls it ALSA, average last seen at, and its users read it to
judge if a card will wheel. A card that wheels often is last seen late.

## Decision

The estimate uses both figures of the current run, with one S-shaped curve
for each pick from 1 to 7:

    chance = 1 / (1 + exp(-(base + taken × average pick + seen × average last seen)))

The three constants of each pick are fitted to real wheels in the public
draft records of the 2025 run, where both figures and the real wheels can be
counted for each card. `scripts/wheel_check.py` does the count and the fit.

## Rejected

- **The pick position alone.** On cards held out of the fit, its typical
  error was 2.4 to 3.3 points, against 1.1 to 2.3 points with both figures.
- **The counted wheel rates of 2025 for each card.** They exist for 395 of
  the 540 current cards, and 45 of those are now taken more than one pick
  earlier or later than in 2025.
- **The second scale on the Underrated/Overrated chart.** It showed the
  chance to wheel under the pick positions. With two inputs, the chance depends
  on more than the pick position, so the scale is removed.

## Consequences

- The figure is still an estimate. The inputs are from the current run; the
  step from two averages to a chance comes from the 2025 drafts.
- On held-out cards of 2025, 9 cards in 10 are within 2.8 to 5.1 points,
  against 5.7 to 7.7 points before.
- A real count for the current run needs draft records that 17Lands has not
  published for it.
- The data files of the page hold two more numbers for each card.
