# How to read Cube curve

We built this page to answer one question about the Powered Cube: how far apart are the cards, and how much of that distance can we trust? This note records what each chart shows, what to look for in it, and the statistical choices we made, with the trade-off of each.

## Why a ranked list misleads

A ranked list is an ordinal scale. It records which card is ahead and discards the interval between cards, and the interval is the quantity a drafter acts on. The step from 1st to 2nd in a colour can be three points of win rate while the step from 30th to 31st is a hundredth of a point, and a list draws both as one row.

A list also sorts noise. Near a 55% win rate, 2,500 independent games give a standard error of about one point. Most adjacent cards in the middle of a colour differ by less than that, so their order in a list is close to arbitrary and can reverse within a week.

We therefore plot every card at its estimated value on an interval scale, and we draw the uncertainty of each estimate beside it.

[Figure 1: five cards as a ranked list, and the same cards at their win rates. The list hides that A is far ahead and that B to E are nearly equal.]

## The four measures

| Measure | Definition | The question it answers |
|---|---|---|
| Win rate in hand | Games won, out of the games where the card was in the opening hand or drawn later | How do decks do when they draw this card? |
| Win rate in deck | Games won, out of the games where the card was in the main deck | How do the decks that play this card do? |
| Main deck rate | Games with the card in the main deck, out of the games where it was in the main deck or the sideboard | Do drafters who take it play it? |
| Average pick position | The mean pick number at which drafters took the card. Lower is earlier. | How early does it usually go? |

We chart a card only when it has 200 games of the kind that the measure counts, or 50 picks for the pick position. The "Cards" figure reports how many cards that rule left out.

Three cautions apply to every win rate here.

- **Confounding:** a win rate measures the card together with the decks and the players that use it. A cheap white creature can score high because white aggressive decks win. We cannot separate the two with this data.
- **Selection:** the games come from 17lands users, who are not a random sample of Arena players.
- **Two rates, two populations:** win rate in hand and win rate in deck count different sets of games. A large difference between them marks a card worth a closer look. It is not by itself evidence of what drawing the card causes.

The "Decks" choice restricts the game results to decks of one colour or of one colour pair, which compares a card with the other cards of the decks that play it. The cost is sample size: more cards fall under 200 games and the ranges widen. Pick positions still come from all drafts. The deck data always covers all runs: in two weeks one kind of deck has so few games that the ranges are wider than the differences between the cards.

## The adjustment for sample size

The extreme values in any table of rates belong disproportionately to the smallest samples, because a small sample varies more. Left alone, the top and bottom of each chart would be partly a list of the cards with the fewest games.

We correct for this with empirical Bayes shrinkage. Let card i have measured rate pᵢ from nᵢ games, for each of the K cards with enough games.

    centre             μ   = Σ nᵢpᵢ / Σ nᵢ          (all wins over all games)
    sampling variance  σᵢ² = μ(1 − μ) / nᵢ
    observed variance  s²  = Σ (pᵢ − μ)² / (K − 1)
    variance between   τ²  = max(0, s² − Σ σᵢ² / K)
    share kept         Bᵢ  = τ² / (τ² + σᵢ²)
    adjusted rate      θᵢ  = μ + Bᵢ (pᵢ − μ)
    likely range       θᵢ ± 1.645 √(Bᵢ σᵢ²), kept inside 0% to 100%

In words: the variance that we observe between cards is the true variance plus the average sampling variance, so we subtract the second to estimate the first. Each card then keeps the share Bᵢ of its distance from the centre. A card with many games has a small σᵢ² and keeps nearly all of it.

Worked example, with μ = 55% and τ = 2.8 points:

| Card | Measured | Games | Share kept | Adjusted | Likely range |
|---|---|---|---|---|---|
| A | 60.0% | 200 | 39% | 56.9% | 53.3% to 60.5% |
| B | 60.0% | 5,000 | 94% | 59.7% | 58.6% to 60.8% |

[Figure 2: cards A and B have the same measured win rate. The adjustment moves A, with 200 games, most of the way to the centre. It moves B, with 5,000 games, very little.]

The likely range uses 1.645 standard deviations, which is a nominal 90% interval under a normal approximation and this model. The "Uncertainty per card" figure is the mean half-width of the ranges on screen. We estimate μ and τ² from every card with enough games, before the colour filter, so a card has the same adjusted value whichever colour is on screen.

We considered two simpler treatments and rejected both.

- **A higher minimum sample** hides more cards and leaves the remaining small samples uncorrected.
- **An error bar on the measured rate** reports the uncertainty honestly, but the dot stays at a value that is too extreme, and every rank and tier follows the dot.

The model has three limits that we know of.

- **Independence:** it treats each game as an independent trial. Games from one draft share a deck, so the ranges that we draw are probably too narrow.
- **One prior:** every card shrinks toward the same centre. A class of cards with a different true mean, such as cheap mana artifacts, shrinks slightly the wrong way.
- **Plug-in estimates:** the ranges treat μ and τ² as known. They leave out the uncertainty in both.

The checkbox switches the adjustment off, and the range then becomes the plain interval pᵢ ± 1.645 √(pᵢ(1 − pᵢ)/nᵢ). The pick position has no adjustment and no range.

## The likely range: 9 times in 10

A win rate from a limited number of games is partly chance, like the share of heads in a series of coin flips. Ajani, Nacatl Pariah won 62.0% of 7,030 games in hand. The same players in 7,030 more games could produce 61.4% or 62.6% with no change in the card. The likely range says how far chance alone can move the figure.

The size of that chance error is the standard error. For a plain win rate p from n games it is

    standard error = √(p(1 − p)/n)        Ajani: √(0.62 × 0.38 / 7,030) = 0.58 points

Chance errors follow a bell curve, and 90% of a bell curve lies within 1.645 standard errors of its centre. The range is therefore

    value ± 1.645 × standard error        Ajani, adjusted: 61.7% ± 1.0, or 60.8% to 62.7%

What to read:

- **More games, narrower range.** The width falls with the square root of the games: four times the games give half the width.
- **9 in 10 is a rate over many cards.** Of 100 such ranges, about 90 hold the true win rate of their card and about 10 miss it. With 540 cards on the page, expect about 50 cards whose true value is outside their range.
- **Two cards need a wider margin than one.** The doubt about a difference combines the doubt about both cards: 1.645 √(sa² + sb²). For Ajani (61.7%) and Ocelot Pride (60.6%) the margin is about 1.4 points and the difference is 1.1 points, so the data does not separate them. The tier lines, the Compare tab and the fade of the cards when you point at one all use this test.
- **The range covers chance only.** It does not cover bias, for example a card that wins more because stronger players take it.

We use 90% where much of science uses 95%. A draft pick is a small decision, and with two weeks of games a 95% margin would call almost every pair of neighbouring cards unseparated. The level is our choice.

## Spread: which cards are alike

Each card is a dot at its value, with better values to the right. We raise nearby dots until they clear each other, so the height of a stack shows how many cards share a value.

The solid curve is a kernel density estimate with a Gaussian kernel. We set its bandwidth to half of Silverman's rule, h = 0.5 × 0.9 s K^(−1/5), where K is the number of cards on screen and s is the standard deviation of their values. The full rule is tuned for a single bell-shaped group and smooths away the small groups that we want to see. The trade-off is that a narrow bandwidth also draws peaks that are only noise.

The dashed curve is the normal density with the same mean and standard deviation as the cards. It is a reference only. We do not use it to grade cards, because the strong end of a cube colour often has a longer tail than a normal curve allows.

What to read:

- **A separate peak with a dip beside it,** usually at the strong end, suggests a group of cards above the rest. Confirm it against the ranges in the Rank view.
- **An empty stretch** is a step in value. A stretch narrower than the "Uncertainty per card" figure can close with more games.
- **The axis** fits the cards on screen. The same width on screen can be 3 points in one colour and 8 in another, so compare colours by the "Card spread" figure, which is the standard deviation of the values on screen.

## Rank: how much each step down costs

The cards are in rank order from left to right, and the height is the value. The slope of this curve is the cost of one step down.

- **A steep part** means that each step costs more of the chosen measure. The order matters most here.
- **A flat part** means that the cards are close in value, and deck fit deserves more weight than rank.
- **The thin vertical line** through a dot is its likely range. Two cards whose ranges overlap for most of their length are not well separated by the data. Overlap is a visual guide and not a formal test; the tier lines apply the test.
- **The gap figures** give the same slope as numbers: 1st to 10th and 10th to 30th, or 1st to 5th and 5th to 10th when fewer than 30 cards are on screen.

## Tiers

The Tiers choice has two rules. Auto, the default, takes the count from the data. A number from 2 to 7 gives that many tiers with Jenks natural breaks.

**Auto: no two cards of a tier are clearly different.** We start a tier at the best card and add the next card while it is inside the 90% margin of every card already in the tier:

    |xa − xb| ≤ 1.645 √(sa² + sb²)   for every pair a, b in the tier

The first card that fails starts the next tier. This gives the fewest tiers that obey the rule, and a card that stands apart gets a tier of its own with no special step. When a view needs more than 10 tiers, we widen the margin by the least amount that gives 10.

The rule has costs that you should know.

- **Most boundaries are soft.** "Not clearly different" does not chain: A can be close to B, and B to C, while A and C differ. A boundary must fall somewhere in such a chain, between two cards that the data cannot separate.
- **Boundaries move.** A card near a boundary can change tier with the next data update.
- **A tier is a promise about its own cards only.** It says that the first and the last card of the tier are not clearly different. It does not say that a card is clearly better than the card below the line.

**A number from 2 to 7: Jenks natural breaks.** With the cards on screen sorted by their plotted value xᵢ, we choose the cuts for k tiers that minimise

    Σ over tiers  Σ over cards in the tier  (xᵢ − mean of the tier)²

This is the one-dimensional k-means objective over runs of neighbouring cards. We solve it exactly by dynamic programming, so the result does not depend on a starting point. We prefer it to cuts at fixed ranks and to letter grades at fixed distances from the mean, because both of those place boundaries without regard to where the cards separate, and can split a group of near-equal cards.

[Figure 3: twelve cards in three groups. Cuts after every fourth card split the middle group. Natural breaks cut where the cards separate.]

The method needs a count k, and it has a fault for a drafter. It makes the total squared distance small, so it cuts finely in the middle, where the cards are many, and leaves the thin ends as wide tiers. With black-green decks and four tiers, tier 1 ran from 60.3% to 55.1%, and 66 of its 171 pairs of cards were clearly different by the test below. That is why Auto is the default, and natural breaks serve only when you want a fixed count, for example the same count in two views.

We also test each boundary. For the two cards a and b beside it,

    clear break  when  |xa − xb| > 1.645 √(sa² + sb²)

where x is the plotted value and s is its standard error under the model. A solid line marks a clear break. A dotted line marks a soft break, where the difference is inside the 90% margin of error and more games could swap the two cards. The test treats the two errors as independent. For an average pick position a from n picks, which has no likely range, we use the rough standard error s = √(14 q(1 − q) / n) with q = (a − 1)/14, kept between 0.05 and 0.95.

What to read:

- **Most boundaries in the middle of a colour are soft.** Treat the tiers there as a guide to groups, and read the distance on the axis.
- **The count changes with the view.** Auto gives more tiers when the cards have more games, because more pairs are then clearly different. Set a number when you want the same count in two views.
- **Point at a card for the exact answer.** The cards that fade are clearly different from it by the same test. The cards that stay bright are not, whatever their tier. The hover card gives their number.
- **A solid line is the strong statement.** Across a solid line, the two cards beside it are clearly different. Across a dotted line, only cards further apart are.
- **Tiers belong to the view.** Tier 1 of red and tier 1 of all cards are different groups.
- **Press a tier's name to see it alone.** The Spread and Rank charts then fit their scale to that tier, so cards that sat on top of each other come apart. Press the name again, or Escape, for every tier.

## Underrated/Overrated

Each card is placed by its average pick position (across) and by the chosen measure (up). When the measure is the pick position itself, the vertical axis is the win rate in hand. A card needs 50 picks and 200 games to appear.

The line is a local linear regression. At each pick position x, we fit a straight line by weighted least squares, with weights

    wᵢ = exp(−(xᵢ − x)² / 2h²),   h = max(0.5, 1.5 × 0.9 s K^(−1/5)) picks

and take the fitted value at x. Here s is the standard deviation of the K average pick positions. We chose it over one straight line through all cards because the relation bends: results fall quickly over the first picks and slowly after. We fit it to every charted card of the cube, also when one colour is on screen, so that the line means the same thing in every view.

What to read:

- **The two tints** mark the sides of the line: "Underrated" above it and "Overrated" below it. The chart names the five cards furthest from the line on each side.
- **A card above the line** has a better result than the cards that go at the same point of the draft. Drafters may undervalue it.
- **A card below the line** has a worse result than its pick position predicts. Drafters may overvalue it, or the card is strong only in the right deck, and its mean includes the drafters who took it and could not use it.
- **The distance from the line is a residual. We use it as a description, with no test attached.** Check the card's sample and range in the hover card before you change a pick order. The chart cannot say by itself whether a card will still be there later. A ring marks the cards with the highest wheel value, which joins the result with the chance to wheel (see "Wheel value" below).

## By deck

A win rate belongs to a card and to the decks that play it. Suppose that one colour pair wins 60% of its games and the others win 55%. A card that only that pair plays, and that is an average card there, has a win rate of 60%. A card that every deck of its colour plays, and that is one point above the average in each, has a win rate near 57%. The first card looks better and the second card is better.

The By deck tab separates the two. For each kind of deck d (one colour, or a colour pair) we take the average win rate of its cards, μ_d. For a card with n_d games and a win rate of p_d in deck d:

    cell_d            = p_d − μ_d
    average card in those decks = Σ n_d μ_d / Σ n_d
    difference                  = Σ n_d p_d / Σ n_d − Σ n_d μ_d / Σ n_d

In the example, the first card has 60% against 60%: a gap of 0. The second card has a gap of +1 in each of its decks, and a difference of +1 over its decks together.

The colour of a cell is the side of the gap and its strength is the size of the gap. The figure is heavy when the gap is outside the 9-in-10 margin of the card's rate in that deck, 1.645 √(p_d (1 − p_d) / n_d), and grey when it is inside; a gap inside the margin also has a weaker colour. We do not adjust these rates for sample size. Many cells have a few hundred games, and the margin already says which of them to trust: a grey figure is not separated from the deck's average.

We also tried a model that fits a value for each card and each deck together. It gave almost the same order as this subtraction, so we kept the subtraction, which a reader can check by hand.

More cells are below the average than above it. One cause is the average itself: a card with many games counts more in it, and the cards with many games are the better cards. So the middle card of a deck is a little below the deck's average.

What to read:

- **A row of one colour** is a card that is above, or below, the average in each deck that plays it. That is a statement about the card.
- **A card with a difference near 0 and a high "Average card in those decks"** is an average card of a strong deck. Take it if you are in that deck. Its win rate over all decks says little about it in another deck.
- **A row with both colours** is a card that depends on its deck.
- **An empty cell** is a kind of deck that does not play the card enough for a figure.
- **A figure in a deck of another colour** is from decks that splash the card.

The figures have four limits. They cover decks of one or two colours, and "Games covered" gives the share of the card's games that the figures use; a card that is mostly in decks of three colours has a row from a small part of its games, and 17lands gives no win rate for some small samples. They cover all runs, because one kind of deck has too few games in two weeks, so they include games from earlier card lists. A negative figure is not a weak card: it is a card below the average of its own decks, and those can be the best decks. And a card that makes its deck good raises the average that we set it against, so the figure undervalues it.

## Chance it wheels

A card wheels when you see it, take another card, and find it still in the pack eight picks later. With 15 cards in a pack and eight drafters in a pod, only picks 1 to 7 can wheel.

The live data has no count of wheels. It has two figures for each card in the dates that you choose: the average pick at which drafters take it (a), and the average pick at which a drafter last sees it in a pack (ℓ). 17Lands calls them ATA, average taken at, and ALSA, average last seen at, and its users read ALSA to judge if a card will wheel. A card that wheels often is last seen late, so the second figure carries most of the information. We estimate the chance from both, with one logistic curve for each pick k:

    P(wheel | seen at pick k) = 1 / (1 + exp(−(βₖ + γₖ a + δₖ ℓ)))

We fitted the three constants of each pick to observed wheels in 48,152 drafts of the 2025 Powered Cube, from the 17lands public records, where we could count a, ℓ and the real wheels for each card. On cards held out of the fit, the median absolute error was 1 to 2 points and 9 cards in 10 were within 3 to 5 points.

| Seen at pick | Median error, both figures | 9 cards in 10 | Median error, pick position alone | 9 cards in 10 |
|---|---|---|---|---|
| 1 | 2.3 points | 5.1 | 2.9 | 7.1 |
| 3 | 1.1 | 2.8 | 2.6 | 6.0 |
| 5 | 1.6 | 3.9 | 3.3 | 7.4 |
| 7 | 1.4 | 4.1 | 2.5 | 6.0 |

The first version of the page used the pick position alone. It gave two cards with the same average pick the same chance, also when one of them goes late in most pods and early in a few. The last-seen figure separates such cards.

We also tried a model with no fitted constants, in which each other card in the pack is taken ahead of this one with a fixed chance. It was far too steep: at pick 5 it gave 11% where the observed rate was 30%. We dropped it.

The estimate has three limits. It is not a count: the inputs are from the dates that you choose, and the step from those two averages to a chance comes from the 2025 drafts. The constants describe the 2025 card list and its drafters, so the accuracy on the current cube can differ. And a logistic curve cannot give 0: for a card that drafters take first it gives about 2%, which is inside the error of the estimate, while such cards did not wheel at all in the 2025 drafts. We therefore show a chance below 3% as "< 3%". Read it as "probably does not wheel", and not as a measured rate.

Read the chart at the pick where you see the card. If your deck needs it, weigh that chance against taking it now.

## Wheel value

The wheel value joins the two questions "is the card strong?" and "will it come back?" into one figure:

    wheel value = P(wheel | seen at pick 1) × (win rate − average win rate of the shown cards)

It is in points of win rate. Lightning Helix, in the last two weeks with all cards shown: 4.1 points above the average, taken at pick 10.0 on average, last seen at pick 7.5 on average, so the chance to wheel is about 68%, and the wheel value is 2.8. It was the highest of the 538 ranked cards.

We multiply and do not divide. A ratio of the chance to wheel to the win rate is highest for a weak card that always wheels, which no drafter wants. The product is high only when a card is both above the average and likely to come back. A card at or below the average has the value 0: a wait for it gains nothing, however often it wheels.

Where to read it:

- **The Table** has a "Wheel value" column when the measure is one of the two win rates. Press the column's name to sort by it, and press "Rank" to return.
- **The Underrated/Overrated chart** has a ring around the five cards with the highest wheel value.

The figure has no likely range and no tiers. It inherits the error of the wheel estimate (about 2 points for a typical card) and the range of the win rate, and we have not combined them. Use it to find candidates, then check the two cards in Compare. It also uses pick 1 for every card. Later in a pack the chance to wheel is lower, and the order of the cards changes little.
