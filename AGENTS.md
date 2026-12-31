This is a Blood package (`package.blood` + `.blood` files) compiled to WebAssembly for the page in `web/`.
The Blood compiler is at `~/.blood/bin/blood` and is not on PATH; the `justfile` adds it.
Run `blood guide` for syntax and laws, `blood guide std` for the standard library, `blood guide ffi` for WebAssembly.
Run `just test` after edits, and `just build` before looking at the page (`just serve`).

Data: `just fetch` reads the live card data of the 17lands site (`scripts/fetch-live.sh`), which Kyle chose on
2027-01-01 because the public datasets hold only an older cube list. 17lands marks the live data as for use on
17Lands.com only. Keep it on this machine: never commit `data/` or `web/data/`, never publish the page with that
data in it, and keep the download to the 12 requests of the script per run. `just fetch-public` uses the public datasets.
