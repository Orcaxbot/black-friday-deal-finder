// Deal Beacon — bootstrap and routing. Mounts the board or a deal detail page on
// hash routes, wires the filter controls, and keeps the URL in sync so a filtered
// view is shareable. window.__shotReady is false while a page renders and true
// once it is on screen, so a screenshot script knows when to capture.
//
//   #/            the board, with search and filters
//   #/deal/<id>   one deal, with its evidence and cross-store note

import { deals, discountPct } from "./deals.js";
import { defaultState, stateFromUrl, applyFilters } from "./filters.js";
import { boardHtml, detailHtml, missingHtml, cardHtml } from "./render.js";

const app = document.getElementById("app");
let state = stateFromUrl();

function syncUrl() {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.category !== "all") params.set("category", state.category);
  if (state.store !== "all") params.set("store", state.store);
  if (state.minPct) params.set("min", String(state.minPct));
  if (state.sort !== "pct") params.set("sort", state.sort);
  if (state.onlyNewLow) params.set("newlow", "1");
  if (state.maxPrice) params.set("max", String(state.maxPrice));
  const query = params.toString();
  history.replaceState(null, "", query ? `${location.pathname}?${query}${location.hash}` : `${location.pathname}${location.hash}`);
}

function refreshGrid() {
  const grid = document.getElementById("deal-grid");
  const count = document.querySelector(".result-count");
  if (!grid) return;
  const shown = applyFilters(state);
  grid.innerHTML = shown.length
    ? shown.map(cardHtml).join("")
    : `<div class="empty"><h2>No deals match</h2><p>Try a different search or clear a filter.</p></div>`;
  if (count) count.innerHTML = `<b>${shown.length}</b> of ${deals.length} deals &middot; prices checked 2026-11-27 14:00 UTC`;
  syncUrl();
}

function wireControls() {
  const q = document.getElementById("q");
  const category = document.getElementById("category");
  const store = document.getElementById("store");
  const minPct = document.getElementById("minPct");
  const sort = document.getElementById("sort");
  const chipNewLow = document.getElementById("chip-newlow");
  const chipUnder100 = document.getElementById("chip-under100");
  if (!q) return;
  q.addEventListener("input", () => { state.q = q.value; refreshGrid(); });
  category.addEventListener("change", () => { state.category = category.value; refreshGrid(); });
  store.addEventListener("change", () => { state.store = store.value; refreshGrid(); });
  minPct.addEventListener("change", () => { state.minPct = Number(minPct.value); refreshGrid(); });
  sort.addEventListener("change", () => { state.sort = sort.value; refreshGrid(); });
  chipNewLow.addEventListener("click", () => {
    state.onlyNewLow = !state.onlyNewLow;
    chipNewLow.setAttribute("aria-pressed", String(state.onlyNewLow));
    refreshGrid();
  });
  chipUnder100.addEventListener("click", () => {
    const on = !state.maxPrice;
    state.maxPrice = on ? 100 : null;
    chipUnder100.setAttribute("aria-pressed", String(on));
    refreshGrid();
  });
  // Keep the chip state honest when the page loads from a shared URL.
  if (state.maxPrice) chipUnder100.setAttribute("aria-pressed", "true");
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | Deal Beacon`;
    app.innerHTML = found ? detailHtml(found) : missingHtml();
  } else {
    document.title = "Deal Beacon — Black Friday 2026";
    state = { ...defaultState(), ...stateFromUrl(), maxPrice: state.maxPrice ?? null };
    app.innerHTML = boardHtml(state, applyFilters(state));
    wireControls();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();

// Small helper for the console: how many deals sit at each discount band.
window.__dealBands = () => {
  const bands = { "60%+": 0, "50-59%": 0, "30-49%": 0, "under 30%": 0 };
  for (const d of deals) {
    const p = discountPct(d);
    if (p >= 60) bands["60%+"]++;
    else if (p >= 50) bands["50-59%"]++;
    else if (p >= 30) bands["30-49%"]++;
    else bands["under 30%"]++;
  }
  return bands;
};
