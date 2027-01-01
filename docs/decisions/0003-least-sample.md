# 3. A card needs 200 games or 50 picks to be ranked, and unranked cards stay listed

Status: accepted, 2027-01-01

## Context

The adjustment for sample size ([record 2](0002-adjust-rates-for-sample-size.md))
handles small samples, but below some size the range of a card is wider than
the whole chart. 17Lands also withholds the rate of some cards.

## Decision

A card is ranked on a rate when it has at least 200 games for that rate, and
on pick position when it has at least 50 picks. A card below the limit, or
with a withheld rate, stays in the table as "Not ranked, too little data" and
can be found by name. The Cards figure at the top of the page shows the ranked
cards and all cards, for example "538 of 540".

## Rejected

- **Leave such cards off the page.** The first version did this. A reader who
  looks for a card of the cube list then cannot tell a missing card from a
  mistake.
- **No lower limit.** The chart then holds marks whose position carries no
  information.

## Consequences

- With the short date ranges, more cards are unranked.
- The limits 200 and 50 are our choice and are not derived from the data.
