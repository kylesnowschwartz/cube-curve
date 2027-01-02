# 21. A chance to wheel below 3% is shown as "< 3%"

Status: accepted, 2027-01-02

## Context

The page estimates the chance that a card wheels with an S-shaped curve
([record 18](0018-wheel-estimate-from-two-live-figures.md)). The curve
cannot give 0. For a card that drafters take first, such as Time Walk, it
gives about 2%, and the page showed "2%". A reader took that as a measured
rate and asked how late a Time Walk had gone. In the public draft records of
the 2025 run, 374 drafters passed a Time Walk at pick 1 and it came back to
none of them. The typical error of the estimate is 1 to 2 points, so a
figure of 2% says no more than "near 0".

## Decision

The page shows a chance below 3% as "< 3%": in the hover card's chart, in
the Compare tab's table and summary, and in the text for screen readers
("under 3%"). The note in the hover card says that the figure is an
estimate, why (17lands has no count of wheels for the current run), and what
"< 3%" stands for. The Compare tab's texts say "Estimated chance".

The limit is `WHEEL_FLOOR` in `stats.blood`. `web/app.js` has the same value
for the Compare tab.

## Rejected

- **Show 0% for such a card.** The estimate cannot separate 0 from 1 or 2
  points, and a card that went to pick 5 in one pod can wheel in another.
- **Change the curve so that it reaches 0.** The fit is good for most cards.
  The problem is the display of a figure that is smaller than its error.
- **A limit for each pick from the fit's error.** One limit is easier to
  read, and 3% is above the typical error of each pick.

## Consequences

- At picks 6 and 7 many cards show "< 3%", also cards that wheel now and
  then. The statement is still true for them.
- The wheel value and the lines of the charts use the estimate as before.
- The limit is in two files. A change to one needs the same change to the
  other.
