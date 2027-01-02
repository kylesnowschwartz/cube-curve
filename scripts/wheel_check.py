"""Count how often cards really wheel, from the 17lands public draft file.

A card wheels when you see it in a pack, pass it, and the same pack comes back
to you with the card still in it. In a pod of eight that is eight picks later.

Reads data/raw/draft.csv.gz (the 2025 run of the cube).
Writes data/wheel-check.json: for each card its average pick position, the
average pick at which it was last seen in a pack and, for each pick at which a
drafter saw it and passed it, how often it came back.

The page does not read this file. It exists to check and tune the wheel
estimate in stats.blood. The live card data has no count of wheels. It has two
figures for each card that this script also computes from the drafts: the
average pick at which the card is taken, and the average pick at which it is
last seen. The script fits the real wheel rate on those two and prints the
constants.

Run with: python3 -I scripts/wheel_check.py
"""

import csv
import gzip
import json
import math
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "wheel-check.json"
POD = 8
LEAST_PICKS = 50


def solved(matrix, right):
    """The solution of a small set of linear equations."""
    n = len(right)
    rows = [row[:] + [right[i]] for i, row in enumerate(matrix)]
    for i in range(n):
        pivot = max(range(i, n), key=lambda r: abs(rows[r][i]))
        rows[i], rows[pivot] = rows[pivot], rows[i]
        for r in range(n):
            if r != i:
                factor = rows[r][i] / rows[i][i]
                for c in range(i, n + 1):
                    rows[r][c] -= factor * rows[i][c]
    return [rows[i][n] / rows[i][i] for i in range(n)]


def chance(weights, inputs):
    return 1 / (1 + math.exp(-sum(w * x for w, x in zip(weights, inputs))))


def fitted(rows):
    """The weights of an S-shaped curve: chance = 1 / (1 + exp(-(w . inputs))).

    Each row is the inputs of a card (the first is 1), how often it was seen
    and passed, and how often it came back.
    """
    size = len(rows[0][0])
    weights = [0.0] * size
    for _ in range(60):
        slope = [0.0] * size
        curve = [[1e-9 if i == j else 0.0 for j in range(size)] for i in range(size)]
        for inputs, n, k in rows:
            q = chance(weights, inputs)
            v = n * q * (1 - q)
            for i in range(size):
                slope[i] += (k - n * q) * inputs[i]
                for j in range(size):
                    curve[i][j] += v * inputs[i] * inputs[j]
        weights = [w + step for w, step in zip(weights, solved(curve, slope))]
    return weights


def off(weights, rows):
    """How far the curve is from the real rate of a card seen 1,000 times or
    more: the middle card and the card worse than 9 in 10."""
    gaps = sorted(abs(k / n - chance(weights, inputs)) for inputs, n, k in rows if n >= 1000)
    return gaps[len(gaps) // 2], gaps[len(gaps) * 9 // 10]


def rows_of(cards, pick, inputs):
    return [(inputs(c), c["seen"][pick - 1], c["back"][pick - 1])
            for c in cards if c["picks"] >= LEAST_PICKS and c["seen"][pick - 1]]


def held_out(cards, pick, inputs):
    """The error on cards that the fit did not see: fit on one half of the
    cards, measure on the other half, and take the mean of the two ways."""
    results = []
    for half in (0, 1):
        fit_on = rows_of([c for i, c in enumerate(cards) if i % 2 != half], pick, inputs)
        test_on = rows_of([c for i, c in enumerate(cards) if i % 2 == half], pick, inputs)
        results.append(off(fitted(fit_on), test_on))
    return tuple(sum(r[i] for r in results) / 2 for i in range(2))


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
        packs_with = [0] * len(names)         # packs in which a drafter saw the card
        last_seen_total = [0] * len(names)    # the sum of the last pick at which they saw it
        first_pack_sizes = {}

        def settle(packs):
            for shown in packs.values():
                last_seen = {}
                for number, (cards, taken) in shown.items():
                    for card in cards:
                        if last_seen.get(card, -1) < number:
                            last_seen[card] = number
                    later = shown.get(number + POD)
                    if later is None:
                        continue
                    for card in cards:
                        if card == taken:
                            continue
                        seen[card][number + 1] += 1
                        if card in later[0]:
                            back[card][number + 1] += 1
                for card, number in last_seen.items():
                    packs_with[card] += 1
                    last_seen_total[card] += number + 1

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
        if picks[i] == 0 or packs_with[i] == 0:
            continue
        cards.append({
            "name": name,
            "picks": picks[i],
            "average_pick": pick_total[i] / picks[i],
            "average_seen": last_seen_total[i] / packs_with[i],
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

    def by_pick(card):
        return [1, card["average_pick"]]

    def by_both(card):
        return [1, card["average_pick"], card["average_seen"]]

    print("The estimate of the page: chance = 1 / (1 + exp(-(base + taken * average pick + seen * average last seen)))")
    print("pick  base     taken    seen     off on held-out cards: middle card, 9 in 10 cards   (pick position alone)")
    for pick in range(1, POD):
        base, taken, last_seen = fitted(rows_of(cards, pick, by_both))
        middle, most_cards = held_out(cards, pick, by_both)
        old_middle, old_most = held_out(cards, pick, by_pick)
        print(f"{pick}     {base:.4f}  {taken:.4f}  {last_seen:.4f}   {middle:.3f}  {most_cards:.3f}   ({old_middle:.3f}  {old_most:.3f})")


if __name__ == "__main__":
    main()
