"""Looks up the picture of every card once and writes web/data/images.json.

The page then loads a picture straight from Scryfall's image server, with no
call to the Scryfall API when the reader points at a card.

It asks the Scryfall API for 75 card names in each request (about 8 requests
for the cube), with a pause between requests.

Usage: python3 -I scripts/images.py
"""
import glob
import json
import os
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "web", "data")
HOST = "https://cards.scryfall.io/"
MOST_NAMES = 75


def card_names():
    names = set()
    for path in glob.glob(os.path.join(DATA, "*.json")):
        if os.path.basename(path) == "images.json":
            continue
        with open(path) as f:
            names.update(card["name"] for card in json.load(f)["cards"])
    return sorted(names)


def ask(names):
    body = json.dumps({"identifiers": [{"name": name} for name in names]}).encode()
    request = urllib.request.Request(
        "https://api.scryfall.com/cards/collection",
        data=body,
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "cube-curve (personal chart, card pictures)",
        },
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)


def picture(card):
    """The part of the picture's address after the size, such as
    front/7/6/7673784e.jpg?1783903008. A card of two faces has its front."""
    uris = card.get("image_uris") or (card.get("card_faces") or [{}])[0].get("image_uris")
    address = (uris or {}).get("normal", "")
    start = HOST + "normal/"
    return address[len(start):] if address.startswith(start) else None


def look_up(names, pictures):
    """Fills `pictures` for the names that Scryfall knows. Returns the rest."""
    left = set(names)
    for at in range(0, len(names), MOST_NAMES):
        if at:
            time.sleep(0.3)
        for card in ask(names[at:at + MOST_NAMES]).get("data", []):
            # A card of two faces answers to its full name and to its front.
            own = [card.get("name", "")] + [face.get("name", "") for face in card.get("card_faces", [])[:1]]
            address = picture(card)
            for name in own:
                if name in left and address:
                    pictures[name] = address
                    left.discard(name)
    return sorted(left)


def main():
    names = card_names()
    if not names:
        sys.exit("no card files in web/data: run `just fetch` first")
    pictures = {}
    missing = look_up(names, pictures)
    # Ask again for a split card by its first half.
    halves = {name.split(" // ")[0]: name for name in missing if " // " in name}
    if halves:
        time.sleep(0.3)
        found = {}
        look_up(sorted(halves), found)
        for half, address in found.items():
            pictures[halves[half]] = address
        missing = [name for name in missing if name not in pictures]
    with open(os.path.join(DATA, "images.json"), "w") as f:
        json.dump({"host": HOST, "cards": pictures}, f, separators=(",", ":"))
    print(f"pictures for {len(pictures)} of {len(names)} cards")
    for name in missing:
        print(f"  no picture found: {name} (the page asks Scryfall by name for it)")


if __name__ == "__main__":
    main()
