# 4. Tiers are cut with Jenks natural breaks

Status: accepted, 2027-01-01. Since [record 15](0015-tiers-of-cards-that-are-alike.md) it applies only when the reader sets a number of tiers.

## Context

The page groups the cards on screen into tiers, so that a reader can see
which cards are about equal. The values lie on one axis and form one smooth
hump with a few cards far from the others.

## Decision

The cuts are the ones that keep the cards inside each tier closest together:
the least total squared distance from each tier's own mean (Jenks natural
breaks, which is k-means on one axis). The module finds the exact answer by
dynamic programming.

## Rejected

- **Cuts at fixed ranks** (top 10, next 20). A cut can fall between two cards
  of equal value.
- **Letter grades at fixed distances from the mean.** The boundaries ignore
  where the cards separate.
- **A Gaussian mixture model**, the method of Boris Chen's fantasy football
  tiers. It is close to natural breaks when the groups are well separated. We
  did not choose it because our values have no real clusters, and because we
  know the error of each card and can test each boundary directly
  ([record 5](0005-clear-and-soft-boundaries.md)). We did not run a mixture
  model on this data.

## Consequences

- The method needs a count and always returns that many tiers.
  [Record 6](0006-automatic-tier-count.md) chooses the count.
- The cuts ignore the error of each card. Record 5 adds that information.
