#!/usr/bin/env bash
# Download the 17lands public dataset for the Arena Powered Cube into data/raw/,
# then count it into the small files that the page loads.
#
# These files are the data that 17lands permits for outside use:
# https://www.17lands.com/public_datasets
# The site's own card ratings pages are not used, because 17lands marks that
# data as for use on 17lands.com only.
#
# Usage: scripts/fetch-data.sh
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
raw="$root/data/raw"
base="https://data.17landscapes.com/analysis_data"
set_name="Cube_-_Powered"
event="PremierDraft"
mkdir -p "$raw"

fetch() { # fetch URL FILE
  curl --fail --silent --show-error -A "cube-curve (personal chart)" -o "$raw/$2.tmp" "$1"
  mv "$raw/$2.tmp" "$raw/$2"
  echo "saved data/raw/$2 ($(wc -c <"$raw/$2" | tr -d ' ') bytes)"
}

fetch "$base/game_data/game_data_public.$set_name.$event.csv.gz" game.csv.gz
fetch "$base/draft_data/draft_data_public.$set_name.$event.csv.gz" draft.csv.gz
fetch "$base/cards/cards.csv" cards.csv

python3 -I "$root/scripts/summarize.py"
