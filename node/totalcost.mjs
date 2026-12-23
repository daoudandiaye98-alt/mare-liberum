// Mare Liberum · what a thing costs until it is at the door (order OMEGA-25, since 3.250). The deal check compared the price on the page alone:
// a store at 19.90 with 12.00 for the parcel came out under one at 24.90 with none. This module reads what the page itself says in its
// schema.org data about the offer whose price is compared: `delivered` is price and shipping, where both are said, and `total` stands only
// where the page also says that the tax is in it:
//   shipping   OfferShippingDetails of that offer, or the shipping services of the store (Organization): the rate for the buyer's country, free
//              from a sum on, the days it takes, and "does not ship there"
//   tax        valueAddedTaxIncluded: in the price, or added at the till
//   returns    MerchantReturnPolicy: the days and who pays
// What a page does not say stays unknown and stands under `unknown`; it is never set to zero, and what is left is "at least".
// The country is the one the caller names (country=DE), never guessed from where the call comes from. Money is counted in hundredths.
// A leaf: it imports nothing, and it gives the answer only when asked for (total=1), so the deal check without it stays as it was.
export const TOTAL = Object.freeze({ others: 2, says: 'delivered: price and shipping as the page states them for the country named; total: the same where the page also says that tax is included. What a page does not state is listed under unknown and never counted as zero; the lowest one is sure only when nothing unknown could change it' });
const num = (v) => { if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : null; const t = String(v ?? '').trim(); return /^\d+(?:\.\d+)?$/.test(t) ? Number(t) : null; };
const c = (v) => Math.round(v * 100), back = (v) => Math.round(v) / 100, arr = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const type = (x, ...n) => arr(x?.['@type']).some((t) => n.includes(String(t).replace(/^(?:https?:\/\/)?schema\.org\//, '').replace(/^schema:/, '')));
const last = (v) => String(v && typeof v === 'object' ? v['@id'] || v.name || '' : v ?? '').split(/[/#]/).pop();
const CUR = /^[A-Z]{3}$/, LAND = /^[A-Z]{2}$/;
const countryOf = (v) => { const t = String(v && typeof v === 'object' ? v.identifier || v.name || '' : v ?? '').trim().toUpperCase(); return LAND.test(t) ? (t === 'UK' ? 'GB' : t) : null; };
export const buyerIn = (v) => countryOf(v);

// every node of the page's JSON-LD, at most 4,000 of them; a reference ({"@id": …}) is followed to the node it names
export function nodesOf(html) {
  const all = [], by = new Map(); let left = 4000;
  const walk = (x, d) => { if (!x || typeof x !== 'object' || d > 12 || left-- <= 0) return; if (Array.isArray(x)) { for (const y of x) walk(y, d + 1); return; } all.push(x); const id = x['@id']; if (typeof id === 'string' && Object.keys(x).length > 1 && !by.has(id)) by.set(id, x); for (const v of Object.values(x)) if (v && typeof v === 'object') walk(v, d + 1); };
  for (const m of String(html || '').slice(0, 3_000_000).matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) { let j = null; try { j = JSON.parse(m[1].trim()); } catch { try { j = JSON.parse(m[1].replace(/[\u0000-\u001f]+/g, ' ').replace(/,\s*([}\]])/g, '$1')); } catch {} } if (j) walk(j, 0); }
  return { all, at: (x) => (x && typeof x === 'object' && !Array.isArray(x) && typeof x['@id'] === 'string' && Object.keys(x).length === 1 ? by.get(x['@id']) || x : x) };
}
const days = (q) => { const lo = num(q?.minValue ?? q?.value), hi = num(q?.maxValue ?? q?.value), u = String(q?.unitCode || q?.unitText || 'DAY').toUpperCase(), f = /^(?:HUR|HOUR|H)/.test(u) ? 1 / 24 : /^(?:WEE|WK)/.test(u) ? 7 : 1; return lo == null && hi == null ? null : [Math.ceil((lo ?? hi) * f), Math.ceil((hi ?? lo) * f)]; };
const sumDays = (...xs) => { const y = xs.filter(Boolean); return y.length ? { min: y.reduce((s, x) => s + x[0], 0), max: y.reduce((s, x) => s + x[1], 0) } : null; };

// where a rate counts: 'here' (the buyer's country is named), 'any' (no country is named), 'part' (only a region or postcodes of it), or null
function reaches(dest, at, country) {
  const regions = arr(dest).map(at).filter(Boolean); if (!regions.length) return 'any'; let best = null;
  for (const r of regions) { const lands = arr(typeof r === 'string' ? r : r.addressCountry ?? (type(r, 'Country') ? r : null)).map(countryOf).filter(Boolean); if (!lands.length) { best ||= 'any'; continue; } if (!country || !lands.includes(country)) continue; if (r.addressRegion || r.postalCode || r.postalCodeRange || r.postalCodePrefix) { if (best !== 'here') best = 'part'; } else best = 'here'; }
  return best;
}
function rateOf(x, at) { const m = at(x); if (m == null) return null; if (typeof m === 'number' || typeof m === 'string') return { low: num(m), high: num(m), currency: null }; const lo = num(m.value ?? m.minValue ?? m.price), hi = num(m.value ?? m.maxValue ?? m.price); return { low: lo ?? (hi != null ? 0 : null), high: hi, currency: String(m.currency || m.priceCurrency || '').toUpperCase() || null, open: lo == null || hi == null }; }

// the ways to ship for a country out of one offer (or the store): [{ rate, days, reach, from, never }]
function waysOf(offer, stores, at, country) {
  const out = [], put = (dest, rate, when, never, order) => { const reach = reaches(dest, at, country); if (reach) out.push({ reach, rate: rateOf(rate, at), days: when, never: never === true || /^true$/i.test(String(never ?? '')), order }); };
  const window = (t) => { const d = at(t); return d ? sumDays(days(at(d.handlingTime)), days(at(d.transitTime))) : null; };
  const service = (s0) => { const s = at(s0); if (!s) return; for (const k0 of arr(s.shippingConditions)) { const k = at(k0), o = at(k?.orderValue); if (k) put(k.shippingDestination, k.shippingRate, sumDays(days(at(at(s.handlingTime)?.duration ?? s.handlingTime)), days(at(at(k.transitTime)?.duration ?? k.transitTime))), k.doesNotShip, o ? { min: num(o.minValue), max: num(o.maxValue), currency: String(o.currency || '').toUpperCase() || null } : null); } };
  for (const d0 of arr(offer?.shippingDetails)) { const d = at(d0); if (!d) continue; if (d.shippingRate != null || d.doesNotShip != null) put(d.shippingDestination, d.shippingRate, window(d.deliveryTime), d.doesNotShip, null); for (const s of arr(d.hasShippingService)) service(s); }
  if (!out.length) for (const o of stores) for (const s of arr(o.hasShippingService)) service(s);
  return out;
}

// what a page says about the cost of the offer at this price: { country, item, shipping, tax, total, at_least, unknown, returns }
export function costOf(html, { price = null, currency = null, country = null, from = false } = {}) {
  const land = countryOf(country), cur = CUR.test(String(currency || '').toUpperCase()) ? String(currency).toUpperCase() : null, item = num(price); if (item == null || !cur) return null;
  const { all, at } = nodesOf(html), specs = (o) => arr(o.priceSpecification).map(at).filter(Boolean), curOf = (o) => String(o.priceCurrency || specs(o)[0]?.priceCurrency || '').toUpperCase();
  const offers = all.filter((x) => type(x, 'Offer', 'AggregateOffer')), mine = offers.filter((o) => (curOf(o) || cur) === cur && [o.price, o.lowPrice, ...specs(o).map((s) => s.price)].some((v) => num(v) != null && c(num(v)) === c(item)));
  const offer = mine.find((o) => o.shippingDetails) || mine[0] || null, stores = all.filter((x) => type(x, 'Organization', 'OnlineStore', 'OnlineBusiness', 'Store', 'LocalBusiness'));
  const unknown = [], say = strip({ price: item, currency: cur, from: from || undefined, sku: typeof offer?.sku === 'string' ? offer.sku.slice(0, 60) : undefined });
  // shipping: the ways that reach the country and whose order sum fits; a way without a country counts, and says so
  let shipping = null; const moved = offers.length > 0 && !mine.length; // the page states its price, and it is another one than the catalog's
  if (moved) { unknown.push('price', 'shipping'); shipping = { known: false, why: 'its page states another price than the one compared' }; } else {
    const ways = waysOf(offer, stores, at, land).filter((w) => !w.order || ((w.order.currency || cur) === cur && (w.order.min == null || item >= w.order.min) && (w.order.max == null || item <= w.order.max)));
    const here = ways.filter((w) => w.reach === 'here'), use = here.length ? here : ways.filter((w) => w.reach !== 'here'), never = use.length && use.every((w) => w.never) && use.some((w) => w.reach === 'here');
    const good = use.filter((w) => !w.never && w.reach !== 'part' && w.rate && w.rate.low != null && w.rate.high != null && !w.rate.open), same = good.filter((w) => (w.rate.currency || cur) === cur || w.rate.high === 0);
    if (never) shipping = { known: true, ships: false, to: land, says: `the page says it does not ship to ${land}` };
    else if (same.length) { const s = same.sort((a, b) => a.rate.low - b.rate.low || a.rate.high - b.rate.high)[0], most = Math.max(...same.map((w) => w.rate.high)); shipping = strip({ known: true, ships: true, cost: s.rate.low, up_to: most > s.rate.low ? most : undefined, currency: cur, to: s.reach === 'here' ? land : undefined, for_every_country: s.reach === 'any' ? 'the page names no country for this rate' : undefined, days: s.days || undefined }); }
    else { unknown.push('shipping'); shipping = { known: false, why: !land && ways.length === 0 && arr(offer?.shippingDetails).length ? 'name the country (country=DE): the page has rates by country' : good.length ? `its rate is in ${good[0].rate.currency}, not in ${cur}` : use.some((w) => w.reach === 'part') ? `its rates differ inside ${land}` : arr(offer?.shippingDetails).length ? `the page states no rate for ${land || 'the country'}` : 'the page states no shipping in its product data' }; }
  }
  // tax: only what the page says; null is not "included"
  const vat = [offer?.valueAddedTaxIncluded, ...(offer ? specs(offer) : []).map((s) => s.valueAddedTaxIncluded)].find((v) => v != null), tax = vat == null ? 'not stated' : vat === true || /^true$/i.test(String(vat)) ? 'included' : 'added at the till'; if (tax !== 'included') unknown.push('tax');
  const pol = arr(offer?.hasMerchantReturnPolicy).concat(stores.flatMap((s) => arr(s.hasMerchantReturnPolicy))).map(at).find((p) => p && typeof p === 'object' && (!p.applicableCountry || !land || arr(p.applicableCountry).map(countryOf).includes(land)));
  const cat = last(pol?.returnPolicyCategory), returns = pol ? strip({ accepted: /NotPermitted/i.test(cat) ? false : /Window|Unlimited/i.test(cat) ? true : undefined, days: num(pol.merchantReturnDays) ?? undefined, fees: /FreeReturn/i.test(last(pol.returnFees)) ? 'free' : /Customer|ReturnFees|ReturnShipping/i.test(last(pol.returnFees)) ? 'paid by the buyer' : undefined }) : null; if (!returns || !Object.keys(returns).length) unknown.push('returns');
  const known = shipping.ships === true, delivered = known ? back(c(item) + c(shipping.cost)) : null;
  return strip({ country: land || undefined, item: say, shipping, tax, delivered, up_to: known && shipping.up_to != null ? back(c(item) + c(shipping.up_to)) : undefined, total: known && tax === 'included' ? delivered : null, at_least: delivered ?? item, currency: cur, unknown, returns: returns && Object.keys(returns).length ? returns : undefined });
}
function strip(o) { for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return o; }

// which of several is the lowest until it is at the door: only sums in one currency are ranked, one that does not ship there is out. It is
// sure when nothing left unknown could change it: a lower price without its shipping, another currency, or a tax somebody does not state
export function cheapestTotal(list) {
  const xs = (list || []).filter((x) => x?.cost), out = xs.filter((x) => x.cost.shipping?.ships === false), open = xs.filter((x) => x.cost.delivered == null && !out.includes(x)), done = xs.filter((x) => x.cost.delivered != null); if (!done.length) return { store: null, sure: false, because: 'no page states its shipping for this country' };
  const by = (x, y) => x.cost.delivered - y.cost.delivered, cur = done.slice().sort((a, b) => done.filter((x) => x.cost.currency === b.cost.currency).length - done.filter((x) => x.cost.currency === a.cost.currency).length)[0].cost.currency, best = done.filter((x) => x.cost.currency === cur).sort(by)[0];
  const names = (l) => [...new Set(l.map((x) => x.store))].join(', '), under = open.filter((x) => x.cost.currency === cur && x.cost.at_least < best.cost.delivered), other = [...done, ...open].filter((x) => x.cost.currency !== cur), wide = done.filter((x) => x !== best && x.cost.currency === cur && best.cost.up_to != null && x.cost.delivered < best.cost.up_to), taxed = [...done, ...under].filter((x) => x.cost.currency === cur && x.cost.tax !== 'included');
  const why = [under.length && `${names(under)}: a lower price, and its shipping is not stated`, other.length && `${names(other)}: in another currency`, wide.length && 'its dearer shipping costs more than another sum', taxed.length && `${names(taxed)}: ${taxed.every((x) => x.cost.tax === 'not stated') ? 'does not state whether tax is included' : 'tax may come on top'}`].filter(Boolean);
  return strip({ store: best.store, url: best.url, delivered: best.cost.delivered, currency: cur, sure: !why.length, because: why.length ? why.join('; ') : undefined });
}

// the part of a deal check's answer: the page and at most TOTAL.others other stores, each read through the sea's reader (read(url) → its HTML)
export async function totalsOf(ans, { html = '', product = null, country = null, read } = {}) {
  const land = countryOf(country), rows = [], from = !(Number(product?.price) > 0) && Number(product?.low) > 0;
  if (product) { const cost = costOf(html, { price: from ? product.low : product.price, currency: product.currency, country: land, from }); if (cost) rows.push({ store: ans?.page?.host || 'this page', url: ans?.page?.url, where: 'this page', cost }); }
  for (const o of (ans?.elsewhere || []).filter((x) => x?.url && !x.caution && Number(x.price) > 0).slice(0, TOTAL.others)) {
    let page = null; try { page = await read(o.url); } catch {} const cost = costOf(page || '', { price: o.price, currency: o.currency, country: land }); if (!cost) continue;
    if (!page) cost.shipping = { known: false, why: 'its page could not be read' }; rows.push({ store: o.store, url: o.url, where: 'another store', cost });
  }
  return { country: land || null, rows, cheapest: cheapestTotal(rows), rule: TOTAL.says };
}
