"""Turn the 17lands public game and draft files into small per-card count files.

Reads data/raw/game.csv.gz, data/raw/draft.csv.gz and data/raw/cards.csv.
Writes web/data/last14.json and web/data/run.json, which the page loads.

Each output file holds plain counts for one date window. The page does all the
statistics, so this script only counts.

Run with: python3 -I scripts/summarize.py
"""

import csv
import datetime
import gzip
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
OUT = ROOT / "web" / "data"
RECENT_DAYS = 14

csv.field_size_limit(1 << 24)


def card_facts():
    """Colour, type line and mana value for each card name, from cards.csv."""
    facts = {}
    with open(RAW / "cards.csv", newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            facts.setdefault(row["name"], row)
    return facts


def colour_group(fact):
    """One of W U B R G, Multi, Colorless or Land."""
    if fact is None:
        return "Colorless"
    if "Land" in fact["types"]:
        return "Land"
    identity = fact["color_identity"]
    if len(identity) == 1:
        return identity
    return "Multi" if identity else "Colorless"


def colours(fact):
    """The card's colour identity in the usual order, such as "WR". Empty for none."""
    identity = fact["color_identity"] if fact else ""
    return "".join(c for c in "WUBRG" if c in identity)


def new_counts(names):
    return {
        name: {
            "deck_games": 0, "deck_wins": 0,
            "hand_games": 0, "hand_wins": 0,
            "pool_games": 0,
            "picks": 0, "pick_total": 0,
        }
        for name in names
    }


def read_games():
    """Yield (day, won, in_deck, in_hand, in_pool) for each game."""
    with gzip.open(RAW / "game.csv.gz", "rt", newline="", encoding="utf-8") as f:
        reader = csv.reader(f)
        header = next(reader)
        time_at = header.index("game_time")
        won_at = header.index("won")
        first = next(i for i, c in enumerate(header) if c.startswith("opening_hand_"))
        names = [c[len("deck_"):] for c in header if c.startswith("deck_")]
        end = first + 5 * len(names)
        # Per card the columns are: opening_hand, drawn, tutored, deck, sideboard.
        for row in reader:
            opening = row[first:end:5]
            drawn = row[first + 1:end:5]
            deck = row[first + 3:end:5]
            side = row[first + 4:end:5]
            in_deck = [i for i, v in enumerate(deck) if v != "0"]
            in_hand = [i for i in in_deck if opening[i] != "0" or drawn[i] != "0"]
            in_side = [i for i, v in enumerate(side) if v != "0"]
            yield names, row[time_at][:10], row[won_at] == "True", in_deck, in_hand, in_side


def read_picks():
    """Yield (day, card name, pick number counted from 1) for each draft pick."""
    with gzip.open(RAW / "draft.csv.gz", "rt", newline="", encoding="utf-8") as f:
        header = next(csv.reader([f.readline()]))
        time_at = header.index("draft_time")
        number_at = header.index("pick_number")
        pick_at = header.index("pick")
        for line in f:
            # The pick is in the first few fields; the rest of the line is the
            # pack contents, which this script does not need.
            row = next(csv.reader([line[:400]]))
            yield row[time_at][:10], row[pick_at], int(row[number_at]) + 1


def main():
    facts = card_facts()
    windows = {}
    names = None
    days_seen = set()
    game_rows = []
    for names, day, won, in_deck, in_hand, in_side in read_games():
        days_seen.add(day)
        game_rows.append((day, won, in_deck, in_hand, in_side))
    last_day = max(days_seen)
    first_day = min(days_seen)
    recent_start = (
        datetime.date.fromisoformat(last_day) - datetime.timedelta(days=RECENT_DAYS - 1)
    ).isoformat()

    spec = {
        "last14": (f"Last {RECENT_DAYS} days of the run", recent_start),
        "run": ("Whole run", first_day),
    }
    for key, (label, start) in spec.items():
        windows[key] = {"label": label, "start": start, "end": last_day,
                        "games": 0, "counts": new_counts(names)}

    for day, won, in_deck, in_hand, in_side in game_rows:
        for window in windows.values():
            if day < window["start"]:
                continue
            window["games"] += 1
            counts = window["counts"]
            for i in in_deck:
                c = counts[names[i]]
                c["deck_games"] += 1
                c["deck_wins"] += won
                c["pool_games"] += 1
            for i in in_hand:
                c = counts[names[i]]
                c["hand_games"] += 1
                c["hand_wins"] += won
            for i in in_side:
                counts[names[i]]["pool_games"] += 1

    for day, name, number in read_picks():
        for window in windows.values():
            if day < window["start"] or name not in window["counts"]:
                continue
            c = window["counts"][name]
            c["picks"] += 1
            c["pick_total"] += number

    OUT.mkdir(parents=True, exist_ok=True)
    for key, window in windows.items():
        cards = []
        for name in names:
            fact = facts.get(name)
            cards.append({
                "name": name,
                "group": colour_group(fact),
                "colors": colours(fact),
                "types": fact["types"] if fact else "",
                **window["counts"][name],
            })
        doc = {
            "event": "Powered Cube, Premier Draft",
            "source": "17lands public datasets",
            "label": window["label"],
            "start": window["start"],
            "end": window["end"],
            "games": window["games"],
            "cards": cards,
        }
        path = OUT / f"{key}.json"
        path.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"wrote {path.relative_to(ROOT)}: {window['start']} to {window['end']}, "
              f"{window['games']} games, {len(cards)} cards")


if __name__ == "__main__":
    sys.exit(main())
