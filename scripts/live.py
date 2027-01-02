"""Turn the live 17lands card data into the per-card count files of the page.

Reads the files in data/live/ (saved by scripts/fetch-live.sh), and
data/raw/cards.csv when it is there.
Writes one file for each choice of dates, such as web/data/last14.json and
web/data/run.json, and one file for the decks of each colour and each colour
pair, such as web/data/decks-U.json and web/data/decks-UR.json. It also writes
web/data/by-deck.json: for each card, its games and wins in each kind of deck,
for the "By deck" tab.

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

# Output file, input file, label, and the days the window covers (None: one
# or more whole runs of the event).
WINDOWS = [
    ("last7", "LAST_WEEK", "Last week", 7),
    ("last14", "LAST_TWO_WEEKS", "Last two weeks", 14),
    ("run", "LATEST_EVENT", "Whole latest run", None),
    ("runs2", "LAST_TWO_EVENTS", "Last two runs, cards of the current list", None),
    ("all", "ALL_TIME", "All runs, cards of the current list", None),
]

# The file whose cards are the current list. A window that reaches into an
# earlier run also has that run's cards; the page leaves them out.
CURRENT = "LAST_TWO_WEEKS"

# The decks of one colour and of each colour pair. A file counts games only in
# decks of those colours; the pick figures in it are the same as in the file
# for all decks. One kind of deck has a small part of the games, so its file
# covers all runs: two weeks give ranges wider than the differences between
# the cards.
COLOUR_WORDS = {"W": "white", "U": "blue", "B": "black", "R": "red", "G": "green"}
DECKS = ["W", "U", "B", "R", "G", "WU", "WB", "WR", "WG", "UB", "UR", "UG", "BR", "BG", "RG"]
WINDOWS += [
    (f"decks-{deck}", f"ALL_TIME-{deck}",
     f"All runs, {'-'.join(COLOUR_WORDS[c] for c in deck)} decks, cards of the current list", None)
    for deck in DECKS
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
    seen_packs, seen_total = count(card.get("avg_seen"), card.get("seen_count"))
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
        "seen_packs": seen_packs,
        "seen_total": seen_total,
    }


def merged(cards):
    """One entry for each name: all runs lists some cards once for each printing."""
    by_name = {}
    for card in cards:
        kept = by_name.setdefault(card["name"], card)
        if kept is not card:
            for field, value in card.items():
                if isinstance(value, int):
                    kept[field] += value
    return list(by_name.values())


def read_cards(period, identity, current):
    """The cards of one downloaded file, or None when the file is absent."""
    source = LIVE / f"{period}.json"
    if not source.exists():
        return None
    cards = json.loads(source.read_text(encoding="utf-8"))["data"]
    return merged([convert(card, identity) for card in cards
                   if card["game_count"] and (current is None or card["name"] in current)])


def by_deck(identity, current):
    """Each card's games and wins in each kind of deck, over all runs.

    A card has a cell for a kind of deck when 17lands gives its win rate
    there. The page works out the average of each kind of deck from the
    totals, and sets each card against the average of the decks it is in.
    """
    every = read_cards("ALL_TIME", identity, current)
    if every is None:
        return None
    # The group, the colours and the types are here so that the By deck tab
    # needs no other file: its rows do not depend on the Dates or Decks choice.
    cards = {card["name"]: {"name": card["name"], "group": card["group"], "colors": card["colors"],
                            "types": card["types"], "hand_games": card["hand_games"],
                            "deck_games": card["deck_games"], "cells": {}} for card in every}
    decks = []
    for deck in DECKS:
        listed = read_cards(f"ALL_TIME-{deck}", identity, current)
        if listed is None:
            continue
        total = {"key": deck, "hand_games": 0, "hand_wins": 0, "deck_games": 0, "deck_wins": 0}
        for card in listed:
            for field in ("hand_games", "hand_wins", "deck_games", "deck_wins"):
                total[field] += card[field]
            if card["name"] in cards and (card["hand_games"] or card["deck_games"]):
                cards[card["name"]]["cells"][deck] = [card["hand_games"], card["hand_wins"],
                                                       card["deck_games"], card["deck_wins"]]
        decks.append(total)
    fetched = datetime.date.fromtimestamp((LIVE / "ALL_TIME.json").stat().st_mtime)
    return {
        "event": "Powered Cube, Premier Draft",
        "source": "17lands card data",
        "label": "All runs, cards of the current list",
        "end": fetched.isoformat(),
        "decks": decks,
        "cards": [card for card in cards.values() if card["cells"]],
    }


def main():
    identity = identities()
    current = None
    if (LIVE / f"{CURRENT}.json").exists():
        listed = json.loads((LIVE / f"{CURRENT}.json").read_text(encoding="utf-8"))["data"]
        current = {card["name"] for card in listed if card["game_count"]}
    OUT.mkdir(parents=True, exist_ok=True)
    for key, period, label, days in WINDOWS:
        source = LIVE / f"{period}.json"
        if not source.exists():
            print(f"skipped {key}: no data/live/{period}.json")
            continue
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
            "cards": merged([convert(card, identity) for card in cards
                             if card["game_count"] and (current is None or card["name"] in current)]),
        }
        path = OUT / f"{key}.json"
        path.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"wrote {path.relative_to(ROOT)}: {label}, {len(doc['cards'])} cards")
    doc = by_deck(identity, current)
    if doc is None:
        print("skipped by-deck: no data/live/ALL_TIME.json")
    else:
        path = OUT / "by-deck.json"
        path.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"wrote {path.relative_to(ROOT)}: {len(doc['decks'])} kinds of deck, {len(doc['cards'])} cards")


if __name__ == "__main__":
    sys.exit(main())
