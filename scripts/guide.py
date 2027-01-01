"""Turns docs/guide.md (a small subset of Markdown) into web/guide.html.

A line "[Figure n: caption]" becomes the drawing n below, with example values.
Lines indented by four spaces become a block of formulas. Lines that start
with ">" become the short summary above the list of sections.
"""
import html
import re
import sys

draft, out = sys.argv[1], sys.argv[2]


def x(v, lo, hi, left=150, right=650):
    return round(left + (v - lo) / (hi - lo) * (right - left), 1)


def fig1():
    s = ['<svg viewBox="0 0 680 190" role="img" aria-label="Five example cards as a ranked list with equal spacing, and at their win rates on an axis">']
    s.append('<text class="cap" x="20" y="16">As a ranked list</text>')
    for i, name in enumerate("ABCDE"):
        y = 44 + i * 28
        s.append(f'<text class="num" x="34" y="{y + 4}">{i + 1}</text><circle class="d" cx="56" cy="{y}" r="6"/><text class="lab" x="70" y="{y + 4}">Card {name}</text>')
    s.append('<text class="cap" x="200" y="16">At their win rates</text>')
    lo, hi = 55, 62
    ax = lambda v: x(v, lo, hi, 210, 650)
    s.append(f'<line class="ax" x1="{ax(lo)}" y1="120" x2="{ax(hi)}" y2="120"/>')
    for t in range(55, 63):
        s.append(f'<line class="ax" x1="{ax(t)}" y1="120" x2="{ax(t)}" y2="125"/><text class="mid" x="{ax(t)}" y="140">{t}%</text>')
    for name, v, dy in [("A", 61.4, 0), ("B", 57.3, 0), ("C", 57.1, -13), ("D", 56.9, 0), ("E", 56.6, -13)]:
        s.append(f'<circle class="d" cx="{ax(v)}" cy="{108 + dy}" r="6"/>')
    s.append(f'<text class="lab mid" x="{ax(61.4)}" y="86">A</text><text class="lab mid" x="{ax(57.0)}" y="74">B, C, D, E</text>')
    s.append(f'<text class="mid" x="{ax(59.3)}" y="166">4.1 points from A to B, 0.7 points from B to E</text>')
    s.append('</svg>')
    return "".join(s)


def fig2():
    lo, hi = 52, 62
    s = ['<svg viewBox="0 0 680 170" role="img" aria-label="Two example cards measured at 60 percent. The card with 200 games moves to 56.9 percent and the card with 5,000 games moves to 59.7 percent">']
    s.append(f'<line class="ax" x1="{x(lo, lo, hi)}" y1="126" x2="{x(hi, lo, hi)}" y2="126"/>')
    for t in range(52, 63, 2):
        s.append(f'<line class="ax" x1="{x(t, lo, hi)}" y1="126" x2="{x(t, lo, hi)}" y2="131"/><text class="mid" x="{x(t, lo, hi)}" y="146">{t}%</text>')
    a = x(55, lo, hi)
    s.append(f'<line class="avg" x1="{a}" y1="22" x2="{a}" y2="126"/><text class="mid" x="{a}" y="14">centre 55%</text>')
    for label, y, adj, r0, r1 in [("A: 200 games", 52, 56.9, 53.3, 60.5), ("B: 5,000 games", 96, 59.7, 58.6, 60.8)]:
        m = x(60, lo, hi)
        s.append(f'<text class="lab" x="20" y="{y + 4}">{label}</text>')
        s.append(f'<line class="rng" x1="{x(r0, lo, hi)}" y1="{y}" x2="{x(r1, lo, hi)}" y2="{y}"/>')
        s.append(f'<circle class="hollow" cx="{m}" cy="{y}" r="6"/>')
        if m - x(adj, lo, hi) > 24:
            s.append(f'<path class="arrow" d="M{m - 9},{y - 12} L{x(adj, lo, hi) + 10},{y - 12} m6,-4 l-6,4 l6,4"/>')
        s.append(f'<circle class="d" cx="{x(adj, lo, hi)}" cy="{y}" r="6"/><text class="lab mid" x="{x(adj, lo, hi)}" y="{y + 22}">{adj}%</text>')
    s.append(f'<circle class="hollow" cx="160" cy="162" r="5"/><text x="170" y="166">measured</text><circle class="d" cx="250" cy="162" r="5"/><text x="260" y="166">adjusted</text><line class="rng" x1="340" y1="162" x2="366" y2="162"/><text x="372" y="166">likely range</text>')
    s.append('</svg>')
    return "".join(s)


def fig3():
    dots = [1.0, 1.35, 1.7, 4.0, 4.3, 4.6, 4.9, 5.2, 5.5, 8.0, 8.35, 8.7]
    lo, hi = 0.5, 9.2
    s = ['<svg viewBox="0 0 680 150" role="img" aria-label="Twelve example cards in three groups. Cuts after every fourth card pass through the middle group. Cuts at the natural breaks fall in the empty stretches">']
    for label, y, cuts in [("Cut after every 4th card", 40, [4.15, 5.05]), ("Cut where the cards separate", 104, [2.85, 6.75])]:
        s.append(f'<text class="lab" x="20" y="{y - 22}">{label}</text>')
        s.append(f'<line class="ax" x1="{x(lo, lo, hi, 20, 660)}" y1="{y + 12}" x2="{x(hi, lo, hi, 20, 660)}" y2="{y + 12}"/>')
        for v in dots:
            s.append(f'<circle class="d" cx="{x(v, lo, hi, 20, 660)}" cy="{y}" r="6"/>')
        for c in cuts:
            s.append(f'<line class="cutline" x1="{x(c, lo, hi, 20, 660)}" y1="{y - 16}" x2="{x(c, lo, hi, 20, 660)}" y2="{y + 16}"/>')
    s.append('</svg>')
    return "".join(s)


FIGURES = {"1": fig1, "2": fig2, "3": fig3}


def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"`(.+?)`", r"<code>\1</code>", t)
    return t


def slug(t):
    return re.sub(r"[^a-z0-9]+", "-", t.lower().split(":")[0]).strip("-")


lines = open(draft).read().split("\n")
body, toc, i = [], [], 0
title = ""
tldr = ""
while i < len(lines):
    line = lines[i]
    if line.startswith("# "):
        title = line[2:]
        i += 1
    elif line.startswith("## "):
        name = line[3:]
        toc.append((slug(name), name))
        body.append(f'<h2 id="{slug(name)}">{inline(name)}</h2>')
        i += 1
    elif line.startswith("[Figure"):
        n, caption = re.match(r"\[Figure (\d+): (.*)\]$", line).groups()
        body.append(f'<figure class="fig">{FIGURES[n]()}<figcaption>{inline(caption[0].upper() + caption[1:])} The values are examples.</figcaption></figure>')
        i += 1
    elif line.startswith(">"):
        parts = []
        steps = []
        while i < len(lines) and lines[i].startswith(">"):
            text = lines[i][1:].strip()
            i += 1
            step = re.match(r"\d+\. (.*)", text)
            if step:
                steps.append(step.group(1))
                continue
            if steps:
                parts.append("<ol>" + "".join(f"<li>{inline(s)}</li>" for s in steps) + "</ol>")
                steps = []
            head = re.match(r"\*\*(.*)\*\*$", text)
            if head and not parts:
                parts.append(f'<h2 id="tldr">{html.escape(head.group(1), quote=False)}</h2><div class="tasks">')
            elif head:
                parts.append(f"</div><div><h3>{html.escape(head.group(1), quote=False)}</h3>" if parts[-1].endswith("</ol>") else f"<div><h3>{html.escape(head.group(1), quote=False)}</h3>")
            elif text:
                parts.append(f"<p>{inline(text)}</p>")
        if steps:
            parts.append("<ol>" + "".join(f"<li>{inline(s)}</li>" for s in steps) + "</ol>")
        tldr = '<aside class="tldr" aria-labelledby="tldr">' + "".join(parts) + "</div></div></aside>"
    elif line.startswith("    "):
        rows = []
        while i < len(lines) and lines[i].startswith("    "):
            rows.append(html.escape(lines[i][4:], quote=False))
            i += 1
        body.append('<pre class="math">' + "\n".join(rows) + "</pre>")
    elif line.startswith("|"):
        rows = []
        while i < len(lines) and lines[i].startswith("|"):
            rows.append([c.strip() for c in lines[i].strip("|").split("|")])
            i += 1
        head, rest = rows[0], rows[2:]
        t = "<div class=\"scroll\"><table><thead><tr>" + "".join(f"<th>{inline(c)}</th>" for c in head) + "</tr></thead><tbody>"
        for r in rest:
            t += "<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>"
        body.append(t + "</tbody></table></div>")
    elif line.startswith("- ") or re.match(r"\d+\. ", line):
        tag = "ul" if line.startswith("- ") else "ol"
        items = []
        while i < len(lines) and (lines[i].startswith("- ") or re.match(r"\d+\. ", lines[i])):
            items.append(re.sub(r"^(- |\d+\. )", "", lines[i]))
            i += 1
        body.append(f"<{tag}>" + "".join(f"<li>{inline(t)}</li>" for t in items) + f"</{tag}>")
    elif line.strip():
        body.append(f"<p>{inline(line)}</p>")
        i += 1
    else:
        i += 1

lead = body.pop(0)
page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<link rel="stylesheet" href="style.css">
<script src="theme.js"></script>
</head>
<body>
<main class="viz-root guide">
  <header>
    <button type="button" id="theme" class="theme" aria-label="Change to dark mode"><svg class="moon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8 5.6 5.6 0 1 0 13.2 9.6Z"/></svg><svg class="sun" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"/></svg></button>
    <p class="crumb"><a href="./">Cube curve</a></p>
    <h1>{html.escape(title)}</h1>
    {lead.replace('<p>', '<p class="sub">')}
  </header>
  {tldr}
  <nav class="toc" aria-label="On this page">
    <ol>
{chr(10).join(f'      <li><a href="#{s}">{html.escape(n)}</a></li>' for s, n in toc)}
    </ol>
  </nav>
  <article>
{chr(10).join(body)}
  </article>
  <footer class="sub">
    <p><a href="./">Back to the charts</a></p>
  </footer>
</main>
</body>
</html>
"""
open(out, "w").write(page)
print(len(toc), "sections")
