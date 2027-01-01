# 12. Colour groups combine, and tiers belong to the view

Status: accepted, 2027-01-01

## Context

A drafter in two colours wants to see the cards of both colours on one
chart. The page first allowed one colour group at a time.

## Decision

A click on a colour shows that group alone. A Shift-click adds a group or
removes it. The summary figures, the gaps, the tiers and the ranks are
computed again for the cards on screen, so tier 1 of red alone differs from
tier 1 of red plus white. The value of a card does not change
([record 2](0002-adjust-rates-for-sample-size.md)).

A multicolour card belongs to the Multicolour group only. White and red
together do not include the white-red cards.

## Rejected

- **Checkboxes with no Shift key.** The common action, a change from one
  colour to another, would take two clicks.
- **Tiers fixed over all cards.** Most cards of one colour would then share
  two tiers, and the tiers would say little inside a colour.
- **Multicolour cards inside each of their colours.** A card would be in two groups, and the
  counts of the groups would not add up to the cube.

## Consequences

- A reader must know the Shift-click. A short hint under the colours says it.
- The Decks choice (one colour or one colour pair) is separate: it changes which games are
  counted, and the colour choice changes which cards are shown.
