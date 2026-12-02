// Mare Liberum · the price check a person can read (since 3.119, "Der Preis-Check, den ein Mensch lesen kann"). Every buy page,
// price record, store card and gift shelf carries "check this price free": a link to GET /deal?url=<product page>. A person who
// clicked it got raw JSON. The first price check a person made through the sea (2 Dec 2026, a baseball cap, the most asked-for
// item that day) ended there, in JSON and with no other store to compare.
//   page     GET /deal?url=… opened by a browser as a page (Accept names text/html and the browser says it navigates to a
//            document) answers with the same answer as a page: the product and its price in the heading and the first
//            sentence, the verdict's lines, the same item at other stores in the order of the JSON with their links and
//            their commission words, the open record, the check again, and the same answer as JSON (&format=json)
//   similar  when nothing matched (no-comparison, nothing-to-compare), the page names up to three offers of the buy page of
//            the need the product's name belongs to (node/recordnext.mjs needOfName), in the product's currency, cheapest
//            first, never of the store checked, each with its own free check; marked "similar items, not the same product":
//            they change no verdict and carry no commission
//   agents   an agent (no navigation), format=json, the paid door /x402/deal, a 402, POST and HEAD get JSON as before; the
//            answer is the same object in both forms, only its dress differs
//   honest   the page is noindex and no-store like the JSON; nothing here pays, nothing points at /mcp/app or at a paid door
// This module imports only what node/core.mjs already imports and nothing that leads to node/flow.mjs or node/commission.mjs:
// node/core.mjs passes the commission words, the cached offers of the buy page and the base address.
import { pageKit } from './seen.mjs';
import { needOfName } from './recordnext.mjs';
import { slugOf } from './needs.mjs';
import { checkPrice, productPage } from './decidecheck.mjs';

const { esc, money, head } = pageKit;
const trim = (b) => String(b || '').replace(/\/+$/, '');

export const DEAL_PAGE = Object.freeze({
  similar: 3,
  none: Object.freeze(['no-comparison', 'nothing-to-compare']),
  label: 'Similar items, not the same product',
  says: 'No other store with this very item was found, so these are other items of the same kind from the buy page, cheapest first. They change nothing in the verdict and carry no commission.',
});

// a person's browser opening the check as a page: it asks for HTML and says it navigates to a document; format=json keeps JSON
export function dealWantsPage(headers, params) {
  if (String(params?.get?.('format') || '').toLowerCase() === 'json') return false;
  const h = (k) => String(headers?.get?.(k) || '').toLowerCase();
  return /text\/html/.test(h('accept')) && (h('sec-fetch-mode') === 'navigate' || h('sec-fetch-dest') === 'document');
}

// the need whose buy page may lend similar items: only when nothing matched, and only a need the product's name names
export const similarNeed = (r) => (r && DEAL_PAGE.none.includes(r?.verdict?.word) ? needOfName(r?.product?.name || r?.q) : null);
export const similarKey = (need) => `buy:${slugOf(need)}:any`;

const hostOf = (p) => { try { return new URL(p?.url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return String(p?.storeHost || '').toLowerCase().replace(/^www\./, ''); } };

// up to n offers of a buy page: in stock, a store's own product page, the given currency, never the store checked, cheapest first
export function similarOf(products, { base = '', currency = null, exclude = null, n = DEAL_PAGE.similar } = {}) {
  const cur = String(currency || '').toUpperCase(), ex = String(exclude || '').toLowerCase().replace(/^www\./, '');
  if (!cur) return [];
  return (Array.isArray(products) ? products : [])
    .filter((p) => p && p.inStock !== false && Number.isFinite(Number(p.price)) && Number(p.price) > 0 && productPage(p.url))
    .filter((p) => String(p.currency || '').toUpperCase() === cur)
    .filter((p) => !ex || (hostOf(p) !== ex && String(p.storeHost || '').toLowerCase().replace(/^www\./, '') !== ex))
    .sort((a, b) => Number(a.price) - Number(b.price))
    .slice(0, n)
    .map((p) => ({ title: String(p.title || ''), store: String(p.store || hostOf(p)), price: Number(p.price), currency: cur, url: productPage(p.url), check_price: checkPrice(base, p.url) }));
}

// the offers of one line: the store, its title, the price, the links and, where a link pays, the words beside it
const offerLi = (o, mark) => `<li><b>${esc(o.store || 'another store')}</b> · ${esc(money(o.price, o.currency))}${Number.isFinite(o.below_page_pct) ? ` <small>(${o.below_page_pct > 0 ? `${o.below_page_pct} % below this page` : o.below_page_pct < 0 ? `${-o.below_page_pct} % above this page` : 'the page\'s price'})</small>` : ''}<br><small>${esc(o.title || '')}</small>${o.caution ? `<br><span class="warn">Caution: ${esc(o.caution)}</span>` : ''}<br>${o.url ? `<a href="${esc(o.url)}" rel="nofollow noopener">store page</a>` : ''}${o.checkout ? `${o.url ? ' · ' : ''}<a href="${esc(o.checkout)}" rel="nofollow noopener">checkout</a>` : ''}${o.commission === true ? ` <small class="cm">${esc(o.commission_disclosure || mark)}</small>` : ''}</li>`;

// the section of similar items, or nothing
export function similarHtml(s) {
  if (!s?.offers?.length) return '';
  const li = s.offers.map((o) => `<li><b>${esc(o.store)}</b> · ${esc(money(o.price, o.currency))}<br><small>${esc(o.title)}</small><br><a href="${esc(o.url)}" rel="nofollow noopener">store page</a>${o.check_price ? ` · <a href="${esc(o.check_price)}" rel="nofollow">check this price free</a>` : ''}</li>`).join('');
  return `<section id="similar"><h2>${esc(DEAL_PAGE.label)}</h2><p>${esc(DEAL_PAGE.says)}</p><ol>${li}</ol><p><small><a href="${esc(s.page)}">All of today's offers for ${esc(s.need)}</a></small></p></section>\n`;
}

// the answer of the free check as a page; r is the answer exactly as the JSON gives it (after the commission marks)
export function dealPageHtml(r, base, similar = null, { mark = '' } = {}) {
  const b = trim(base), x = r && typeof r === 'object' ? r : {}, p = x.product || null, lines = Array.isArray(x.verdict?.lines) ? x.verdict.lines : [];
  const ask = x.page?.url || p?.url || null, again = ask ? `${b}/deal?url=${encodeURIComponent(ask)}` : null;
  const asJson = again ? `${again}&format=json` : `${b}/deal?${x.q ? `q=${encodeURIComponent(x.q)}&` : ''}format=json`;
  const store = x.page?.host || null, name = p?.name || x.q || 'This product';
  const T = p && Number.isFinite(p.price) ? `${name}${store ? ` at ${store}` : ''}: ${money(p.price, p.currency)}` : x.found ? name : 'The price check found no price';
  const robots = '<meta name="robots" content="noindex,nofollow">';
  const list = Array.isArray(x.elsewhere) && x.elsewhere.length ? `<h2>The same item at other stores</h2><ol id="elsewhere">${x.elsewhere.map((o) => offerLi(o, mark)).join('')}</ol>\n` : '';
  const caution = x.cheapest?.caution ? `<p class="warn">Caution: the cheapest offer is ${esc(x.cheapest.caution)}. Check the store before paying.</p>\n` : '';
  const record = x.record?.url ? `<p>The open record of this check, kept unchanged at its own address: <a href="${esc(x.record.url)}">${esc(x.record.url)}</a></p>\n` : '';
  const form = `<form method="get" action="${esc(b)}/deal"><p><label>Product page: <input name="url" type="url" size="40" placeholder="https://shop.example.com/products/…"></label> <button>Check the price</button></p></form>\n`;
  return `${head(`${T} | free price check · Mare Liberum`, lines.join(' ').slice(0, 300), `${b}/deal`, robots)}
<body><main><h1>${esc(T)}</h1>
<p class="lead">${esc(lines.join(' ') || 'Nothing to compare was found.')}</p>
${caution}${list}${similarHtml(similar)}${record}${again ? `<p><a href="${esc(again)}" rel="nofollow">Check again</a> · prices move, a new check reads the page again.</p>\n` : ''}${x.found ? '' : form}<p><small>The same answer as JSON: <a href="${esc(asJson)}" rel="nofollow">${esc(asJson)}</a>. ${esc(x.notice || '')}</small></p>
<nav><p><small><a href="/">Mare Liberum</a> · <a href="/seen">price records</a> · <a href="/buy">buy by need</a></small></p></nav></main></body></html>`;
}
