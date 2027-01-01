# 13. Underrated and overrated cards are read against a local trend line

Status: accepted, 2027-01-01

## Context

A card that wins more than the cards taken at the same point of the draft is
a good late pick. The page needs a way to show which cards drafters take too
late or too early for their results.

## Decision

One chart plots the win rate in hand against the average pick position. A
trend line follows the cards locally (a local linear fit), so it is the win
rate of a typical card taken at each pick. The area above the line is tinted
and named "Underrated", the area below is tinted in a second colour and named
"Overrated", and the chart names up to five cards furthest from the line on
each side. The tab is named "Underrated/Overrated".

## Rejected

- **One straight line through all cards.** The relation bends: the first
  picks are far better than a straight line predicts.
- **A list of the largest differences, with no chart.** It hides how far the
  other cards are from the line.
- **The tab name "Picks against results".** It names the axes and does not
  say what the reader learns.

## Consequences

- "Underrated" here means "wins more than cards taken at the same pick". A
  card can be underrated for a reason that the drafters know, for example a
  land that only one colour pair plays.
- The chart leaves out cards with fewer than 200 games or 50 picks.
