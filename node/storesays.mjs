// Mare Liberum · what a store's name and address say about its offer (since 3.230). The deal check matched an offer by its title
// alone. On 16 Dec 2026 a speaker for 159 EUR at "Cobra - Seconde Vie" (seconde-vie.cobra.fr) was told as the lowest price of a
// new one, because the title did not say "second life"; and buyers in Germany were sent to a store in Singapore and to one in
// Britain without a word on import tax.
//   used      the words for used or refurbished goods in six languages, in the title, in the store's name or in its address. The
//             French "occasion" (used) is an event in English, so on its own it counts only at a French, Belgian, Swiss or
//             Luxembourg address, and in a title only at its start, at its end or after a separator
//   abroad    the country a store's address points to by its ending (.sg, .co.uk), when that lies outside the buyer's customs
//             area. An ending that names no country (.com, .shop), or one often used for its letters (.io, .me, .is), says
//             nothing, and nothing is said of it. The address is no proof of where the goods are sent from: the words say "may"
//   trade     a store that names itself a wholesale or B2B store, in its name or its address, sells to shops: its price is no price
//             for a person (since 3.218). The words count inside a longer one too (since 3.234): on 17 Dec 2026 "Healfb2b" was told
//             as the cheapest store for a toothbrush, with its checkout as the step to buy
// This leaf imports nothing. Text from a store is only looked at, never repeated beyond the name the caller passes in.

const USED_WORDS = new RegExp(`(?<![\\p{L}\\p{N}])(?:${[
  're-?furb(?:ished|ed)?', 'reconditioned', 'pre[- ]?(?:owned|loved)', 'second[- ]?hand', 'open[- ]box', // English
  'general[uü]berholte?[snrm]?', 'gebrauchte?[snrm]?', 'gebrauchtwaren?', 'aus zweiter hand', 'b-ware', // German
  'seconde[- ](?:vie|main)', 'd[\'’]occasion', 'reconditionn[eé]e?s?', // French
  'ricondizionat[oaie]', 'seconda[- ]mano', 'reacondicionad[oa]s?', 'segunda[- ]mano', // Italian, Spanish
  'tweede ?hands', // Dutch
].join('|')})(?![\\p{L}\\p{N}])`, 'iu');
const OCCASION_AT = /\.(?:fr|be|ch|lu)$/i, OCCASION = /(?<![\p{L}\p{N}])occasions?(?![\p{L}\p{N}])/iu, OCCASION_SET_APART = /(?:^|[-–—|([:]\s*)occasions?\s*(?:$|[-–—|)\]:])/iu;
const spelled = (host) => String(host || '').replace(/[._-]+/g, ' ');

// Whether a title, a store's name or its address says that the goods are used or refurbished.
export function saysUsed({ title = '', store = '', host = '' } = {}) {
  if ([title, store, spelled(host)].some((t) => USED_WORDS.test(String(t || '')))) return true;
  return OCCASION_AT.test(String(host || '')) && (OCCASION_SET_APART.test(String(title || '')) || OCCASION.test(String(store || '')) || OCCASION.test(spelled(host)));
}

const TRADE = /wholesale|b2b/i;
// Whether a text, or a store by its name or its address, speaks of wholesale or of business to business.
export const saysTrade = (text) => TRADE.test(String(text || ''));
export const tradeStore = ({ store = '', host = '' } = {}) => saysTrade(store) || saysTrade(host);

const EU = new Set('AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'.split(' '));
// the endings read as a country: the EU's own, .eu, and the larger shop countries outside it
const ENDS = new Set([...EU, ...'AU BR CA CH CN GB HK JP KR MX NO NZ SG TR TW US ZA'.split(' ')]);
const NAMES = new Intl.DisplayNames(['en'], { type: 'region' }), OWN = { EU: 'the EU', HK: 'Hong Kong', GB: 'the United Kingdom', US: 'the United States', NL: 'the Netherlands' };
const nameOf = (c) => OWN[c] || NAMES.of(c);
const areaOf = (c) => (c === 'EU' || EU.has(c) ? 'EU' : c === 'LI' ? 'CH' : c);

// The country a store's address points to by its ending ('EU' for .eu), or null when the ending names none.
export function countryOfHost(host) {
  const end = /\.([a-z]{2})\.?$/i.exec(String(host || '').trim())?.[1].toUpperCase(), c = end === 'UK' ? 'GB' : end;
  return c === 'EU' || ENDS.has(c) ? c : null;
}
// The buyer's country as two capital letters, from what the caller or the check chose, or null ("UK" is GB).
export function buyerOf(x) { const c = String(x || '').trim().toUpperCase(), k = c === 'UK' ? 'GB' : c; return k === 'LI' || ENDS.has(k) ? k : null; }
// The country a store's address points to when a parcel from there would cross the customs border of the buyer, else null.
export function abroadFor(host, buyer) { const c = countryOfHost(host), b = buyerOf(buyer); return c && b && areaOf(c) !== areaOf(b) ? c : null; }

// The same in a few words for one row of a price record (since 3.235): '' when the record names no such country.
export const addressNote = (c) => (ENDS.has(c) || c === 'EU' || c === 'LI' ? `Store address in ${nameOf(c)}: import tax and duty may come on top.` : '');

// What to say of an offer from such a store: one sentence, with the lowest price at an address that says no such thing
// beside it when the check has one ({ price, store } in words, or { price, here: true } for the page itself); null when there is nothing to say.
export function importLine({ store, host, buyer, without = null }) {
  const c = abroadFor(host, buyer); if (!c) return null;
  const b = buyerOf(buyer), area = areaOf(b) === 'EU' ? 'the customs area of the EU' : nameOf(b);
  const rest = without ? ` The lowest price without such an address: ${without.price} ${without.here ? 'on this page' : `at ${without.store}`}.` : '';
  return `The address of ${store} points to ${nameOf(c)}, outside ${area}: for buyers in ${nameOf(b)}, import tax and duty may come on top of its price.${rest}`;
}
