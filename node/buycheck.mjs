// Mare Liberum · the ready price check on every buy page (since 3.98, "Der Preis-Check je Angebot"). ChatGPT search and ChatGPT
// users read /buy/<need>, and the asks for a need (today "duvet") end there without a single price check: the page named the
// free check only as a call with a placeholder. Now every offer whose link is a store's own product page carries its own free
// check, filled in, and the page opens with the check of its cheapest fitting offer.
//   offer    each offer with a product page (https, …/products/<handle>, never Amazon) gets check_price: GET /deal?url=<that page>,
//            built by checkPrice (node/decidecheck.mjs); an offer without such a page gets none, nothing is guessed
//   first    the cheapest offer that is in stock, has a product page and whose title names the item asked for (matchOf strong),
//            in the currency most such offers have; no such offer, no first line (a cheap item of another kind is never named).
//            (since 3.219) a buy page hands in the offer its dated sentence names (node/buyline.mjs), so the page names one
//            lowest price and not two; an offer to rent is no offer to buy
//   onward   the page links the weekend balance with that page filled in (only while adding is open, node/bfcmadd.mjs), the price
//            history of the need (only for a known need) and the price of asking one store (/seen/quote)
//   honest   the order of the offers, their links and the commission marks stay as they are; the check is free and never a
//            paid door; the same page for everyone
// This module imports only leaves (node/decidecheck.mjs, node/bfcmadd.mjs), so node/needs.mjs may use it without a circle.
import { checkPrice, productPage, matchOf } from './decidecheck.mjs';
import { saysTrade, tradeStore } from './storesays.mjs';
import { BFCM_ADD, bfcmAddOpen } from './bfcmadd.mjs';

export const BUY_CHECK = Object.freeze({
  rule: 'Every offer with a store\'s own product page carries its free price check (GET /deal?url=<that page>). The first check is the cheapest offer in stock whose title names the item asked for, in the currency most such offers have; offers stay ordered as they were. It is the offer the dated first sentence names (never under a caution); offers to rent and wholesale stores are left out.',
  quote: '/seen/quote',
});

const trim = (b) => String(b || '').replace(/\/+$/, '');
// (since 3.233) the checks a buy page links to say where they come from, so that a program following them past the free checks is
// not counted as somebody who wants a price (node/readpay.mjs, asked_at.own_link); the check itself is the same
const checkHere = (base, u) => { const c = checkPrice(base, u); return c ? `${c}&from=buy` : null; };
export const fromBuy = (params) => params?.get?.('from') === 'buy';

// the offers as the JSON of a buy page gives them: each with its free check where it has a product page
export const offersChecked = (products, base) => (Array.isArray(products) ? products : []).map((p) => {
  const c = checkHere(base, p?.url);
  return c ? { ...p, check_price: c } : p;
});

// (since 3.219) an offer to rent, read from the store's name or the title, unless the need asks for one
const RENT = /\brentals?\b|\bfor rent\b/i;
// (since 3.227) nor a store that names itself a wholesale or B2B store (the rule of the deal check, node/deal.mjs): it sells to
// shops, so its price is no price for a person, unless the need asks for wholesale
const hostAt = (url) => { try { return new URL(url).hostname; } catch { return ''; } };
export const toBuy = (need, p) => (RENT.test(String(need || '')) || !RENT.test(`${p?.store || ''} ${p?.title || ''}`)) && (saysTrade(need) || !tradeStore({ store: p?.store, host: hostAt(p?.url) }));

// the offer the first line names: in stock, a product page, the item asked for, the cheapest in the most common currency
export function cheapestFitting(need, products) {
  const fit = (Array.isArray(products) ? products : []).filter((p) => p && p.inStock !== false && Number.isFinite(p.price) && p.currency && productPage(p.url) && matchOf(need, p.title).strength === 'strong' && toBuy(need, p));
  if (!fit.length) return null;
  const count = new Map(); for (const p of fit) count.set(p.currency, (count.get(p.currency) || 0) + 1);
  const cur = [...count.entries()].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  return fit.filter((p) => p.currency === cur).reduce((a, b) => (b.price < a.price ? b : a));
}

// what a buy page offers next: the first check, the weekend balance with that page, the history and the one-store price.
// pick: the offer the page's dated sentence names (null: it names none); left out, the cheapest fitting offer is taken
export function buyNext(base, { need, slug, products, day, known = false, pick } = {}) {
  const b = trim(base), first = pick === undefined ? cheapestFitting(need, products) : (pick && (Array.isArray(products) ? products : []).find((p) => p?.url === pick.url)) || null, page = first ? productPage(first.url) : null;
  return {
    check_price: first ? { call: `GET ${checkHere(b, first.url)}`, url: checkHere(b, first.url), offer: { title: first.title, store: first.store, price: first.price, currency: first.currency, page } } : null,
    ...(page && bfcmAddOpen(day) ? { bfcm_add: `${b}${BFCM_ADD.path}?${BFCM_ADD.param}=${encodeURIComponent(page)}` } : {}),
    ...(known && slug ? { history: `${b}/history/${slug}` } : {}),
    seen_quote: `${b}${BUY_CHECK.quote}`,
    rule: BUY_CHECK.rule,
  };
}

// the first line of the page, right after the free deal check: the ready check of the cheapest fitting offer and the ways onward
export function buyNextHtml(n, esc) {
  if (!n) return '';
  const o = n.check_price?.offer, money = (x) => `${Number(x.price).toFixed(Number.isInteger(x.price) ? 0 : 2)} ${x.currency}`;
  const first = o ? `The cheapest offer here that names the item and stands under no caution: ${esc(o.title)} at ${esc(o.store)}, ${esc(money(o))}. <a href="${esc(n.check_price.url)}" rel="nofollow">Check this price free</a> (the same item at other stores, an open record).` : 'Every offer below with a store page carries its own free price check.';
  const on = [n.bfcm_add ? `<a href="${esc(n.bfcm_add)}" rel="nofollow">add it to the Cyber Monday balance</a>` : '', n.history ? `<a href="${esc(n.history)}">price history</a>` : '', `<a href="${esc(n.seen_quote)}">what asking only one store costs</a>`].filter(Boolean);
  return `<p id="buy-check">${first} Also: ${on.join(' · ')}.</p>\n`;
}

// the free check beside one offer in the list, or nothing
export const offerCheckHtml = (p, base, esc) => { const c = checkHere(base, p?.url); return c ? ` · <a class="check" href="${esc(c)}" rel="nofollow">check this price free</a>` : ''; };
