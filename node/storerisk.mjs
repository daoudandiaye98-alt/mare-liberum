// Mare Liberum · the store caution (since 3.151, "Die Fake-Shop-Warnung"). On 3 Dec 2026 an agent checked a product page through
// the sea: "WH-CH720N Wireless Noise Canceling Headphone", a Sony model, for 15.93 GBP on adidasfan.shop, a store whose page named
// the brand Adidas. The check found nothing to compare, said "no-comparison", kept the price in an open record and offered the
// page itself as the step to buy. Nothing in the answer said what any careful person sees at once: a Sony item, sold under the
// name of another brand, at a price far below what it costs. This module says it, as a caution with its reasons, never as a
// verdict on a store.
//   makers   a short fixed list of makers whose goods fake shops sell most, each with the words its own address uses and the
//            names and model numbers that tell its items apart. A product's maker is the one its name points to; a name that
//            points to two makers (an Apple Watch band for a Garmin) has none, so nothing below is said about it
//   signals  other_brand: the item is one maker's, the store's address is named after another maker; brand_mismatch: the page
//            names another known maker as the item's brand; named_after_brand: the address carries the maker's own name but is
//            not the maker's own address (nikeoutlet.shop, not nike.com); far_below: the page's price stands STORE_RISK.below per
//            cent or more under the median of the matching offers found in its currency
//   answer   null when no signal holds; else { level: 'caution', signals: [{ code, says }], line, rule }. The line goes into the
//            verdict of the deal check (node/deal.mjs), the page of the check shows no button to such a store
//            (node/dealpage.mjs), the open record keeps it (node/seen.mjs) and the gift shelves leave such records out
//            (node/lens.mjs giftRows)
//   honest   it checks no store's identity, reads nothing else and keeps nothing; the words say what was seen on the page and
//            in the comparison, and that the sea vouches for no store
// This module imports nothing.

const maker = (name, words, re, anywhere = false) => Object.freeze({ name, words: Object.freeze(words), re, anywhere });

export const STORE_RISK = Object.freeze({
  // a page's own price this many per cent or more under the median of the matching offers found counts as far below
  below: 60,
  // anywhere: the maker's word is long and rare enough to count anywhere in an address; else only at the start of its label
  // or of one of its hyphened parts (pineapple-candles.com carries no Apple)
  makers: Object.freeze([
    maker('Sony', ['sony'], /\bsony\b|\b(?:WH|WF)-(?:1000XM\d|CH\d{3}N?|C\d{3}N?|XB\d{3}N?|L\d{3}N?)\b|\bPlayStation\b|\bPS5\b|\bDualSense\b/i),
    maker('Apple', ['apple'], /\bapple\b|\bAirPods\b|\biPhone\b|\biPad\b|\bMacBook\b/i),
    maker('Samsung', ['samsung'], /\bsamsung\b|\bGalaxy (?:S|Z|A|Tab|Buds|Watch)\s?\d/i, true),
    maker('Bose', ['bose'], /\bbose\b|\bQuietComfort\b|\bSoundLink\b/i),
    maker('Dyson', ['dyson'], /\bdyson\b|\bAirwrap\b|\bCorrale\b/i, true),
    maker('Nintendo', ['nintendo'], /\bnintendo\b|\bSwitch (?:OLED|Lite|2)\b/i, true),
    maker('JBL', ['jbl'], /\bJBL\b/),
    maker('GoPro', ['gopro'], /\bgopro\b/i, true),
    maker('Garmin', ['garmin'], /\bgarmin\b|\bForerunner \d/i, true),
    maker('Nike', ['nike'], /\bnike\b|\bAir Jordan\b|\bAir Max\b|\bAir Force 1\b/i),
    maker('Adidas', ['adidas'], /\badidas\b|\bYeezy\b|\bUltraboost\b/i, true),
    maker('New Balance', ['newbalance'], /\bnew balance\b/i, true),
    maker('UGG', ['ugg'], /\bUGG\b/),
    maker('The North Face', ['thenorthface', 'northface'], /\bnorth face\b/i, true),
    maker('Canada Goose', ['canadagoose'], /\bcanada goose\b/i, true),
    maker('Moncler', ['moncler'], /\bmoncler\b/i, true),
    maker('Lululemon', ['lululemon'], /\blululemon\b/i, true),
    maker('Ray-Ban', ['rayban'], /\bray-?ban\b/i, true),
    maker('Rolex', ['rolex'], /\brolex\b/i, true),
    maker('Louis Vuitton', ['louisvuitton'], /\blouis vuitton\b/i, true),
    maker('Gucci', ['gucci'], /\bgucci\b/i, true),
    maker('Birkenstock', ['birkenstock'], /\bbirkenstock\b/i, true),
  ]),
  // the second-level labels of country domains (shop.co.uk: the store's own label is "shop")
  under: Object.freeze(['co', 'com', 'org', 'net', 'ac', 'gov', 'ne', 'or']),
  line: 'Caution, this store may not be what it seems',
  after: 'Look at the store before paying (its imprint, reviews, returns and payment page), or buy at the brand\'s own store or a retailer you know.',
  noButton: 'No button here leads to this store: the check found reasons for caution (above).',
  rule: 'store_risk: a caution, never a verdict on a store. It is set when the page names one known maker\'s item under the brand of another, when the store\'s address is named after another maker or carries the maker\'s name without being its own address, or when the page\'s price stands 60 % or more below the median of the matching offers found. Mare Liberum checks no store\'s identity and vouches for none.',
});

const lower = (s) => String(s ?? '').toLowerCase();
const money = (v, c) => `${(Math.round(Number(v) * 100) / 100).toFixed(2)} ${c || ''}`.trim();

// the maker a text points to, or null when it points to none or to more than one
export function makerOf(text) {
  const t = String(text ?? '');
  if (!t.trim()) return null;
  const hit = STORE_RISK.makers.filter((m) => m.re.test(t));
  return hit.length === 1 ? hit[0] : null;
}

// the store's own label of a host: www.adidasfan.shop → adidasfan, nike-outlet.co.uk → nike-outlet; null without one
export function labelOf(host) {
  const parts = lower(host).replace(/^www\./, '').split('.').filter(Boolean);
  if (parts.length < 2) return null;
  const n = parts.length;
  const cc = n >= 3 && parts[n - 1].length === 2 && STORE_RISK.under.includes(parts[n - 2]);
  return parts[cc ? n - 3 : n - 2] || null;
}

// the maker whose name the address carries, with whether it is that maker's own address (the label is its word exactly)
export function brandOfAddress(host) {
  const label = labelOf(host);
  if (!label) return null;
  const joined = label.replace(/-/g, ''), pieces = label.split('-').filter(Boolean);
  for (const m of STORE_RISK.makers) {
    for (const w of m.words) {
      if (joined === w) return { maker: m, own: true };
      if (joined.startsWith(w) || pieces.some((p) => p.startsWith(w)) || (m.anywhere && joined.includes(w))) return { maker: m, own: false };
    }
  }
  return null;
}

// the caution for one checked page: { product: { name, brand, price, currency }, host, median } (median: the median of the
// matching offers found in the page's currency, or null) → null, or { level, signals, line, rule }
export function storeRisk({ product = null, host = null, median = null } = {}) {
  const p = product && typeof product === 'object' ? product : null;
  if (!p) return null;
  const item = makerOf(p.name), named = makerOf(p.brand), address = host ? brandOfAddress(host) : null;
  const signals = [], say = (code, says) => signals.push({ code, says });
  if (item && address && address.maker !== item) say('other_brand', `it is a ${item.name} item, sold under an address named after ${address.maker.name} (${lower(host).replace(/^www\./, '')})`);
  else if (item && address && address.maker === item && !address.own) say('named_after_brand', `the address ${lower(host).replace(/^www\./, '')} carries the name ${item.name} but is not ${item.name}'s own address`);
  if (item && named && named !== item) say('brand_mismatch', `the page names the brand ${named.name} for a ${item.name} item`);
  const price = Number(p.price), mid = Number(median);
  if (Number.isFinite(price) && price > 0 && Number.isFinite(mid) && mid > 0 && price <= mid * (1 - STORE_RISK.below / 100)) {
    say('far_below', `its price of ${money(price, p.currency)} stands ${Math.round((1 - price / mid) * 100)} % below the median of the matching offers found (${money(mid, p.currency)})`);
  }
  if (!signals.length) return null;
  return { level: 'caution', signals, line: `${STORE_RISK.line}: ${signals.map((s) => s.says).join('; ')}. ${STORE_RISK.after}`, rule: STORE_RISK.rule };
}

// the same caution read back from an open price record (node/seen.mjs recordOf), also from records made before 3.151; a record whose
// other offers may be other makers' goods (maker_unnamed, since 3.232) has no median to hold against the store
export function storeRiskOfRecord(rec) {
  if (!rec || typeof rec !== 'object' || !rec.product) return null;
  const m = rec.median && !rec.maker_unnamed && String(rec.median.currency || '').toUpperCase() === String(rec.product.currency || '').toUpperCase() ? rec.median.price : null;
  return storeRisk({ product: rec.product, host: rec.store || null, median: m });
}
