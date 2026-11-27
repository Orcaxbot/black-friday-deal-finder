// Deal Beacon — views. Turns deals into HTML strings; main.js mounts them and
// wires the controls. Nothing here fetches anything: all data is in deals.js.

import { deals, discountPct, savedDollars, SIGNAL_LABEL, CATEGORIES, STORES, CHECKED_AT } from "./deals.js";
import { SORTS, topPicks, boardStats } from "./filters.js";

function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

function checkedShort(iso) {
  return iso.slice(0, 10) + " " + iso.slice(11, 16) + " UTC";
}

function verdictChip(d) {
  return `<span class="verdict ${d.signal}">${SIGNAL_LABEL[d.signal]}</span>`;
}

export function cardHtml(d) {
  return `<a class="card" href="#/deal/${d.id}">
    <div class="card-top"><span class="store">${d.store}</span>${verdictChip(d)}</div>
    <h3>${d.title}</h3>
    <p class="cat">${d.category}</p>
    <div class="price-row"><span class="price">${money(d.price)}</span><span class="was">${money(d.was)}</span><span class="pct">-${discountPct(d)}%</span></div>
    <p class="saved">Save ${money(savedDollars(d))}</p>
    <p class="evidence">${d.evidence}</p>
    <p class="meta">Checked ${checkedShort(d.checked)} &middot; ${d.source}</p>
    <span class="store-link">View at ${d.store} &rarr;</span>
  </a>`;
}

// Same product at another store, if we list it twice (AirPods Pro 3).
function crossStoreNote(d) {
  const twin = deals.find((x) => x.id !== d.id && x.title === d.title);
  if (!twin) return "";
  const cheaper = twin.price < d.price ? twin : d;
  const dearer = twin.price < d.price ? d : twin;
  return `<div class="compare-box"><h2>Same product, another store</h2>
    <p>We also list these buds at <strong>${dearer.store} for ${money(dearer.price)}</strong>.
    The cheapest is <strong>${cheaper.store} at ${money(cheaper.price)}</strong> — ${money(dearer.price - cheaper.price)} less for the identical product.</p>
    <p><a href="#/deal/${twin.id}">See the ${twin.store} listing &rarr;</a></p></div>`;
}

export function detailHtml(d) {
  return `<article class="detail">
    <div class="card-top"><span class="store">${d.store}</span>${verdictChip(d)}</div>
    <h1>${d.title}</h1>
    <p class="cat">${d.category} &middot; sold by ${d.store}</p>
    <p class="blurb">${d.blurb}</p>
    <div class="detail-prices"><span class="price">${money(d.price)}</span><span class="was">${money(d.was)}</span><span class="pct">-${discountPct(d)}%</span></div>
    <p class="saved">You save ${money(savedDollars(d))} off the usual price of ${money(d.was)}.</p>
    <div class="evidence-box"><h2>Is it really a deal?</h2><p>${d.evidence}</p></div>
    ${crossStoreNote(d)}
    <p class="source-line">Price checked ${checkedShort(d.checked)}. Source: ${d.source}.
    Prices change fast — confirm the price in your cart before you pay.</p>
    <p><a class="store-link" href="${d.url}" target="_blank" rel="noopener">View at ${d.store} &rarr;</a></p>
    <a class="back-link" href="#/">&larr; Back to all deals</a>
  </article>`;
}

export function missingHtml() {
  return `<div class="empty"><h2>Deal not found</h2><p>That listing is not on the board.</p><a href="#/">Back to all deals</a></div>`;
}

function options(list, current, allLabel) {
  return `<option value="all"${current === "all" ? " selected" : ""}>${allLabel}</option>` +
    list.map((v) => `<option value="${v}"${current === v ? " selected" : ""}>${v}</option>`).join("");
}

export function boardHtml(state, shown) {
  const stats = boardStats();
  const picks = topPicks(6);
  const sortOptions = Object.entries(SORTS)
    .map(([v, label]) => `<option value="${v}"${state.sort === v ? " selected" : ""}>${label}</option>`)
    .join("");
  return `
  <section class="stats" aria-label="Board totals">
    <div class="stat"><b>${stats.count}</b><span>verified deals</span></div>
    <div class="stat"><b>${stats.newLows}</b><span>new lows</span></div>
    <div class="stat"><b>${stats.median}%</b><span>median discount</span></div>
    <div class="stat"><b>$${stats.totalSaved.toLocaleString("en-US")}</b><span>total savings if you bought one of each</span></div>
  </section>

  <h2 class="section-title">Top picks — steepest cuts</h2>
  <p class="section-sub">The six biggest percentage discounts on the board right now.</p>
  <div class="picks">
    ${picks.map((d) => `<a class="pick" href="#/deal/${d.id}">
      <span class="pick-pct">-${discountPct(d)}%</span>
      <span class="pick-name">${d.title}</span>
      <span class="pick-meta">${d.store} &middot; ${money(d.price)} <s>${money(d.was)}</s> &middot; ${SIGNAL_LABEL[d.signal]}</span>
    </a>`).join("")}
  </div>

  <div class="filters">
    <div class="filters-row">
      <input type="search" id="q" placeholder="Search deals, stores, categories…" value="${state.q.replace(/"/g, "&quot;")}" aria-label="Search deals">
      <select id="category" aria-label="Category">${options(CATEGORIES, state.category, "All categories")}</select>
      <select id="store" aria-label="Store">${options(STORES, state.store, "All stores")}</select>
      <select id="minPct" aria-label="Minimum discount">
        <option value="0"${state.minPct === 0 ? " selected" : ""}>Any discount</option>
        <option value="30"${state.minPct === 30 ? " selected" : ""}>30% off or more</option>
        <option value="50"${state.minPct === 50 ? " selected" : ""}>50% off or more</option>
        <option value="60"${state.minPct === 60 ? " selected" : ""}>60% off or more</option>
      </select>
      <select id="sort" aria-label="Sort by">${sortOptions}</select>
    </div>
    <div class="chips">
      <button class="chip" id="chip-newlow" aria-pressed="${state.onlyNewLow ? "true" : "false"}">Only new lows</button>
      <button class="chip" id="chip-under100" aria-pressed="false">Under $100</button>
    </div>
    <p class="result-count"><b>${shown.length}</b> of ${deals.length} deals &middot; prices checked ${checkedShort(CHECKED_AT)}</p>
  </div>

  <div class="deals" id="deal-grid">
    ${shown.length ? shown.map(cardHtml).join("") : `<div class="empty"><h2>No deals match</h2><p>Try a different search or clear a filter.</p></div>`}
  </div>`;
}
