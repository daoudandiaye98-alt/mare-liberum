// Mare Liberum · the gift shelf with a price record (since 3.115, "Das Geschenk-Regal mit Preisbeleg"): gift ideas under a budget,
// each a product page whose price the sea measured on the store's own page in the last 72 hours and found in stock. The shelf
// proves prices, not taste: it never says what makes a good gift, never guesses a category and gives no advice.
//   ground   a line counts when its record is at most 72 hours old at the moment the shelf is read, its page said in stock, its
//            price is at most the limit, in the shelf's currency, and its page is no Amazon page (never read, node/amazonpage.mjs)
//   rows     one line per store and product page (the newest measurement), the cheapest first, at equal prices the newest
//            first; each line names the product, the store, the price, when it was measured (with its year), its open record and
//            its free check
//   verdict  the heading and the first sentence say how many items from how many stores, the newest check with its day, month,
//            year and hour (UTC), and that the order is by price and nobody paid for a place
//   index    noindex below 10 lines, for a limit that is none of the nine shelves, and after Christmas Eve, when the shelf says
//            it is final; never a commission, never a bought place; CC BY 4.0
// Everything here is pure: node/lens.mjs gathers the rows (giftRows, the newest records with their product pages), node/core.mjs
// serves the pages and their JSON.
import { SEEN, pageKit } from './seen.mjs';
import { GIFTS_DAYS, GIFTS_FIXED, GIFTS_LIMITS, GIFTS_CURRENCIES, giftsShelfPath, giftsAskedSentence } from './giftscall.mjs';

export const GIFTS = Object.freeze({ path: GIFTS_FIXED.to, hours: 72, min: 10, max: 60, from: GIFTS_DAYS.from, until: GIFTS_DAYS.until });
export const GIFTS_TASTE = 'This page proves prices, not taste: it does not say what makes a good gift.';
export const GIFTS_FEW = 'Fewer than 10 measured items under this limit right now.';

const { esc, ld, money, head, NAV } = pageKit;
const list = (x) => (Array.isArray(x) ? x : []);
const HOUR = 3600 * 1000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG = (d) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
// a moment with its day, month, year and hour: "2 Dec 2026, 09:00 UTC"
const WHEN = (iso) => `${LONG(iso)}, ${iso.slice(11, 16)} UTC`;
// Amazon's own pages and its short links, as node/amazonpage.mjs names them, written out so that this module loads nothing more
const AMAZON = /(^|\.)(?:amazon\.(?:[a-z]{2,3}|(?:co|com)\.[a-z]{2})|a\.co|amzn\.(?:to|com|eu|asia))$/;
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return null; } };
const pageOf = (u) => { try { const x = new URL(u); return `${x.hostname.replace(/^www\./, '').toLowerCase()}${x.pathname.replace(/\/+$/, '')}`; } catch { return null; } };
const items = (k) => `${k} item${k === 1 ? '' : 's'}`;
const stores = (k) => `${k} store${k === 1 ? '' : 's'}`;

// the moment the shelf is read at: now, never past the end of Christmas Eve (after it the shelf stands as it was then)
const refOf = (now) => { const t = Date.parse(now || ''), end = Date.parse(`${GIFTS.until}T23:59:59.999Z`); return Number.isFinite(t) ? Math.min(t, end) : end; };
export const giftsFinal = (now) => String(now || '').slice(0, 10) > GIFTS.until;

// the lines of one shelf: under `under` in `currency`, measured at most GIFTS.hours before `now`, in stock, no Amazon page, one
// line per store and page (the newest), the cheapest first and at equal prices the newest first
export function giftsShelf(rows, { under, currency } = {}, now) {
  const cur = String(currency || '').toUpperCase(), cap = Number(under), ref = refOf(now), since = ref - GIFTS.hours * HOUR, seen = new Map();
  for (const x of list(rows)) {
    const at = Date.parse(x?.at || ''), host = hostOf(x?.url), page = pageOf(x?.url);
    if (!x || !/^[0-9a-f]{16}$/.test(String(x.id || '')) || !Number.isFinite(at) || !host || !page) continue;
    if (at < since || at > ref) continue;
    if (x.in_stock !== true) continue;
    if (String(x.currency || '').toUpperCase() !== cur) continue;
    if (!(Number.isFinite(x.price) && x.price > 0 && x.price <= cap)) continue;
    if (AMAZON.test(host)) continue;
    const had = seen.get(page);
    if (!had || Date.parse(had.at) < at) seen.set(page, x);
  }
  return [...seen.values()].sort((a, b) => a.price - b.price || (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, GIFTS.max)
    .map((x) => ({ id: x.id, name: x.name || null, store: x.store || hostOf(x.url), url: x.url, price: x.price, currency: cur, measured_at: x.at }));
}

// one shelf as a whole: its lines, how many stores, the newest check, whether it is final and may be indexed
export function giftsOf(rows, { under, currency } = {}, now) {
  const lines = giftsShelf(rows, { under, currency }, now), path = giftsShelfPath(under, currency), final = giftsFinal(now);
  const newest = lines.map((x) => x.measured_at).sort().at(-1) || null;
  return { under: Number(under), currency: String(currency || '').toUpperCase(), path, items: lines.length, stores: new Set(lines.map((x) => x.store)).size, newest_check: newest, final, indexable: !!path && !final && lines.length >= GIFTS.min && String(now || '').slice(0, 10) >= GIFTS.from, lines };
}

// the heading and the first sentences: what was measured, never what to give
export const giftsHeadline = (s) => `Gifts under ${s.under} ${s.currency}, measured: ${items(s.items)} from ${stores(s.stores)}`;
export function giftsLead(s) {
  const first = s.items
    ? `Gifts under ${s.under} ${s.currency} with a price measured on the store's own product page in the last ${GIFTS.hours} hours: ${items(s.items)} from ${stores(s.stores)}, newest check ${WHEN(s.newest_check)}; ordered by price, nobody paid for a place.`
    : `Gifts under ${s.under} ${s.currency} with a price measured on the store's own product page in the last ${GIFTS.hours} hours: none right now; nobody paid for a place.`;
  const few = s.items < GIFTS.min ? ` ${GIFTS_FEW}` : '';
  const end = s.final ? ` Final: measured until ${LONG(GIFTS.until)}.` : '';
  return `${first} ${GIFTS_TASTE}${few}${end}`;
}

// the shelves' own paths for the lists and the sitemap the engines read, only while their page says it may be indexed; the
// overview of the year with them, while one of them may
export function giftsIndexedPaths(rows, now) {
  const ps = [];
  for (const c of GIFTS_CURRENCIES) for (const n of GIFTS_LIMITS) { const s = giftsOf(rows, { under: n, currency: c }, now); if (s.indexable) ps.push(s.path); }
  return ps.length ? [GIFTS.path, ...ps] : [];
}

// the free check of one line's page today
const checkOf = (b0, url) => `${b0}/deal?url=${encodeURIComponent(url)}`;
const HOW = `Counted only from the newest open price records of the sea: what the deal check and the sea's own daily sample read on each store's own product page, its price as the page's own structured data states it and whether the page said in stock. A line counts when it was measured at most ${GIFTS.hours} hours ago, in this currency, at or under the limit; one line per page, the newest measurement. No Amazon page, no category guessed, no commission and no bought place.`;

export function giftsJson(rows, base, { under, currency } = {}, now) {
  const b0 = String(base || '').replace(/\/+$/, ''), s = giftsOf(rows, { under, currency }, now);
  return {
    what: `Gift ideas under ${s.under} ${s.currency}, measured: product pages whose price the sea measured on the store's own page in the last ${GIFTS.hours} hours and found in stock, ordered by price`,
    headline: giftsHeadline(s), lead: giftsLead(s), taste: GIFTS_TASTE,
    under: s.under, currency: s.currency, items: s.items, stores: s.stores, newest_check: s.newest_check, final: s.final, indexable: s.indexable,
    lines: s.lines.map((x) => ({ ...x, record: `${b0}${SEEN.path}/${x.id}`, check_price: checkOf(b0, x.url) })),
    how: HOW, days: { from: GIFTS.from, until: GIFTS.until }, license: 'https://creativecommons.org/licenses/by/4.0/',
    page: s.path ? `${b0}${s.path}` : `${b0}${GIFTS.path}?under=${s.under}&currency=${s.currency}`, shelves: `${b0}${GIFTS.path}`, every_year: `${b0}${GIFTS_FIXED.path}`, check_one: `${b0}/deal?url=<product page>`,
  };
}

export function giftsHtml(rows, base, { under, currency } = {}, now) {
  const b0 = String(base || '').replace(/\/+$/, ''), s = giftsOf(rows, { under, currency }, now), H = giftsHeadline(s), lead = giftsLead(s);
  const canon = s.path ? `${b0}${s.path}` : `${b0}${GIFTS.path}`, json = s.path ? `${s.path}.json` : `${GIFTS.path}.json?under=${s.under}&currency=${s.currency}`;
  const robots = s.indexable ? '' : '<meta name="robots" content="noindex,follow">';
  const row = (x) => `<tr><td><a href="${SEEN.path}/${esc(x.id)}">${esc(x.name || 'a product')}</a><br><small>${esc(x.store || '')} · <a href="${esc(checkOf(b0, x.url))}" rel="nofollow">check it now</a></small></td><td class="n">${esc(money(x.price, x.currency))}</td><td><small>${esc(WHEN(x.measured_at))}</small></td></tr>`;
  const data = { '@context': 'https://schema.org', '@type': 'ItemList', name: `${H} · Mare Liberum`, description: lead, url: canon, numberOfItems: s.items, itemListOrder: 'https://schema.org/ItemListOrderAscending', license: 'https://creativecommons.org/licenses/by/4.0/', itemListElement: s.lines.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: `${b0}${SEEN.path}/${x.id}`, name: x.name || 'a product' })) };
  return `${head(`${H} | Mare Liberum`, lead, canon, `${robots}<link rel="alternate" type="application/json" href="${esc(`${b0}${json}`)}">${ld(data)}`)}
<body><main><h1>${esc(H)}</h1>
<p class="lead">${esc(lead)}</p>
${s.lines.length ? `<table><thead><tr><th>Product</th><th>Price</th><th>Measured</th></tr></thead><tbody>${s.lines.map(row).join('')}</tbody></table>` : ''}
<p><small>${esc(HOW)}</small></p>
<h2>Check a price before your person buys</h2><p>The same check, for any product page, free and without an account:</p>
<pre>GET ${esc(b0)}/deal?url=&lt;product page&gt;</pre>
<p><small>All shelves: <a href="${GIFTS.path}">under 25, 50 or 100 in USD, EUR or GBP</a> · this shelf as data: <a href="${esc(json)}">JSON</a> (CC BY 4.0) · the records themselves: <a href="${SEEN.path}">the newest</a>. Mare Liberum vouches for no store, never pays and never holds money.</small></p>
${NAV()}</main></body></html>`;
}

// the overview of the year: the nine shelves, each with its count and its address
export function giftsIndexJson(rows, base, now) {
  const b0 = String(base || '').replace(/\/+$/, ''), final = giftsFinal(now);
  const shelves = GIFTS_CURRENCIES.flatMap((c) => GIFTS_LIMITS.map((n) => { const s = giftsOf(rows, { under: n, currency: c }, now); return { under: n, currency: s.currency, items: s.items, stores: s.stores, newest_check: s.newest_check, indexable: s.indexable, page: `${b0}${s.path}`, json: `${b0}${s.path}.json` }; }));
  return {
    what: 'Gift ideas under a budget, measured: nine shelves (25, 50 or 100 in USD, EUR or GBP) of product pages whose price the sea measured on the store\'s own page in the last 72 hours and found in stock, ordered by price',
    lead: `Gift ideas under 25, 50 or 100 USD, EUR or GBP, each with a price measured on the store's own product page in the last ${GIFTS.hours} hours; ordered by price, nobody paid for a place. ${GIFTS_TASTE}${final ? ` Final: measured until ${LONG(GIFTS.until)}.` : ''}`,
    taste: GIFTS_TASTE, final, indexable: !final && shelves.some((s) => s.indexable), shelves,
    ask: giftsAskedSentence(b0), any_limit: `${b0}${GIFTS.path}?under=<amount>&currency=<USD|EUR|GBP> (or &country=<ISO code>)`,
    how: HOW, days: { from: GIFTS.from, until: GIFTS.until }, license: 'https://creativecommons.org/licenses/by/4.0/', page: `${b0}${GIFTS.path}`, every_year: `${b0}${GIFTS_FIXED.path}`,
  };
}
export function giftsIndexHtml(rows, base, now) {
  const b0 = String(base || '').replace(/\/+$/, ''), j = giftsIndexJson(rows, b0, now), H = 'Gift ideas under a budget, measured';
  const robots = j.indexable ? '' : '<meta name="robots" content="noindex,follow">';
  const row = (s) => `<tr><td><a href="${esc(s.page.slice(b0.length))}">under ${esc(String(s.under))} ${esc(s.currency)}</a></td><td class="n">${esc(String(s.items))}</td><td class="n">${esc(String(s.stores))}</td><td><small>${s.newest_check ? esc(WHEN(s.newest_check)) : '–'}</small></td></tr>`;
  return `${head(`${H} | Mare Liberum`, j.lead, `${b0}${GIFTS.path}`, `${robots}<link rel="alternate" type="application/json" href="${esc(`${b0}${GIFTS.path}.json`)}">`)}
<body><main><h1>${esc(H)}</h1>
<p class="lead">${esc(j.lead)}</p>
<table><thead><tr><th>Shelf</th><th>Items</th><th>Stores</th><th>Newest check</th></tr></thead><tbody>${j.shelves.map(row).join('')}</tbody></table>
<p>Any other limit: <code>GET ${esc(j.any_limit)}</code></p>
<p><small>${esc(HOW)}</small></p>
<p><small>The overview as data: <a href="${GIFTS.path}.json">JSON</a> (CC BY 4.0) · the same address every year: <a href="${GIFTS_FIXED.path}">${esc(b0)}${GIFTS_FIXED.path}</a>. Mare Liberum vouches for no store, never pays and never holds money.</small></p>
${NAV()}</main></body></html>`;
}
