// Mare Liberum · the store card (since 3.100, "Die Ladenkarte"): every store page of the index says what was measured at
// that store and leads to a price check. Meta's AI crawler reads the store entries of the index by the ten thousand a day
// (29 Nov 2026: more than 20,000 pages, nearly all /e/<shop>:ucp:store and /entry), and such a page held a name, one line
// of what the store sells and its UCP capabilities, but no price, no record and no way to check a price.
//   records  the open price records of this store among the newest records of /seen (node/lens.mjs keeps SEEN.recent of
//            them): how many, the newest, in how many of those that compared other stores the store's own page was the
//            cheapest of them (first-store premium 0, node/seen.mjs firstStoreOf), and links to the newest three; a store
//            without one says so, and no price is ever named that no record holds
//   check    the free price check of a product page of this store: the product page of the newest record, filled in, or a
//            placeholder of the store's own product address when there is no record
//   buy      the same kind of item at other stores (/buy/<need>), only when the line "Sells …" names a need the sea watches
//            (node/recordnext.mjs needOfName: every word of the need in the line, the longest wins, never a gift need)
//   checkout one sentence, only from the entry's own fields: when its capabilities hold checkout over UCP, the version and
//            the ways to pay it names, and that the person approves before paying; and for agents in a browser, that they
//            open the store's own product page and check out there
// Everything here is pure: node/core.mjs passes the entry, the base address, the newest record lines and the newest record
// of the store. Nothing here pays, nothing points at /mcp/app or at a paid door, nothing ranks by commission, Amazon gets no
// card, and every reader gets the same card.
import { checkPrice } from './decidecheck.mjs';
import { needOfName } from './recordnext.mjs';
import { slugOf } from './needs.mjs';

export const STORE_CARD = Object.freeze({ recent: 3, handle: '/products/<handle>', id: 'store-card' });

const trim = (b) => String(b || '').replace(/\/+$/, '');
const hostOf = (h) => String(h || '').trim().toLowerCase().replace(/^www\./, '');
const AMAZON = /(^|\.)amazon\.|(^|\.)amzn\./;
// the ways to pay a UCP profile names, in the words a person knows; an unknown handler keeps its own name
const PAY_WORDS = { 'com.google.pay': 'Google Pay', 'dev.shopify.card': 'Shopify card', 'dev.shopify.shop_pay': 'Shop Pay', 'com.apple.pay': 'Apple Pay', 'com.paypal': 'PayPal' };
const day = (iso) => String(iso || '').slice(0, 10);
const money = (x, c) => (Number.isFinite(x) ? `${Number(x).toFixed(Number.isInteger(x) ? 0 : 2)} ${c || ''}`.trim() : '');

// the store's host of an entry of the kind merchant, or null for any other entry (and for Amazon)
export function storeHostOf(e) {
  const m = e?.metadata || {}; if (m.kind !== 'merchant') return null;
  const h = hostOf(m.publisher); return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h) && !AMAZON.test(h) ? h : null;
}
// what the store sells, as the entry's own first line says it ("Sells waterproof hiking boots."), or null
export const sellsOf = (e) => { const x = /^Sells\s+([^.·]{2,120})\./.exec(String(e?.description || '').trim()); return x ? x[1].trim() : null; };

// the card of one store entry: `lines` are the newest record lines of /seen (newest first), `newest` the newest record of
// this store as it was kept (for its product page), or null; null for an entry that is not a store
export function storeCard(e, base, lines, newest) {
  const host = storeHostOf(e); if (!host) return null;
  const b = trim(base), mine = (Array.isArray(lines) ? lines : []).filter((x) => x?.id && hostOf(x.store) === host);
  const compared = mine.filter((x) => Number.isFinite(x.fs)), cheapest = compared.filter((x) => x.fs === 0).length;
  const recent = mine.slice(0, STORE_CARD.recent).map((x) => ({ id: x.id, url: `${b}/seen/${x.id}`, at: x.at, name: x.name || null, price: x.price, currency: x.currency, word: x.word || null }));
  const line = mine.length
    ? `Open price records from this store: ${mine.length}, newest ${day(mine[0].at)}.${compared.length ? ` In ${cheapest} of the ${compared.length} that compared other stores, it was the cheapest of them (same item, same currency).` : ' None of them found the same item at another store.'}`
    : 'No price record from this store yet.';
  const page = newest?.id === mine[0]?.id ? newest?.product?.url : null, filled = checkPrice(b, page);
  const check = { call: `GET ${b}/deal?url=https://${host}${STORE_CARD.handle}`, ...(filled ? { example: filled } : {}), what: 'Check a product of this store before your person buys: the store\'s own page, the same item at other stores, an open price record.', cost: 'free, no key, no account' };
  const sells = sellsOf(e), need = sells ? needOfName(sells) : null;
  const buy = need ? { page: `${b}/buy/${slugOf(need)}`, need, what: `The same kind of item at other stores, ordered by price; nobody pays for a place.`, matched_by: 'the line of what the store sells' } : null;
  const caps = Array.isArray(e.capabilities) ? e.capabilities : [], pay = e.metadata?.pay || {};
  const ucp = caps.includes('checkout') && pay.protocol === 'ucp';
  const ways = (Array.isArray(pay.handlers) ? pay.handlers : []).map((h) => PAY_WORDS[h] || String(h)).filter(Boolean).slice(0, 6);
  const checkout = ucp ? { protocol: 'ucp', version: e.version || null, pays_with: ways, line: `Agents can check out at this store over UCP${e.version ? ` ${e.version}` : ''}${ways.length ? ` (${ways.join(', ')})` : ''}; ask your person before every order.` } : null;
  return {
    store: host, line, records: mine.length, compared: compared.length, cheapest_in: cheapest, newest: mine[0]?.at || null, recent,
    check_price: check, ...(buy ? { buy } : {}), ...(checkout ? { checkout } : {}),
    browser: 'Shopping in a browser? Open the store\'s own product page and check out there, on the store\'s own checkout.',
    rule: `Records are the newest open price records of ${b}/seen that name this store; nothing here is an endorsement of the store, and nobody pays for this card.`,
  };
}

// the card as a paragraph of the entry page, under its table
export function storeCardHtml(c, esc) {
  if (!c) return '';
  const recs = c.recent.length ? ` ${c.recent.map((r) => `<a href="/seen/${esc(r.id)}">${esc(r.name || r.id)}${r.price != null ? ` · ${esc(money(r.price, r.currency))}` : ''} · ${esc(day(r.at))}</a>`).join(' · ')}` : '';
  const check = c.check_price.example ? `<a href="${esc(c.check_price.example)}" rel="nofollow">check this product's price free</a>` : `<code>${esc(c.check_price.call)}</code>`;
  return `<section id="${STORE_CARD.id}"><h2>Prices at this store</h2><p>${esc(c.line)}${recs}</p>
<p>Check a product of this store before you buy: ${check} (the store's own page, the same item at other stores, an open record; free, no account).${c.buy ? ` <a href="/buy/${esc(slugOf(c.buy.need))}">${esc(c.buy.need)} at other stores</a>: ordered by price, nobody pays for a place.` : ''}</p>
<p>${c.checkout ? `${esc(c.checkout.line)} ` : ''}${esc(c.browser)}</p></section>`;
}
