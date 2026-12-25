// Mare Liberum · the step before paying (order OMEGA-25, since 3.259; made strict in 3.262, order OMEGA III, L0.2). A shopping agent compares, its person says yes to 19.99 EUR, and minutes or hours
// later the agent pays what the page says by then. Two questions, kept apart, because a page is no checkout:
//   1  GET /deal?url=<product page>&was=19.99 EUR      does the page still say what the person agreed to?   word: go (on to the checkout), ask, stop; page_price: same, lower, higher, free, …
//   2  …&checkout=24.94 EUR&limit=25 EUR               is the last sum at the checkout inside what the person allowed?   checkout.state: within_limit, over_limit, needs_checkout, …
// "go" is said only when everything it rests on was read: a fixed price above nothing, a currency named by its three letters on both sides, the same one, the same article, and "in stock" in the page's
// own words. What is not known is "ask". Until 3.261 a page without a currency, a bare "$", a price below nothing and a page silent about its stock were "go" (found by an outside audit of 24 December).
// Nothing here is a permission: checkout.authorized is always false. The yes comes from the person or the mandate the agent holds; this only does the sum, in whole cents. A leaf: it imports nothing.
const SIGN = Object.freeze({ '€': 'EUR', '£': 'GBP', '¥': null, $: null }), CUR = '[A-Za-z]{3}|[€£$¥]';
// how many places behind the point a currency has: none, three, or two for the rest; what is not on the list of ISO 4217 is no currency
const NONE = new Set('BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF'.split(' ')), THREE = new Set('BHD IQD JOD KWD LYD OMR TND'.split(' '));
const TWO = new Set('AED AFN ALL AMD ANG AOA ARS AUD AWG AZN BAM BBD BDT BGN BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CNY COP CRC CUP CVE CZK DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GTQ GYD HKD HNL HTG HUF IDR ILS INR IRR JMD KES KGS KHR KPW KYD KZT LAK LBP LKR LRD LSL MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD PAB PEN PGK PHP PKR PLN QAR RON RSD RUB SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN SVC SYP SZL THB TJS TMT TOP TRY TTD TWD TZS UAH USD UYU UZS VES WST XCD YER ZAR ZMW ZWG'.split(' '));
export const placesOf = (c) => (NONE.has(c) ? 0 : THREE.has(c) ? 3 : TWO.has(c) ? 2 : null);
// a sum as it is written, taken apart as digits and never as a number of the machine: { int, frac, marks, c } or null. One mark with three digits behind it parts thousands (1,299) unless what stands before it is a nought or longer than three digits
// (0.125, 1250.125); any other last mark is the decimal one (19.99, 1.299,00). (since 3.264) Until then a sum was rounded to two places on the way: 1,250.125 KWD was held as 1250.13, and 1,234.567 EUR went through as 1234.57 instead of being asked about
function partsOf(was) {
  const m = new RegExp(`^\\s*(${CUR})?\\s*(\\d[\\d.,'’ \\u00a0]*)\\s*(${CUR})?\\s*$`).exec(String(was ?? '').slice(0, 40)); if (!m || (m[1] && m[3])) return null;
  const t = m[2].replace(/['’ \u00a0]/g, '').replace(/[.,]$/, ''), last = Math.max(t.lastIndexOf('.'), t.lastIndexOf(',')), after = last < 0 ? 0 : t.length - last - 1, marks = (t.match(/[.,]/g) || []).length, both = t.includes('.') && t.includes(','), three = marks === 1 && after === 3 && /^[1-9]\d{0,2}[.,]/.test(t);
  const point = last >= 0 && (both || (marks === 1 && !three)), int = (point ? t.slice(0, last) : t).replace(/[.,]/g, '').replace(/^0+(?=\d)/, ''), frac = point ? t.slice(last + 1) : ''; if (!/^\d{1,12}$/.test(int) || !/^\d*$/.test(frac)) return null;
  // thousands stand in threes behind the first mark, all with the same one, or in twos before the last three as in India (1,29,900.00): "1.29.9" is written in no way that is certain
  const head = point ? t.slice(0, last) : t, even = !/[.,]/.test(head) || /^\d{1,3}([.,])\d{3}(?:\1\d{3})*$|^\d{1,2}(?:,\d{2})+,\d{3}$/.test(head); const c = m[1] || m[3] || '';
  return { int, frac, marks, one: three, even, currency: c.length === 3 ? c.toUpperCase() : SIGN[c] ?? null };
}
// "19.99 EUR", "EUR 1.299,00", "€19", "1,299" → { price, currency } (currency null when the words name none that is certain) or null
export function agreedOf(was) { const x = partsOf(was), price = x ? Number(`${x.int}.${x.frac || 0}`) : NaN; return Number.isFinite(price) && price > 0 && price <= 1e9 ? { price, currency: x.currency } : null; }
// a number and a currency as whole smallest units, or null: 19.99 EUR is 1999, 500 JPY is 500, 1.250 KWD is 1250. More places than the currency has are no sum of it
const whole = (n, c) => { const e = placesOf(c), x = Number(n); if (e === null || typeof n === 'boolean' || n === null || n === '' || !Number.isFinite(x)) return null; const v = x * 10 ** e, r = Math.round(v); return Math.abs(v - r) < 1e-6 * Math.max(1, Math.abs(v)) && Number.isSafeInteger(r) ? r : null; };
// a sum as it has to be written to be counted with: { minor, currency, price } or { why }. A sign that several countries use, and a mark that can be read two ways, are not guessed
export function sumOf(text) {
  const s = String(text ?? '').trim(), a = agreedOf(s); if (!s) return { why: 'no sum is given' }; if (/^-|-\s*\d/.test(s)) return { why: `"${s.slice(0, 30)}" is below nothing` }; if (!a) return { why: `"${s.slice(0, 30)}" holds no sum` };
  if (!a.currency) return { why: `"${s.slice(0, 30)}" names no certain currency (a sign like $ belongs to several)`, price: a.price }; const e = placesOf(a.currency); if (e === null) return { why: `${a.currency} is no currency of ISO 4217` };
  const x = partsOf(s); if (x.one) return { why: `"${s.slice(0, 30)}" can be read two ways (thousands or places behind the point); write it without a mark for thousands, such as ${e === 3 ? '1250.0' : '1299'} ${a.currency}`, price: a.price };
  if (!x.even) return { why: `"${s.slice(0, 30)}" sets its marks in no usual way; write it with one point and no mark for thousands`, price: a.price };
  // the digits themselves make the whole number of smallest units: places the currency does not have are refused, and nothing is rounded
  const minor = Number(`${x.int}${x.frac.slice(0, e).padEnd(e, '0')}`); return x.frac.length > e ? { why: `"${s.slice(0, 30)}" has more places than ${a.currency} knows` } : Number.isSafeInteger(minor) ? { minor, currency: a.currency, price: a.price } : { why: `"${s.slice(0, 30)}" is too large to count with` };
}
const money = (p, c) => `${Number(p).toFixed(placesOf(c) ?? 2)}${c ? ` ${c}` : ''}`, digits = (x) => String(x ?? '').replace(/\D/g, '').replace(/^0+/, '');
const lastPart = (u) => { try { const x = new URL(u); return `${x.hostname.replace(/^www\./, '')}/${x.pathname.split('/').filter(Boolean).pop() || ''}`.toLowerCase(); } catch { return null; } };
// opts: asked (the address the agent gave), gtin, checkout, limit, until (when the checkout's offer ends)
export function payStep(ans, was, at = new Date().toISOString(), opts = {}) {
  const agreed = sumOf(was), p = ans?.product || null, page = ans?.page || null, lines = []; let word = 'go', price = 'not_stated'; const to = (w, line) => { if (w === 'stop' || (w === 'ask' && word === 'go')) word = w; lines.push(line); };
  if (!page) return { word: 'ask', page_price: 'not_read', checkout: atCheckout(opts, agreed, at), lines: ['Give the product page: was= is compared with what one page states now (url=…).'], read_at: at };
  if (agreed.why) to('ask', `was= cannot be compared: ${agreed.why}. Write the sum your person agreed to with the three letters of its currency, such as was=19.99 EUR.`);
  const cur = String(p?.currency || '').toUpperCase() || null, now = { price: Number.isFinite(p?.price) ? p.price : null, currency: cur, in_stock: p?.in_stock ?? null }, minor = now.price === null ? null : whole(now.price, cur);
  if (!page.read) { price = 'not_read'; to('ask', `The page could not be read now (${page.blocked ? 'its robots.txt does not let the reader in' : page.error || 'no answer'}): open it yourself before you pay.`); }
  else if (!p) { price = 'not_stated'; to('stop', 'The address leads to no product any more: the page read now states none.'); }
  else {
    if (now.in_stock === false) to('stop', 'The page says it is not in stock.');
    const a = opts.asked ? lastPart(opts.asked) : null, b = page.url ? lastPart(page.url) : null; if (a && b && a !== b) to('ask', `The address now leads to another page (${String(page.url).slice(0, 160)}): look whether it is the same article.`);
    if (opts.gtin) { const g = digits(opts.gtin), h = digits(p.gtin); if (!h) to('ask', 'The page names no article number (GTIN) to hold against yours: look whether it is the same variant.'); else if (g !== h) to('stop', `Another article: the page is for GTIN ${String(p.gtin).slice(0, 20)}.`); }
    if (now.price === null) to('ask', 'The page states no price now: read the sum at the checkout to your person.');
    else if (now.price < 0) { price = 'not_valid'; to('ask', `The page states ${now.price}, which is no price: read the sum at the checkout to your person.`); }
    else if (now.price === 0) { price = 'free'; to('ask', 'The page states a price of 0: free, a sample or a mistake. Say so to your person; a free article is another thing than the one agreed to.'); }
    else if (!cur || placesOf(cur) === null) { price = 'no_currency'; to('ask', `The page states ${now.price} and ${cur ? `"${cur}", which is no currency` : 'names no currency'}: ask in which money it will be charged.`); }
    else if (minor === null) { price = 'not_valid'; to('ask', `${now.price} has more places than ${cur} knows: read the sum at the checkout to your person.`); }
    else if (p.price_is) { price = 'from'; to('ask', `The page states only a price from ${money(now.price, cur)}: the variant decides, so read the sum at the checkout to your person.`); }
    else if (agreed.why) price = 'not_compared';
    else if (agreed.currency !== cur) { price = 'other_currency'; to('ask', `The page now states ${money(now.price, cur)}, and your person agreed to ${money(agreed.price, agreed.currency)}: another currency is another price.`); }
    else if (minor > agreed.minor) { price = 'higher'; to('ask', `The price rose: ${money(now.price, cur)} now, ${money((minor - agreed.minor) / 10 ** placesOf(cur), cur)} more than agreed.`); }
    else { price = minor < agreed.minor ? 'lower' : 'same'; to('go', price === 'lower' ? `The price fell: ${money(now.price, cur)} now, ${money((agreed.minor - minor) / 10 ** placesOf(cur), cur)} less than agreed.` : `The page still states ${money(now.price, cur)}.`); }
    if (now.in_stock === null) to('ask', 'The page does not say whether it is in stock: ask for it before you pay.');
  }
  const checkout = atCheckout(opts, agreed, at); if (checkout.state !== 'needs_checkout' && checkout.state !== 'within_limit') to('ask', checkout.says);
  return { word, page_price: price, checkout, item: p?.name || null, agreed: agreed.price ? { price: agreed.price, currency: agreed.currency || null } : null, now, lines, read_at: at, note: 'go: the page still says what was agreed, so go on to the checkout; it is no permission to pay. ask: tell your person first. stop: do not pay. The checkout states the sum that counts, with shipping, tax and discount: ask once more with checkout=<that sum> and limit=<the most your person allowed>.' };
}
// the last sum against what the person allowed. limit= is that; without it the sum agreed to is the limit
function atCheckout(o, agreed, at) {
  const base = { authorized: false }, last = o.checkout === undefined ? null : sumOf(o.checkout), cap = o.limit === undefined ? agreed : sumOf(o.limit); if (!last) return { ...base, state: 'needs_checkout', says: 'The sum at the checkout has not been looked at yet: shipping, tax and discount are on no product page.' };
  if (last.why) return { ...base, state: 'not_readable', says: `checkout= cannot be counted with: ${last.why}.` }; if (cap.why) return { ...base, state: 'no_limit', sum: `${money(last.price, last.currency)}`, says: `There is no limit to hold it against: ${cap.why}. Give limit=<the most your person allowed>.` };
  if (o.until !== undefined) { const t = Date.parse(o.until); if (!Number.isFinite(t) || t <= Date.parse(at)) return { ...base, state: 'expired', sum: money(last.price, last.currency), says: 'The offer of the checkout has run out or its end cannot be read: open the checkout anew.' }; }
  const d = { ...base, sum: money(last.price, last.currency), limit: money(cap.price, cap.currency) }; if (last.currency !== cap.currency) return { ...d, state: 'other_currency', says: `The checkout charges ${d.sum}, and the limit is ${d.limit}: another currency is another price.` };
  return last.minor <= cap.minor ? { ...d, state: 'within_limit', says: `The checkout's ${d.sum} are within the ${d.limit} your person allowed. Paying needs their yes or a mandate that covers it.` } : { ...d, state: 'over_limit', over_by: money((last.minor - cap.minor) / 10 ** placesOf(cap.currency), cap.currency), says: `The checkout's ${d.sum} are ${money((last.minor - cap.minor) / 10 ** placesOf(cap.currency), cap.currency)} more than the ${d.limit} your person allowed: ask first.` };
}
// the address to ask right before paying, for an answer that states a price
export function beforePaying(ans, base) { const p = ans?.product, u = ans?.page?.read && Number.isFinite(p?.price) && p.price > 0 && !p.price_is && placesOf(String(p.currency || '').toUpperCase()) !== null ? ans.page.url : null; return u ? `${String(base || '').replace(/\/+$/, '')}/deal?url=${encodeURIComponent(u)}&was=${encodeURIComponent(`${p.price} ${p.currency}`)}` : null; }
