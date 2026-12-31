This is a Blood package (`package.blood` + `.blood` files) compiled to WebAssembly for the page in `web/`.
The Blood compiler is at `~/.blood/bin/blood` and is not on PATH; the `justfile` adds it.
Run `blood guide` for syntax and laws, `blood guide std` for the standard library, `blood guide ffi` for WebAssembly.
Run `just test` after edits, and `just build` before looking at the page (`just serve`).

Data: `just fetch` reads the live card data of the 17lands site (`scripts/fetch-live.sh`), which Kyle chose on
2027-01-01 because the public datasets hold only an older cube list. 17lands marks the live data as for use on
17Lands.com only. Keep it on this machine: never commit `data/` or `web/data/`, never publish the page with that
data in it, and keep the download to the 12 requests of the script per run. `just fetch-public` uses the public datasets.

## Page design

Kyle chose these rules on 2027-01-01. Keep to them when you change the page.

- One look for one job. A choice that changes the data has a border and a
  fill, and it is in the "Showing" zone. A view tab is an underlined word on
  the top edge of the views panel. A figure has no box.
- The page has three zones: "Showing", "At a glance" and the views. Below
  1,400 px the zones are in one column. From 1,400 px, "Showing" is a column
  on the left.
- An item is in the zone that it acts on: the search and the colour key are
  in the views panel.
- No box with a thick or coloured border on one side. Kyle calls that style
  AI UI slop (2027-01-02). A box has the same thin border on every side.
- Explanations are not in view by default. They go in a "?" help button or
  in the closed "How to read this" block of a chart.

## Guide page

- The text is `docs/guide.md`. `just guide` writes `web/guide.html` from it.
- Kyle chose the tone on 2027-01-02: an analyst's note. First person plural,
  exact statistical terms, a formula block for each method, the trade-off of
  each choice, and a short "What to read" list for each chart. He rejected
  the first version, which was labelled bullets in a neutral voice.
- Check each formula against `stats.blood` and `chart.blood` when the code or
  the text changes.
- Use example values only. No 17lands figures on the page.
- The steps in the "Author's tl;dr" of the guide and in "How to use this
  page" of `web/index.html` are the same text. Change both together.
