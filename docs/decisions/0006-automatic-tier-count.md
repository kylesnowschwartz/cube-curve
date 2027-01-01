# 6. The data chooses the number of tiers by default

Status: replaced by [record 15](0015-tiers-of-cards-that-are-alike.md), 2027-01-01

## Context

The page had a fixed default of five tiers. With black and green cards
together, Orcish Bowmasters was 3.3 percentage points ahead of the next card and still
shared tier 1 with 18 other cards. The reader had to raise the count to 7 to
see it alone.

## Decision

The Tiers choice starts at "Auto", which takes the count from the cards on
screen:

1. **Cards that stand apart.** The page examines the gap below each of the
   best three cards and the gap above each of the worst three. A gap becomes
   a tier boundary when it is a clear step
   ([record 5](0005-clear-and-soft-boundaries.md)) and is wider than the
   standard deviation of the values on screen.
2. **The other cards.** The page cuts the cards between those boundaries with
   natural breaks. It starts with one tier and adds a tier until the squared
   distance of the cards from the mean of their own tier is 10% or less of
   their squared distance from the mean of all of them.
3. **The width limit.** The page stops step 2 earlier when one more tier
   would make the average tier narrower than a typical card's 9-in-10 range.

The count is the tiers of step 1 plus the tiers of step 2, between 1 and 7.
A number from 2 to 7 fixes the count and skips all three steps.

## Rejected

- **One fixed count for every view.** Consistent, but it hides a card that
  stands apart and it gives a week of games as many tiers as a year.
- **A count from a model score**, such as the Bayesian information criterion
  of a mixture model. The values
  form one hump, so such a score would probably return one or two tiers.
- **Split off lone cards also for a fixed count.** A reader who sets 5 should
  get 5 natural-breaks tiers.

## Consequences

- On the data of 2027-01-01 Auto gives 2 to 6 tiers, and fewer for a short
  date range.
- Two views can have different counts. A reader who compares views sets a
  number.
- The 90% figure, the width limit and the three cards at each end are our
  choices.
