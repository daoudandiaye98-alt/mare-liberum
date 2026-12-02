// Mare Liberum · who runs it and how it measures (since 3.110): /trust and the two sentences at the top of /about, /learn.md
// and llms.txt. On 2 December ChatGPT read /, /terms, /learn, /llms.txt, /learn.md and /about of the sea within 90 seconds
// for a person and went no further: the question was who stands behind this and whether it can be trusted. These two
// sentences answer that the way an assistant can pass them on word for word, and /trust adds the numbers of the open price
// records, counted from the records themselves. This module imports nothing: the seller comes in as an argument.

export const TRUST = Object.freeze({ path: '/trust', recent: 200 });

// the two sentences, the same everywhere they stand; the first names who runs the sea as the imprint does
export function trustSays(base, seller) {
  const b = String(base || '').replace(/\/+$/, '');
  return [
    `Mare Liberum is run by ${seller.business} (${seller.name}, ${seller.place}; imprint: ${b}/impressum).`,
    'It never holds the money of a purchase at a store and sells no places in its lists: offers are ordered by price, and a commission, where a link ever carries one, is marked and never changes the order; price checks are free and need no account.',
  ];
}
// the link that follows them: the deal check, plain, without a utm_source (arrivals count the referer, never a fixed tag)
export const trustCheck = (base) => `Check a price free: ${String(base || '').replace(/\/+$/, '')}/deal?url=<product page>`;
// the two sentences and the link as one paragraph of text (llms.txt, /learn.md)
export const trustTop = (base, seller) => `${trustSays(base, seller).join(' ')} ${trustCheck(base)}`;

export const TRUST_MEASURED = 'How a price is measured: the price of the page is read on the store\'s own product page, from the data the page states about itself (schema.org or Shopify product data), robots.txt respected, the time in UTC; the same item at other stores comes from the Shopify Global Catalog; prices are compared only in the same currency, never converted and never estimated; Amazon pages are never read.';

const ID = /^[0-9a-f]{16}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// a time as people read it, with its year: 2 Dec 2026, 07:33 UTC
export const trustWhen = (iso) => (ISO.test(String(iso || '')) ? `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}, ${iso.slice(11, 16)} UTC` : null);
const median = (xs) => { const s = xs.filter(Number.isFinite).sort((a, b) => a - b); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const share = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);

// the numbers of the newest open price records (the lines of seen:recent), counted from the lines alone: how many, from when to
// when, how many stores and currencies, how many compared the page with another store, and how many other stores in the median
export function trustNumbers(list) {
  const xs = (Array.isArray(list) ? list : []).filter((x) => x && ID.test(String(x.id || ''))).slice(0, TRUST.recent);
  const ats = xs.map((x) => String(x.at || '')).filter((t) => ISO.test(t)).sort();
  const stores = new Set(xs.map((x) => String(x.store || '').toLowerCase()).filter(Boolean));
  const currencies = [...new Set(xs.map((x) => String(x.currency || '').toUpperCase()).filter((c) => /^[A-Z]{3}$/.test(c)))].sort();
  const compared = xs.filter((x) => x.word === 'cheaper-elsewhere' || x.word === 'lowest-found').length;
  return { records: xs.length, from: ats[0] || null, to: ats[ats.length - 1] || null, stores: stores.size, currencies, compared, compared_share_pct: share(compared, xs.length),
    other_stores_median: median(xs.map((x) => x.n)), by_agents: xs.filter((x) => x.by !== 'sea').length, by_sea_sample: xs.filter((x) => x.by === 'sea').length };
}
// the numbers as one sentence; with no record yet it says so
export function trustNumbersLine(t) {
  if (!t.records) return 'No open price record yet: the first appears with the next price check of a product page.';
  const span = t.from && t.to ? ` (${trustWhen(t.from)} to ${trustWhen(t.to)})` : '';
  const med = Number.isFinite(t.other_stores_median) ? ` In the median a record compared ${t.other_stores_median} other store${t.other_stores_median === 1 ? '' : 's'}.` : '';
  return `The newest ${t.records} open price record${t.records === 1 ? '' : 's'}${span} name ${t.stores} store${t.stores === 1 ? '' : 's'} in ${t.currencies.length} currenc${t.currencies.length === 1 ? 'y' : 'ies'} (${t.currencies.join(', ') || 'none'}); ${t.compared} of them (${t.compared_share_pct ?? 0} %) compared the page with another store.${med} ${t.by_agents} came from agents' checks, ${t.by_sea_sample} from the sea's own daily sample.`;
}
// everything /trust answers as data
export function trustOf(list, base, seller) {
  const b = String(base || '').replace(/\/+$/, ''), says = trustSays(b, seller), numbers = trustNumbers(list);
  return {
    what: 'who runs Mare Liberum, what it never does, how a price is measured, and the numbers of its newest open price records',
    says, line: says.join(' '), check_price: `${b}/deal?url=<product page>`,
    run_by: { business: seller.business, owner: seller.name, place: seller.place, email: seller.email, imprint: `${b}/impressum` },
    never: ['holds the money of a purchase at a store', 'sells a place in its lists', 'lets a commission change the order of offers or a verdict', 'reads an Amazon page', 'estimates or converts a price'],
    measured: TRUST_MEASURED,
    numbers: { ...numbers, from_text: trustWhen(numbers.from), to_text: trustWhen(numbers.to), line: trustNumbersLine(numbers), counted_from: `the newest ${TRUST.recent} open price records at ${b}/seen.json, each kept unchanged at its own address` },
    records: `${b}/seen`, quote: `${b}/seen/quote`, about: `${b}/about`,
    legal: { imprint: `${b}/impressum`, terms: `${b}/terms`, privacy: `${b}/privacy` },
    source: 'https://github.com/daoudandiaye98-alt/mare-liberum', license: 'CC BY 4.0',
    page: `${b}${TRUST.path}`, json: `${b}${TRUST.path}.json`,
  };
}
