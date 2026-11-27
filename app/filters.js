// Deal Beacon — filtering and sorting. Pure functions over the deals list so the
// views stay dumb: given a state object, return the deals to show, in order.

import { deals, discountPct, savedDollars } from "./deals.js";

export const SORTS = {
  pct: "Biggest % off",
  saved: "Biggest $ saved",
  price: "Lowest price",
  verdict: "Best verdict first",
};

const VERDICT_RANK = { "new-low": 0, strong: 1, fair: 2 };

export function defaultState() {
  return { q: "", category: "all", store: "all", minPct: 0, maxPrice: null, sort: "pct", onlyNewLow: false };
}

// Read a state from the page URL (?q=&category=&store=&min=&sort=) so a filtered
// view is a real, shareable view — and so screenshots can show filters working.
export function stateFromUrl() {
  const params = new URLSearchParams(location.search);
  const state = defaultState();
  if (params.get("q")) state.q = params.get("q");
  if (params.get("category")) state.category = params.get("category");
  if (params.get("store")) state.store = params.get("store");
  const min = Number.parseInt(params.get("min") ?? "", 10);
  if (Number.isFinite(min) && min > 0) state.minPct = min;
  if (params.get("sort") && SORTS[params.get("sort")]) state.sort = params.get("sort");
  if (params.get("newlow") === "1") state.onlyNewLow = true;
  const max = Number.parseFloat(params.get("max") ?? "");
  if (Number.isFinite(max) && max > 0) state.maxPrice = max;
  return state;
}

export function applyFilters(state) {
  const q = state.q.trim().toLowerCase();
  let out = deals.filter((d) => {
    if (state.category !== "all" && d.category !== state.category) return false;
    if (state.store !== "all" && d.store !== state.store) return false;
    if (discountPct(d) < state.minPct) return false;
    if (state.maxPrice && d.price > state.maxPrice) return false;
    if (state.onlyNewLow && d.signal !== "new-low") return false;
    if (q && !(d.title + " " + d.store + " " + d.category).toLowerCase().includes(q)) return false;
    return true;
  });
  const by = {
    pct: (a, b) => discountPct(b) - discountPct(a) || savedDollars(b) - savedDollars(a),
    saved: (a, b) => savedDollars(b) - savedDollars(a) || discountPct(b) - discountPct(a),
    price: (a, b) => a.price - b.price,
    verdict: (a, b) => VERDICT_RANK[a.signal] - VERDICT_RANK[b.signal] || discountPct(b) - discountPct(a),
  };
  out = [...out].sort(by[state.sort] ?? by.pct);
  return out;
}

// The six best deals by discount, for the "top picks" strip.
export function topPicks(n = 6) {
  return [...deals]
    .sort((a, b) => discountPct(b) - discountPct(a) || savedDollars(b) - savedDollars(a))
    .slice(0, n);
}

// Board totals for the stats strip.
export function boardStats() {
  const pcts = deals.map(discountPct).sort((a, b) => a - b);
  const median = pcts[Math.floor(pcts.length / 2)];
  const totalSaved = deals.reduce((s, d) => s + savedDollars(d), 0);
  const newLows = deals.filter((d) => d.signal === "new-low").length;
  return { count: deals.length, median, totalSaved: Math.round(totalSaved), newLows };
}
