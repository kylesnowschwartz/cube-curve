# 15. An automatic tier holds no two clearly different cards

Status: accepted, 2027-01-01. Replaces [record 6](0006-automatic-tier-count.md).

## Context

The automatic tier count of record 6 cut the cards with natural breaks.
Natural breaks makes the total squared distance small, so it cuts finely in
the middle, where the cards are many, and leaves the thin ends as wide tiers.
With black-green decks, tier 1 ran from Black Lotus (60.0%) to Ursine
Monstrosity (55.1%), two cards that are clearly different by the 9-in-10 test
([record 5](0005-clear-and-soft-boundaries.md)). Of the 171 pairs in that
tier, 66 were clearly different. Many readers look only at the tier number.

Two independent reviews of the rule, each given only the problem and the
figures of four views, reached the same conclusion and the same counts.

## Decision

With the Tiers choice on "Auto", a tier is the longest run of cards in which
no two cards are clearly different. The page starts a tier at the best card
and adds the next card while it is inside the 9-in-10 margin of every card
already in the tier. The first card that fails starts the next tier. This
gives the fewest tiers that obey the rule.

Auto gives at most 10 tiers. A view that needs more gets the smallest wider
margin that gives 10.

A number from 2 to 7 still gives that many natural-breaks tiers
([record 4](0004-natural-breaks-tiers.md)).

## Rejected

- **Keep natural breaks and add a rule that splits wide tiers.** It repairs
  the result and keeps an objective that does not match a draft decision.
- **No limit on the count.** A view with very small errors can need about 20
  tiers, which the strip cannot name.
- **A limit of 7 with the least breach of the rule.** The view of all cards
  needs 10, and at 7 its widest tier is 3.8 points against 2.3.
- **Fixed bands with win rate labels** ("58 to 60%") in place of tiers. More
  stable, but a band boundary says nothing about the cards beside it.

## Consequences

- On the data of 2027-01-01 Auto gives 4 to 10 tiers. With black-green decks,
  tier 1 is five cards and Ursine Monstrosity is three tiers lower.
- Almost all boundaries are soft. "Not clearly different" does not chain, so
  a boundary must fall between two cards that the data cannot separate.
- A card near a boundary can change tier with the next data update.
- A card that stands apart gets its own tier with no separate step.
- The test treats the errors of two cards as independent and makes no
  correction for the many pairs that it compares.
