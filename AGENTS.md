This is a Blood package (`package.blood` + `.blood` files) compiled to WebAssembly for the page in `web/`.
The Blood compiler is at `~/.blood/bin/blood` and is not on PATH; the `justfile` adds it.
Run `blood guide` for syntax and laws, `blood guide std` for the standard library, `blood guide ffi` for WebAssembly.
Run `just test` after edits, and `just build` before looking at the page (`just serve`).

Data rule: use only the 17lands public datasets (`scripts/fetch-data.sh`). The JSON addresses behind the 17lands
site's own pages return a notice that their data is for use on 17lands.com only, so do not read them.
