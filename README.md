# Cube curve

A web page that shows how the cards of the Magic: The Gathering Arena Powered
Cube compare, as curves instead of a ranked list. A ranked list hides the size
of each step between cards; this page shows it. Point at any card to see its
picture.

![The page with the multicolour cards, and the hover card for Figure of Destiny](docs/page.png)

## What you need

| Tool | Why | Get it |
|---|---|---|
| Blood compiler at `~/.blood/bin/blood` | compiles the page's code | [anomalyco/blood](https://github.com/anomalyco/blood) |
| `wasm-ld` | links the code for the browser | `brew install lld` |
| Python 3 | counts the data, serves the page | installed with macOS developer tools |
| `just` | runs the commands below | `brew install just` |

## Run it

```sh
just fetch   # download the current cube's card data from 17lands: a few seconds
just serve   # build the page and serve it at http://127.0.0.1:8137/
```

`just test` runs the type check, the linter and the tests.

## What the page shows

| Part | What to read from it |
|---|---|
| Where the cards sit | One dot for each card along the win rate, in the card's colours. Dots together are cards of similar strength. An empty stretch is a real gap. |
| How fast the cards fall off | The cards in rank order. A steep part is a big step. A flat part is a group of similar cards. |
| Every card | The figures behind both charts. |

- You choose the dates, the measure, the colour and the number of tiers.
- [docs/method.md](docs/method.md) explains the adjustment for sample size, the tiers and the curves.

## Limits

- `just fetch` reads the card data of the [17lands](https://www.17lands.com)
  site for the current cube. 17lands marks that data as for use on its own
  site only. Keep it on your machine, and do not publish the page with it.
- `just fetch-public` uses the [17lands public datasets](https://www.17lands.com/public_datasets)
  instead (about 120 MB). 17lands permits their use, but they can be a year
  old and hold an older cube list.
- Card pictures load from [Scryfall](https://scryfall.com), so they need a
  network connection.
