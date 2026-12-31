# Cube curve: charts of Powered Cube card strength, drawn by Blood in the browser.

export PATH := env_var('HOME') + "/.blood/bin:" + env_var('PATH')

# List the recipes.
default:
    @just --list

# Download the 17lands public dataset and count it into web/data/.
fetch:
    scripts/fetch-data.sh

# Count the downloaded dataset again, without a new download.
summarize:
    python3 -I scripts/summarize.py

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
