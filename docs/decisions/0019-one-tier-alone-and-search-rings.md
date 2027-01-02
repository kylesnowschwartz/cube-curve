# 19. A chart can show one tier alone, and the search rings every card it finds

Status: accepted, 2027-01-02

## Context

With every card on screen, the Spread and Rank charts hold about 540 dots.
A tier of 27 cards takes a small part of the chart, and its cards cannot be
told apart. The enlarged view makes the whole chart larger, but the scale
stays that of all the cards.

The search had two problems. It marked a found dot with a thicker edge,
which is hard to see on a small dot, and it named the found cards only when
it found 8 or fewer. It also kept the hover card of a single found card on
screen with no way to close it, and the hover card can cover the part of the
chart where the card's dot is.

## Decision

- A press on a tier's name at the top of the Spread chart or the Rank chart
  draws that tier alone, with the scale fitted to its cards. The tier keeps
  its number and the cards keep their ranks. The Rank chart names as many of
  the tier's cards as fit. A button above the chart, a second press on the
  name, and Escape go back to every tier. A new choice in "Showing" also
  goes back.
- The Table and the figures under "At a glance" stay on every tier. The
  average line is drawn only where the average is inside the tier's range.
- The search draws a ring around each found dot and fades the others. It
  names the found cards when it finds 12 or fewer, at places where a name
  covers no ring and no other name.
- The hover card of a single found card has a close button. A press
  anywhere else on the page and Escape also close it. The dot keeps its ring
  and its name.

## Rejected

- **A tier filter in "Showing".** It would also cut the Table and the
  figures, and a tier is a part of a view, so its tiers and ranks must come
  from the whole view.
- **The enlarged view for this job.** It enlarges the picture and keeps the
  scale, so cards with close values stay close.
- **A larger found dot in place of a ring.** A larger dot covers its
  neighbours in the Spread chart, where the dots touch.

## Consequences

- The module's `cc_render` function takes one more number, the tier to show.
- A search for a card outside the one tier on screen goes back to every tier.
- The bell curve of the Spread chart describes every card, so a chart of one
  tier has none.
