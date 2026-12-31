#!/usr/bin/env bash
# Download the current Powered Cube card data from the 17lands site into
# data/live/, then turn it into the small files that the page loads.
#
# CAUTION: keep this data on this machine. 17lands marks it as for use on
# 17Lands.com only; the data it permits elsewhere is the public datasets
# (scripts/fetch-data.sh). Do not publish the page with this data in it.
#
# The script makes two requests, with a pause between them.
#
# Usage: scripts/fetch-live.sh
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
live="$root/data/live"
mkdir -p "$live" "$root/data/raw"

fetch() { # fetch PERIOD
  curl --fail --silent --show-error --max-time 60 \
    -A "cube-curve (personal chart, 2 requests per run)" \
    --get "https://www.17lands.com/api/card_data" \
    --data-urlencode "expansion=Cube - Powered" \
    --data-urlencode "event_type=PremierDraft" \
    --data-urlencode "time_period=$1" \
    -o "$live/$1.json.tmp"
  mv "$live/$1.json.tmp" "$live/$1.json"
  echo "saved data/live/$1.json ($(wc -c <"$live/$1.json" | tr -d ' ') bytes)"
}

fetch LAST_TWO_WEEKS
sleep 3
fetch LATEST_EVENT

# The public card list gives each card's colour identity (for the dots).
if [ ! -f "$root/data/raw/cards.csv" ]; then
  curl --fail --silent --show-error -A "cube-curve (personal chart)" \
    -o "$root/data/raw/cards.csv" "https://data.17landscapes.com/analysis_data/cards/cards.csv"
fi

python3 -I "$root/scripts/live.py"
