"""Count how often cards really wheel, from the 17lands public draft file.

A card wheels when you see it in a pack, pass it, and the same pack comes back
to you with the card still in it. In a pod of eight that is eight picks later.

Reads data/raw/draft.csv.gz (the 2025 run of the cube).
Writes data/wheel-check.json: for each card its average pick position and, for
each pick at which a drafter saw it and passed it, how often it came back.

The page does not read this file. It exists to check and tune the wheel
estimate in chart.blood, which has only the average pick position to work from.

Run with: python3 -I scripts/wheel_check.py
"""

import csv
import gzip
import json
import math
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "wheel-check.json"
POD = 8
LEAST_PICKS = 50


def fit(cards, pick):
    """The S-shaped curve for one pick: chance = 1 / (1 + exp(-(base + slope * average pick))).

    Returns base, slope, and how far the curve is from the real rate of a
    card: the middle card and the card worse than 9 in 10 (cards seen 1,000
    times or more).
    """
    rows = [(c["average_pick"], c["seen"][pick - 1], c["back"][pick - 1])
            for c in cards if c["picks"] >= LEAST_PICKS and c["seen"][pick - 1]]
    base = slope = 0.0
    for _ in range(40):
        g0 = g1 = h00 = h01 = h11 = 0.0
        for x, n, k in rows:
            q = 1 / (1 + math.exp(-(base + slope * x)))
            g0 += k - n * q
            g1 += (k - n * q) * x
            v = n * q * (1 - q)
            h00 += v
            h01 += v * x
            h11 += v * x * x
        bottom = h00 * h11 - h01 * h01
        base += (h11 * g0 - h01 * g1) / bottom
        slope += (h00 * g1 - h01 * g0) / bottom
    off = sorted(abs(k / n - 1 / (1 + math.exp(-(base + slope * x)))) for x, n, k in rows if n >= 1000)
    return base, slope, off[len(off) // 2], off[len(off) * 9 // 10]


def main():
    with gzip.open(RAW / "draft.csv.gz", "rt", newline="", encoding="utf-8") as f:
        header = next(csv.reader([f.readline()]))
        first = next(i for i, c in enumerate(header) if c.startswith("pack_card_"))
        names = [c[len("pack_card_"):] for c in header if c.startswith("pack_card_")]
        last = first + len(names)
        index = {name: i for i, name in enumerate(names)}
        draft_at = header.index("draft_id")
        pack_at = header.index("pack_number")
        number_at = header.index("pick_number")
        pick_at = header.index("pick")

        most = 0
        seen = [[0] * 16 for _ in names]      # [card][pick from 1]: seen and passed
        back = [[0] * 16 for _ in names]      # ... and still there a lap later
        picks = [0] * len(names)
        pick_total = [0] * len(names)
        first_pack_sizes = {}

        def settle(packs):
            for shown in packs.values():
                for number, (cards, taken) in shown.items():
                    later = shown.get(number + POD)
                    if later is None:
                        continue
                    for card in cards:
                        if card == taken:
                            continue
                        seen[card][number + 1] += 1
                        if card in later[0]:
                            back[card][number + 1] += 1

        current = None
        packs = {}
        drafts = 0
        for line in f:
            # The pack columns hold only counts, so a plain split from the right
            # is safe; card names with commas are all in the first few fields.
            head, *cells = line.rstrip("\n").rsplit(",", len(header) - first)
            row = next(csv.reader([head]))
            cells = cells[:last - first]
            if row[draft_at] != current:
                settle(packs)
                packs = {}
                current = row[draft_at]
                drafts += 1
            number = int(row[number_at])
            cards = {i for i, v in enumerate(cells) if v != "0"}
            taken = index.get(row[pick_at])
            packs.setdefault(row[pack_at], {})[number] = (cards, taken)
            most = max(most, number + 1)
            if number == 0:
                size = len(cards)
                first_pack_sizes[size] = first_pack_sizes.get(size, 0) + 1
            if taken is not None:
                picks[taken] += 1
                pick_total[taken] += number + 1
        settle(packs)

    cards = []
    for i, name in enumerate(names):
        if picks[i] == 0:
            continue
        cards.append({
            "name": name,
            "picks": picks[i],
            "average_pick": pick_total[i] / picks[i],
            "seen": seen[i][1:POD],
            "back": back[i][1:POD],
        })
    OUT.write_text(json.dumps({
        "drafts": drafts,
        "picks_in_a_pack": most,
        "first_pack_sizes": first_pack_sizes,
        "cards": cards,
    }, ensure_ascii=False), encoding="utf-8")
    print(f"{drafts} drafts, {most} picks in a pack, first pack sizes {first_pack_sizes}")
    print(f"wrote {OUT.relative_to(ROOT)}: {len(cards)} cards")
    print("pick  base     slope   off: middle card, 9 in 10 cards")
    for pick in range(1, POD):
        base, slope, middle, most_cards = fit(cards, pick)
        print(f"{pick}     {base:.4f}  {slope:.4f}  {middle:.3f}  {most_cards:.3f}")


if __name__ == "__main__":
    sys.exit(main())
