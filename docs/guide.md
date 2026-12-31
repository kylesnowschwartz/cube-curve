# How to read Cube curve

Cube curve shows how far apart the cards of the Powered Cube are, and how sure the data is about each card. This page explains what to look for in each chart, and the statistical choices behind it.

## Why a ranked list misleads

A rank keeps the order of the cards and drops the distance between them. The distance is what a drafter needs.

- **Equal steps that are unequal:** rank 1 to rank 2 looks the same as rank 30 to rank 31. In one colour, the first step can be 3 points of win rate and a step in the middle can be 0.01 points.
- **Chance sorted as fact:** a win rate from a few thousand games is off by about 1 point in either direction. A list puts two cards that are 0.2 points apart in a fixed order, and that order can reverse next week.
- **What the page does:** it places each card at its value on an axis, and it draws the uncertainty of each card.

[Figure 1: five cards as a ranked list, and the same cards at their win rates. The list hides that A is far ahead and that B to E are nearly equal.]

## The four measures

| Measure | What it counts | Use it to ask |
|---|---|---|
| Win rate in hand | Games won, out of the games where the card was in the opening hand or drawn later | How do decks do when they draw this card? |
| Win rate in deck | Games won, out of the games where the card was in the main deck | How do the decks that play this card do? |
| Main deck rate | Games with the card in the main deck, out of the games where it was in the main deck or the sideboard | Do drafters who take it play it? |
| Average pick position | The average pick number at which drafters took the card. Lower is earlier. | How early does it usually go? |

- **Smallest sample:** each rate needs 200 games of the kind that it counts. The pick position needs 50 picks. The "Cards" figure says how many cards were left out.
- **A win rate measures more than the card:** it measures the card together with the decks and the players that use it. A cheap white creature can score high because white aggressive decks win.
- **The players:** the results describe drafts that 17lands users recorded. Those users are not a random sample of Arena players.
- **Compare the two win rates** to find cards that deserve a closer look. A card that wins more in hand than in deck does well when drawn. Deck choice and the turn on which a card is drawn both affect the difference, so treat it as a question to examine and not as a verdict.
- **Decks** limits the game results to decks of one colour pair, so a card is compared inside the decks that play it. The pick figures still come from all drafts. A colour pair has fewer games, so more cards are left out and the ranges are wider. The deck data covers the last two weeks.

## The adjustment for sample size

A win rate from few games is mostly chance, so the highest and lowest win rates in a list belong too often to the cards with the fewest games. The adjustment moves each card toward the rate of all cards together, and a card with few games moves further.

The method is empirical Bayes shrinkage. It has three steps:

1. **Find the centre:** the win rate of all cards together, where a card with more games counts for more.
2. **Estimate the true spread:** measure how much the win rates differ between cards. Subtract the amount that chance alone would cause with these numbers of games. The rest is an estimate of how much the cards truly differ.
3. **Give each card a share:** each card keeps a share of its distance from the centre. The share is the true spread divided by the true spread plus the card's own chance error (both as variances, which are spreads squared). More games mean a smaller chance error and a larger share.

Example: the centre is 55%, and the true spread between cards is 2.8 points (one standard deviation).

| Card | Measured | Games | Share kept | Adjusted | Likely range |
|---|---|---|---|---|---|
| A | 60.0% | 200 | 39% | 56.9% | 53.3% to 60.5% |
| B | 60.0% | 5,000 | 94% | 59.7% | 58.6% to 60.8% |

[Figure 2: cards A and B have the same measured win rate. The adjustment moves A, with 200 games, most of the way to the centre. It moves B, with 5,000 games, very little.]

- **Likely range:** an approximate range that holds the card's true value 9 times in 10, after the adjustment. The "Uncertainty per card" figure is the average half-width of the ranges on screen.
- **Same value in every view:** the adjustment uses every card with enough games, so a card has the same adjusted value whichever colour is on screen.
- **Why a cutoff or an error bar alone is not enough:** a higher minimum number of games hides more cards and leaves the other small samples uncorrected. An error bar shows the uncertainty, but the dot stays at a measured value that is too extreme, and the rank order follows the dot.
- **Limit, linked games:** the method treats each game as independent. Games from one draft share a deck, so the ranges are probably too narrow.
- **Limit, one centre:** every card moves toward the same centre. A kind of card with a different true average, such as cheap mana artifacts, moves slightly the wrong way.
- **Limit, estimated inputs:** the centre and the true spread are estimates. The ranges leave out the uncertainty in them.
- **Switch it off** to see the measured values. The pick position has no adjustment.

## Spread: which cards are alike

Each card is a dot at its value, with better values on the right. Dots with nearly the same value stack so that you can see each one.

- **Solid curve:** a smooth curve of where the cards bunch up (a kernel density estimate). It uses half the usual smoothing width so that small groups show. A small peak can also be noise.
- **Dashed curve:** the bell curve with the same average and spread as the cards. It is a reference. The tiers do not use it.
- **Look for a separate peak with a dip beside it,** most often at the strong end. It suggests a group of cards above the rest. Check the ranges of those cards in Rank before you rely on it.
- **Look for empty stretches:** a wide empty stretch is a step in value. A stretch narrower than the "Uncertainty per card" figure can close with more games.
- **Read the axis before you compare colours:** the axis fits the cards on screen, so the same width on screen can be 3 points in one colour and 8 points in another. "Card spread" gives the width as a number.

## Rank: how much each step down costs

The cards are in rank order from left to right, and the height is the value.

- **Steep part:** each step down costs more of the chosen measure. The order matters most here.
- **Flat part:** the cards are close in value. Give more weight to what your deck needs.
- **Thin vertical line:** the likely range of the card. When two ranges overlap for most of their length, the data does not separate the two cards well. The pick position has no range lines.
- **The gap figures** compare the two named ranks: 1st to 10th and 10th to 30th, or 1st to 5th and 5th to 10th when fewer than 30 cards are on screen. A small first gap means a flat top. A large first gap means a few cards far ahead.

## Tiers

The page splits the cards on screen into tiers so that the cards inside each tier are as close together as possible. The method is Jenks natural breaks: of all possible sets of cuts, it finds the set with the least total squared distance from each card to the average of its own tier.

- **Cuts follow the data:** a cut at a fixed rank, such as the top ten, can split cards with nearly the same value. Letter grades at fixed distances from the average have the same problem.
- **A cut is not always a gap:** the method always makes the number of tiers that you ask for, also when the cards do not separate. The line style says which case you have.
- **Solid line, a clear break:** the difference between the two cards beside the line is larger than the 9-in-10 margin of error of that difference.
- **Dotted line, a soft break:** the difference is inside that margin, so more games could swap the two cards. Most lines in the middle of a colour are soft.
- **Change the number of tiers:** the data does not say that five is correct. A boundary that stays in place from 4 to 6 tiers depends less on your choice.
- **Tiers belong to the view:** tier 1 of red and tier 1 of all cards are different groups.

[Figure 3: twelve cards in three groups. Cuts after every fourth card split the middle group. Natural breaks cut where the cards separate.]

## Picks against results

Each card is placed by its average pick position (across) and by the chosen measure (up). When the measure is the pick position, the chart shows the win rate in hand. A card needs 50 picks and 200 games to appear.

- **The line:** the typical result of a card taken at that point. For each point, it is a straight line fitted to the cards with nearby pick positions, so it can bend. It uses cards of every colour, also when one colour is on screen.
- **Above the line:** the card has a better result than cards that go at the same point of the draft. Drafters may undervalue it.
- **Below the line:** the card has a worse result than cards that go at the same point. Drafters may overvalue it, or the card is strong only in the right deck: its average includes the drafters who took it and could not use it.
- **Before you change your pick order,** check the card's sample and range in the hover card. The distance from the line does not say that the card will still be there later. The wheel chart gives an estimate of that.

## Chance it wheels

A card wheels when you see it, take another card, and find it still in the pack eight picks later. A pack has 15 cards and a pod has eight drafters, so only picks 1 to 7 can wheel.

- **Read it at the pick where you see the card.** If your deck needs the card, weigh that chance against taking it now.
- **An estimate:** the live data has no count of wheels. The page estimates the chance from the card's average pick position, with a separate curve for each of the seven picks.
- **Fitted to real drafts:** the curves were fitted to 48,152 drafts of the 2025 Powered Cube in the 17lands public records. In those drafts, the estimate was within about 3 points of the real rate for the middle card and within about 8 points for 9 cards in 10. The largest error for one card was 15 points.
- **Limits:** two cards with the same average pick position get the same estimate, also when one of them goes late in most pods and early in a few. The accuracy in the current cube can differ.
