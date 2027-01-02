# Cube curve

A web page that shows how the cards of the Magic: The Gathering Arena Powered
Cube compare, as curves instead of a ranked list. A ranked list hides the size
of each step between cards, which cube-curve seeks to show. 

![The spread of the red cards, with the hover card of the card that the search found](docs/page.png)

## What you need

| Tool | Why | Get it |
|---|---|---|
| Blood compiler at `~/.blood/bin/blood` | compiles the page's code | [anomalyco/blood](https://github.com/anomalyco/blood) |
| `wasm-ld` | links the code for the browser | `brew install lld` |
| Python 3 | counts the data, serves the page | installed with macOS developer tools |
| `just` | runs the commands below | `brew install just` |

## Running Dev

```sh
just fetch   # download the current cube's card data from 17lands: about a minute
just serve   # build the page and serve it at http://127.0.0.1:8137/
```

`just test` runs the type check, the linter and the tests.

The page is live at <https://cube-curve.netlify.app/>. `just deploy` builds the
page and publishes `web/`, with the data that `just fetch` last downloaded.
It first runs `just credits`, which counts the Netlify credits left for deploys
this month and stops when none is left.

## The visualizations

The page has one group of choices and six tabs.

| Tab | What to read from it |
|---|---|
| Spread | One dot for each card along the win rate, in the card's colours. Dots together are cards of similar strength. An empty stretch is a real gap. |
| Rank | The cards in rank order. A steep part is a big step. A flat part is a group of similar cards. |
| Underrated/Overrated | How early drafters take each card against how it does. A card in the upper tint does better than cards taken at the same pick (underrated); a card in the lower tint does worse (overrated). A ring marks the cards with the highest wheel value: strong and likely to come back. |
| By deck | Each card against the average of each kind of deck that plays it. A card that only the best deck plays has a high win rate; this table shows if the card is above or below that deck's average. |
| Table | The figures behind the charts. Press "Wheel value" to sort by the chance to wheel times the win rate above average. |
| Compare | Two to four cards side by side: win rate with its likely range, rank, pick position and chance to wheel, with a short summary. |

- You choose the dates, the decks (all, one colour, or a colour pair), the measure, the
  cards' colour and the number of tiers (Auto takes the count from the data). Point at a card and
  the cards that are clearly different from it fade. Shift-click a second colour to see
  two colour groups together.
- Dates: last week, last two weeks, the whole latest run, the last two runs, or
  all runs. A longer choice has more games for each card, and it mixes in
  games from earlier card lists.
- "Find a card" draws a ring around each card whose name holds the typed
  text. The hover card of a single found card has a close button.
- A press on a tier's name at the top of the Spread or Rank chart shows that
  tier alone. A second press, or Escape, shows every tier again.
- The address of the page holds every choice: the choices under "Showing",
  the open tab, the search text, the one tier on screen, the order of the
  Table, the order, the rows and the marked cards of the By deck table,
  and the cards of the Compare tab. Copy the address to send the view to
  another person.
- The sun and moon button changes between light and dark mode. Without a
  press, the page follows the system setting.
- The magnifying glass on a chart opens it in a popup. There the wheel or the
  + and − buttons zoom the chart, and a drag moves it.
- The hover card shows the card's picture, its figures, and its chance to
  wheel for each pick at which you can see it.
- The page has three zones: "Showing" (the choices), "At a glance" (the
  figures) and the views. In a window of 1,400 px or wider, the choices are
  a column on the left.
- A "?" button beside a choice or a figure shows what it means. Each chart
  has a closed "How to read this" block.
- "How to read this page" opens the guide: what to look for in each chart,
  and the statistical choices behind it. Its text is `docs/guide.md`;
  `just guide` writes `web/guide.html` from it.
- [docs/method.md](docs/method.md) explains the adjustment for sample size,
  the tiers, the wheel estimate and the curves.

## Decisions

[docs/decisions](docs/decisions/README.md) has one short record for each
design choice: what we chose, what we rejected, and why.

## Licence

The code is under the [MIT licence](LICENSE). The licence does not cover the
17Lands data, the card pictures or the mana symbols.

## Limits

- `just fetch` reads the card data of the [17lands](https://www.17lands.com)
  site for the current cube. The [17Lands usage guidelines](https://www.17lands.com/usage_guidelines)
  apply: cite 17Lands at the top of the page, show no cube data before the
  7th day of a run, and get permission before any scheduled download.
- The chance to wheel is an estimate from two figures of the chosen dates: the
  average pick at which a card is taken (ATA) and at which it is last seen
  (ALSA).
  It is not a count of real wheels in the current cube.
- The mana symbols on the colour choices come from the
  [Mana font project](https://github.com/andrewgioia/mana). The symbol images
  are copyright Wizards of the Coast.
- `just fetch-public` uses the [17lands public datasets](https://www.17lands.com/public_datasets)
  instead (about 120 MB). 17lands permits their use, but they can be a year
  old and hold an older cube list.
- Card pictures load from [Scryfall](https://scryfall.com), so they need a
  network connection. `just fetch` also looks up the address of each picture
  (about 8 requests to the Scryfall API, saved in `web/data/images.json`), so
  the page loads a picture straight from Scryfall's image server. It loads
  the small pictures of the cards on screen ahead of time.
