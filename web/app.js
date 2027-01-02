// The page. It reads the reader's choices, asks the Blood module for each
// part of the page, and shows a card when the pointer is on one of its marks.

import { Charts, PARTS } from "./cubecurve.js";

const $ = (id) => document.getElementById(id);
const filters = $("filters");
const views = $("views");
const plots = { spread: $("spread"), rank: $("rank"), picks: $("picks") };
const tabs = [...views.querySelectorAll('[role="tab"]')];
const find = $("find");
const tip = $("tip");
const tipImage = tip.querySelector("img");
const SVG = "http://www.w3.org/2000/svg";
const zoom = $("zoom"); // the dialog with the enlarged view of one chart

const charts = await Charts.load(fetch("cubecurve.wasm"));
const files = new Map(); // file name -> { bytes, facts, cards: [{ name, group }] }
let loaded = "";
let chosen = null; // the choices of the last draw
let addressRead = false; // true once the choices are set from the address

// Gets a data file; the module does not have it until `useFile`.
async function fetchFile(name) {
  if (files.has(name)) return;
  const response = await fetch(`data/${name}.json`);
  if (!response.ok) throw new Error(`data/${name}.json: ${response.status}. Run "just fetch" first.`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const { cards, ...facts } = JSON.parse(new TextDecoder().decode(bytes));
  files.set(name, { bytes, facts, cards: cards.map(({ name, group }) => ({ name, group })) });
}

// Gives a fetched file to the module.
function useFile(name) {
  if (loaded !== name) {
    charts.setData(files.get(name).bytes);
    loaded = name;
    $("names").replaceChildren(...files.get(name).cards.map(({ name }) => new Option(name)));
  }
  return files.get(name);
}

function choices() {
  const form = new FormData(filters);
  const decks = form.getAll("deck").join("");
  // The cards' panels have the same width; a hidden panel has none to measure.
  const panel = views.querySelector(".card:not([hidden])");
  return {
    // A deck filter has one file for each colour and each colour pair, over all runs.
    file: decks ? `decks-${decks}` : filters.elements.window.value,
    decks,
    measure: Number(form.get("measure")),
    // The chosen groups as one number: group k adds 2 to the power k; 0 is every card.
    group: form.getAll("group").reduce((sum, code) => sum + (code === "0" ? 0 : 2 ** Number(code)), 0),
    tiers: Number(form.get("tiers")),
    // The box itself: the form leaves a disabled box out, and the box is
    // disabled while the measure is the pick position.
    adjusted: filters.elements.adjusted.checked,
    tier: onlyTier,
    width: Math.max(320, Math.floor(panel.querySelector(".plot, .scroll").clientWidth)),
  };
}

// The one tier that the Spread and Rank charts show, from 1; 0 shows every
// tier. The Table and the figures at the top stay on every tier.
let onlyTier = 0;
function showOnlyTier(tier) {
  onlyTier = tier;
  return draw();
}

// The Table's order: by rank, or by wheel value with the highest first. The
// cards without a rank stay last.
let tableSort = "rank";
function sortTable() {
  const body = $("table").querySelector("tbody");
  if (!body) return;
  const byWheel = tableSort === "wheel" && Boolean($("table").querySelector('.sort[data-sort="wheel"]'));
  const wheel = (row) => (row.dataset.wheel === undefined ? -Infinity : Number(row.dataset.wheel));
  const rank = (row) => (row.dataset.rank === undefined ? Infinity : Number(row.dataset.rank));
  const rows = [...body.rows].sort((a, b) => (byWheel ? wheel(b) - wheel(a) : 0) || rank(a) - rank(b));
  body.append(...rows);
  for (const button of $("table").querySelectorAll(".sort")) {
    const on = button.dataset.sort === (byWheel ? "wheel" : "rank");
    button.classList.toggle("on", on);
    button.closest("th").setAttribute("aria-sort", on ? (byWheel ? "descending" : "ascending") : "none");
  }
}

let drawTurn = 0; // the number of the last draw that started
async function draw() {
  const turn = ++drawTurn;
  pinned = null;
  hideTip();
  const next = choices();
  filters.elements.window.disabled = Boolean(next.decks);
  if (next.decks) filters.elements.window.value = "all";
  for (const plot of Object.values(plots)) plot.style.opacity = "0.5";
  try {
    await deckReady;
    await fetchFile(next.file);
  } catch (error) {
    if (turn === drawTurn) $("source").textContent = String(error.message ?? error);
    return;
  }
  // A later draw started while this one waited for its file: that one draws.
  if (turn !== drawTurn) return;
  chosen = next;
  everyRow = null;
  const file = useFile(chosen.file);
  const facts = file.facts;
  const dates = facts.start ? `${facts.start} to ${facts.end}` : `to ${facts.end}`;
  const games = facts.games ? `: ${Number(facts.games).toLocaleString("en")} games` : "";
  $("source").textContent = `${facts.event}, ${facts.label.toLowerCase()}, ${dates}${games}.`;

  // The module writes markup from the data file. It replaces the characters
  // that mean something in HTML in every card name and type.
  $("summary").innerHTML = charts.render(chosen, PARTS.summary);
  plots.spread.innerHTML = charts.render(chosen, PARTS.spread);
  plots.rank.innerHTML = charts.render(chosen, PARTS.rank);
  plots.picks.innerHTML = charts.render(chosen, PARTS.picks);
  $("table").innerHTML = charts.render(chosen, PARTS.table);
  sortTable();
  // The Auto choice shows the count that the data gave.
  const fitted = Math.max(0, ...Array.from($("table").querySelectorAll("tr[data-tier]"), (row) => Number(row.dataset.tier)));
  filters.elements.tiers.options[0].textContent = chosen.tiers === 0 && fitted ? `Auto (${fitted})` : "Auto";
  // The module draws every tier when the view has no tier of that number.
  if (onlyTier > fitted) onlyTier = chosen.tier = 0;
  const inTier = $("table").querySelectorAll(`tr[data-tier="${onlyTier}"]`).length;
  for (const note of views.querySelectorAll(".only-tier")) {
    note.hidden = !onlyTier;
    note.firstElementChild.textContent = `Tier ${onlyTier} only: ${inTier} card${inTier === 1 ? "" : "s"} of ${$("table").querySelectorAll("tr[data-tier]").length}.`;
  }

  const isShare = chosen.measure !== 3;
  filters.elements.adjusted.disabled = !isShare;
  $("range-note").hidden = !isShare;
  for (const plot of Object.values(plots)) plot.style.opacity = "1";
  if (zoom.open) drawZoom();
  showFound();
  drawCompare();
  keepAddress();
  if (pictureHost) aheadForScreen();
}

// ------------------------------------------------------------------ tabs --

function openTab(name, focus = false) {
  for (const tab of tabs) {
    const on = tab.id === `tab-${name}`;
    tab.setAttribute("aria-selected", String(on));
    tab.tabIndex = on ? 0 : -1;
    $(tab.getAttribute("aria-controls")).hidden = !on;
    if (on && focus) tab.focus();
  }
  views.dataset.tab = name;
  pinned = null;
  hideTip();
  showFound();
  if (name === "compare") drawCompare();
  keepAddress();
}

function openTabName() {
  return tabs.find((tab) => tab.getAttribute("aria-selected") === "true").id.slice(4);
}

for (const tab of tabs) {
  tab.addEventListener("click", () => openTab(tab.id.slice(4)));
  tab.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length];
    openTab(next.id.slice(4), true);
  });
}

// ------------------------------------------------------------ hover card --

let hot = null; // data-i of the card under the pointer
let pinned = null; // data-i of the one card that the search found
let closedFor = null; // that card, once the reader has closed its hover card
let imageTimer = 0;

function rowOf(id) {
  return $("table").querySelector(`tr[data-i="${CSS.escape(id)}"]`);
}

// Draw a marked dot over its neighbours.
function raise(el) {
  if (el instanceof SVGGElement) el.parentNode.insertBefore(el, el.parentNode.querySelector(".hit"));
}

// The cards on screen that are clearly different from card `id` by the
// 9-in-10 test: the gap is larger than 1.645 standard errors of the gap.
const NINE_IN_TEN = 1.645;
let alike = null; // how many other cards are inside the margin of the hot card
function apartFrom(id) {
  const own = rowOf(id)?.dataset;
  const apart = new Set();
  if (!own?.at) return { apart, alike: null };
  let inside = 0;
  for (const row of $("table").querySelectorAll("tr[data-at]")) {
    const d = row.dataset;
    if (d.i === id) continue;
    const margin = NINE_IN_TEN * Math.hypot(Number(own.doubt), Number(d.doubt));
    if (Math.abs(Number(own.at) - Number(d.at)) > margin) apart.add(d.i);
    else inside += 1;
  }
  return { apart, alike: inside };
}

function setHot(id) {
  if (hot === id) return;
  for (const el of document.querySelectorAll(".hot")) el.classList.remove("hot");
  for (const el of document.querySelectorAll(".apart")) el.classList.remove("apart");
  hot = id;
  alike = null;
  if (id === null) return;
  // Fade the cards that are clearly different from this one. The cards that
  // stay bright are the ones the data does not separate from it.
  const found = apartFrom(id);
  alike = found.alike;
  for (const el of document.querySelectorAll("svg .dot[data-i]")) {
    if (found.apart.has(el.dataset.i)) el.classList.add("apart");
  }
  for (const el of document.querySelectorAll(`[data-i="${CSS.escape(id)}"]:not(.hit)`)) {
    el.classList.add("hot");
    raise(el);
  }
}

// Empties the hover card and sets its heading. Gives the function that adds
// one line of figures; a line with no value is left out.
function startTip(name, types, value) {
  tip.classList.remove("picture");
  tip.querySelector(".tip-name").textContent = name;
  tip.querySelector(".tip-types").textContent = types;
  tip.querySelector(".tip-value").textContent = value;
  const list = tip.querySelector("dl");
  list.replaceChildren();
  return (term, value) => {
    if (!value) return;
    const dt = document.createElement("dt");
    dt.textContent = term;
    const dd = document.createElement("dd");
    dd.textContent = value;
    list.append(dt, dd);
  };
}

// The card against the average of the decks that play it, over all runs.
function addDeckLines(add, name) {
  const byDeck = deckFacts(name, chosen.measure === 1);
  if (!byDeck) return;
  // The difference means nothing alone: the three lines stay together, under
  // a heading that says which decks.
  const head = document.createElement("dt");
  head.className = "tip-head";
  head.textContent = "In the decks that play it, all runs";
  tip.querySelector("dl").append(head);
  add("Card win rate", percent(byDeck.rate));
  add("Average card in those decks", percent(byDeck.decks));
  add("Difference", `${signed(byDeck.gap)} points${byDeck.clear ? "" : ", inside the margin"}`);
  if (byDeck.covered < FEW_COVERED) add("Games covered", `${percent(byDeck.covered, 0)}, low`);
}

// The hover card of a card that the loaded file does not have, such as a
// card that no deck of the chosen colours played: the By deck tab lists it
// from its own file.
function fillTipByName(name) {
  const add = startTip(name, deckData?.cards.get(name)?.types ?? "", "");
  addDeckLines(add, name);
  add("Other figures", "none in this view");
  tip.dataset.card = "";
  tip.querySelector(".tip-wheel").hidden = true;
  showPicture(name);
}

function fillTip(row) {
  const d = row.dataset;
  const add = startTip(d.name, d.types, d.value);
  add("Colour", d.colour);
  add("Rank", d.rank ? `${d.rank}, tier ${d.tier}` : "");
  add("Likely range", d.range);
  // The two win rates side by side: a card that wins far more often in hand
  // than in the deck is strong when drawn, in decks that are otherwise weaker.
  const facts = factsOf(d.name);
  const rate = (fact) => (has(fact) ? `${(fact.value * 100).toFixed(1)}%` : "");
  if (chosen.measure !== 0) add("Win rate in hand", rate(facts.hand));
  if (chosen.measure !== 1) add("Win rate in deck", rate(facts.deck));
  add("Against average", d.gap);
  if (alike !== null && hot === d.i) add("Not clearly different", `${alike} card${alike === 1 ? "" : "s"}`);
  add("Sample", d.sample);
  add("Average pick", d.pick);
  addDeckLines(add, d.name);

  // The wheel chart is empty for a card with too few picks.
  if (tip.dataset.card !== `${loaded}/${d.i}`) {
    tip.dataset.card = `${loaded}/${d.i}`;
    const wheel = charts.render({ ...chosen, card: Number(d.i) }, PARTS.wheel);
    $("wheel").innerHTML = wheel;
    tip.querySelector(".tip-wheel").hidden = wheel === "";
  }

  showPicture(d.name);
}
tipImage.addEventListener("error", () => tipImage.classList.add("missing"));

// -------------------------------------------------------------- pictures --

// data/images.json has the address of each card's picture on Scryfall's
// image server, so a picture needs no call to the Scryfall API. The page
// loads each picture once into an Image and keeps it. It loads the small
// size (about 12 kB) of the cards on screen ahead of time, and the normal
// size of a card when the pointer rests on it or near it.
let pictureHost = "";
let pictureOf = {};
const kept = new Map(); // "size/name" -> { ready, failed, done }
const savesData = navigator.connection?.saveData === true;
const MOST_AHEAD = 300;
let queue = [];
let loading = 0;
let nearTimer = 0;

function address(name, size) {
  if (pictureOf[name]) return `${pictureHost}${size}/${pictureOf[name]}`;
  return `https://api.scryfall.com/cards/named?format=image&version=${size}&fuzzy=${encodeURIComponent(name)}`;
}

function keep(name, size) {
  const key = `${size}/${name}`;
  let entry = kept.get(key);
  if (!entry) {
    const image = new Image();
    image.decoding = "async";
    entry = { ready: false, failed: false };
    entry.done = new Promise((resolve) => {
      image.onload = () => { entry.ready = true; resolve(true); };
      image.onerror = () => { entry.failed = true; resolve(false); };
    });
    image.src = address(name, size);
    kept.set(key, entry);
  }
  return entry;
}

// Loads pictures ahead of time, six at once. `first` puts them before the
// pictures that already wait.
function ahead(names, size, first = false) {
  if (savesData) return;
  const wanted = names.filter((name) => pictureOf[name] && !kept.has(`${size}/${name}`)).map((name) => [name, size]);
  queue = first ? [...wanted, ...queue] : [...queue, ...wanted];
  next();
}

function next() {
  while (loading < 6 && queue.length) {
    const [name, size] = queue.shift();
    if (kept.has(`${size}/${name}`)) continue;
    loading += 1;
    keep(name, size).done.then(() => { loading -= 1; next(); });
  }
}

// The small pictures of the cards on screen, best card first.
function aheadForScreen() {
  queue = [];
  const names = [...$("table").querySelectorAll("tbody tr")].slice(0, MOST_AHEAD).map((row) => row.dataset.name);
  (window.requestIdleCallback ?? setTimeout)(() => ahead(names, "small"));
}

// The normal pictures of the cards whose marks are near a point.
function aheadNear(x, y) {
  const ids = new Set();
  for (const reach of [14, 30]) {
    for (let turn = 0; turn < 8; turn += 1) {
      const angle = (turn * Math.PI) / 4;
      const el = document.elementFromPoint(x + reach * Math.cos(angle), y + reach * Math.sin(angle));
      const id = el?.closest?.("[data-i]")?.dataset.i;
      if (id !== undefined) ids.add(id);
    }
  }
  const names = [...ids].slice(0, 6).map((id) => rowOf(id)?.dataset.name).filter(Boolean);
  ahead(names, "normal", true);
}

function showPicture(name) {
  if (tipImage.dataset.name === name) return;
  clearTimeout(imageTimer);
  tipImage.dataset.name = name;
  tipImage.classList.remove("missing");
  tipImage.alt = `The card ${name}`;
  const put = (size) => {
    if (tipImage.dataset.name === name) tipImage.src = address(name, size);
  };

  // With no address on file, ask Scryfall by name. Wait a moment first, so a
  // quick sweep across the chart does not ask for every card on the way.
  if (!pictureOf[name]) {
    tipImage.removeAttribute("src");
    imageTimer = setTimeout(() => put("normal"), 90);
    return;
  }
  if (kept.get(`normal/${name}`)?.ready) return put("normal");

  // The small picture first, then the normal one once the pointer has rested.
  const small = keep(name, "small");
  if (small.ready) {
    put("small");
  } else {
    tipImage.removeAttribute("src");
    small.done.then((ok) => { if (ok && !kept.get(`normal/${name}`)?.ready) put("small"); });
  }
  imageTimer = setTimeout(() => {
    keep(name, "normal").done.then((ok) => { if (ok) put("normal"); });
  }, 60);
}

fetch("data/images.json")
  .then((response) => (response.ok ? response.json() : null))
  .then((found) => {
    if (!found) return;
    pictureHost = found.host;
    pictureOf = found.cards;
    aheadForScreen();
    drawCompare();
  })
  .catch(() => {});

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

// With no card under the pointer, the card that the search found stays up.
// Under a table row, or over it when there is no room, so the row stays in view.
function placeTipByRow(row) {
  tip.hidden = false;
  const box = row.getBoundingClientRect();
  const height = tip.getBoundingClientRect().height;
  const under = box.bottom + 6;
  const top = under + height > innerHeight - 8 ? box.top - 6 - height : under;
  const width = tip.getBoundingClientRect().width;
  tip.style.left = `${Math.max(8, Math.min(box.left + 260, innerWidth - width - 8))}px`;
  tip.style.top = `${Math.max(8, top)}px`;
}

function hideTip() {
  delete tip.dataset.open;
  // In the By deck tab the card of the one found card would cover its own row.
  const mark = pinned !== null && pinned !== closedFor && openTabName() !== "decks" && visibleMark(pinned);
  const row = mark && rowOf(pinned);
  tip.classList.toggle("pinned", Boolean(row));
  if (!row) {
    tip.hidden = true;
    setHot(null);
    return;
  }
  setHot(pinned);
  fillTip(row);
  const box = mark.getBoundingClientRect();
  const inTable = mark instanceof HTMLTableRowElement;
  if (inTable) placeTipByRow(mark);
  else placeTip(box.right, box.top + box.height / 2);
}

// Closes the hover card of the card that the search found. The card's dot
// keeps its ring and its name, so the reader still sees where the card is.
function closePinned() {
  if (tip.hidden || !tip.classList.contains("pinned")) return false;
  // A card that a press opened in the By deck tab is not the search's card.
  if (tip.dataset.open !== "deck") closedFor = pinned;
  hideTip();
  return true;
}
// The card's own button closes it, and so does a press anywhere else on the page.
document.addEventListener("click", (event) => {
  if (event.target.closest(".tip-close") || (!tip.contains(event.target) && event.target !== find)) closePinned();
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || zoom.open) return;
  if (!closePinned() && onlyTier) showOnlyTier(0);
});

function point(event) {
  const mark = event.target.closest?.("[data-i]");
  if (!mark) return hideTip();
  const id = mark.dataset.i;
  const row = rowOf(id);
  if (!row) return hideTip();
  tip.classList.remove("pinned");
  setHot(id);
  fillTip(row);
  placeTip(event.clientX, event.clientY);
  clearTimeout(nearTimer);
  const { clientX, clientY } = event;
  nearTimer = setTimeout(() => aheadNear(clientX, clientY), 150);
}

for (const area of [...Object.values(plots), $("table"), $("zoom-plot")]) {
  area.addEventListener("pointermove", point);
  area.addEventListener("pointerleave", hideTip);
}

// The same card on keyboard focus of a table row.
$("table").addEventListener("focusin", (event) => {
  const row = event.target.closest("tr[data-i]");
  if (!row) return;
  tip.classList.remove("pinned");
  setHot(row.dataset.i);
  fillTip(row);
  placeTipByRow(row);
});
$("table").addEventListener("focusout", hideTip);
$("table").addEventListener("click", (event) => {
  const button = event.target.closest(".sort");
  if (!button) return;
  tableSort = button.dataset.sort;
  sortTable();
  keepAddress();
});

// A click on a chart mark opens the table at that card's row. In the
// enlarged view it closes that view first.
for (const plot of [...Object.values(plots), $("zoom-plot")]) {
  // A press on a tier's name shows that tier alone; a press on the name of
  // the one tier on screen shows every tier again.
  plot.addEventListener("click", (event) => {
    const name = event.target.closest(".tier-hit");
    if (name) showOnlyTier(Number(name.dataset.tier));
  });
  plot.addEventListener("keydown", (event) => {
    const name = event.target.closest(".tier-hit");
    if (!name || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    showOnlyTier(Number(name.dataset.tier)).then(() => plot.querySelector(".tier-hit")?.focus());
  });
  plot.addEventListener("click", (event) => {
    const id = event.target.closest("[data-i]")?.dataset.i;
    if (id === undefined || !rowOf(id)) return;
    if (event.shiftKey) {
      addCompared(rowOf(id).dataset.name);
      // The Compare tab is behind the enlarged view: say there what happened.
      if (zoom.open) $("zoom-note").textContent = $("compare-note").textContent || `${rowOf(id).dataset.name} added to Compare`;
      return;
    }
    closeZoom();
    openTab("table");
    rowOf(id).scrollIntoView({ block: "center" });
    rowOf(id).focus({ preventScroll: true });
  });
}

// --------------------------------------------------------------- compare --

// Up to four cards side by side, against every card of the chosen dates and
// decks. The Blood module gives the figures of each card; this part lays
// them out and words the summary.
const MOST_COMPARED = 4;
const DASHES = ["", "7 4", "2 4", "9 3 2 3"];
const compareAdd = $("compare-add");
let compared = [];
let comparePick = 3; // the pick at which the cards are seen, for the chance to wheel
try {
  const kept = JSON.parse(sessionStorage.getItem("cube-curve-compared") ?? "[]");
  if (Array.isArray(kept)) compared = kept.filter((name) => typeof name === "string").slice(0, MOST_COMPARED);
} catch {
  compared = [];
}

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const percent = (share, places = 1) => `${(share * 100).toFixed(places)}%`;
// The lowest chance to wheel that the page shows as a number: WHEEL_FLOOR of
// stats.blood. The estimate cannot tell a lower chance from 0.
const WHEEL_FLOOR = 0.03;
const wheelPercent = (chance) => (chance < WHEEL_FLOOR ? `< ${percent(WHEEL_FLOOR, 0)}` : percent(chance, 0));
const points = (share) => `${(Math.abs(share) * 100).toFixed(1)} points`;

function keepCompared() {
  try {
    sessionStorage.setItem("cube-curve-compared", JSON.stringify(compared));
  } catch {
    // The list then lasts until the page is closed.
  }
  $("tab-compare").textContent = compared.length ? `Compare (${compared.length})` : "Compare";
  keepAddress();
}

// A message at the bottom of the window for a few seconds.
let toastTimer = 0;
function toast(message) {
  $("toast").textContent = message;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").hidden = true; }, 2600);
}

function addCompared(name) {
  const note = $("compare-note");
  let said;
  if (compared.includes(name)) {
    note.textContent = `${name} is already in`;
    said = `${name} is already in Compare`;
  } else if (compared.length >= MOST_COMPARED) {
    note.textContent = `Four cards at most. Remove one first.`;
    said = "Compare holds four cards at most. Remove one first.";
  } else {
    compared.push(name);
    note.textContent = "";
    said = `${name} added to Compare (${compared.length} of ${MOST_COMPARED})`;
  }
  // The Compare tab shows the result itself; on another tab nothing else does.
  if ($("panel-compare").hidden) toast(said);
  getSelection()?.removeAllRanges();
  keepCompared();
  drawCompare();
}

function removeCompared(name) {
  compared = compared.filter((other) => other !== name);
  $("compare-note").textContent = "";
  keepCompared();
  drawCompare();
}

// The module's text for one card: one line for each fact, tabs between fields.
function factsOf(name) {
  const at = files.get(loaded)?.cards.findIndex((card) => card.name === name) ?? -1;
  const facts = { name, types: "", colors: "", inFile: at >= 0 };
  if (at < 0) return facts;
  for (const line of charts.render({ ...chosen, group: 0, card: at }, PARTS.facts).split("\n")) {
    const [key, ...fields] = line.split("\t");
    if (key === "types" || key === "colors") {
      facts[key] = fields[0] ?? "";
    } else if (key === "wheel") {
      facts.wheel = fields.map(Number);
    } else if (["hand", "deck", "main", "pick"].includes(key)) {
      const [value, measured, low, high, doubt, rank, count, tier, sample] = fields.map(Number);
      facts[key] = fields[0] === "-" ? { few: true, sample: Number(fields[1]) } : { value, measured, low, high, doubt, rank, count, tier, sample };
    }
  }
  return facts;
}

const has = (fact) => fact && !fact.few;

// A disc in the card's colours, cut into slices like the dots of the charts.
function disc(x, y, r, colors) {
  const n = colors.length;
  let s = "";
  if (n <= 1) {
    s = `<circle class="c${n ? colors : "C"}" cx="${x}" cy="${y}" r="${r}"/>`;
  } else {
    const start = n === 2 ? Math.PI / 2 : -Math.PI / 2;
    const turn = (2 * Math.PI) / n;
    for (let i = 0; i < n; i += 1) {
      const a = start + turn * i;
      const b = a + turn;
      s += `<path class="c${colors[i]}" d="M${x},${y}L${(x + r * Math.cos(a)).toFixed(2)},${(y + r * Math.sin(a)).toFixed(2)}A${r},${r} 0 0 1 ${(x + r * Math.cos(b)).toFixed(2)},${(y + r * Math.sin(b)).toFixed(2)}Z"/>`;
    }
  }
  return `${s}<circle class="edge" cx="${x}" cy="${y}" r="${r}"/>`;
}

// Short statements of what the figures say. No advice.
function compareSummary(cards, pick) {
  const said = [];
  const ranked = cards.filter((card) => has(card.hand)).sort((a, b) => b.hand.value - a.hand.value);
  if (ranked.length >= 2) {
    const top = ranked[0];
    for (const other of ranked.slice(1)) {
      const gap = top.hand.value - other.hand.value;
      const margin = 1.645 * Math.hypot(top.hand.doubt, other.hand.doubt);
      said.push(
        gap > margin
          ? `<strong>${esc(top.name)}</strong> is clearly higher than ${esc(other.name)}: +${points(gap)}, outside the 9-in-10 margin of ${points(margin)}.`
          : `The data does not separate <strong>${esc(top.name)}</strong> and ${esc(other.name)}: +${points(gap)}, inside the 9-in-10 margin of ${points(margin)}.`,
      );
    }
  }
  const wheels = cards.filter((card) => card.wheel).sort((a, b) => b.wheel[pick - 1] - a.wheel[pick - 1]);
  if (wheels.length >= 2) {
    said.push(`Estimated chance to wheel at pick ${pick}: ${wheels.map((card) => `${esc(card.name)} ${esc(wheelPercent(card.wheel[pick - 1]))}`).join(", ")}.`);
  }
  const taken = cards.filter((card) => has(card.pick)).sort((a, b) => a.pick.value - b.pick.value);
  if (taken.length === 2) {
    const [early, late] = taken;
    said.push(`Drafters take ${esc(early.name)} ${(late.pick.value - early.pick.value).toFixed(1)} picks earlier: pick ${early.pick.value.toFixed(1)} against ${late.pick.value.toFixed(1)}.`);
  } else if (taken.length > 2) {
    said.push(`Average pick: ${taken.map((card) => `${esc(card.name)} ${card.pick.value.toFixed(1)}`).join(", ")}.`);
  }
  const few = cards.filter((card) => card.inFile && !has(card.hand));
  if (few.length) said.push(`Too few games in hand to rank: ${few.map((card) => esc(card.name)).join(", ")}.`);
  return said;
}

// Each card's win rate in hand and its likely range, on one axis.
function rangeChart(cards, width) {
  const shown = cards.filter((card) => has(card.hand));
  if (!shown.length) return "";
  const label = Math.min(200, Math.max(110, width * 0.3));
  const left = label + 10;
  const right = width - 16;
  const lowest = Math.min(...shown.map((card) => card.hand.low));
  const highest = Math.max(...shown.map((card) => card.hand.high));
  const pad = Math.max(0.005, (highest - lowest) * 0.08);
  const from = lowest - pad;
  const to = highest + pad;
  const x = (share) => left + ((share - from) / (to - from)) * (right - left);
  const step = [0.005, 0.01, 0.02, 0.05, 0.1].find((size) => (to - from) / size <= 8) ?? 0.2;
  const bottom = 14 + shown.length * 26;
  const said = shown.map((card) => `${card.name} ${percent(card.hand.value)}, likely range ${percent(card.hand.low)} to ${percent(card.hand.high)}`).join("; ");
  let s = `<svg viewBox="0 0 ${width} ${bottom + 38}" width="${width}" height="${bottom + 38}" role="img" aria-label="${esc(`Win rate in hand with the likely range of each card: ${said}`)}">`;
  for (let tick = Math.ceil(from / step) * step; tick <= to + 1e-9; tick += step) {
    s += `<line class="grid" x1="${x(tick).toFixed(1)}" y1="6" x2="${x(tick).toFixed(1)}" y2="${bottom}"/>`;
    s += `<text class="tick mid" x="${x(tick).toFixed(1)}" y="${bottom + 16}">${percent(tick, step < 0.01 ? 1 : 0)}</text>`;
  }
  s += `<line class="axis" x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}"/>`;
  // The best card's likely range as a band down the chart: a card whose
  // range reaches into the band is not clearly behind.
  const first = shown[0].hand;
  if (shown.length > 1) s += `<rect class="band" x="${x(first.low).toFixed(1)}" y="8" width="${(x(first.high) - x(first.low)).toFixed(1)}" height="${bottom - 8}"/>`;
  shown.forEach((card, row) => {
    const y = 22 + row * 26;
    const name = card.name.length > label / 6.4 ? `${card.name.slice(0, Math.floor(label / 6.4) - 1)}…` : card.name;
    s += `<text class="name end" x="${label}" y="${y + 4}">${esc(name)}</text>`;
    s += `<line class="range" x1="${x(card.hand.low).toFixed(1)}" y1="${y}" x2="${x(card.hand.high).toFixed(1)}" y2="${y}"/>`;
    s += disc(Number(x(card.hand.value).toFixed(1)), y, 6, card.colors);
  });
  s += `<text class="title mid" x="${(left + right) / 2}" y="${bottom + 33}">Win rate in hand, with the likely range</text></svg>`;
  return s;
}

// The chance to wheel by pick, one line for each card, named at its end.
function wheelChart(cards, width, pick) {
  const shown = cards.filter((card) => card.wheel);
  if (!shown.length) return "";
  const label = Math.min(190, Math.max(96, width * 0.28));
  const left = 40;
  const right = width - label - 12;
  const top = 12;
  const bottom = 150;
  const top_share = Math.min(1, Math.max(0.2, Math.ceil(Math.max(...shown.flatMap((card) => card.wheel)) * 5) / 5));
  const x = (at) => left + 8 + ((at - 1) / 6) * (right - left - 16);
  const y = (share) => bottom - (share / top_share) * (bottom - top);
  const said = shown.map((card) => `${card.name}: ${card.wheel.map((chance, i) => `pick ${i + 1} ${wheelPercent(chance)}`).join(", ")}`).join("; ");
  let s = `<svg viewBox="0 0 ${width} ${bottom + 36}" width="${width}" height="${bottom + 36}" role="img" aria-label="${esc(`Estimated chance to wheel by the pick at which you see the card. ${said}`)}">`;
  for (let k = 0; k <= 4; k += 1) {
    const share = (top_share * k) / 4;
    s += `<line class="${k ? "grid" : "axis"}" x1="${left}" y1="${y(share).toFixed(1)}" x2="${right}" y2="${y(share).toFixed(1)}"/>`;
    s += `<text class="tick end" x="${left - 6}" y="${(y(share) + 4).toFixed(1)}">${percent(share, 0)}</text>`;
  }
  s += `<line class="seen" x1="${x(pick).toFixed(1)}" y1="${top}" x2="${x(pick).toFixed(1)}" y2="${bottom}"/>`;
  for (let at = 1; at <= 7; at += 1) s += `<text class="tick mid" x="${x(at).toFixed(1)}" y="${bottom + 16}">${at}</text>`;

  // Names at the line ends, pushed apart so that none overlap.
  const ends = shown.map((card, i) => ({ card, i, at: y(card.wheel[6]) })).sort((a, b) => a.at - b.at);
  for (let k = 1; k < ends.length; k += 1) ends[k].at = Math.max(ends[k].at, ends[k - 1].at + 14);
  const over = ends.length ? ends[ends.length - 1].at - (bottom + 2) : 0;
  if (over > 0) for (const end of ends) end.at -= over;

  shown.forEach((card, i) => {
    const path = card.wheel.map((chance, at) => `${at ? "L" : "M"}${x(at + 1).toFixed(1)},${y(chance).toFixed(1)}`).join("");
    const dash = DASHES[cards.indexOf(card)];
    s += `<path class="curve" d="${path}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
    s += disc(Number(x(pick).toFixed(1)), Number(y(card.wheel[pick - 1]).toFixed(1)), 5, card.colors);
    const end = ends.find((e) => e.i === i);
    const room = Math.floor((label - 34) / 6.4);
    const name = card.name.length > room ? `${card.name.slice(0, room - 1)}…` : card.name;
    s += `<line class="curve key" x1="${right + 6}" y1="${(end.at - 4).toFixed(1)}" x2="${right + 28}" y2="${(end.at - 4).toFixed(1)}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
    s += `<text class="name" x="${right + 34}" y="${end.at.toFixed(1)}">${esc(name)}</text>`;
  });
  s += `<text class="title mid" x="${(left + right) / 2}" y="${bottom + 33}">Estimated chance to wheel, by the pick at which you see the card</text></svg>`;
  return s;
}

function compareTable(cards, pick) {
  // The best figure of a row is in heavy type. `better` is +1 when higher is better.
  const best = (pickValue, better) => {
    const values = cards.map(pickValue).filter((value) => value !== null);
    if (values.length < 2) return null;
    return better > 0 ? Math.max(...values) : Math.min(...values);
  };
  const row = (title, pickValue, show, better = 0) => {
    const top = better ? best(pickValue, better) : null;
    let cells = "";
    for (const card of cards) {
      const value = pickValue(card);
      const text = value === null ? `<span class="few">${card.inFile ? "too few games" : "not in this data"}</span>` : show(card, value);
      cells += `<td${value !== null && value === top ? ' class="best"' : ""}>${text}</td>`;
    }
    return `<tr><th scope="row">${title}</th>${cells}</tr>`;
  };
  const value = (key) => (card) => (has(card[key]) ? card[key].value : null);
  const inDeck = chosen.measure === 1;
  const byDeck = (card) => deckFacts(card.name, inDeck);
  let head = '<tr><td></td>';
  cards.forEach((card, i) => {
    const dash = DASHES[i];
    head += `<th scope="col"><img src="${esc(address(card.name, "normal"))}" alt="${esc(`The card ${card.name}`)}" width="146" height="204" loading="lazy">`;
    head += `<span class="compare-name"><svg class="sw" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">${disc(6, 6, 5.5, card.colors)}</svg>${esc(card.name)}</span><span class="compare-types">${esc(card.types)}</span>`;
    head += `<svg class="compare-key" viewBox="0 0 40 6" width="40" height="6" aria-hidden="true"><line class="curve" x1="1" y1="3" x2="39" y2="3"${dash ? ` stroke-dasharray="${dash}"` : ""}/></svg>`;
    head += `<button type="button" class="compare-remove" data-name="${esc(card.name)}">Remove</button></th>`;
  });
  head += "</tr>";
  const body = [
    row("Win rate in hand", value("hand"), (card) => `${percent(card.hand.value)}<span class="sub2">${percent(card.hand.low)} to ${percent(card.hand.high)}</span>`, 1),
    row("Rank, all cards", (card) => (has(card.hand) ? card.hand.rank : null), (card) => `${card.hand.rank} of ${card.hand.count}<span class="sub2">tier ${card.hand.tier}</span>`, -1),
    row("Win rate in deck", value("deck"), (card) => percent(card.deck.value), 1),
    // The three figures of the By deck tab, on the chosen win rate: the third is the first minus the second.
    row(`Card win rate<span class="sub2">in the decks that play it, all runs, ${inDeck ? "in deck" : "in hand"}</span>`, (card) => byDeck(card)?.rate ?? null, (card, rate) => `${percent(rate)}<span class="sub2">${percent(byDeck(card).covered, 0)} of its games</span>`),
    row("Average card in those decks", (card) => byDeck(card)?.decks ?? null, (card, decks) => percent(decks)),
    row("Difference", (card) => byDeck(card)?.gap ?? null, (card, gap) => `${signed(gap)} points<span class="sub2">${byDeck(card).clear ? "outside" : "inside"} the margin of ${points(byDeck(card).margin)}</span>`, 1),
    row("Main deck rate", value("main"), (card) => percent(card.main.value), 1),
    row("Average pick", value("pick"), (card) => card.pick.value.toFixed(2)),
    row(`<label>Wheels if seen at pick <select class="compare-pick">${[1, 2, 3, 4, 5, 6, 7].map((at) => `<option${at === pick ? " selected" : ""}>${at}</option>`).join("")}</select></label>`, (card) => (card.wheel ? card.wheel[pick - 1] : null), (card, chance) => esc(wheelPercent(chance)), 1),
    row("Games in hand", (card) => (card.hand ? card.hand.sample : null), (card, games) => games.toLocaleString("en")),
  ];
  return `<div class="compare-scroll"><table class="compare-table"><thead>${head}</thead><tbody>${body.join("")}</tbody></table></div>`;
}

function drawCompare() {
  keepCompared();
  $("compare-clear").hidden = compared.length === 0;
  const box = $("compare");
  if (!chosen || $("panel-compare").hidden) return;
  if (!compared.length) {
    box.innerHTML = '<p class="compare-empty">Add two cards to compare them.</p>';
    return;
  }
  const pick = comparePick;
  // Best win rate in hand first; a card with no rank goes last.
  const rate = (card) => (has(card.hand) ? card.hand.value : -1);
  const cards = compared.map(factsOf).sort((a, b) => rate(b) - rate(a));
  const width = Math.min(760, Math.max(300, box.clientWidth));
  const said = cards.length >= 2 ? compareSummary(cards, pick) : ["Add a second card to compare."];
  box.innerHTML =
    `<ul class="compare-summary">${said.map((line) => `<li>${line}</li>`).join("")}</ul>` +
    compareTable(cards, pick) +
    `<div class="compare-charts">${rangeChart(cards, width)}${wheelChart(cards, width, pick)}</div>`;
  if (!savesData) ahead(compared, "normal", true);
}

// A name from the list adds the card at once; Enter adds the one card that
// the typed text matches.
function addTyped(onlyExact) {
  const text = compareAdd.value.trim().toLowerCase();
  if (!text) return;
  const names = files.get(loaded)?.cards.map((card) => card.name) ?? [];
  const exact = names.find((name) => name.toLowerCase() === text);
  const partial = names.filter((name) => name.toLowerCase().includes(text));
  const name = exact ?? (!onlyExact && partial.length === 1 ? partial[0] : null);
  if (name) {
    compareAdd.value = "";
    addCompared(name);
  } else if (!onlyExact) {
    $("compare-note").textContent = partial.length ? `${partial.length} cards match` : "No card of that name";
  }
}
compareAdd.addEventListener("input", () => addTyped(true));
compareAdd.addEventListener("keydown", (event) => {
  if (event.key === "Enter") addTyped(false);
});
// The pick at which the cards are seen is chosen in the row that it changes.
$("compare").addEventListener("change", (event) => {
  if (!event.target.matches(".compare-pick")) return;
  comparePick = Number(event.target.value);
  drawCompare();
  keepAddress();
  $("compare").querySelector(".compare-pick")?.focus();
});
$("compare-clear").addEventListener("click", () => {
  compared = [];
  $("compare-note").textContent = "";
  drawCompare();
  compareAdd.focus();
});
$("compare").addEventListener("click", (event) => {
  const name = event.target.closest(".compare-remove")?.dataset.name;
  if (name) removeCompared(name);
});
$("table").addEventListener("click", (event) => {
  const row = event.target.closest("tr[data-i]");
  if (row && event.shiftKey) addCompared(row.dataset.name);
});
keepCompared();

// --------------------------------------------------------------- by deck --

// A card's win rate mixes the card with the decks that play it. The By deck
// tab sets each card against the average of each kind of deck it is in.
// by-deck.json has the games and wins of each card in the decks of one colour
// and of each colour pair, over all runs.
const COLOUR_NAMES = { W: "white", U: "blue", B: "black", R: "red", G: "green" };
const deckName = (key) => [...key].map((letter) => COLOUR_NAMES[letter]).join("-");
const LEAST_CELL = 200; // games of a card in one kind of deck, for a figure
const MARGIN = 1.645; // standard errors on each side of a rate: the 9-in-10 margin
const SHOWN_SHARE = 0.1; // a deck has a column when it holds this share of a shown card's games
const FEW_COVERED = 0.5; // below this share of a card's games, its figures are marked

let deckData = null; // { decks: [{ key, base: [in hand, in deck] }], cards: Map(name -> card) }
const deckReady = fetch("data/by-deck.json")
  .then((response) => (response.ok ? response.json() : null))
  .then((doc) => {
    if (!doc) return;
    deckData = {
      end: doc.end,
      decks: doc.decks.map((deck) => ({ key: deck.key, base: [deck.hand_wins / deck.hand_games, deck.deck_wins / deck.deck_games] })),
      cards: new Map(doc.cards.map((card) => [card.name, card])),
    };
  })
  .catch(() => {});

// One card and the average card of the decks that play it. `inDeck` takes the games with the card in the
// deck; otherwise the games with the card in hand. Null without a cell.
//   cells    for each kind of deck with enough games: the card's rate, the
//            deck's average, the gap, and whether the gap is outside the margin
//   rate     the card's win rate in those decks together
//   decks    what those decks win on average, weighted by the card's games
//   gap      rate - decks
//   covered  the share of the card's games that those decks hold
function deckFacts(name, inDeck) {
  const card = deckData?.cards.get(name);
  if (!card) return null;
  const at = inDeck ? 2 : 0;
  const cells = [];
  let games = 0;
  let wins = 0;
  let expected = 0;
  for (const deck of deckData.decks) {
    const cell = card.cells[deck.key];
    if (!cell || cell[at] < LEAST_CELL) continue;
    const n = cell[at];
    const rate = cell[at + 1] / n;
    const base = deck.base[inDeck ? 1 : 0];
    const margin = MARGIN * Math.sqrt((rate * (1 - rate)) / n);
    cells.push({ deck: deck.key, games: n, rate, base, gap: rate - base, margin, clear: Math.abs(rate - base) > margin });
    games += n;
    wins += cell[at + 1];
    expected += n * base;
  }
  if (!games) return null;
  const rate = wins / games;
  const decks = expected / games;
  const margin = MARGIN * Math.sqrt((rate * (1 - rate)) / games);
  const all = inDeck ? card.deck_games : card.hand_games;
  return { cells, games, rate, decks, gap: rate - decks, margin, clear: Math.abs(rate - decks) > margin, covered: all ? Math.min(1, games / all) : 0 };
}

// A gap in points with its sign; a gap that rounds to nothing has no sign.
function signed(share) {
  const text = (Math.abs(share) * 100).toFixed(1);
  return text === "0.0" ? text : `${share < 0 ? "−" : "+"}${text}`;
}

// The cell of one gap: the figure in points on a colour. The colour is the
// side of the gap, and its strength is the size of the gap, up to FULL_TINT
// points: the cells read as a heat map. The weight of the figure is the
// certainty: heavy outside the margin, grey inside it. A gap inside the
// margin takes less than half the strength, so that chance does not shout.
const FULL_TINT = 0.04;
function gapCell(gap, clear, title, extra = "") {
  const side = gap < 0 ? "down" : "up";
  const size = Math.min(1, Math.abs(gap) / FULL_TINT);
  const strength = clear ? 12 + size * 63 : size * 28;
  return `<td class="n gap ${clear ? "clear" : "unclear"} ${side}${strength > 50 ? " strong" : ""}${extra}" style="--t:${strength.toFixed(0)}%" title="${esc(title)}">${signed(gap)}</td>`;
}

// The order of the By deck table: "gap" (the difference), "rate", "decks",
// or the key of one kind of deck. The highest value is first, or the lowest
// with `deckUp`. A card with no figure in that column is last in both orders.
const DECK_SUMS = ["gap", "rate", "decks"];
let deckSort = "gap";
let deckUp = false;
let deckOnly = false; // true: the rows are the marked cards
let shownSort = "gap"; // the order of the table on screen: the chosen order, or "gap" when the chosen column is not shown
let shownUp = false;

// The cards that the reader marked in the By deck table, by name. The list is
// apart from the cards of the Compare tab, which holds four at most: a table
// row is small, so this list has no such limit. It lasts as long as the
// browser tab, and the address holds it.
const MOST_MARKED = 100; // a guard for the address, far above any use
let marked = [];
try {
  const kept = JSON.parse(sessionStorage.getItem("cube-curve-marked") ?? "[]");
  if (Array.isArray(kept)) marked = kept.filter((name) => typeof name === "string").slice(0, MOST_MARKED);
} catch {
  // Then no card is marked.
}
function storeMarked() {
  try {
    sessionStorage.setItem("cube-curve-marked", JSON.stringify(marked));
  } catch {
    // The list then lasts until the page is closed.
  }
}
function keepMarked() {
  storeMarked();
  keepAddress();
}

// The marked names as by-deck.json spells them, each one time. A name from
// an address can have other capitals, or be no card of the file: such a name
// can have no row, so it is not kept.
function knownMarked() {
  const spelled = new Map(Array.from(deckData.cards.keys(), (name) => [name.toLowerCase(), name]));
  const known = [...new Set(marked.map((name) => spelled.get(name.toLowerCase())).filter(Boolean))];
  if (known.join("\n") !== marked.join("\n")) {
    marked = known;
    keepMarked();
  }
}

// The number of a card's colour group in the Cards choice: GROUP_LETTERS.
const GROUP_CODES = { W: 1, U: 2, B: 3, R: 4, G: 5, Multi: 6, Colorless: 7, Land: 8 };
const inChosenGroups = (group) => chosen.group === 0 || Math.floor(chosen.group / 2 ** (GROUP_CODES[group] ?? 0)) % 2 === 1;

// The rows are the cards of by-deck.json in the chosen Cards groups, or the
// marked cards. The Dates and Decks choices do not change them: the loaded
// file gives only the number of a card, for its hover card.
function drawDecks() {
  const box = $("bydeck");
  if (!chosen || $("panel-decks").hidden) return;
  if (deckData) knownMarked();
  // With none of the reader's cards, there is nothing to hide the others for.
  if (!marked.length) deckOnly = false;
  $("bydeck-only").checked = deckOnly;
  $("bydeck-only").disabled = marked.length === 0;
  const listed = $("bydeck-names");
  if (deckData && !listed.childElementCount) listed.replaceChildren(...Array.from(deckData.cards.keys(), (name) => new Option(name)));
  $("bydeck-clear").hidden = marked.length === 0;
  if (!deckData) {
    box.innerHTML = '<p class="compare-empty">No figures for each kind of deck. Run "just fetch" first.</p>';
    return;
  }
  const inDeck = chosen.measure === 1;
  $("bydeck-note").innerHTML = `<strong>All runs</strong> to ${esc(deckData.end)}, whatever the Dates and Decks choices. Win rate with the card ${inDeck ? "in the deck" : "in hand"}, not adjusted for sample size.`;
  const inFile = new Map((files.get(loaded)?.cards ?? []).map((card, at) => [card.name, String(at)]));
  // The reader's cards are the first rows, whatever the Cards choice. The
  // other rows are the cards of the Cards choice. "Find a card" is hidden in
  // this tab: "Add a card" is its one box for names.
  const row = (name, mine) => {
    const card = deckData.cards.get(name);
    // A card that the loaded file does not have takes a number that no row of the Table has.
    return { name, mine, i: inFile.get(name) ?? `name:${name}`, colors: card.colors, facts: deckFacts(name, inDeck) };
  };
  // One of the reader's cards stays as a row when it has no figure for this win rate.
  const rows = marked.map((name) => row(name, true));
  if (!deckOnly) {
    for (const [name, card] of deckData.cards) {
      if (marked.includes(name) || !inChosenGroups(card.group)) continue;
      const other = row(name, false);
      if (!other.facts) continue;
      rows.push(other);
    }
  }
  if (!rows.length) {
    box.innerHTML = '<p class="compare-empty">No card in this view has figures for a kind of deck.</p>';
    return;
  }
  // A kind of deck has a column when it holds a real share of one shown card's games.
  // For the reader's cards, and for a few cards on screen, each kind of deck that counts in a row's figures has a column.
  const few = rows.length <= MOST_COMPARED;
  const shown = deckData.decks.filter((deck) => rows.some(({ mine, facts }) => facts?.cells.some((cell) => cell.deck === deck.key && cell.games >= (mine || few ? 0 : SHOWN_SHARE) * facts.games)));
  // The order that the reader chose stays when its column is not on screen;
  // the table is then in its first order until the column comes back.
  const known = DECK_SUMS.includes(deckSort) || shown.some((deck) => deck.key === deckSort);
  const by = known ? deckSort : "gap";
  const up = known && deckUp;
  shownSort = by;
  shownUp = up;
  const cellOf = (facts, key) => facts.cells.find((cell) => cell.deck === key);
  const order = (facts) => (!facts ? undefined : DECK_SUMS.includes(by) ? facts[by] : cellOf(facts, by)?.gap);
  rows.sort((a, b) => {
    const x = order(a.facts);
    const y = order(b.facts);
    const byValue = x === undefined || y === undefined ? (x === undefined) - (y === undefined) : up ? x - y : y - x;
    return b.mine - a.mine || byValue || a.name.localeCompare(b.name);
  });

  const sort = (key, label, title) => `<button type="button" class="sort${by === key ? ` on${up ? " up" : ""}` : ""}" data-by="${key}" title="${esc(title)}">${label}</button>`;
  const sorted = (key) => ` aria-sort="${by === key ? (up ? "ascending" : "descending") : "none"}"`;
  const groups = `<colgroup><col></colgroup><colgroup span="4"></colgroup>${shown.length ? `<colgroup span="${shown.length}"></colgroup>` : ""}`;
  let head = `<tr class="groups"><th></th><th scope="colgroup" colspan="4">In the decks that play this card</th>${shown.length ? `<th scope="colgroup" colspan="${shown.length}" class="first-deck">The same difference in each kind of deck, in points</th>` : ""}</tr>`;
  head += '<tr class="cols"><th scope="col">Card</th>';
  head += `<th scope="col" class="n"${sorted("rate")}>${sort("rate", "Card<br>win rate", "Sort by the card's win rate in the decks that play it")}</th>`;
  head += `<th scope="col" class="n"${sorted("decks")}>${sort("decks", "Average card<br>in those decks", "Sort by the win rate of the average card in those decks")}</th>`;
  head += `<th scope="col" class="n"${sorted("gap")}>${sort("gap", "Difference", "Sort by the difference: the card's win rate minus the average card's, in points")}</th>`;
  head += '<th scope="col" class="n">Games<br>covered</th>';
  shown.forEach((deck, at) => {
    const label = `<svg class="sw" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">${disc(6, 6, 5.5, deck.key)}</svg><span class="letters" aria-hidden="true">${deck.key}</span><span class="sr">${esc(deckName(deck.key))} decks, average </span><span class="sub2">${percent(deck.base[inDeck ? 1 : 0])}</span>`;
    head += `<th scope="col" class="n deck${at ? "" : " first-deck"}"${sorted(deck.key)}>${sort(deck.key, label, `${deckName(deck.key)} decks. The average card of these decks wins ${percent(deck.base[inDeck ? 1 : 0])}. Press to sort.`)}</th>`;
  });
  head += "</tr>";

  // The reader's cards and the other cards are two parts, each with a heading when both are on screen.
  const part = (label) => `<tr class="part"><th scope="colgroup" colspan="${5 + shown.length}">${label}</th></tr>`;
  let body = marked.length ? part(`Your cards (${marked.length})`) : "";
  let inOthers = false;
  for (const { name, mine: picked, i, colors, facts } of rows) {
    if (marked.length && !picked && !inOthers) {
      body += part("Other cards");
      inOthers = true;
    }
    body += `<tr${picked ? ' class="picked"' : ""}><th scope="row" data-i="${esc(i)}" data-name="${esc(name)}">`;
    body += `<input type="checkbox" class="pick" aria-label="${esc(`Keep ${name} at the top`)}" title="Keep this card at the top, with your other cards"${picked ? " checked" : ""}>`;
    body += `<svg class="sw" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">${disc(6, 6, 5.5, colors)}</svg>`;
    body += `<button type="button" class="card-name" title="${esc(`${name}: open this card`)}">${esc(name)}</button></th>`;
    if (!facts) {
      body += `<td class="few" colspan="4">too few games with the card ${inDeck ? "in the deck" : "in hand"}</td>`;
      shown.forEach((deck, at) => { body += `<td class="n gap none${at ? "" : " first-deck"}"></td>`; });
      body += "</tr>";
      continue;
    }
    const few = facts.covered < FEW_COVERED;
    body += `<td class="n">${percent(facts.rate)}</td><td class="n">${percent(facts.decks)}</td>`;
    body += gapCell(facts.gap, facts.clear, `${name} wins ${percent(facts.rate)} in the decks that play it. The average card in those decks wins ${percent(facts.decks)}. ${facts.clear ? "Outside" : "Inside"} the 9-in-10 margin of ${points(facts.margin)}.${few ? " These figures are from less than half of its games." : ""}`);
    body += `<td class="n"${few ? ' title="These figures use less than half of the games of this card. The rest are in decks of three or more colours, or in a kind of deck for which 17lands gives no win rate of the card."' : ""}>${percent(facts.covered, 0)}${few ? " · low" : ""}</td>`;
    shown.forEach((deck, at) => {
      const cell = cellOf(facts, deck.key);
      const first = at ? "" : " first-deck";
      // A deck of other colours can splash the card.
      const splash = colors && ![...colors].every((colour) => deck.key.includes(colour)) ? ` These decks splash ${name}.` : "";
      body += cell
        ? gapCell(cell.gap, cell.clear, `${name} in ${deckName(deck.key)} decks: ${percent(cell.rate)} of ${cell.games.toLocaleString("en")} games, against the deck's ${percent(cell.base)}. ${cell.clear ? "Outside" : "Inside"} the 9-in-10 margin of ${points(cell.margin)}.${splash}`, first)
        : `<td class="n gap none${first}"></td>`;
    });
    body += "</tr>";
  }
  // The new table takes the place of the old one: the keyboard's place goes
  // to the same box, name or column in the new one.
  const held = box.contains(document.activeElement) ? document.activeElement : null;
  const heldName = held?.closest("th[data-name]")?.dataset.name;
  const again = !held ? "" : held.matches(".sort") ? `.sort[data-by="${CSS.escape(held.dataset.by)}"]` : heldName === undefined ? "" : `th[data-name="${CSS.escape(heldName)}"] ${held.matches(".pick") ? ".pick" : ".card-name"}`;
  box.innerHTML = `<table class="bydeck-table">${groups}<thead>${head}</thead><tbody>${body}</tbody></table>`;
  if (held) (again && box.querySelector(again) || deckAdd).focus({ preventScroll: true });
}

// The Table's row of a card, which has the figures for the hover card. A
// marked card can be outside the Cards choice; its row then comes from the
// table of every card, which the module draws once for each set of choices.
let everyRow = null;
function rowOfAny(id) {
  const row = rowOf(id);
  if (row) return row;
  if (!everyRow) {
    const table = document.createElement("table");
    table.innerHTML = charts.render({ ...chosen, group: 0, tier: 0 }, PARTS.table);
    everyRow = new Map(Array.from(table.querySelectorAll("tr[data-i]"), (found) => [found.dataset.i, found]));
  }
  return everyRow.get(id) ?? null;
}

// In this table the full hover card would cover the rows that the reader
// compares. Pointing at a name shows the card's picture beside the table; a
// press on the name opens the full card under its row.
function showDeckPicture(mark) {
  const row = rowOfAny(mark.dataset.i);
  setHot(mark.dataset.i);
  if (row) fillTip(row);
  else fillTipByName(mark.dataset.name);
  tip.classList.remove("pinned");
  tip.classList.add("picture");
  tip.hidden = false;
  const name = mark.getBoundingClientRect();
  const box = tip.getBoundingClientRect();
  const middle = Math.max(8, Math.min(name.top + name.height / 2 - box.height / 2, innerHeight - box.height - 8));
  const table = $("bydeck").querySelector("table").getBoundingClientRect();
  const beside = Math.min(table.right, $("bydeck").getBoundingClientRect().right) + 10;
  let left = name.left - box.width - 10;
  let top = middle;
  if (left < 8) {
    if (beside + box.width <= innerWidth - 8) {
      // No room on the left: on the right of the table.
      left = beside;
    } else {
      // No room on either side: under the row, or over it, so that the row's own figures stay in view.
      left = Math.max(8, Math.min(name.left, innerWidth - box.width - 8));
      top = name.bottom + 6 + box.height <= innerHeight - 8 ? name.bottom + 6 : Math.max(8, name.top - 6 - box.height);
    }
  }
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
}
function openDeckCard(mark) {
  const row = rowOfAny(mark.dataset.i);
  setHot(mark.dataset.i);
  if (row) fillTip(row);
  else fillTipByName(mark.dataset.name);
  // The row of a card outside the Cards choice ranks it among every card.
  if (row && !rowOf(mark.dataset.i)) {
    for (const term of tip.querySelectorAll("dt")) if (term.textContent === "Rank") term.textContent = "Rank, all cards";
  }
  tip.classList.add("pinned");
  tip.dataset.open = "deck";
  placeTipByRow(mark.closest("tr"));
}

$("bydeck").addEventListener("click", (event) => {
  const button = event.target.closest(".sort");
  if (button) {
    deckUp = shownSort === button.dataset.by ? !shownUp : false;
    deckSort = button.dataset.by;
    drawDecks();
    keepAddress();
    return;
  }
  const card = event.target.closest("th[data-name]");
  if (!card || event.target.closest(".pick")) return;
  if (event.shiftKey) {
    addCompared(card.dataset.name);
    drawDecks();
  } else if (event.target.closest("button.card-name")) {
    // The page closes an open card on a press outside it: keep this press from that.
    event.stopPropagation();
    openDeckCard(card);
  }
});
$("bydeck").addEventListener("change", (event) => {
  const box = event.target.closest(".pick");
  if (!box) return;
  const name = box.closest("th").dataset.name;
  marked = marked.filter((other) => other !== name);
  if (box.checked && marked.length < MOST_MARKED) marked.push(name);
  // With no marked card left, the table of marked cards has no box to tick.
  if (!marked.length) deckOnly = false;
  keepMarked();
  drawDecks();
  keepAddress();
});
$("bydeck").addEventListener("pointermove", (event) => {
  if (tip.dataset.open === "deck") return;
  const mark = event.target.closest("th[data-i]");
  if (mark) showDeckPicture(mark);
  else hideTip();
});
$("bydeck").addEventListener("pointerleave", () => {
  if (tip.dataset.open !== "deck") hideTip();
});
// "Add a card": a name from the list adds the card at once; Enter adds the
// one card that the typed text matches. The box looks through every card.
const deckAdd = $("bydeck-add");
function addToDecks(onlyExact) {
  const text = deckAdd.value.trim().toLowerCase();
  if (!text || !deckData) return;
  const names = [...deckData.cards.keys()];
  const exact = names.find((name) => name.toLowerCase() === text);
  const partial = names.filter((name) => name.toLowerCase().includes(text));
  const name = exact ?? (!onlyExact && partial.length === 1 ? partial[0] : null);
  const note = $("bydeck-add-note");
  if (name) {
    deckAdd.value = "";
    note.textContent = marked.includes(name) ? `${name} is already at the top` : marked.length >= MOST_MARKED ? "The list is full. Remove a card first." : "";
    if (!marked.includes(name) && marked.length < MOST_MARKED) marked.push(name);
    keepMarked();
    drawDecks();
  } else if (!onlyExact) {
    note.textContent = partial.length ? `${partial.length} cards match` : "No card of that name";
  }
}
deckAdd.addEventListener("input", () => addToDecks(true));
deckAdd.addEventListener("keydown", (event) => {
  if (event.key === "Enter") addToDecks(false);
});
$("bydeck-clear").addEventListener("click", () => {
  marked = [];
  deckOnly = false;
  keepMarked();
  drawDecks();
  deckAdd.focus();
});
$("bydeck-only").addEventListener("change", (event) => {
  deckOnly = event.target.checked;
  drawDecks();
  keepAddress();
});

// ---------------------------------------------------------------- search --

// The card's mark in the open tab: its dot in a chart, or its table row.
// With a chart enlarged, its dot there.
function visibleMark(id) {
  const panel = zoom.open ? $("zoom-plot") : views.querySelector(".card:not([hidden])");
  return panel.querySelector(`[data-i="${CSS.escape(id)}"]:not(.hit)`);
}

// Marks the cards whose names hold the search text, in the open tab: each
// found dot gets a ring, the other dots fade, the other table rows go, and
// the found dots get names where the names fit.
const MOST_NAMED = 12;
function showFound() {
  for (const el of document.querySelectorAll(".found")) el.classList.remove("found");
  for (const el of document.querySelectorAll(".found-name, .found-ring")) el.remove();
  const text = find.value.trim().toLowerCase();
  const rows = [...$("table").querySelectorAll("tbody tr")];
  const found = text ? rows.filter((row) => row.dataset.name.toLowerCase().includes(text)) : [];
  for (const row of rows) row.hidden = text !== "" && !found.includes(row);
  views.classList.toggle("finding", text !== "");
  pinned = found.length === 1 ? found[0].dataset.i : null;
  if (pinned !== closedFor) closedFor = null;

  const note = $("find-note");
  if (!text) {
    note.textContent = "";
  } else if (found.length) {
    note.textContent = found.length === 1 ? "1 card" : `${found.length} cards`;
    const unranked = found.filter((row) => row.classList.contains("unranked")).length;
    if (unranked) note.textContent += unranked === found.length ? ", not ranked: see the table" : `, ${unranked} not ranked`;
  } else {
    const inFile = files.get(loaded)?.cards.filter(({ name }) => name.toLowerCase().includes(text)) ?? [];
    note.textContent = inFile.length ? "Too little data in this view" : "No card of that name";
  }

  // The By deck table wrote its own count, which the lines above replaced.
  drawDecks();

  if (found.length <= MOST_NAMED) ahead(found.map((row) => row.dataset.name), "normal", true);

  const svgs = [views.querySelector(".card:not([hidden]) .plot svg"), zoom.open && $("zoom-plot").querySelector("svg")];
  for (const svg of svgs) {
    // The boxes that a name must not cover: the rings of the found dots, then
    // the names already placed in this chart.
    const taken = [];
    if (svg && found.length <= MOST_NAMED) for (const row of found) {
      const edge = svg.querySelector(`g.dot[data-i="${CSS.escape(row.dataset.i)}"] .edge`);
      if (!edge) continue;
      const [x, y, r] = ["cx", "cy", "r"].map((side) => edge[side].baseVal.value);
      const reach = Math.max(7, r + 3.5) + 1;
      taken.push({ of: row.dataset.i, left: x - reach, right: x + reach, top: y - reach, bottom: y + reach });
    }
    for (const row of found) {
      const dot = svg ? svg.querySelector(`g.dot[data-i="${CSS.escape(row.dataset.i)}"]`) : null;
      if (!dot) continue;
      dot.classList.add("found");
      raise(dot);
      const edge = dot.querySelector(".edge");
      const [x, y, r] = ["cx", "cy", "r"].map((side) => edge[side].baseVal.value);
      const ring = document.createElementNS(SVG, "circle");
      ring.setAttribute("class", "found-ring");
      ring.setAttribute("cx", x);
      ring.setAttribute("cy", y);
      ring.setAttribute("r", Math.max(7, r + 3.5));
      dot.append(ring);
      if (found.length > MOST_NAMED) continue;
      // A name goes beside its dot: right or left, over or under, at the
      // first place that is inside the chart and covers no other name.
      const wide = row.dataset.name.length * 7;
      const reach = Math.max(7, r + 3.5) + 4;
      const places = [[1, -1], [-1, -1], [1, 1], [-1, 1]].map(([side, rise]) => {
        const at = x + side * reach;
        const base = y + (rise < 0 ? -reach + 4 : reach + 8);
        return { side, at, base, left: side > 0 ? at : at - wide, right: side > 0 ? at + wide : at, top: base - 12, bottom: base + 3 };
      });
      const place = places.find((p) => p.left >= 0 && p.right <= svg.viewBox.baseVal.width && p.top >= 0 &&
        !taken.some((t) => t.of !== row.dataset.i && p.left < t.right && t.left < p.right && p.top < t.bottom && t.top < p.bottom));
      if (!place) continue;
      taken.push(place);
      const label = document.createElementNS(SVG, "text");
      label.setAttribute("class", place.side > 0 ? "found-name" : "found-name end");
      label.setAttribute("x", place.at);
      label.setAttribute("y", place.base);
      label.textContent = row.dataset.name;
      svg.append(label);
    }
  }
  hideTip();
}

// The colour groups. A press chooses one group. A press with Shift adds the
// group to the chosen ones or takes it away, so two colours can be on screen
// together. "All" stands alone.
const groupBoxes = [...$("groups").querySelectorAll("input")];
function chooseGroups(codes) {
  if (!codes.length || codes.includes("0")) codes = ["0"];
  for (const box of groupBoxes) box.checked = codes.includes(box.value);
}
let withShift = false;
for (const kind of ["pointerdown", "keydown"]) {
  $("groups").addEventListener(kind, (event) => { withShift = event.shiftKey; }, true);
}
// This runs before the form's own "change" listener, which draws the page.
$("groups").addEventListener("change", (event) => {
  const box = event.target;
  if (withShift && box.value !== "0") {
    chooseGroups(groupBoxes.filter((other) => other.checked && other.value !== "0").map((other) => other.value));
  } else {
    chooseGroups([box.value]);
  }
});

// The deck colours. A press turns a colour on or off. A deck file has one
// colour or two, so a third colour replaces the one chosen first. "All"
// stands alone, and is on when no colour is.
const deckBoxes = [...$("decks").querySelectorAll("input")];
let deckColours = [];
// This runs before the form's own "change" listener, which draws the page.
$("decks").addEventListener("change", (event) => {
  const colour = event.target.value;
  if (!colour) deckColours = [];
  else if (deckColours.includes(colour)) deckColours = deckColours.filter((other) => other !== colour);
  else deckColours = [...deckColours, colour].slice(-2);
  for (const box of deckBoxes) box.checked = box.value ? deckColours.includes(box.value) : !deckColours.length;
  // A deck plays cards of every group, and the group chosen before can have
  // no card with enough games in these decks: show all the cards.
  if (deckColours.length) chooseGroups(["0"]);
});

// A card of another colour group is not on screen: show every group.
find.addEventListener("input", () => {
  const text = find.value.trim().toLowerCase();
  const onScreen = [...$("table").querySelectorAll("tbody tr")].some((row) => row.dataset.name.toLowerCase().includes(text));
  const inFile = files.get(loaded)?.cards.some(({ name }) => name.toLowerCase().includes(text));
  // The same for a card outside the one tier on screen: show every tier.
  const outside = onlyTier > 0 && [...$("table").querySelectorAll("tbody tr")].some((row) => row.dataset.name.toLowerCase().includes(text) && Number(row.dataset.tier) !== onlyTier);
  if (text && ((!onScreen && inFile && chosen?.group) || outside)) {
    if (!onScreen) chooseGroups(["0"]);
    onlyTier = 0;
    draw();
  } else {
    showFound();
    keepAddress();
  }
});

// ------------------------------------------------------------------ help --

// A "?" button shows its text while the pointer or the focus is on it. A
// press keeps the text up, for a touch screen, until a press elsewhere or Escape.
const help = $("help");
let helpFor = null;
let helpHeld = false;

function showHelp(button, held) {
  helpFor?.removeAttribute("aria-describedby");
  helpFor = button;
  helpHeld = held;
  help.textContent = button.dataset.help;
  help.hidden = false;
  button.setAttribute("aria-describedby", "help");
  const at = button.getBoundingClientRect();
  const box = help.getBoundingClientRect();
  const left = Math.max(8, Math.min(at.left + at.width / 2 - box.width / 2, innerWidth - box.width - 8));
  const under = at.bottom + 6;
  help.style.left = `${left}px`;
  help.style.top = `${under + box.height > innerHeight - 8 ? at.top - 6 - box.height : under}px`;
}

function hideHelp() {
  helpFor?.removeAttribute("aria-describedby");
  helpFor = null;
  helpHeld = false;
  help.hidden = true;
}

const helpButton = (event) => event.target.closest?.(".help");
document.addEventListener("pointerover", (event) => {
  const button = helpButton(event);
  if (button && button !== helpFor) showHelp(button, false);
});
document.addEventListener("pointerout", (event) => {
  if (helpButton(event) && !helpHeld) hideHelp();
});
document.addEventListener("focusin", (event) => {
  const button = helpButton(event);
  if (button && button !== helpFor) showHelp(button, false);
});
document.addEventListener("focusout", (event) => {
  if (helpButton(event)) hideHelp();
});
document.addEventListener("click", (event) => {
  const button = helpButton(event);
  if (!button) return hideHelp();
  if (helpFor === button && helpHeld) hideHelp();
  else showHelp(button, true);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") hideHelp();
});
addEventListener("scroll", hideHelp, { passive: true });

// --------------------------------------------------------------- enlarge --

// One chart in a popup over the page. The chart is drawn to fill the popup.
// Zoom works like a map: the whole chart grows about the pointer or the
// centre, and a drag moves it.
const MOST_ZOOM = 6;
const zoomScroll = $("zoom-scroll");
const zoomPlot = $("zoom-plot");
let zoomPart = ""; // "spread", "rank" or "picks" while the popup is open
let zoomLevel = 1;
let zoomWidth = 0; // the chart's width on screen at a zoom of 1

function drawZoom() {
  setHot(null);
  const room = zoomScroll.clientWidth;
  const render = (width) => {
    zoomPlot.innerHTML = charts.render({ ...chosen, width: Math.max(320, Math.floor(width)) }, PARTS[zoomPart]);
    return zoomPlot.querySelector("svg");
  };
  // A chart has a fixed height. Where the popup is taller, draw the chart
  // narrower and show it larger, so that it fills the popup both ways.
  let svg = render(room);
  const fill = Math.min(1.4, (zoomScroll.clientHeight - 4) / svg.viewBox.baseVal.height);
  if (fill > 1.05) svg = render(room / fill);
  zoomWidth = fill > 1.05 ? svg.viewBox.baseVal.width * fill : svg.viewBox.baseVal.width;
  setZoom(zoomLevel);
}

// `x` and `y` give the point of the view that stays in place.
function setZoom(level, x = zoomScroll.clientWidth / 2, y = zoomScroll.clientHeight / 2) {
  const svg = zoomPlot.querySelector("svg");
  if (!svg) return;
  const focused = document.activeElement;
  const box = svg.getBoundingClientRect();
  const shareX = box.width ? (zoomScroll.scrollLeft + x) / box.width : 0.5;
  const shareY = box.height ? (zoomScroll.scrollTop + y) / box.height : 0.5;
  zoomLevel = Math.max(1, Math.min(level, MOST_ZOOM));
  const width = zoomWidth * zoomLevel;
  const height = (width * svg.viewBox.baseVal.height) / svg.viewBox.baseVal.width;
  svg.style.width = `${width}px`;
  svg.style.height = `${height}px`;
  // Dots and text keep their size on screen, so a zoom moves the dots apart.
  svg.style.setProperty("--shrink", String(1 / zoomLevel));
  zoomScroll.scrollLeft = shareX * width - x;
  zoomScroll.scrollTop = shareY * height - y;
  zoomScroll.classList.toggle("movable", zoomLevel > 1);
  $("zoom-level").textContent = `${Math.round(zoomLevel * 100)}%`;
  $("zoom-out").disabled = zoomLevel <= 1;
  $("zoom-in").disabled = zoomLevel >= MOST_ZOOM;
  $("zoom-fit").disabled = zoomLevel <= 1;
  // A button that goes off at the last step would lose the focus.
  if (focused?.disabled) zoomScroll.focus({ preventScroll: true });
}

function openZoom(part) {
  if (!chosen || zoom.open) return;
  zoomPart = part;
  zoomLevel = 1;
  $("zoom-name").textContent = $(`tab-${part}`).textContent;
  $("zoom-note").textContent = "";
  const legend = $(`panel-${part}`).querySelector(".legend").cloneNode(true);
  legend.querySelector(".enlarge").remove();
  for (const el of legend.querySelectorAll("[id]")) el.removeAttribute("id");
  $("zoom-legend").replaceChildren(legend);
  // A modal dialog covers the rest of the page, so the hover card goes in it.
  zoom.append(tip);
  zoom.showModal();
  drawZoom();
  showFound();
}

// Also runs when Escape closes the view.
function closeZoom() {
  if (!zoomPart) return;
  zoomPart = "";
  if (zoom.open) zoom.close();
  help.before(tip);
  zoomPlot.replaceChildren();
  $("zoom-legend").replaceChildren();
  showFound();
}

for (const button of views.querySelectorAll(".enlarge")) {
  button.addEventListener("click", () => openZoom(button.dataset.part));
}
zoom.addEventListener("close", closeZoom);
$("zoom-close").addEventListener("click", closeZoom);
$("zoom-out").addEventListener("click", () => setZoom(zoomLevel / 1.5));
$("zoom-in").addEventListener("click", () => setZoom(zoomLevel * 1.5));
$("zoom-fit").addEventListener("click", () => setZoom(1));
// A click on the dimmed page around the popup closes it.
zoom.addEventListener("click", (event) => {
  if (event.target === zoom) closeZoom();
});

// The wheel zooms about the pointer. A pinch on a trackpad arrives as a
// wheel with the Ctrl key and small steps.
zoomScroll.addEventListener("wheel", (event) => {
  if (event.deltaY === 0) return;
  event.preventDefault();
  const box = zoomScroll.getBoundingClientRect();
  const speed = event.ctrlKey ? 0.01 : 0.002;
  setZoom(zoomLevel * Math.exp(-event.deltaY * speed), event.clientX - box.left, event.clientY - box.top);
}, { passive: false });
zoomScroll.addEventListener("dblclick", (event) => {
  const box = zoomScroll.getBoundingClientRect();
  setZoom(zoomLevel * 1.5, event.clientX - box.left, event.clientY - box.top);
});

// A drag moves a zoomed chart. The click that ends a drag does nothing.
let drag = null;
zoomScroll.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || zoomLevel <= 1) return;
  drag = { x: event.clientX, y: event.clientY, left: zoomScroll.scrollLeft, top: zoomScroll.scrollTop, moved: false };
});
addEventListener("pointermove", (event) => {
  if (!drag) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 4) return;
  drag.moved = true;
  zoomScroll.classList.add("moving");
  zoomScroll.scrollLeft = drag.left - dx;
  zoomScroll.scrollTop = drag.top - dy;
  hideTip();
});
addEventListener("pointerup", () => {
  if (!drag) return;
  const moved = drag.moved;
  drag = null;
  zoomScroll.classList.remove("moving");
  if (moved) zoomScroll.addEventListener("click", (event) => event.stopPropagation(), { capture: true, once: true });
});

// The enlarged chart follows the window's width.
let zoomResize = 0;
addEventListener("resize", () => {
  clearTimeout(zoomResize);
  zoomResize = setTimeout(() => {
    if (!zoom.open) return;
    drawZoom();
    showFound();
  }, 120);
});

// ----------------------------------------------------------------- start --

// A new choice gives new tiers, so the charts go back to every tier.
filters.addEventListener("change", () => showOnlyTier(0));
for (const button of views.querySelectorAll(".only-tier button")) button.addEventListener("click", () => showOnlyTier(0));
filters.addEventListener("submit", (event) => event.preventDefault());
let resizeTimer = 0;
let drawnWidth = 0;
new ResizeObserver(() => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (views.clientWidth === drawnWidth) return;
    drawnWidth = views.clientWidth;
    draw();
  }, 120);
}).observe(views);

// --------------------------------------------------------------- address --

// The address holds every choice, so a copied link opens the same view:
//   ?dates=run&decks=UR&measure=deck&cards=RU&tiers=4&adjust=off&tier=2
//   &find=bolt&sort=wheel&compare=Black+Lotus&compare=Mox+Ruby&pick=5#compare
// A choice that has its starting value is left out, and so is the first tab.
// The starting values are the ones that index.html marks as chosen.
const MEASURES = ["hand", "deck", "main", "pick"]; // position = the measure's number
const GROUP_LETTERS = "-WUBRGMCL"; // position = the group's code: M multicolour, C colourless, L lands
const DECK_LETTERS = "WUBRG";
const startOption = (select) => ([...select.options].find((option) => option.defaultSelected) ?? select.options[0]).value;
const startGroups = groupBoxes.filter((box) => box.defaultChecked).map((box) => box.value);
const START_PICK = comparePick;

// A whole number from `least` to `most`, or `otherwise`.
function wholeNumber(text, least, most, otherwise) {
  const number = Number(text);
  return Number.isInteger(number) && number >= least && number <= most ? number : otherwise;
}

// Sets every choice from the address. A part that is absent or not valid
// gives the starting value.
function readAddress() {
  const asked = new URLSearchParams(location.search);
  const el = filters.elements;
  const choose = (select, value) => {
    select.value = [...select.options].some((option) => option.value === value) ? value : startOption(select);
  };
  choose(el.window, asked.get("dates"));
  choose(el.measure, String(MEASURES.indexOf(asked.get("measure"))));
  choose(el.tiers, asked.get("tiers"));
  el.adjusted.checked = asked.has("adjust") ? asked.get("adjust") !== "off" : el.adjusted.defaultChecked;

  const decks = (asked.get("decks") ?? "").toUpperCase();
  deckColours = [...DECK_LETTERS].filter((colour) => decks.includes(colour)).slice(0, 2);
  for (const box of deckBoxes) box.checked = box.value ? deckColours.includes(box.value) : !deckColours.length;

  const cards = (asked.get("cards") ?? "").toUpperCase();
  const groups = [...cards].map((letter) => GROUP_LETTERS.indexOf(letter)).filter((code) => code > 0).map(String);
  if (cards === "ALL") chooseGroups(["0"]);
  else chooseGroups(groups.length ? groups : startGroups);

  onlyTier = wholeNumber(asked.get("tier"), 1, 10, 0);
  find.value = (asked.get("find") ?? "").slice(0, 80);
  tableSort = asked.get("sort") === "wheel" ? "wheel" : "rank";
  const by = asked.get("by") ?? "";
  deckSort = ["rate", "decks"].includes(by) || /^[WUBRG]{1,2}$/.test(by) ? by : "gap";
  deckUp = asked.get("order") === "up";
  deckOnly = asked.get("rows") === "marked";
  // With no marked card in the address, the list of this browser tab stays.
  if (asked.has("mark")) {
    const names = asked.getAll("mark").map((name) => name.trim().slice(0, 150)).filter(Boolean);
    marked = [...new Set(names)].slice(0, MOST_MARKED);
    storeMarked();
  }
  comparePick = wholeNumber(asked.get("pick"), 1, 7, START_PICK);
  // With no card in the address, the list of this browser tab stays.
  if (asked.has("compare")) {
    const names = asked.getAll("compare").map((name) => name.trim().slice(0, 150)).filter(Boolean);
    compared = [...new Set(names)].slice(0, MOST_COMPARED);
  }
  addressRead = true;
}

// Writes the choices into the address, in place of the entry in the history.
function keepAddress() {
  if (!addressRead) return;
  const el = filters.elements;
  const kept = new URLSearchParams();
  // A choice of deck colours always covers all runs.
  if (!deckColours.length && el.window.value !== startOption(el.window)) kept.set("dates", el.window.value);
  if (deckColours.length) kept.set("decks", [...DECK_LETTERS].filter((colour) => deckColours.includes(colour)).join(""));
  if (el.measure.value !== startOption(el.measure)) kept.set("measure", MEASURES[Number(el.measure.value)]);
  const groups = groupBoxes.filter((box) => box.checked).map((box) => box.value);
  if (groups.join() !== startGroups.join()) kept.set("cards", groups.includes("0") ? "all" : groups.map((code) => GROUP_LETTERS[Number(code)]).join(""));
  if (el.tiers.value !== startOption(el.tiers)) kept.set("tiers", el.tiers.value);
  if (el.adjusted.checked !== el.adjusted.defaultChecked) kept.set("adjust", el.adjusted.checked ? "on" : "off");
  if (onlyTier) kept.set("tier", String(onlyTier));
  if (find.value.trim()) kept.set("find", find.value.trim());
  if (tableSort !== "rank") kept.set("sort", tableSort);
  if (deckSort !== "gap") kept.set("by", deckSort);
  if (deckUp) kept.set("order", "up");
  if (deckOnly) kept.set("rows", "marked");
  for (const name of marked) kept.append("mark", name);
  for (const name of compared) kept.append("compare", name);
  if (compared.length && comparePick !== START_PICK) kept.set("pick", String(comparePick));
  const text = kept.toString();
  const tab = openTabName();
  history.replaceState(null, "", `${location.pathname}${text ? `?${text}` : ""}${tab === tabs[0].id.slice(4) ? "" : `#${tab}`}`);
}

// A new tab name typed into the address opens that tab.
addEventListener("hashchange", () => {
  const name = location.hash.slice(1) || tabs[0].id.slice(4);
  if (tabs.some((tab) => tab.id === `tab-${name}`) && name !== openTabName()) openTab(name);
});

// Read the tab's name first: readAddress lets the page write the address again.
const wanted = location.hash.slice(1);
readAddress();
if (tabs.some((tab) => tab.id === `tab-${wanted}`)) openTab(wanted);
drawnWidth = views.clientWidth;
draw();
