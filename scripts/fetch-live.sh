#!/usr/bin/env bash
# Download the current Powered Cube card data from the 17lands site into
# data/live/, then turn it into the small files that the page loads.
#
# CAUTION: run this by hand, not on a schedule. The 17Lands usage guidelines
# (https://www.17lands.com/usage_guidelines) discourage automated requests
# without permission. A page that shows this data must cite 17Lands at its top
# and must not show a cube run before its 7th day.
#
# The script makes 20 requests, with a pause between them: the five choices of
# dates (last week, last two weeks, the latest run, the last two
# runs, all runs), and all runs inside the decks of each of the five colours
# and the ten colour pairs.
#
# Usage: scripts/fetch-live.sh
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
live="$root/data/live"
mkdir -p "$live" "$root/data/raw"

fetch() { # fetch PERIOD [DECK COLOURS]
  local name="$1${2:+-$2}"
  curl --fail --silent --show-error --max-time 60 \
    -A "cube-curve (personal chart, 20 requests per run)" \
    --get "https://www.17lands.com/api/card_data" \
    --data-urlencode "expansion=Cube - Powered" \
    --data-urlencode "event_type=PremierDraft" \
    --data-urlencode "time_period=$1" \
    ${2:+--data-urlencode "colors=$2"} \
    -o "$live/$name.json.tmp"
  mv "$live/$name.json.tmp" "$live/$name.json"
  echo "saved data/live/$name.json ($(wc -c <"$live/$name.json" | tr -d ' ') bytes)"
}

fetch LAST_TWO_WEEKS
for period in LAST_WEEK LATEST_EVENT LAST_TWO_EVENTS ALL_TIME; do
  sleep 3
  fetch "$period"
done
for deck in W U B R G WU WB WR WG UB UR UG BR BG RG; do
  sleep 3
  fetch ALL_TIME "$deck"
done

# The public card list gives each card's colour identity (for the dots).
if [ ! -f "$root/data/raw/cards.csv" ]; then
  curl --fail --silent --show-error -A "cube-curve (personal chart)" \
    -o "$root/data/raw/cards.csv" "https://data.17landscapes.com/analysis_data/cards/cards.csv"
fi

python3 -I "$root/scripts/live.py"
