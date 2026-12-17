// Mare Liberum · the step to the store where the people are (since 3.133, Bauliste 51 "Der Kaufschritt dort, wo die Leute sind").
// On 3 Dec 2026 the biggest stream of people in the sea started on the buy pages (/buy/<need>): 220 went on from there to some
// other page, 53 to the price check, and none to a store that anyone could count, because the store and checkout links of a buy
// page went straight to the store with nothing to tell the sea. The price check page had its button and its beacon since 3.128;
// the buy page had neither.
//   step     right under the first sentence of the page (since 3.234; before that under #buy-check), one button to the cheapest offer at
//            its store: among the offers whose title names the item, in stock, with a store's own product page (never Amazon,
//            never a checkout link) and in the currency most such offers have, the cheapest one without a caution. The choice is
//            the one of the price check page (buyPick in node/dealpage.mjs), not a copy; the same offer the sentence above names
//   check    under the button the price check of that offer as a link to pass on (&as=page), and the words of the price check
//            page: check out on the store's own page, nobody paid for this place, ask your person before you pay
//   out      every store and checkout link of the buy page carries data-out (the store's host), data-rank (its place in the list,
//            1 the first offer) and, for a checkout link, data-kind; a click sends one beacon to POST /out with the door "buy"
//            (node/dealout.mjs counts it like a click on the price check page, apart by door and by kind)
//   honest   the order of the offers, their links and the commission marks stay as they are (node/needs.mjs links the button
//            the way it links the offer in the list); the JSON of a buy page is unchanged; the same page for everyone
// This module is a leaf for node/core.mjs only: node/needs.mjs is imported by node/dealpage.mjs, so node/core.mjs hands the step
// and the beacon to the page as data.
import { buyPick, buyLabel, BUY_WORDS } from './dealpage.mjs';
import { cheapestFitting, toBuy } from './buycheck.mjs';
import { productPage, matchOf } from './decidecheck.mjs';
import { shareLink } from './dealshare.mjs';

export const BUY_STEP = Object.freeze({
  door: 'buy',
  check: 'Check this price first:',
  rule: 'A buy page names one button right under its first sentence: the cheapest offer whose title names the item asked for, in stock, on a store\'s own product page and in the currency most such offers have, never under a caution and never a checkout link (the rule of the price check page\'s button). Its store and checkout links are counted by a beacon to POST /out with the door buy.',
});

// the offers of a buy page as the price check page's answer names other stores: the store, the price, the product page, in stock
// or not, a caution where the catalog gave one; only offers that name the item and lie in the currency of the line above
export function buyStepOffers(need, products) {
  const first = cheapestFitting(need, products);
  if (!first) return [];
  const cur = String(first.currency || '').toUpperCase();
  return (Array.isArray(products) ? products : []).map((p, i) => ({ p, place: i + 1 }))
    .filter(({ p }) => p && productPage(p.url) && matchOf(need, p.title).strength === 'strong')
    .filter(({ p }) => String(p.currency || '').toUpperCase() === cur)
    .filter(({ p }) => toBuy(need, p))
    .map(({ p, place }) => ({ store: String(p.store || p.storeHost || ''), price: Number(p.price), currency: cur, url: p.url, in_stock: p.inStock === false ? false : true, ...(p.caution ? { caution: p.caution } : {}), title: p.title, place, p }));
}

// (since 3.219) how many offers a page lists when no title among them names the item, sold out or not; 0 as soon as one does
export const unnamedOf = (need, products) => { const all = Array.isArray(products) ? products : []; return all.some((p) => matchOf(need, p?.title).strength === 'strong') ? 0 : all.length; };

// The one step of a buy page, or null: { p (the offer as the page lists it), store, price, currency, rank (its place in the list),
// label (the button's name), under and agent (the words under it), check (its price check to pass on) }
// (since 3.219) named: the offer the page's dated sentence names (node/buyline.mjs; null: it names none), and the button opens
// that one; left out, the cheapest without a caution of the catalog
export function buyStepOf(need, products, base, named) {
  const offers = buyStepOffers(need, products).filter((o) => named === undefined || o.url === named?.url);
  if (!offers.length) return null;
  const pick = buyPick({ elsewhere: offers });
  if (!pick) return null;
  const o = offers[pick.rank - 1];
  return { p: o.p, store: pick.store, price: pick.price, currency: pick.currency, rank: o.place, label: buyLabel(pick), under: BUY_WORDS.under, agent: BUY_WORDS.agent, check: shareLink(base, productPage(o.url) || o.url), checkWords: BUY_STEP.check };
}

// the line at the end of a buy page: one beacon per click on a link marked data-out, with the door buy, the store's host, the
// link's place, whether it was the button and whether it was a checkout link. A browser a program drives stays silent
export const BUY_OUT_LINE = `<script>(()=>{const s=(e)=>{if(navigator.webdriver||!navigator.sendBeacon)return;const a=e.target&&e.target.closest&&e.target.closest('a[data-out]');if(!a)return;try{navigator.sendBeacon('/out',JSON.stringify({door:'buy',host:a.dataset.out,rank:Number(a.dataset.rank)||0,top:a.dataset.top==='1',kind:a.dataset.kind==='checkout'?'checkout':'product'}))}catch(x){}};addEventListener('click',s,{capture:true,passive:true});addEventListener('auxclick',s,{capture:true,passive:true})})()</script>`;
