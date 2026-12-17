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
//   buy      (since 3.128) right under the verdict one button to the cheapest store checked, in the page's currency and never
//            an offer under a caution: the page checked itself when it is the cheapest, else the other store's link exactly as
//            the JSON gives it (with its commission words, where a link pays); then "keep this check", the link to check the
//            same page again later. When nothing matched, the button is the page's own link
//   out      every store link of the page carries data-out (the store's host) and data-rank (its place: 0 the page checked,
//            1 the first other store …); a click sends one beacon to POST /out with these and nothing else (node/dealout.mjs);
//            the link itself stays the store's own, no redirect, no parameter added
//   share    (since 3.129) &as=page asks for the page whatever the headers say (a chat's link preview sends no sec-fetch-*),
//            and the page carries an Open Graph head built from the fields of the answer only: the product, the store, the
//            price and how many stores were compared, the first lines of the verdict and the minute of the check
//            (node/dealshare.mjs holds the link to pass on and the names of the assistants)
//   ld       (since 3.130) an agent in a browser reads the page, not the JSON: the head names the button's step as schema.org data
//            (dealLd: the Offer of the button byte for byte, an AggregateOffer around it), the button carries a name, the head
//            links the JSON, and a sentence under the button tells whoever shops for someone to check out on the store's page
//            and to ask their person first. Everyone gets the same page (who opened it is counted in node/dealshape.mjs)
//   risk     (since 3.151) a page under a store caution (store_risk, node/storerisk.mjs) is never the button's step nor an Offer
//            of the head; a line under the verdict says why, and the button may still lead to another store checked
//   stay     (since 3.156) when the button leads to another store, the page checked keeps its own step right under it: "Or the
//            page you checked", its store, its price and how much more it costs than the button. On 4 Dec 2026 people checked
//            prices from the buy pages, the check found the item cheaper at stores they had never heard of, and the page offered
//            no way back to the store they had chosen: nobody went to any store. Never for a page under a store caution, never
//            when the page checked is out of stock or the button already leads there. The beacon of a click names the verdict's
//            word, so the sea counts which check leads to a store and to which one (node/dealout.mjs, by_verdict, page_checked)
// This module imports only what node/core.mjs already imports and nothing that leads to node/flow.mjs or node/commission.mjs:
// node/core.mjs passes the commission words, the cached offers of the buy page and the base address.
import { pageKit } from './seen.mjs';
import { needOfName } from './recordnext.mjs';
import { slugOf } from './needs.mjs';
import { checkPrice, productPage } from './decidecheck.mjs';
import { asPage, shareLink } from './dealshare.mjs';
import { STORE_RISK } from './storerisk.mjs';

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
  // (since 3.129) a link passed on from an assistant's answer asks for the page itself: a chat's preview of it shows a title
  if (asPage(params)) return true;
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

// the host a store link names (lower case, without www.), for the beacon of a click; '' when it names none
const linkHost = (u) => { try { const h = new URL(String(u)).hostname.toLowerCase().replace(/^www\./, ''); return /^[a-z0-9.-]{3,120}$/.test(h) ? h : ''; } catch { return ''; } };
// the marks a store link carries so that a click on it can be counted: the store's host and the link's place in the page's list
const outMark = (u, rank, top = false) => { const h = linkHost(u); return h ? ` data-out="${esc(h)}" data-rank="${Number(rank) || 0}"${top ? ' data-top="1"' : ''}` : ''; };
// the offers of one line: the store, its title, the price, the links and, where a link pays, the words beside it
const offerItem = (o, mark, rank) => `<li><b>${esc(o.store || 'another store')}</b> · ${esc(money(o.price, o.currency))}${Number.isFinite(o.below_page_pct) ? ` <small>(${o.below_page_pct > 0 ? `${o.below_page_pct} % below this page` : o.below_page_pct < 0 ? `${-o.below_page_pct} % above this page` : 'the page\'s price'})</small>` : ''}<br><small>${esc(o.title || '')}</small>${o.caution ? `<br><span class="warn">Caution: ${esc(o.caution)}</span>` : ''}<br>${o.url ? `<a href="${esc(o.url)}" rel="nofollow noopener"${outMark(o.url, rank)}>store page</a>` : ''}${o.checkout ? `${o.url ? ' · ' : ''}<a href="${esc(o.checkout)}" rel="nofollow noopener"${outMark(o.checkout, rank)}>checkout</a>` : ''}${o.commission === true ? ` <small class="cm">${esc(o.commission_disclosure || mark)}</small>` : ''}</li>`;

// The one store the button on top opens: the cheapest offer checked in the page's currency that carries no caution and has a
// store's product page. The page checked takes part with its own price when it is in stock; an offer elsewhere only with its
// store page (never a checkout link), exactly as the answer gives it. At the same price the page checked comes first.
// r is the answer as the JSON gives it (after the commission marks); { store, host, price, currency, url, rank, own, commission,
// commission_disclosure } or null
export function buyPick(r) {
  const all = buyOffers(r);
  if (!all.length) return null;
  return all.reduce((best, c) => (c.price < best.price ? c : best));
}

// (since 3.130) every offer the button may open, in the order of the answer: the page checked first, then the other stores.
// The button takes the cheapest of them (buyPick); the page's JSON-LD names how many there are and their lowest and highest price
export function buyOffers(r) {
  const x = r && typeof r === 'object' ? r : {}, p = x.product || null, list = Array.isArray(x.elsewhere) ? x.elsewhere : [];
  // (since 3.151) a page under a store caution (node/storerisk.mjs) is never one of them: no button, no Offer leads there
  const own = !x.store_risk && p && Number.isFinite(p.price) && p.price > 0 && p.in_stock !== false && p.url ? { store: x.page?.host || linkHost(p.url), price: p.price, currency: String(p.currency || '').toUpperCase(), url: p.url, rank: 0, own: true } : null;
  const cur = own?.currency || String(list.find((o) => o?.currency)?.currency || '').toUpperCase();
  if (!cur) return [];
  const others = list.map((o, i) => ({ o, rank: i + 1 }))
    .filter(({ o }) => o && !o.caution && o.in_stock !== false && typeof o.url === 'string' && linkHost(o.url) && Number.isFinite(Number(o.price)) && Number(o.price) > 0)
    .filter(({ o }) => String(o.currency || '').toUpperCase() === cur)
    .map(({ o, rank }) => ({ store: String(o.store || linkHost(o.url)), price: Number(o.price), currency: cur, url: o.url, rank, own: false, ...(o.commission === true ? { commission: true, commission_disclosure: o.commission_disclosure || null } : {}) }));
  return [...(own ? [own] : []), ...others];
}

export const BUY_WORDS = Object.freeze({
  under: 'Check out on the store\'s own page; nobody paid for this place.',
  own: 'This is the page you checked: no other store found has it for less.',
  keep: 'Keep this check: open it again later and it reads the store\'s own page again.',
  // (since 3.130) for whoever shops for someone else, a person or an agent in a browser: the same words for both
  agent: 'Shopping for someone? This button opens the cheapest checked offer on the store\'s own page. Check out there, and ask your person before you pay.',
  // (since 3.156) the step that stays with the page checked when the button leads to another store
  stay: 'Or the page you checked:',
});

// (since 3.156) the page checked as a second step under the button, when the button leads to another store: the page's own offer
// exactly as buyOffers gives it (in stock, no store caution, the page's currency) and how much more it costs; null otherwise
export function buyStay(r, pick = buyPick(r)) {
  if (!pick || pick.own) return null;
  const own = buyOffers(r).find((o) => o.own);
  if (!own?.url || own.currency !== pick.currency) return null;
  return { ...own, more: Math.round((own.price - pick.price) * 100) / 100 };
}
// the line of that step: a link marked as place 0 like every link to the page checked, or nothing
const stayHtml = (st) => (st?.url ? `<br><small>${esc(BUY_WORDS.stay)} <a href="${esc(st.url)}" rel="nofollow noopener"${outMark(st.url, 0)}>${esc(st.store || 'the store')} – ${esc(money(st.price, st.currency))}</a>${st.more > 0 ? ` (${esc(money(st.more, st.currency))} more than the button)` : ''}.</small>` : '');

// (since 3.130) the name the button carries for a reader that reads names rather than looks: the store, the price, what it is
export const buyLabel = (pick) => `Open at ${pick?.store || 'the store'}: ${money(pick?.price, pick?.currency)}, the cheapest checked offer`;

// the button on top and the check to keep, or nothing
export function buyHtml(pick, again, mark = '', stay = null) {
  if (!pick?.url) return '';
  const words = `${pick.own ? `${BUY_WORDS.own} ` : ''}${BUY_WORDS.under}`;
  return `<p class="buy-step"><a class="buy" href="${esc(pick.url)}" rel="nofollow noopener"${outMark(pick.url, pick.rank, true)} aria-label="${esc(buyLabel(pick))}">Open at ${esc(pick.store || 'the store')} – ${esc(money(pick.price, pick.currency))}</a>${pick.commission === true ? ` <small class="cm">${esc(pick.commission_disclosure || mark)}</small>` : ''}<br><small>${esc(words)}</small>${stayHtml(stay)}<br><small>${esc(BUY_WORDS.agent)}</small></p>
${again ? `<p><small>${esc(BUY_WORDS.keep)} <a href="${esc(again)}" rel="nofollow">${esc(again)}</a></small></p>\n` : ''}`;
}

// the line at the end of the page that tells the sea a store was opened from it: one beacon per click on a link marked data-out,
// with the door, the store's host, the link's place and whether it was the button on top. A browser a program drives stays silent.
// (since 3.156) the beacon also names the word of the page's verdict (lower case letters and hyphens only; the sea keeps only the
// words of its fixed list)
export const outScript = (word = '') => { const w = /^[a-z-]{3,40}$/.test(String(word)) ? String(word) : ''; return `<script>(()=>{const s=(e)=>{if(navigator.webdriver||!navigator.sendBeacon)return;const a=e.target&&e.target.closest&&e.target.closest('a[data-out]');if(!a)return;try{navigator.sendBeacon('/out',JSON.stringify({door:'deal',host:a.dataset.out,rank:Number(a.dataset.rank)||0,top:a.dataset.top==='1'${w ? `,word:'${w}'` : ''}}))}catch(x){}};addEventListener('click',s,{capture:true,passive:true});addEventListener('auxclick',s,{capture:true,passive:true})})()</script>`; };
export const OUT_LINE = outScript('');

// the section of similar items, or nothing
export function similarHtml(s) {
  if (!s?.offers?.length) return '';
  const li = s.offers.map((o, i) => `<li><b>${esc(o.store)}</b> · ${esc(money(o.price, o.currency))}<br><small>${esc(o.title)}</small><br><a href="${esc(o.url)}" rel="nofollow noopener"${outMark(o.url, (Number(s.after) || 0) + i + 1)}>store page</a>${o.check_price ? ` · <a href="${esc(o.check_price)}" rel="nofollow">check this price free</a>` : ''}</li>`).join('');
  return `<section id="similar"><h2>${esc(DEAL_PAGE.label)}</h2><p>${esc(DEAL_PAGE.says)}</p><ol>${li}</ol><p><small><a href="${esc(s.page)}">All of today's offers for ${esc(s.need)}</a></small></p></section>\n`;
}

// (since 3.129) the title a chat's link preview shows: the product, the store and its price, then how the price stands among
// the stores compared, all from the fields of the answer; nothing when the page names no price
export function shareTitle(x) {
  const p = x?.product, n = Number(x?.compared?.stores);
  if (!p || !Number.isFinite(p.price)) return null;
  const top = `${p.name || x.q || 'This product'}${x.page?.host ? ` at ${x.page.host}` : ''}: ${money(p.price, p.currency)}`;
  const word = x.verdict?.word, all = Number.isFinite(n) && n > 0 ? n + 1 : 0;
  const tail = !all ? 'no other store found' : word === 'lowest-found' && x.cheapest?.where === 'another store' ? `out of stock, ${all} stores checked` : word === 'lowest-found' ? `lowest of ${all} stores checked` : word === 'cheaper-elsewhere' ? `cheaper at another store, ${all} stores checked` : `${all} stores checked`;
  return `${top} – ${tail}`;
}
// the Open Graph head of the page: the title above, the verdict's first lines and the minute of the check (UTC), the link to pass on.
// A preview by a crawler gets no check (crawlers read the sea itself, never a store's page through it): its card names the
// store's host from the address asked and says what the link does, with no price and no minute of a check that did not happen
export function shareHead(x, base, at = new Date().toISOString(), asked = null) {
  const ask = x?.page?.url || x?.product?.url || asked || null, u = ask ? shareLink(base, ask) : `${trim(base)}/deal`;
  let host = ''; try { host = ask ? new URL(String(ask)).hostname.replace(/^www\./, '') : ''; } catch { host = ''; }
  const checked = !!x?.verdict?.word;
  const t = shareTitle(x) || (x?.found ? x?.product?.name || x?.q : null) || (host ? `Free price check of a product at ${host}` : 'Free price check');
  const lines = Array.isArray(x?.verdict?.lines) ? x.verdict.lines : [], said = lines.slice(0, 3).join(' ');
  const cut = said.length > 220 ? `${said.slice(0, 219).replace(/\s+\S*$/, '')}…` : said;
  const d = checked ? `${cut ? `${cut} ` : ''}Checked ${String(at).slice(0, 10)} ${String(at).slice(11, 16)} UTC; nobody paid for a place.` : 'Opens the store\'s own product page and checks its price live, with the same item at other stores and an open record; nobody pays for a place.';
  return `<meta property="og:type" content="website"><meta property="og:site_name" content="Mare Liberum"><meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(d)}"><meta property="og:url" content="${esc(u)}"><meta name="twitter:card" content="summary">`;
}

// (since 3.130) the button for a second reader: an agent in a browser (ChatGPT Atlas, Comet, a cloud browser) looks like Chrome and
// reads the page, not the JSON. The head names the same step the button takes, as schema.org data: a Product with the Offer of the
// button (its price, currency, store and link byte for byte), and an AggregateOffer around it when more offers in that currency
// were checked. Nothing the answer does not hold: no offer under a caution, no checkout link, no other currency, an availability
// only where the answer states the item in stock; valid for one day from the check. Nothing when the page shows no button
export const DEAL_LD = Object.freeze({ validDays: 1, inStock: 'https://schema.org/InStock' });
export function dealLd(x, at = new Date().toISOString()) {
  const offers = x?.found ? buyOffers(x) : [], pick = offers.length ? buyPick(x) : null;
  if (!pick?.url) return null;
  const src = pick.own ? x.product : (Array.isArray(x.elsewhere) ? x.elsewhere[pick.rank - 1] : null);
  const until = new Date(Date.parse(String(at).slice(0, 10)) + DEAL_LD.validDays * 86400e3).toISOString().slice(0, 10);
  const offer = { '@type': 'Offer', price: pick.price, priceCurrency: pick.currency, url: pick.url, seller: { '@type': 'Organization', name: pick.store || linkHost(pick.url) }, ...(src?.in_stock === true ? { availability: DEAL_LD.inStock } : {}), priceValidUntil: until };
  const prices = offers.map((o) => o.price);
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: String(x.product?.name || x.q || 'This product'),
    offers: offers.length > 1 ? { '@type': 'AggregateOffer', lowPrice: Math.min(...prices), highPrice: Math.max(...prices), priceCurrency: pick.currency, offerCount: offers.length, offers: [offer] } : offer };
  return ld;
}
// the script of the head that carries it; '<' is written as \u003c so that no text of a store can close the script
export const ldScript = (ld) => (ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : '');

// the answer of the free check as a page; r is the answer exactly as the JSON gives it (after the commission marks)
export function dealPageHtml(r, base, similar = null, { mark = '', asked = null } = {}) {
  const b = trim(base), x = r && typeof r === 'object' ? r : {}, p = x.product || null, lines = Array.isArray(x.verdict?.lines) ? x.verdict.lines : [];
  const ask = x.page?.url || p?.url || null, again = ask ? `${b}/deal?url=${encodeURIComponent(ask)}` : null;
  const asJson = again ? `${again}&format=json` : `${b}/deal?${x.q ? `q=${encodeURIComponent(x.q)}&` : ''}format=json`;
  const store = x.page?.host || null, name = p?.name || x.q || 'This product';
  const T = p && Number.isFinite(p.price) ? `${name}${store ? ` at ${store}` : ''}: ${money(p.price, p.currency)}` : x.found ? name : 'The price check found no price';
  const robots = '<meta name="robots" content="noindex,nofollow">';
  // the place of each offer in the page's list, for the beacon of a click: 0 is the page checked, 1 the first other store
  const ranks = new Map((Array.isArray(x.elsewhere) ? x.elsewhere : []).map((o, i) => [o, i + 1])), offerLi = (o, m) => offerItem(o, m, ranks.get(o));
  const pick = x.found ? buyPick(x) : null, buy = x.found ? buyHtml(pick, again, mark, buyStay(x, pick)) : '';
  const list = Array.isArray(x.elsewhere) && x.elsewhere.length ? `<h2>${x.verdict?.word === 'no-comparison' ? 'Under a like name at another store' : 'The same item at other stores'}</h2><ol id="elsewhere">${x.elsewhere.map((o) => offerLi(o, mark)).join('')}</ol>\n` : '';
  // (since 3.151) the store caution says under the verdict why no button leads to the page checked
  const risky = x.store_risk ? `<p class="warn">${esc(STORE_RISK.noButton)}</p>\n` : '';
  const caution = x.cheapest_with_caution ? `<p class="warn">Caution: the cheapest offer is ${esc(x.cheapest_with_caution.caution)}. Check the store before paying.</p>\n` : '';
  const record = x.record?.url ? `<p>The open record of this check, kept unchanged at its own address: <a href="${esc(x.record.url)}">${esc(x.record.url)}</a></p>\n` : '';
  const form = `<form method="get" action="${esc(b)}/deal"><p><label>Product page: <input name="url" type="url" size="40" placeholder="https://shop.example.com/products/…"></label> <button>Check the price</button></p></form>\n`;
  // (since 3.130) the same answer as JSON named in the head too, and the button's step as schema.org data (dealLd)
  const alt = `<link rel="alternate" type="application/json" href="${esc(asJson)}">`;
  return `${head(`${T} | free price check · Mare Liberum`, lines.join(' ').slice(0, 300), `${b}/deal`, `${robots}${shareHead(x, b, undefined, asked)}${alt}${ldScript(dealLd(x))}`)}
<body><main><h1>${esc(T)}</h1>
<p class="lead">${esc(lines.join(' ') || 'Nothing to compare was found.')}</p>
${risky}${buy}${caution}${list}${similarHtml(similar ? { ...similar, after: ranks.size } : similar)}${record}${again ? `<p><a href="${esc(again)}" rel="nofollow">Check again</a> · prices move, a new check reads the page again.</p>\n` : ''}${x.found ? '' : form}<p><small>The same answer as JSON: <a href="${esc(asJson)}" rel="nofollow">${esc(asJson)}</a>. ${esc(x.notice || '')}</small></p>
<nav><p><small><a href="/">Mare Liberum</a> · <a href="/seen">price records</a> · <a href="/buy">buy by need</a></small></p></nav></main>${buy || list || similar?.offers?.length ? outScript(x.verdict?.word) : ''}</body></html>`;
}
