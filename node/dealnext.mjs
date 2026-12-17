// Mare Liberum · the free deal check without a dead end (since 3.210). An agent that checks a price needs two things from the
// answer: a sentence it can pass on, and a step to take when nothing was there to compare with. Most checks of other agents
// end with no-comparison, because the item is sold by one store only.
//   line    for_your_person, at the end of the answer: one dated sentence with the price, the store and what the
//           comparison found, made only from the fields of the answer. A caution about an offer or a store is said in it, and
//           an offer under a caution is never named as the lowest price. It carries no link: the links, and the words that mark
//           one that pays a commission, stay where they are (cheapest, elsewhere, share)
//   steps   when nothing matched, next begins with up to two steps: the buy page of the kind of product the name says (similar
//           items, not the same product), and the check once more under a shorter name; without either of them, one checked
//           pick for the same words (/decide)
//   split   GET /deal tells of today how the checks came in, as numbers only: by the kind of caller, by the free or the paid
//           door, and how many followed the step of a shorter name (&after=no-comparison). No address, no name, no page
// This leaf imports nothing; the need of a name and its slug come from the caller.

export const DEAL_NEXT = Object.freeze({
  label: 'For your person', day: /^\d{4}-\d{2}-\d{2}$/, maxName: 120, maxStore: 80, maxRisk: 240, maxImport: 420,
  none: Object.freeze(['no-comparison', 'nothing-to-compare']),
  after: 'no-comparison', key: 'deal:split:', keepDays: 3,
  // the kinds of callers the sea tells apart (node/core.mjs classify); anything else counts as other
  kinds: Object.freeze(['assistant', 'tool', 'browser', 'unknown', 'anonymous', 'resident', 'registry', 'self']),
});

// A short plain text: control characters and runs of white space become one space, and long text is cut with an ellipsis.
function plain(s, max) {
  const t = String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}
const positive = (x) => typeof x === 'number' && Number.isFinite(x) && x > 0;
const money = (x, c) => `${x.toFixed(Number.isInteger(x) ? 0 : 2)} ${plain(c, 8)}`.trim();
const stores = (n) => `${n} other store${n === 1 ? '' : 's'}`;

// What the comparison found, in one sentence, by the word of the verdict.
function foundOf(r, price, cur) {
  // (since 3.225) the country the other offers are for, where the check chose it from the currency and the caller named none
  const to = r?.compared_for?.name ? ` for buyers in ${plain(r.compared_for.name, 60)}` : '';
  const n = Number(r?.compared?.stores) || 0, word = r?.verdict?.word, doubt = r?.cheapest_with_caution || null, best = doubt || r?.cheapest || {};
  // (since 3.227) the only other offer stood so far below the page that the check did not take it for the same item
  if (word === 'no-comparison' && doubt && positive(best.price)) return `The only other offer under a like name${to}, ${money(best.price, best.currency)} at ${plain(best.store, DEAL_NEXT.maxStore)}, is so far below this price that it may be another item or a fake shop, so this price could not be compared.`;
  // (since 3.229) the only other offer stood so far above the page that it may be another pack size: never told as the lowest price
  const above = word === 'no-comparison' && !doubt && Array.isArray(r?.elsewhere) ? r.elsewhere[0] : null;
  if (above && positive(above.price)) return `The only other offer under a like name${to}, ${money(above.price, above.currency)} at ${plain(above.store, DEAL_NEXT.maxStore)}, is so far above this price that it may be another item or another pack size, so this price could not be compared.`;
  // (since 3.229) the page's name is only a kind of product (Jump Rope): the offers of other makers were not taken for the item
  if (word === 'no-comparison' && r?.too_general) return `Its name is only a kind of product, and no other store with an offer that also names ${r.too_general.maker ? plain(r.too_general.maker, DEAL_NEXT.maxStore) : 'its maker'} was found${to}, so this price could not be compared.`;
  if (word === 'no-comparison') return `No other store with the same item was found${to}, so this price could not be compared.`;
  // (since 3.232) a page out of stock sells nothing, so the store that has the lowest price in stock is named; a price that is
  // only the lowest variant's is not told as the lowest for the same version; and offers that never name the page's maker are
  // told as what they may be
  const unsure = r?.maker_unnamed ? ` None of them names ${plain(r.maker_unnamed, DEAL_NEXT.maxStore)}, the maker the page states, so they may be other makers' items.` : '';
  if (word === 'lowest-found' && r?.cheapest?.where === 'another store' && positive(r.cheapest.price)) return `The lowest price in stock is ${money(r.cheapest.price, r.cheapest.currency)} at ${plain(r.cheapest.store, DEAL_NEXT.maxStore)} (${stores(n)} compared${to}).${unsure}`;
  if (word === 'lowest-found' && r?.product?.price_is) return `That is the price of its lowest variant, below ${n === 1 ? 'the only other offer' : `all ${n} other offers`} under a like name${to}; whether it is the same version was not compared.${unsure}`;
  if (word === 'lowest-found') return `That is the lowest price found; ${stores(n)} with ${r?.maker_unnamed ? 'an item under a like name' : 'the same item'} ${n === 1 ? 'was' : 'were'} compared${to}.${unsure}`;
  if (!positive(best.price) || best.where !== 'another store') return '';
  // an offer far below the others is not told as the lowest price: the cheapest one without a caution is, when it is cheaper
  // (since 3.225) that one is r.cheapest; the list is read only when the page itself is the cheapest, because the free list is
  // short and a chain of doubtful shops can fill it
  const sound = doubt && r.cheapest?.where === 'another store' ? r.cheapest : (Array.isArray(r.elsewhere) ? r.elsewhere : []).filter((o) => o && !o.caution && positive(o.price) && o.currency === best.currency).sort((a, b) => a.price - b.price)[0] || null;
  // (since 3.223) a chain of shops with one far too low price is told as more than one offer
  const many = (Array.isArray(r.elsewhere) ? r.elsewhere : []).filter((o) => o?.caution).length > 1, low = `${money(best.price, best.currency)} at ${plain(best.store, DEAL_NEXT.maxStore)}`;
  const pick = doubt ? sound : best, warn = doubt ? ` ${many ? `Some offers, the lowest ${low}, are` : `One offer, ${low}, is`} far below the other${n > 2 || price != null ? 's' : ''}; such prices often come from resellers or fake shops.` : '';
  if (!pick) return warn.trim();
  // (since 3.227) asked in one currency, found only in another: said before the price, and no country is named as served
  const far = r?.other_currency;
  if (far) return `No offer in ${plain(far.asked, 8)} was found; in ${plain(far.found, 8)}, ${n === 1 ? 'one store lists it' : `the lowest of ${n} stores is`} at ${money(pick.price, pick.currency)}: ${plain(pick.store, DEAL_NEXT.maxStore)}. Whether it delivers to ${r?.compared_for?.name ? plain(r.compared_for.name, 60) : 'you'} was not checked.${warn}`;
  const at = `${money(pick.price, pick.currency)} at ${plain(pick.store, DEAL_NEXT.maxStore)}`;
  if (price != null && pick.currency === cur && pick.price >= price) return `No other store without a caution was cheaper (${stores(n)} compared${to}).${warn}`;
  if (price == null && n === 1) return `One offer was found${to}, ${at}; there was no other price to compare it with, so look at the store before paying.`;
  // (since 3.229) words for a kind of product find different products; and of only two prices far apart no third tells the usual one
  if (r?.too_general) return `That is a kind of product, so the offers are different products: the lowest of ${n}${to} is ${at}.${warn}`;
  const two = positive(r?.only_two_prices?.below_pct) ? ` That is ${r.only_two_prices.below_pct} % below ${price != null ? 'this page' : 'the only other offer'}, and no third price tells which of the two is usual: look at the store's address, reviews and returns before paying.` : '';
  return `The lowest price found ${r?.maker_unnamed ? 'under a like name' : 'for the same item'} is ${at} (${stores(n)} compared${to}).${two}${unsure}${warn}`;
}

// The two fields to append at the end of the answer, or an empty object without a price, a name or a valid day.
export function dealLineFields(r, { day } = {}) {
  const d = String(day || ''), p = r?.product || null, name = plain(p?.name || r?.q, DEAL_NEXT.maxName);
  if (!DEAL_NEXT.day.test(d) || !name || !r?.found) return {};
  const price = positive(p?.price) ? p.price : null, store = plain(r?.page?.host, DEAL_NEXT.maxStore);
  const here = price != null ? `${name} costs ${p.price_is ? 'from ' : ''}${money(price, p.currency)}${store ? ` at ${store}` : ''}${p.in_stock === false ? ', out of stock there' : ''}.` : `${name}.`;
  const found = foundOf(r, price, p?.currency), risk = r.store_risk?.line ? ` ${plain(r.store_risk.line, DEAL_NEXT.maxRisk)}` : '';
  // (since 3.230) a store whose address points outside the buyer's customs area: the price told is not the whole cost
  const toll = found && r.import_costs?.line ? ` ${plain(r.import_costs.line, DEAL_NEXT.maxImport)}` : '';
  if (price == null && !found) return {};
  return { for_your_person: `${DEAL_NEXT.label}, as of ${d}, from the free price check of Mare Liberum: ${here}${found ? ` ${found}` : ''}${toll}${risk} Prices change; the store's own checkout states the final price.`, for_your_person_as_of: d };
}

// The name without what stands after a dash, a bar, a comma, a colon or a bracket (a color, a size, a slogan), or null when
// nothing is left out or fewer than two words remain.
export function shorterName(name) {
  const t = plain(name, 160), s = t.split(/\s[-–—|/•]+\s|[,;:](?=\s)|\s?[([|]/)[0].trim();
  return s && s !== t && s.split(' ').length >= 2 ? s : null;
}

// The steps to take when nothing matched, the first one first; `need` is the kind of product the name says (or null) and
// `slug` its address on the buy pages.
export function dealSteps(r, base, { need = null, slug = null } = {}) {
  if (!DEAL_NEXT.none.includes(r?.verdict?.word)) return [];
  const b = String(base || '').replace(/\/+$/, ''), name = plain(r?.product?.name || r?.q, 160); if (!name) return [];
  const cur = /^[A-Z]{3}$/.test(String(r?.product?.currency || '')) ? r.product.currency : null, short = shorterName(name), steps = [];
  if (need && slug) steps.push({ do: 'look at similar items', at: `${b}/buy/${slug}.json`, note: `today's offers for ${need}, cheapest first: similar items, not the same product` });
  if (short) steps.push({ do: 'compare under a shorter name', at: `${b}/deal?q=${encodeURIComponent(short)}${cur ? `&currency=${cur}` : ''}&after=${DEAL_NEXT.after}`, note: 'the same item may be listed under fewer words; it counts as one more of your free checks' });
  if (!steps.length) steps.push({ do: 'ask for one checked pick', at: `${b}/decide?need=${encodeURIComponent(name)}`, note: 'a similar item in stock at a store, with its checkout link' });
  return steps;
}

// The free answer with its steps first in next and its line at the end; an answer without a verdict stays as it came.
export function withDealNext(r, base, { day, need, slug } = {}) {
  if (!r || typeof r !== 'object' || Array.isArray(r) || !r.verdict) return r;
  const steps = dealSteps(r, base, { need, slug });
  return { ...r, ...(steps.length ? { next: [...steps, ...(Array.isArray(r.next) ? r.next : [])] } : {}), ...dealLineFields(r, { day }) };
}

// Whether a check follows the step of a shorter name (&after=no-comparison); any other value marks nothing.
export const afterMark = (params) => (String(params?.get?.('after') || '') === DEAL_NEXT.after ? { dealAfter: true } : {});

// One number more for a check of the day: its kind of caller, its door, and whether it followed a step.
export async function dealSplitCount(kv, { kind, paid = false, after = false } = {}, day) {
  const k = `${DEAL_NEXT.key}${day}`, had = await kv.get(k).catch(() => null), s = dealSplitOf(had);
  const who = DEAL_NEXT.kinds.includes(kind) ? kind : 'other';
  s.by_caller[who] = (s.by_caller[who] || 0) + 1; s.by_door[paid ? 'paid' : 'free'] += 1; if (after) s.after_no_comparison += 1;
  await kv.set(k, s, DEAL_NEXT.keepDays * 86400);
}

// The numbers as GET /deal shows them, read from what is kept; a broken or missing note is all zeros.
export function dealSplitOf(had) {
  const num = (x) => (Number.isInteger(x) && x > 0 ? x : 0), by = {};
  for (const k of [...DEAL_NEXT.kinds, 'other']) if (num(had?.by_caller?.[k])) by[k] = num(had.by_caller[k]);
  return { by_caller: by, by_door: { free: num(had?.by_door?.free), paid: num(had?.by_door?.paid) }, after_no_comparison: num(had?.after_no_comparison) };
}
export const dealSplitToday = async (kv, day) => dealSplitOf(await kv.get(`${DEAL_NEXT.key}${day}`).catch(() => null));
