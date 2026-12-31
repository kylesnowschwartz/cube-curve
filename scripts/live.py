"""Turn the live 17lands card data into the per-card count files of the page.

Reads data/live/LAST_TWO_WEEKS.json and data/live/LATEST_EVENT.json (saved by
scripts/fetch-live.sh), and data/raw/cards.csv when it is there.
Writes web/data/last14.json and web/data/run.json.

The live data gives rates and sample sizes. The page wants counts, so this
script multiplies each rate by its sample size.

Run with: python3 -I scripts/live.py
"""

import csv
import datetime
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
LIVE = ROOT / "data" / "live"
CARD_LIST = ROOT / "data" / "raw" / "cards.csv"
OUT = ROOT / "web" / "data"

# Output file, input file, label, and the days the window covers (None: the
# whole of the latest run of the event).
WINDOWS = [
    ("last14", "LAST_TWO_WEEKS", "Last two weeks", 14),
    ("run", "LATEST_EVENT", "Whole latest run", None),
]


def identities():
    """Colour identity for each card name, from the 17lands card list."""
    if not CARD_LIST.exists():
        return {}
    found = {}
    with open(CARD_LIST, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            found.setdefault(row["name"], row["color_identity"])
    return found


def in_order(colours):
    return "".join(c for c in "WUBRG" if c in colours)


def group(colours, types):
    """One of W U B R G, Multi, Colorless or Land."""
    if "Land" in types:
        return "Land"
    if len(colours) == 1:
        return colours
    return "Multi" if colours else "Colorless"


def count(rate, sample):
    """How many of `sample` a rate stands for. A missing rate gives no games."""
    if rate is None or not sample:
        return 0, 0
    return sample, round(rate * sample)


def convert(card, identity):
    types = " // ".join(card.get("types") or [])
    own = in_order(card.get("color") or "")
    deck_games, deck_wins = count(card["win_rate"], card["game_count"])
    hand_games, hand_wins = count(card["ever_drawn_win_rate"], card["ever_drawn_game_count"])
    picks, pick_total = count(card["avg_pick"], card["pick_count"])
    return {
        "name": card["name"],
        # The group is the card's own colour. The dot shows the colour
        # identity, so a land shows the colours of the mana it makes.
        "group": group(own, types),
        "colors": in_order(identity.get(card["name"], own)) or own,
        "types": types,
        "deck_games": deck_games,
        "deck_wins": deck_wins,
        "hand_games": hand_games,
        "hand_wins": hand_wins,
        "pool_games": card["pool_count"] or 0,
        "main_games": round((card["play_rate"] or 0) * (card["pool_count"] or 0)),
        "picks": picks,
        "pick_total": pick_total,
    }


def main():
    identity = identities()
    OUT.mkdir(parents=True, exist_ok=True)
    for key, period, label, days in WINDOWS:
        source = LIVE / f"{period}.json"
        cards = json.loads(source.read_text(encoding="utf-8"))["data"]
        fetched = datetime.date.fromtimestamp(source.stat().st_mtime)
        start = (fetched - datetime.timedelta(days=days)).isoformat() if days else ""
        doc = {
            "event": "Powered Cube, Premier Draft",
            "source": "17lands card data",
            "label": label,
            "start": start,
            "end": fetched.isoformat(),
            "games": 0,
            "cards": [convert(card, identity) for card in cards if card["game_count"]],
        }
        path = OUT / f"{key}.json"
        path.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"wrote {path.relative_to(ROOT)}: {label}, {len(doc['cards'])} cards")


if __name__ == "__main__":
    sys.exit(main())
