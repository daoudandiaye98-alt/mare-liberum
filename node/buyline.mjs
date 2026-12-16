// Mare Liberum · the buy answer an assistant can link (since 3.155, Bauliste 65 "Die Kaufantwort, die Siri verlinken kann").
// On 4 Dec 2026 Apple read the buy pages (/buy/<need>) more than two hundred times before seven in the morning, and OpenAI's
// search read them too. Apple says what it reads may answer questions in Siri and Search with links to the sources. Yet the
// first sentence of a buy page said only how many offers it holds, and nothing on the page said when its prices were read.
// An assistant that quotes a price needs both in one sentence: what is cheapest, and when it was seen.
//   line     one sentence, made only of fields the catalog gave: "Checked <day> <hh:mm> UTC: the lowest price in stock for
//            <need> is <price> for <title> at <store>, among <n> offers in <currency> that name the item." With no such offer
//            in stock: "Checked <day> <hh:mm> UTC: no offer in stock names <need>." With no time of reading: no line at all
//   pick     among the offers handed in (node/buystep.mjs buyStepOffers: they name the item, lie on a store's own product page
//            and in the currency most such offers have), the cheapest one in stock, never one under a caution of the catalog
//            and never one the caller's risky() names (node/storerisk.mjs, handed in by node/core.mjs)
//   cheaper  (since 3.219) where an offer is left out only because its price stands far below the others, a second sentence
//            says it with price and store, so the lowest price named is never taken for the lowest there is; a store whose
//            name does not fit the brand it sells is left out and never named
//   words    (since 3.223) with such a lower price on the page neither the sentence nor the title calls the pick plainly the
//            lowest: it is the lowest without a caution, also for a reader who quotes only the title
//   alone    (since 3.227) the offers of a need are different items, so their median says nothing about one of them (with a third
//            of the coffee makers under 60 USD the page named one at 359 as the lowest). Far below the others is now a store that
//            stands alone there: its price BUY_LINE.alone per cent or more under the cheapest offer of the other stores, at least
//            two of them. Several stores with the very same price count as one, so a chain of copies does not vouch for itself.
//            An item of a maker fake shops copy is still measured by the median (node/core.mjs hands it in for such items only)
//   none     (since 3.219) when no title names the item at all, the line says among how many offers (listed, 0 when a
//            title names it and is only sold out)
//   title    "<Need>: lowest checked price <price> at <store> (<day>) | Mare Liberum" when there is a pick;
//            with a lower price left out "<Need>: <price> at <store>, the lowest without a caution (<day>) | Mare Liberum"
//   at       the time of reading as an ISO time (dateModified of the page's WebPage), never a time the offers end: the sea
//            measures when a price was seen, not how long it holds
//   honest   the order of the offers stays as it is; the words name no commission and no promise; the same line for everyone
// This module imports nothing: node/core.mjs hands it the offers and the caution, node/needs.mjs prints what it returns.

export const BUY_LINE = Object.freeze({
  // a product title longer than this is cut at a word and ends with an ellipsis
  titleMax: 90,
  // a store this many per cent or more under the cheapest offer of the other stores (two at least) is set apart
  alone: 60,
  rule: 'A buy page opens with one dated sentence: the cheapest offer in stock among those that name the item, on a store\'s own product page, in the currency most such offers have, never under a caution, and the time the catalog was read in UTC. The same sentence is the first key of its JSON (for_your_person). Only the time a price was seen is given, never a time it ends.',
});

const T = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const cap = (s) => T(s).replace(/(^|\s)\p{Ll}/gu, (m) => m.toUpperCase());

// "2026-12-04 06:05 UTC" (the way node/core.mjs keeps the time a buy page was read) or an ISO time → "2026-12-04T06:05:00Z", or null
export function atIso(at) {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(T(at));
  if (!m) return null;
  const iso = `${m[1]}T${m[2]}:${m[3]}:${m[4] || '00'}Z`;
  return Number.isFinite(Date.parse(iso)) ? iso : null;
}

export function money(price, currency) {
  const p = Number(price), c = String(currency || '').toUpperCase();
  try { return new Intl.NumberFormat('en', { style: 'currency', currency: c, maximumFractionDigits: Number.isInteger(p) ? 0 : 2 }).format(p); } catch { return `${p} ${c}`; }
}

function shortTitle(s) {
  const t = T(s);
  if (t.length <= BUY_LINE.titleMax) return t;
  const cut = t.slice(0, BUY_LINE.titleMax), at = cut.lastIndexOf(' ');
  return `${(at > 40 ? cut.slice(0, at) : cut).replace(/[\s,;:–-]+$/, '')}…`;
}

// the median price of the offers in stock: the measure the far-below caution compares a price with
export function medianOf(offers) {
  const v = offers.map((o) => Number(o.price)).filter((x) => Number.isFinite(x) && x > 0).sort((a, b) => a - b);
  if (!v.length) return null;
  const k = Math.floor(v.length / 2);
  return v.length % 2 ? v[k] : (v[k - 1] + v[k]) / 2;
}

const cheapestOf = (offers) => offers.reduce((best, o) => (Number(o.price) < Number(best.price) ? o : best));

// the price up to which an offer stands alone far below the others, or 0 when none does: measured from the cheapest offer of
// another store with another price than the lowest; with fewer than two such stores there are no others to speak of
export function aloneBelow(offers) {
  if (!offers.length) return 0;
  const low = cheapestOf(offers), others = offers.filter((o) => T(o.store) !== T(low.store) && Number(o.price) !== Number(low.price));
  if (new Set(others.map((o) => T(o.store))).size < 2) return 0;
  const limit = Number(cheapestOf(others).price) * (1 - BUY_LINE.alone / 100);
  return Number(low.price) <= limit ? limit : 0;
}

// The line of a buy page, or null when the time of reading is missing: { line, title (or null), at (ISO), pick (or null), n }.
// offers: [{ title, store, price, currency, in_stock, caution?, url }]; risky(offer, median) → true for a store under a caution
export function buyLineOf({ need, offers = [], at, risky = null, listed = 0 } = {}) {
  const when = atIso(at);
  if (!when || !T(need)) return null;
  const said = `${when.slice(0, 10)} ${when.slice(11, 16)} UTC`;
  const list = (Array.isArray(offers) ? offers : []).filter((o) => o && o.in_stock !== false && !o.caution
    && Number.isFinite(Number(o.price)) && Number(o.price) > 0 && T(o.store) && T(o.title) && T(o.currency));
  // the currency most offers in stock have (node/buystep.mjs hands in one currency already; a mixed list keeps its majority)
  const count = new Map(); for (const o of list) { const c = String(o.currency).toUpperCase(); count.set(c, (count.get(c) || 0) + 1); }
  const cur = [...count].reduce((best, c) => (c[1] > best[1] ? c : best), ['', 0])[0];
  const same = list.filter((o) => String(o.currency).toUpperCase() === cur);
  const mid = medianOf(same);
  const sound = same.filter((o) => !(typeof risky === 'function' && risky(o, mid))), limit = aloneBelow(sound), kept = sound.filter((o) => Number(o.price) > limit);
  if (!kept.length && listed > 0 && !(Array.isArray(offers) && offers.length)) return { line: `Checked ${said}: none of the ${listed} offers found names ${T(need)} in its title; read a title before you take its price.`, title: null, at: when, pick: null, n: 0 };
  if (!kept.length) return { line: `Checked ${said}: no offer in stock names ${T(need)}.`, title: null, at: when, pick: null, n: 0 };
  const pick = cheapestOf(kept);
  const price = money(pick.price, cur), store = T(pick.store);
  // far below the others and nothing else against it: risky() without a median holds only the cautions on the store itself
  const low = same.filter((o) => Number(o.price) < Number(pick.price) && !kept.includes(o) && !(typeof risky === 'function' && risky(o, null))).reduce((best, o) => (best && Number(best.price) <= Number(o.price) ? best : o), null);
  return {
    line: `Checked ${said}: the lowest price in stock ${low ? 'without a caution ' : ''}for ${T(need)} is ${price} for ${shortTitle(pick.title)} at ${store}, among ${kept.length} ${kept.length === 1 ? 'offer' : 'offers'} in ${cur} that name the item.${low ? ` A lower price, ${money(low.price, cur)} for ${shortTitle(low.title)} at ${T(low.store)}, stands far below the others; it may be a simpler item, so look at the offer and its store before paying.` : ''}`,
    title: `${cap(need)}: ${low ? `${price} at ${store}, the lowest without a caution` : `lowest checked price ${price} at ${store}`} (${when.slice(0, 10)}) | Mare Liberum`,
    at: when,
    pick: { title: T(pick.title), store, price: Number(pick.price), currency: cur, ...(pick.url ? { url: pick.url } : {}) },
    ...(low ? { cheaper: { title: T(low.title), store: T(low.store), price: Number(low.price), currency: cur, ...(low.url ? { url: low.url } : {}) } } : {}),
    n: kept.length,
  };
}

// the WebPage of a buy page for its JSON-LD: the time the catalog was read and the line, nothing about how long a price holds
export function buyLineLd(line, canon) {
  if (!line?.at) return null;
  return { '@context': 'https://schema.org', '@type': 'WebPage', url: canon, dateModified: line.at, description: line.line };
}
