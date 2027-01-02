# Decisions

One record for each design choice of Cube curve: what we chose, what we
rejected, and why. [The method notes](../method.md) and
[the guide](../guide.md) explain how each method works.

## Terms

- **Cube curve** is a web page of charts that show how each card of the
  Powered Cube performs. "We" is the people who build it, and "the reader" is
  a person who uses the page.
- **The Powered Cube** is a fixed list of about 540 Magic: The Gathering
  cards that players draft on Magic Arena. It is open for a few weeks at a
  time, and each such period is a **run**.
- **[17Lands](https://www.17lands.com)** is a site that collects draft and
  game records from players and publishes statistics for each card. It is the
  source of the data.
- **The rates** of a card are its win rate in hand (the share of games won
  when the card was in the player's hand at some point), its win rate in deck
  and its main deck rate. The page also shows the **average pick position**,
  which is how early drafters take the card.
- **Points** are percentage points.
- **The cards on screen** are the cards of the colour groups that the reader
  chose.

| Record | Choice |
|---|---|
| [1](0001-blood-and-webassembly.md) | The statistics and the charts are written in Blood and run as WebAssembly |
| [2](0002-adjust-rates-for-sample-size.md) | Rates are adjusted for sample size by default |
| [3](0003-least-sample.md) | A card needs 200 games or 50 picks to be ranked, and unranked cards stay listed |
| [4](0004-natural-breaks-tiers.md) | Tiers are cut with Jenks natural breaks |
| [5](0005-clear-and-soft-boundaries.md) | Each tier boundary is marked clear or soft |
| [6](0006-automatic-tier-count.md) | The data chooses the number of tiers by default (replaced by 15) |
| [7](0007-wheel-estimate.md) | The chance to wheel is an estimate from the average pick position |
| [8](0008-17lands-data.md) | The site publishes 17Lands card data under the 17Lands usage guidelines |
| [9](0009-deploy-by-hand.md) | The site is deployed by hand from a local build |
| [10](0010-page-layout.md) | The page has three zones, folder tabs and hidden explanations |
| [11](0011-card-pictures.md) | Card pictures load from Scryfall's image server with stored addresses |
| [12](0012-combined-colour-groups.md) | Colour groups combine, and tiers belong to the view |
| [13](0013-underrated-overrated.md) | Underrated and overrated cards are read against a local trend line |
| [14](0014-deck-filter-covers-all-runs.md) | The deck filter covers all runs |
| [15](0015-tiers-of-cards-that-are-alike.md) | An automatic tier holds no two clearly different cards |
| [16](0016-decks-of-one-colour-and-deck-pills.md) | Decks of one colour are included, and deck colours are chosen with pills |
| [17](0017-wheel-value.md) | Wheel value is the chance to wheel times the win rate above average |
| [18](0018-wheel-estimate-from-two-live-figures.md) | The chance to wheel uses two figures of the current run: taken at and last seen at |
| [19](0019-one-tier-alone-and-search-rings.md) | A chart can show one tier alone, and the search rings every card it finds |
| [20](0020-address-holds-the-choices.md) | The address holds every choice, so a link opens the same view |
| [21](0021-wheel-chance-floor.md) | A chance to wheel below 3% is shown as "< 3%" |
| [22](0022-by-deck.md) | A By deck tab sets each card against the average of its decks |

## Format

Each record has four parts: **Context** (the problem), **Decision** (what the
project does), **Rejected** (the other options and why they lost) and
**Consequences** (what follows, costs included). A replaced record stays in
the folder with the status "Replaced by" and a link to the new record.
