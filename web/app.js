// The page. It reads the reader's choices, asks the Blood module for each
// part of the page, and shows a card when the pointer is on one of its marks.

import { Charts, PARTS } from "./cubecurve.js";

const $ = (id) => document.getElementById(id);
const filters = $("filters");
const plots = { spread: $("spread"), rank: $("rank") };
const tip = $("tip");
const tipImage = tip.querySelector("img");

const charts = await Charts.load(fetch("cubecurve.wasm"));
const files = new Map(); // window name -> { bytes, facts }
let loaded = "";

async function useWindow(name) {
  if (!files.has(name)) {
    const response = await fetch(`data/${name}.json`);
    if (!response.ok) throw new Error(`data/${name}.json: ${response.status}. Run "just fetch" first.`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const { cards, ...facts } = JSON.parse(new TextDecoder().decode(bytes));
    files.set(name, { bytes, facts });
  }
  if (loaded !== name) {
    charts.setData(files.get(name).bytes);
    loaded = name;
  }
  return files.get(name).facts;
}

function choices() {
  const form = new FormData(filters);
  return {
    window: form.get("window"),
    measure: Number(form.get("measure")),
    group: Number(form.get("group")),
    tiers: Number(form.get("tiers")),
    adjusted: form.get("adjusted") === "on",
    width: Math.max(320, Math.floor(plots.spread.clientWidth)),
  };
}

async function draw() {
  hideTip();
  const chosen = choices();
  for (const plot of Object.values(plots)) plot.style.opacity = "0.5";
  let facts;
  try {
    facts = await useWindow(chosen.window);
  } catch (error) {
    $("source").textContent = String(error.message ?? error);
    return;
  }
  const dates = facts.start ? `${facts.start} to ${facts.end}` : `to ${facts.end}`;
  const games = facts.games ? `: ${Number(facts.games).toLocaleString("en")} games` : "";
  $("source").textContent = `${facts.event}, ${facts.label.toLowerCase()}, ${dates}${games}. Data: ${facts.source}.`;
  for (const option of filters.elements.window.options) {
    if (option.value === chosen.window) option.textContent = facts.label;
  }

  // The module writes markup from the data file. It replaces the characters
  // that mean something in HTML in every card name and type.
  $("summary").innerHTML = charts.render(chosen, PARTS.summary);
  plots.spread.innerHTML = charts.render(chosen, PARTS.spread);
  plots.rank.innerHTML = charts.render(chosen, PARTS.rank);
  $("table").innerHTML = charts.render(chosen, PARTS.table);

  const isShare = chosen.measure !== 3;
  filters.elements.adjusted.disabled = !isShare;
  $("range-note").hidden = !isShare;
  for (const plot of Object.values(plots)) plot.style.opacity = "1";
}

// ------------------------------------------------------------ hover card --

let hot = null; // data-i of the card under the pointer
let imageTimer = 0;

function rowOf(id) {
  return $("table").querySelector(`tr[data-i="${CSS.escape(id)}"]`);
}

function setHot(id) {
  if (hot === id) return;
  for (const el of document.querySelectorAll(".hot")) el.classList.remove("hot");
  hot = id;
  if (id === null) return;
  for (const el of document.querySelectorAll(`[data-i="${CSS.escape(id)}"]:not(.hit)`)) {
    el.classList.add("hot");
    // Draw the marked dot over its neighbours.
    if (el instanceof SVGGElement) el.parentNode.insertBefore(el, el.parentNode.querySelector(".hit"));
  }
}

function fillTip(row) {
  const d = row.dataset;
  tip.querySelector(".tip-name").textContent = d.name;
  tip.querySelector(".tip-types").textContent = d.types;
  tip.querySelector(".tip-value").textContent = d.value;
  const list = tip.querySelector("dl");
  list.replaceChildren();
  const add = (term, value) => {
    if (!value) return;
    const dt = document.createElement("dt");
    dt.textContent = term;
    const dd = document.createElement("dd");
    dd.textContent = value;
    list.append(dt, dd);
  };
  add("Colour", d.colour);
  add("Rank", `${d.rank}, tier ${d.tier}`);
  add("Likely range", d.range);
  add("Against average", d.gap);
  add("Sample", d.sample);

  // The picture comes from Scryfall by card name. Wait a moment first, so a
  // quick sweep across the chart does not ask for every card on the way.
  const src = `https://api.scryfall.com/cards/named?format=image&version=normal&fuzzy=${encodeURIComponent(d.name)}`;
  if (tipImage.dataset.name !== d.name) {
    clearTimeout(imageTimer);
    tipImage.dataset.name = d.name;
    tipImage.classList.remove("missing");
    tipImage.removeAttribute("src");
    tipImage.alt = "";
    imageTimer = setTimeout(() => {
      tipImage.src = src;
      tipImage.alt = `The card ${d.name}`;
    }, 90);
  }
}
tipImage.addEventListener("error", () => tipImage.classList.add("missing"));

function placeTip(x, y) {
  tip.hidden = false;
  const box = tip.getBoundingClientRect();
  const gap = 18;
  let left = x + gap;
  if (left + box.width > innerWidth - 8) left = x - gap - box.width;
  left = Math.max(8, left);
  const top = Math.max(8, Math.min(y - box.height / 2, innerHeight - box.height - 8));
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
}

function hideTip() {
  tip.hidden = true;
  setHot(null);
}

function point(event) {
  const mark = event.target.closest?.("[data-i]");
  if (!mark) return hideTip();
  const id = mark.dataset.i;
  const row = rowOf(id);
  if (!row) return hideTip();
  setHot(id);
  fillTip(row);
  placeTip(event.clientX, event.clientY);
}

for (const area of [plots.spread, plots.rank, $("table")]) {
  area.addEventListener("pointermove", point);
  area.addEventListener("pointerleave", hideTip);
}

// The same card on keyboard focus of a table row.
$("table").addEventListener("focusin", (event) => {
  const row = event.target.closest("tr[data-i]");
  if (!row) return;
  setHot(row.dataset.i);
  fillTip(row);
  const box = row.getBoundingClientRect();
  placeTip(box.left + 260, box.top + box.height / 2);
});
$("table").addEventListener("focusout", hideTip);

// A click on a chart mark brings its table row into view.
for (const plot of Object.values(plots)) {
  plot.addEventListener("click", (event) => {
    const mark = event.target.closest("[data-i]");
    const row = mark && rowOf(mark.dataset.i);
    if (row) row.scrollIntoView({ block: "center", behavior: "smooth" });
  });
}

filters.addEventListener("change", draw);
filters.addEventListener("submit", (event) => event.preventDefault());
let resizeTimer = 0;
new ResizeObserver(() => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(draw, 120);
}).observe(plots.spread);
