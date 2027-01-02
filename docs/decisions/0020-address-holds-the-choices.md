# 20. The address holds every choice, so a link opens the same view

Status: accepted, 2027-01-02

## Context

The address held only the name of the open tab. The cards of the Compare tab
were kept in the browser tab's own storage, and the choices under "Showing"
were kept nowhere. A link to the Compare tab therefore opened an empty
comparison for another person, with the starting choices.

## Decision

The page writes each choice into the address when it changes, and sets each
choice from the address when it loads:

```
?dates=run&decks=UR&measure=deck&cards=RU&tiers=4&adjust=off&tier=2
&find=bolt&sort=wheel&compare=Black+Lotus&compare=Mox+Ruby&pick=5#compare
```

- `dates`, `decks`, `measure`, `cards`, `tiers` and `adjust` are the choices
  under "Showing". `cards` has one letter for each colour group: W, U, B, R,
  G, M (multicolour), C (colourless) and L (lands), or the word `all`.
- `tier` is the one tier on screen, `find` is the search text, and `sort` is
  the Table's order.
- `compare` is there once for each card of the Compare tab, and `pick` is
  the pick at which those cards are seen.
- The part after `#` is the open tab, as before.
- A choice that has its starting value is left out, so the address of the
  untouched page has no query. The starting values are the ones that
  `web/index.html` marks as chosen.
- A part that is not valid gives the starting value. A card name from a link
  is shown as text only.
- The page replaces the current entry of the browser's history. A choice
  does not add an entry.

## Rejected

- **A "Copy link" button that builds the link on request.** The address bar
  would then be wrong after each choice, and a reader who copies from it
  gets the wrong view.
- **One packed value for all the choices.** It is shorter, but a person
  cannot read it or change it by hand.
- **Every choice in the address, also the starting values.** The link stays
  the same when a starting value changes later, but each link is long.
- **A history entry for each choice.** The Back button would then step
  through every choice before it leaves the page.
- **The light or dark mode, the enlarged view and the open help blocks in
  the address.** They belong to the reader, not to the view.

## Consequences

- A link shows the data that the site has on the day it is opened, which can
  differ from what the sender saw.
- A link that leaves out a choice changes its meaning when that starting
  value changes in `web/index.html`.
- With no card in the address, the Compare list of the browser tab stays. A
  link that names cards replaces that list.
- The guide's sections already have their own addresses, such as
  `guide.html#rank`.
