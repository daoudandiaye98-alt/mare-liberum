// Mare Liberum · the call to the gift shelf (since 3.115, "Das Geschenk-Regal mit Preisbeleg"): what other modules need to name
// the shelves of gift ideas under a budget (node/gifts.mjs) without loading them: their days, their limits and currencies, the
// address that stays the same every year, the country a person names turned into a currency, the sentence an assistant can act
// on, and the count of who reads the shelves.
//   days      the shelves are filled from 1 Dec to Christmas Eve (24 Dec 2026); after that day they stand as the record of what was
//             measured, say that they are final and ask search engines not to index them
//   shelves   three limits (25, 50, 100) in three currencies (USD, EUR, GBP): nine shelves of their own; any other limit is
//             answered as a list of its own that search engines never index
//   fixed     /seen/gifts answers 301 to this year's shelves (and .json to their JSON), like /seen/bfcm and /seen/december
//   counted   the reads of a day by the name the caller gives itself (the census names), never an address, never the sea's own
//             calls and never the limit or the currency asked for: /seen.json gifts.reads
// This module is a leaf: it imports nothing, so node/pages.mjs may name the shelves without a circle through the deal check.

export const GIFTS_DAYS = Object.freeze({ from: '2026-12-01', until: '2026-12-24' });
export const GIFTS_FIXED = Object.freeze({ path: '/seen/gifts', to: '/seen/gifts-2026', keepSeconds: 9 * 86400, names: 24 });
export const GIFTS_LIMITS = Object.freeze([25, 50, 100]);
export const GIFTS_CURRENCIES = Object.freeze(['usd', 'eur', 'gbp']);
// the countries whose own currency is one of the shelves' (the euro countries by their ISO codes); any other country names none
const EURO = ['AT', 'BE', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PT', 'SI', 'SK'];
export const GIFTS_COUNTRY = Object.freeze({ US: 'usd', GB: 'gbp', UK: 'gbp', ...Object.fromEntries(EURO.map((c) => [c, 'eur'])) });

// whether `day` (UTC, YYYY-MM-DD) lies in the days the shelves are filled
export const giftsOn = (day) => /^\d{4}-\d{2}-\d{2}$/.test(String(day || '')) && day >= GIFTS_DAYS.from && day <= GIFTS_DAYS.until;
// the currency of a country a person names (ISO 3166 alpha-2), or null when the shelves hold none of its money
export const giftsCurrencyOf = (country) => GIFTS_COUNTRY[String(country || '').trim().toUpperCase()] || null;
// the path of one shelf, or null when the limit or the currency is none of the shelves'
export const giftsShelfPath = (under, currency) => {
  const n = Number(under), c = String(currency || '').toLowerCase();
  return GIFTS_LIMITS.includes(n) && GIFTS_CURRENCIES.includes(c) ? `${GIFTS_FIXED.to}/under-${n}-${c}` : null;
};

// the sentence an assistant can act on (the same words on /for/bots, in the skill and in llms.txt)
export const giftsAskedSentence = (base) => { const b = String(base || '').replace(/\/+$/, ''); return `Asked for gift ideas under a budget? GET ${b}${GIFTS_FIXED.path}.json?under=50&currency=EUR (or &country=DE; limits 25, 50 or 100 in USD, EUR or GBP): product pages whose price the sea measured on the store's own page in the last 72 hours and found in stock, ordered by price, nobody paid for a place; it proves prices, not taste. Before your person buys: GET ${b}/deal?url=<product page>. Free, no account.`; };

// who reads the shelves, per UTC day, by the label the caller is counted under (node/poppy.mjs poppyLabel); the sea's own calls
// give no label and are not counted; at most GIFTS_FIXED.names labels a day, any further one under "other"; a store that fails
// never stops the page
export async function giftsReadCount(kv, label, day) {
  if (!kv || !label || !/^\d{4}-\d{2}-\d{2}$/.test(String(day || ''))) return false;
  const key = `gifts:read:${day}`;
  try {
    const had = (await kv.get(key)) || {}, by = had && typeof had === 'object' && !Array.isArray(had) ? { ...had } : {};
    const name = label in by || Object.keys(by).length < GIFTS_FIXED.names ? String(label).slice(0, 40) : 'other';
    by[name] = (Number(by[name]) || 0) + 1;
    await kv.set(key, by, GIFTS_FIXED.keepSeconds);
    return true;
  } catch { return false; }
}
// the reads of a day as data: how many, and by name, most first
export async function giftsReadsOf(kv, day) {
  let by = {};
  try { const had = kv ? await kv.get(`gifts:read:${day}`) : null; if (had && typeof had === 'object' && !Array.isArray(had)) by = had; } catch { /* no store: zero */ }
  const rows = Object.entries(by).map(([name, n]) => [name, Number(n) || 0]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  return { day, reads: rows.reduce((s, [, n]) => s + n, 0), by: Object.fromEntries(rows), note: 'reads of the gift shelves (pages and JSON) per UTC day by the name the caller gives itself; the sea\'s own calls are not counted, nor the limit or currency asked for' };
}
