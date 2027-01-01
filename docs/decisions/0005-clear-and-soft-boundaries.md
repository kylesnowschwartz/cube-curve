# 5. Each tier boundary is marked clear or soft

Status: accepted, 2027-01-01

## Context

Natural breaks ([record 4](0004-natural-breaks-tiers.md)) also returns a
boundary where two neighbouring cards are almost equal. A reader who sees a line
between two cards takes it as a real difference.

## Decision

For the two cards beside a boundary, the page compares their difference with
the 9-in-10 margin of that difference, 1.645 × √(sa² + sb²), where s is the
standard error of each card. A larger difference is a clear step and gets a
solid line. A smaller one is a soft boundary and gets a dotted line.

## Rejected

- **Show every boundary the same.** It hides that most boundaries in the
  middle of a colour could move with more games.
- **Remove soft boundaries.** The tiers are still a useful guide to groups,
  and a reader who sets a number expects that many tiers.
- **A 95% margin.** The page uses 9 in 10 for every range, and one level is
  easier to read than two.

## Consequences

- The test treats the errors of the two cards as independent.
- The average pick position has no likely range, so the test uses a rough
  standard error for it, described in [the guide](../guide.md).
