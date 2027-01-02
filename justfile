# Cube curve: charts of Powered Cube card strength, drawn by Blood in the browser.

export PATH := env_var('HOME') + "/.blood/bin:" + env_var('PATH')

# List the recipes.
default:
    @just --list

# Download the current cube's card data from the 17lands site into web/data/.
# Keep that data on this machine: see the caution in scripts/fetch-live.sh.
fetch:
    scripts/fetch-live.sh
    python3 -I scripts/images.py

# Look up the picture of each card on Scryfall again (about 8 requests).
images:
    python3 -I scripts/images.py

# Download the 17lands public dataset (an older run) and count it into web/data/.
fetch-public:
    scripts/fetch-data.sh

# Count real wheels in the public draft records and fit the wheel estimate (needs fetch-public).
wheel-check:
    python3 -I scripts/wheel_check.py

# Count the downloaded dataset again, without a new download.
summarize:
    python3 -I scripts/summarize.py

# Write web/guide.html from docs/guide.md.
guide:
    python3 -I scripts/guide.py docs/guide.md web/guide.html

# Compile the Blood code to web/cubecurve.wasm.
build:
    blood build --target wasm32-unknown-unknown --emit cdylib --release -o web/cubecurve.wasm

# Typecheck, lint and test the Blood code.
test:
    blood check
    blood lint
    blood test

# Build, then serve the page at http://127.0.0.1:8137/.
serve: build
    python3 -m http.server 8137 --bind 127.0.0.1 --directory web

# Say how many Netlify credits are left for deploys in this billing period.
credits:
    python3 -I scripts/netlify-credits.py

# Publish web/ to the Netlify site (https://cube-curve.netlify.app/).
deploy: credits build
    netlify deploy --prod --dir web --no-build
