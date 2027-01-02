# 7. The chance to wheel is an estimate from the average pick position

Status: replaced by [record 18](0018-wheel-estimate-from-two-live-figures.md), 2027-01-02

## Context

A drafter wants to know if a card will come back around the table (wheel)
when they pass it. The true answer needs a count of how often each card was
taken at each pick. The 17Lands page with that detail for the current cube
needs a login, and the public draft records are from 2025 and hold an older
card list.

## Decision

For a card that the drafter sees at pick N, from 1 to 7, the page estimates
the chance that the card comes back. The estimate uses the card's average
pick position in the current data and one logistic curve for each N. The curves were fitted once on the 2025 public draft records, where
real wheels can be counted.

## Rejected

- **Count real wheels in the 2025 public records.** Exact for 2025, but many
  current cards are missing and drafters take some cards earlier now.
- **Read the login-only page.** The project does not work around access that
  17Lands withholds.
- **Show no wheel figure.** A drafter uses it to decide between two cards,
  and the estimate is close enough to rank cards by it.

## Consequences

- Against real wheel rates of 2025 for 141 cards, the estimate was typically
  2.1 percentage points off with 2025 pick data and 3.5 off with current pick
  data.
- The page and the README call the figure an estimate.
- A card with fewer than 50 picks has no wheel figure.
