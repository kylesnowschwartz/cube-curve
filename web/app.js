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

const charts = await Charts.load(fetch("cubecurve.wasm"));
const files = new Map(); // file name -> { bytes, facts, cards: [{ name, group }] }
let loaded = "";
let chosen = null; // the choices of the last draw

async function useFile(name) {
  if (!files.has(name)) {
    const response = await fetch(`data/${name}.json`);
    if (!response.ok) throw new Error(`data/${name}.json: ${response.status}. Run "just fetch" first.`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const { cards, ...facts } = JSON.parse(new TextDecoder().decode(bytes));
    files.set(name, { bytes, facts, cards: cards.map(({ name, group }) => ({ name, group })) });
  }
  if (loaded !== name) {
    charts.setData(files.get(name).bytes);
    loaded = name;
    $("names").replaceChildren(...files.get(name).cards.map(({ name }) => new Option(name)));
  }
  return files.get(name);
}

function choices() {
  const form = new FormData(filters);
  const decks = form.get("decks");
  // The cards' panels have the same width; a hidden panel has none to measure.
  const panel = views.querySelector(".card:not([hidden])");
  return {
    // A deck filter has data for the last two weeks only.
    file: decks ? `last14-${decks}` : filters.elements.window.value,
    decks,
    measure: Number(form.get("measure")),
    group: Number(form.get("group")),
    tiers: Number(form.get("tiers")),
    adjusted: form.get("adjusted") === "on",
    width: Math.max(320, Math.floor(panel.querySelector(".plot, .scroll").clientWidth)),
  };
}

async function draw() {
  pinned = null;
  hideTip();
  chosen = choices();
  filters.elements.window.disabled = Boolean(chosen.decks);
  if (chosen.decks) filters.elements.window.value = "last14";
  for (const plot of Object.values(plots)) plot.style.opacity = "0.5";
  let file;
  try {
    file = await useFile(chosen.file);
  } catch (error) {
    $("source").textContent = String(error.message ?? error);
    return;
  }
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

  const isShare = chosen.measure !== 3;
  filters.elements.adjusted.disabled = !isShare;
  $("range-note").hidden = !isShare;
  for (const plot of Object.values(plots)) plot.style.opacity = "1";
  showFound();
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
  history.replaceState(null, "", `#${name}`);
  pinned = null;
  hideTip();
  showFound();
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
let imageTimer = 0;

function rowOf(id) {
  return $("table").querySelector(`tr[data-i="${CSS.escape(id)}"]`);
}

// Draw a marked dot over its neighbours.
function raise(el) {
  if (el instanceof SVGGElement) el.parentNode.insertBefore(el, el.parentNode.querySelector(".hit"));
}

function setHot(id) {
  if (hot === id) return;
  for (const el of document.querySelectorAll(".hot")) el.classList.remove("hot");
  hot = id;
  if (id === null) return;
  for (const el of document.querySelectorAll(`[data-i="${CSS.escape(id)}"]:not(.hit)`)) {
    el.classList.add("hot");
    raise(el);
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
  add("Average pick", d.pick);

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
  tip.style.left = `${Math.max(8, box.left + 260)}px`;
  tip.style.top = `${Math.max(8, top)}px`;
}

function hideTip() {
  const mark = pinned !== null && visibleMark(pinned);
  const row = mark && rowOf(pinned);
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

function point(event) {
  const mark = event.target.closest?.("[data-i]");
  if (!mark) return hideTip();
  const id = mark.dataset.i;
  const row = rowOf(id);
  if (!row) return hideTip();
  setHot(id);
  fillTip(row);
  placeTip(event.clientX, event.clientY);
  clearTimeout(nearTimer);
  const { clientX, clientY } = event;
  nearTimer = setTimeout(() => aheadNear(clientX, clientY), 150);
}

for (const area of [...Object.values(plots), $("table")]) {
  area.addEventListener("pointermove", point);
  area.addEventListener("pointerleave", hideTip);
}

// The same card on keyboard focus of a table row.
$("table").addEventListener("focusin", (event) => {
  const row = event.target.closest("tr[data-i]");
  if (!row) return;
  setHot(row.dataset.i);
  fillTip(row);
  placeTipByRow(row);
});
$("table").addEventListener("focusout", hideTip);

// A click on a chart mark opens the table at that card's row.
for (const plot of Object.values(plots)) {
  plot.addEventListener("click", (event) => {
    const id = event.target.closest("[data-i]")?.dataset.i;
    if (id === undefined || !rowOf(id)) return;
    openTab("table");
    rowOf(id).scrollIntoView({ block: "center" });
    rowOf(id).focus({ preventScroll: true });
  });
}

// ---------------------------------------------------------------- search --

// The card's mark in the open tab: its dot in a chart, or its table row.
function visibleMark(id) {
  const panel = views.querySelector(".card:not([hidden])");
  return panel.querySelector(`[data-i="${CSS.escape(id)}"]:not(.hit)`);
}

// Marks the cards whose names hold the search text, in the open tab: the
// other dots fade, the other table rows go, and a few found dots get names.
function showFound() {
  for (const el of views.querySelectorAll(".found")) el.classList.remove("found");
  for (const el of views.querySelectorAll(".found-name")) el.remove();
  const text = find.value.trim().toLowerCase();
  const rows = [...$("table").querySelectorAll("tbody tr")];
  const found = text ? rows.filter((row) => row.dataset.name.toLowerCase().includes(text)) : [];
  for (const row of rows) row.hidden = text !== "" && !found.includes(row);
  views.classList.toggle("finding", text !== "");
  pinned = found.length === 1 ? found[0].dataset.i : null;

  const note = $("find-note");
  if (!text) {
    note.textContent = "";
  } else if (found.length) {
    note.textContent = found.length === 1 ? "1 card" : `${found.length} cards`;
  } else {
    const inFile = files.get(loaded)?.cards.filter(({ name }) => name.toLowerCase().includes(text)) ?? [];
    note.textContent = inFile.length ? "Too little data in this view" : "No card of that name";
  }

  if (found.length <= 8) ahead(found.map((row) => row.dataset.name), "normal", true);

  const svg = views.querySelector(".card:not([hidden]) svg");
  for (const row of found) {
    const dot = svg?.querySelector(`g.dot[data-i="${CSS.escape(row.dataset.i)}"]`);
    if (!dot) continue;
    dot.classList.add("found");
    raise(dot);
    if (found.length > 8) continue;
    const box = dot.getBBox();
    const width = svg.viewBox.baseVal.width;
    const onLeft = box.x + box.width + 8 + row.dataset.name.length * 7 > width;
    const label = document.createElementNS(SVG, "text");
    label.setAttribute("class", onLeft ? "found-name end" : "found-name");
    label.setAttribute("x", onLeft ? box.x - 5 : box.x + box.width + 5);
    label.setAttribute("y", box.y - 3);
    label.textContent = row.dataset.name;
    svg.append(label);
  }
  hideTip();
}

// A card of another colour group is not on screen: show every group.
find.addEventListener("input", () => {
  const text = find.value.trim().toLowerCase();
  const onScreen = [...$("table").querySelectorAll("tbody tr")].some((row) => row.dataset.name.toLowerCase().includes(text));
  const inFile = files.get(loaded)?.cards.some(({ name }) => name.toLowerCase().includes(text));
  if (text && !onScreen && inFile && filters.elements.group.value !== "0") {
    filters.elements.group.value = "0";
    draw();
  } else {
    showFound();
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

// ----------------------------------------------------------------- start --

filters.addEventListener("change", draw);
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

const wanted = location.hash.slice(1);
if (tabs.some((tab) => tab.id === `tab-${wanted}`)) openTab(wanted);
drawnWidth = views.clientWidth;
draw();
