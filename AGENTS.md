This is a Blood package (`package.blood` + `.blood` files) compiled to WebAssembly for the page in `web/`.
The Blood compiler is at `~/.blood/bin/blood` and is not on PATH; the `justfile` adds it.
Run `blood guide` for syntax and laws, `blood guide std` for the standard library, `blood guide ffi` for WebAssembly.
Run `just test` after edits, and `just build` before looking at the page (`just serve`).

Data: `just fetch` reads the live card data of the 17lands site (`scripts/fetch-live.sh`), which Kyle chose on
2027-01-01 because the public datasets hold only an older cube list. The data files
carry the notice "This data is only for use on 17Lands.com". The 17lands usage guidelines
(https://www.17lands.com/usage_guidelines, read 2027-01-01) are the fuller rule, and they allow a site or tool that
builds on the card data under these conditions:

- Cite 17Lands (capital L) with a link to the Card Data page, clearly visible at the top of the page, with no
  suggestion that 17Lands endorses the page.
- Show no data of a cube run before its 7th day on Arena (12th day for a normal set).
- 17lands discourages automated requests to its API without explicit permission. Keep the download to the 20
  requests of the script per run, run it by hand, and get permission (their Discord) before any scheduled download.
- 17lands can ask anyone to stop.
- Kyle reported on 2027-01-02 that 17lands gave him permission to use the full data on this fan page, with the
  attribution already on the page. The reply itself is not in the repo: ask Kyle for its exact words before a step
  that depends on them, such as a scheduled download or a copy of every card's detail page.

The terms of service (read 2027-01-01) say in general terms that a user will not "modify, publish, transmit" the
site's content; Kyle chose on 2027-01-01 to publish under the usage guidelines and to ask 17lands with a link. Do not commit `data/` or `web/data/`. `just fetch-public` uses the public
datasets (CC BY 4.0).

**Decisions.** `docs/decisions/` has one short record for each design choice
(Context, Decision, Rejected, Consequences). A change that makes a new design
choice, or reverses one, adds a record or marks the old one "Replaced by".

Publishing: the code is public at https://github.com/kylesnowschwartz/cube-curve and the page is live at
https://cube-curve.netlify.app/. After a change to the page, run `just test`, commit and push `main`. The
Netlify site is not connected to GitHub, so a push alone does not change it: `just deploy` publishes `web/`
with the data that `just fetch` last downloaded.

Deploy in batches. Each deploy costs 15 Netlify credits, and the Free plan has 300 each month (20 deploys)
with no way to buy more. Kyle chose this on 2027-01-02, after the credits ran out in two days.

- Do not run `just deploy` after each commit. Commit and push as usual, and check the change on the local
  page (`just serve`, http://127.0.0.1:8137/).
- Run `just deploy` once when a session's work is finished, or when Kyle asks for it.
- Check the credits before each deploy: `just credits` counts the production deploys of the account in this
  billing period and says how many deploys are left. `just deploy` runs it first and stops when none is left.
  Tell Kyle the number that is left after a deploy.
- Say in each report whether the live site has the change or only GitHub has it.
- When Netlify answers "Account credit usage exceeded", stop and tell Kyle. Do not look for another way to
  publish.

## Page design

Kyle chose these rules on 2027-01-01. Keep to them when you change the page.

- One look for one job. A choice that changes the data has a border and a
  fill, and it is in the "Showing" zone. A view tab is a folder tab on a tinted
  strip at the top of the views panel, and the open tab has the panel's colour (2027-01-01: the underlined words
  did not stand out as tabs). A figure has no box.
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
- The steps for the common tasks are in "How to use this page" of
  `web/index.html` only. The guide does not repeat them.
