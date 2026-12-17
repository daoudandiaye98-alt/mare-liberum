// Mare Liberum · another item under the same words (since 3.232). A title can carry most words of a product's name and still
// be another product. Between 16 and 17 Dec 2026 the deal check took a "Haven Solid Wood Bed Frame" for the "Sunset Solid Wood
// Bed Frame", a "Cosy Cabin" puzzle for the "Winter Cabin" one, a black shoe for the white one, sixteen paint markers for one,
// and shoes for adults for a shoe in a child's size; two small stores then stood under a public caution, because the price of
// another maker's goods was the measure. Each rule here names one way a title says "another item":
//   own     the first word of the name that is not a word for a kind of product (node/needlist.mjs), with what stands before it,
//           is what the maker calls the item: it must be in the title. Left out are the maker's own name and a known maker's
//           (node/storerisk.mjs), words for whom it is made, words of praise, numbers and a mark of up to four capitals in
//           front (UNI Kuru Toga). A title or store that names the page's maker needs no such word, nor does a name with a
//           model code in it (WH-CH720N, 10315), which is asked for already
//   pack    a title that counts two pieces or more ("16 Count", "Set of 3") for a name that states no such number; more than
//           48 loose pieces are what is in the box of one building set, and a name that speaks of several (Wine Glasses,
//           Cookware Set) may be that pack
//   colour  a title that names a colour the name lacks, when the name names one itself; a title without a colour stays, and so does
//           one that adds silver or gold, which are often only the trim
//   sort    a title that alone says fragrance-free, unscented, unsweetened or decaf
//   child   a child's size (PS, GS, TD, toddler, grade school) that only one of the two texts states
//   later   (since 3.232.1) a title that counts up a word of the name the name itself does not count: the Supernova Rise 3 is not
//           the Supernova Rise. On 17 Dec 2026 three shops with the new shoe for 170 GBP would have been the median a shop with
//           the old one for 49.90 GBP was warned of. Only a single digit from 2 on or a Roman numeral, right after a word that
//           is not a word for a kind of product, and only when the name states no number but a size
// The words come in the form the caller gives them (node/deal.mjs wordsOf), so both texts are read the same way.
import { NEEDS } from './needlist.mjs';
import { makerOf, namesMaker } from './plainname.mjs';
import { labelOf, makerOf as knownMaker } from './storerisk.mjs';

const set = (t) => new Set(t.split(' '));
const PEOPLE = set('men mens man women womens woman ladies lady kids kid boys boy girls girl unisex adult adults baby babies junior juniors toddler infant youth herren damen kinder homme hommes femme femmes enfant uomo donna');
const PRAISE = set('affordable premium original new best official classic authentic genuine luxury real pure seller sellers bestseller bestselling all our');
const COMPANY = set('co company inc llc ltd limited gmbh');
const NUMBER = set('two three four five six seven eight nine ten eleven twelve');
// lavender, orange, gold, silver and rose are left out: each is also a scent, a taste or a material
const COLOURS = set('black white grey red blue green pink brown beige navy purple yellow lilac turquoise teal burgundy');
const CODE = /(?=\S*\d)(?=\S*\p{L})[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu;
const single = (w) => (w === 'gray' ? 'grey' : w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w);
// knitted and knit, wooden and wood are one word here
const stem = (w) => (w.length > 5 ? w.replace(/(?:ed|en|ing)$/, '').replace(/([b-df-hj-np-tv-z])\1$/, '$1') : w);
let kinds = null;
const kindsIn = (wordsOf) => { kinds ||= new Set(NEEDS.flatMap((n) => wordsOf(n)).map(single)); return kinds; };

// Whether a name holds a model code: four signs or more with a letter and a digit, or a number of four digits or more; a
// number that counts pieces, or stands before its unit, is none.
const UNITS = /^\d+-?(?:st|nd|rd|th|days?|hours?|hr|ply|way|tier|in|ft|inch|mm|cm|ml|oz|lbs?|pack|count|pcs|pieces?)$/i;
const coded = (name) => (String(name || '').match(CODE) || []).some((c) => c.replace(/-/g, '').length >= 4 && !UNITS.test(c)) || /\b\d{4,}\b(?!\s*-?\s*(?:pieces?|pcs|pack|count|ct|ml|mah|w|g|mg|lbs?)\b)/i.test(String(name || ''));
// The maker's mark in front of a name: up to four capitals before a word that is not written in capitals.
const markOf = (name) => /^\s*([A-Z]{2,4})\s+(?=[A-Z]?[a-z])/.exec(String(name || ''))?.[1] || '';

// The words a title must carry to be the item of this name, in the form both texts are compared in; none when every word
// left is a word for a kind of product, or when the name holds a model code.
export function ownWords(name, wordsOf, makers = [], { alone = false } = {}) {
  kindsIn(wordsOf);
  if (coded(name)) return [];
  const mine = new Set([...makers, markOf(name), knownMaker(name)?.name || ''].flatMap((m) => wordsOf(m)).map(single));
  const all = wordsOf(name).filter((x) => !PEOPLE.has(x) && !PRAISE.has(x) && !COMPANY.has(x) && !NUMBER.has(x) && !/^\d+$/.test(x)).map(single), w = all.filter((x) => !mine.has(x));
  // a name without one word for a kind (in another language, say) leaves open which of its words is the item's own. (since 3.235)
  // A word for a kind counts here though the maker's name has it too: beside "Shortbread Milk Chocolate" of a shop called
  // Chocolate Emporium, plain milk chocolate passed for the item. No title is asked for that word: Amber & Moss incense of P.F.
  // Candle Co. need not say candle
  if (!all.some((x) => kinds.has(x))) return [];
  const at = w.findIndex((x) => !kinds.has(x));
  return at < 0 ? [] : w.slice(alone ? at : 0, at + 1);
}

// The number of pieces a text counts ("16 Count", "4-Pack", "Set of 3"), each as a number of two or more.
const PACK = /\b(\d{1,3})\s*-?\s*(?:(count|ct|packs?|pk|er[- ]pack)|pcs|pieces?|stück|stk)\b|\b(?:set|pack|box|bundle|case) of (\d{1,3})\b/gi;
export const packsOf = (t) => [...String(t || '').matchAll(PACK)].filter((m) => m[2] || m[3] || Number(m[1]) <= 48).map((m) => Number(m[1] || m[3])).filter((n) => n >= 2);

const several = (name) => { const t = String(name || '').split(/\s+[-–—|]\s+|[,;:(\[|]/)[0].trim(); return /[^s]s$/i.test(t) || /\b(?:sets?|kits?|pairs?|bundles?|collection|assort\w*)\b/i.test(t); };
const coloursOf = (t, wordsOf) => new Set(wordsOf(t).map(single).filter((w) => COLOURS.has(w)));
const SORT = /\b(?:(?:fragrance|perfume|scent)[- ]free|unscented|unsweetened|decaf(?:feinated)?)\b/i;
const CHILD = /(?:^|[\s([])(?:PS|GS|TD)(?=$|[\s)\],])/, CHILD_WORD = /\b(?:pre-?school|grade[- ]school|toddlers?|infants?)\b/i;
const childs = (t) => CHILD.test(String(t || '')) || CHILD_WORD.test(String(t || ''));

// The words of a text in their order, with a bar where the writer set one, and the digit at the end of a word as a word (Buds2).
const ordered = (t) => String(t || '').replace(/[®™©℠]/g, ' ').replace(/(?<![\p{L}\p{N}-])(\p{L}{3,})([2-9])(?![\p{L}\p{N}])/gu, '$1 $2').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').replace(/\s[-–—]\s|[|,;:/()[\]]/g, ' | ').replace(/(\d)\s*[-–—+.x×]\s*(?=\d)/g, '$1~').replace(/[^\p{L}\p{N}|~]+/gu, ' ').split(' ').filter(Boolean);
const ROMAN = { ii: '2', iii: '3', iv: '4', vi: '6', vii: '7', viii: '8', ix: '9' };
// A number before one of these counts or measures something, and one after the others is a size, a part or a count.
const COUNTS = set('in inch inches ft feet mm cm m oz ounce ounces fl ml l g kg lb lbs w watt v x pc pcs piece pieces count ct cup cups qt quart quarts pack packs pk ply pair pairs day days week weeks month months year years hour hours hr way ways step steps tier tiers shelf shelves drawer drawers door doors light lights seat seats seater person people player players slice burner speed compartment compartments panel panels pocket pockets layer layers level levels color colors colour colours size sizes set sets bottles bags pads blade blades port ports st nd rd th');
const BEFORE = set('size sizes us uk eu level grade age ages aged year years vol volume part set pack box case of for and with no number up to step type chapter book season from over under');
const numberOf = (w) => ROMAN[w] || (/^[2-9]$/.test(w) ? w : null);
// Whether a title names a later generation of what the name calls without one.
export function laterThan(name, title, wordsOf) {
  kindsIn(wordsOf);
  const n = ordered(name); if (n.some((w, i) => ROMAN[w] || (/\d/.test(w) && !COUNTS.has(n[i + 1]) && !UNITS.test(w)))) return false;
  const here = new Set(n.map(single)), w = ordered(title);
  return w.some((x, i) => numberOf(x) && i > 0 && here.has(single(w[i - 1])) && !kinds.has(single(w[i - 1])) && !BEFORE.has(w[i - 1]) && !COUNTS.has(w[i + 1]));
}

// Whether an offer names the maker of the page: by the name stores shorten (node/plainname.mjs), by the whole of it as it is
// written ("P.F. Candle Co."), or by the name of the page's own address. A maker called only by words for a kind of product
// (All Jigsaw Puzzles) is named by its whole name alone.
const letters = (t) => String(t || '').replace(/[®™©℠]/g, ' ').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export function namedMaker({ brand = '', from = '' } = {}, offer, wordsOf) {
  kindsIn(wordsOf);
  const label = labelOf(from) || '', whole = letters(brand), short = makerOf(brand, wordsOf).split(' ');
  // Lodge Cast Iron is written Lodge, and Buddy Lee Jump Ropes is written Buddy Lee: the kind of goods at the end is left out
  const head = [...short]; while (head.length > 1 && kinds.has(single(head.at(-1)))) head.pop();
  const telling = [short.join(' '), head.join(' '), label.replace(/-/g, ' ')].filter((m) => wordsOf(m).some((w) => !kinds.has(single(w)) && !PRAISE.has(w)));
  if (whole.includes(' ') && [offer?.title, offer?.store].some((t) => ` ${letters(t)} `.includes(` ${whole} `))) return true;
  return telling.some((m) => namesMaker(m, offer, wordsOf) || (m.length > 5 && letters(offer?.title).replace(/ /g, '').includes(m.replace(/ /g, ''))));
}
// Whether the offers beside a page may well be other makers' goods: the page is its maker's own shop (its address carries the
// brand it names, Pawsonify at pawsonify.com), no offer names that maker, the name holds no number, which would tell one
// model, and no word the name lacks stands in half of the offers or more, at least in two, which would be the maker they all come
// from (until 3.234 two offers were enough however many there were: two candles of eight called luxury made one maker of them). A
// shop that sells a known model under its own name as the brand, as shops that are none often do, does not pass.
export function likelyOthers(name, { brand = '', from = '' } = {}, offers = [], wordsOf) {
  const tight = makerOf(brand, wordsOf).replace(/ /g, '');
  if (!offers.length || tight.length < 4 || /\d/.test(String(name || '')) || !String(from || '').toLowerCase().replace(/[^a-z0-9]/g, '').includes(tight)) return false;
  if (offers.some((o) => namedMaker({ brand, from }, o, wordsOf))) return false;
  const here = new Set(wordsOf(name).map(single)), more = {};
  for (const o of offers) for (const w of new Set(wordsOf(o.title).map(single))) if (w.length > 2 && !/\d/.test(w) && !here.has(w) && !kinds.has(w) && !COLOURS.has(w) && !PEOPLE.has(w)) more[w] = (more[w] || 0) + 1;
  return !Object.values(more).some((n) => n > 1 && n >= offers.length / 2);
}

// Why an offer is another item than the one named: 'own', 'pack', 'colour', 'sort', 'child', 'later', or null. `of` holds the
// brand and the host of the page, the offer's store and its host.
export function anotherItem(name, title, { brand = '', from = '', store = '', host = '' } = {}, wordsOf) {
  const stated = new Set((String(name || '').match(/\d+/g) || []).map(Number));
  if (!several(name) && packsOf(title).some((n) => !stated.has(n))) return 'pack';
  const maker = new Set(wordsOf(brand)), colours = (t) => new Set([...coloursOf(t, wordsOf)].filter((c) => !maker.has(c)));
  const here = colours(name); if (here.size && [...colours(title)].some((c) => !here.has(c))) return 'colour';
  if (SORT.test(String(title || '')) && !SORT.test(String(name || ''))) return 'sort';
  if (childs(name) !== childs(title)) return 'child';
  if (laterThan(name, title, wordsOf)) return 'later';
  // asked by words alone, no page says which of them are the maker's, so only the first word of its own is asked for
  const own = ownWords(name, wordsOf, [brand], { alone: !brand && !from }); if (!own.length) return null;
  const has = new Set([...wordsOf(title), ...(brand || from ? [] : wordsOf(store))].map((w) => stem(single(w))));
  if (own.every((w) => has.has(stem(w)))) return null;
  return namedMaker({ brand, from }, { title, store, host }, wordsOf) ? null : 'own';
}
