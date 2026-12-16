// Mare Liberum · the decision checked (since 3.95, "Die Entscheidung, die ChatGPT-Suche liest"): OpenAI's search read
// /decide 94 times on 28 Nov 2026, and the answer it read named one store, no free check, no other offer and no sentence,
// sometimes for the wrong kind of item (a children's sound book for "e-reader") and sometimes with a lower price in its
// reasons whose offer stood nowhere in the answer ("lowest price seen then: 119.99 USD" beside a pick at 199.99 USD).
//   check_price  every decision carries GET /deal?url=<the pick's product page>, free: the page as the store states it,
//                compared with other stores. Only an https product page (/products/<handle>, a numeric ?variant= kept),
//                never a cart, a checkout or Amazon, and none of what a link carries for a campaign (utm_*, _gsid, …)
//   match        whether the pick is the kind of item asked for: strong only when the last main word of the need stands in
//                its title as a word (a plural and an e-/e hyphen aside, a few stated synonyms) and no word of another kind
//                of item stands there that the need does not name (book, case, charger, toy, …); weak otherwise, said so
//   condition    new is never guessed: refurbished, used or open box only from words the title or the link carries, else
//                unknown
//   elsewhere    the other offers this answer already holds (the cheapest, the same item at other sellers), by price, at most
//                three; the fast lane adds no new search
//   unbacked     a lower price in the reasons whose offer is not in the answer: the old reason stays as it was, and the
//                sentence says plainly that it belongs to an item that is not listed
//   say          one sentence for the person, at most 280 characters, every number in it taken from this answer
//                (since 3.96.1 it always ends whole: a long store name, the spare sentence and the title give way first)
//   stale        (since 3.97) a fast answer whose reading is older than two hours carries stale: true, and its sentence begins
//                with how many hours ago it was read and the free check (node/freshlane.mjs); its reasons stay as they were
//                (since 3.99.1 it does not say the time of the reading again, and a weak pick may lose the need from its lead,
//                so the lower price of an item not listed is said whole)
// Everything here is pure: node/flow.mjs passes the answer, the base address and, in the fast lane, the reading of the
// current. Nothing here pays, nothing points at /mcp/app or at a paid door, and the order of the offers stays the stores'.

import { FRESH, staleOf } from './freshlane.mjs';

export const DECIDE_CHECK = Object.freeze({
  sayMax: 280,
  elsewhere: 3,
  // words of another kind of item: a pick that carries one the need does not name is weak
  other: Object.freeze(['book', 'books', 'sound book', 'kids', 'kid', 'jr', 'junior', 'case', 'cover', 'charger', 'cable', 'strap', 'replacement', 'sticker', 'stickers', 'poster', 'toy', 'toys']),
  // the few names that mean the same kind of item; nothing else is read as a synonym. (since 3.228) The names after earbuds were
  // read off live buy pages on 16 Dec 2026, where most titles say the item another way: "Vinyl LP" for a vinyl record (1 of 10
  // offers counted), "EDP" for a perfume (3 of 10) or a fragrance (none of 10). A key of two words is meant only as a whole
  same: Object.freeze({ 'e-reader': ['ereader', 'e-book reader', 'ebook reader'], earbuds: ['earbud', 'earphones', 'in-ear headphones'],
    perfume: ['parfum', 'edp', 'eau de toilette', 'edt'], cologne: ['eau de toilette', 'edt'], fragrance: ['perfume', 'parfum', 'cologne', 'eau de toilette', 'edp', 'edt'],
    'vinyl record': ['vinyl', 'lp'], 'coffee maker': ['coffeemaker'], 'ceiling light': ['ceiling lamp'], 'plant pot': ['planter'], 'tarot cards': ['tarot deck'] }),
  rule: 'match is strong when the last main word of the need stands in the title as a word (plural, e-/e hyphen and the synonyms in same aside) and no word of another kind of item (other) stands there that the need does not name; condition is read only from words in the title or the link, never guessed; elsewhere lists only offers this answer already holds, by price; every number in say.text belongs to an offer in this answer',
});

const trim = (b) => String(b || '').replace(/\/+$/, '');
// words that never are the thing itself: limits, places, sizes and the like that follow or lead a need
const TAIL = /\s(under|below|less than|max|maximum|budget|for|with|in|from|to|size|near|up to|ships?|shipping)\s.*$/;
const LEAD = /^((the|a|an|best|good|cheap|cheapest|new|top|some)\s+)+/;
const lower = (s) => String(s || '').toLowerCase().replace(/[’']/g, '');
const flat = (s) => ` ${lower(s).replace(/[^a-z0-9äöüß]+/g, ' ').trim()} `;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// the thing asked for: the last main word of the need, its hyphen kept ("e-reader"), a plural taken off
export function kernOf(need) {
  const ws = ` ${lower(need).replace(/\s+/g, ' ').trim()} `.replace(TAIL, ' ').trim().replace(LEAD, '').replace(/[^a-z0-9äöüß -]+/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !/^\d/.test(w));
  const w = ws[ws.length - 1] || '';
  return w.length >= 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;
}
// a name as a pattern of whole words: a hyphen or a space between its parts or none ("e-reader", "e reader", "ereader"),
// an optional plural at the end
const pattern = (name) => {
  const parts = lower(name).split(/[\s-]+/).filter(Boolean).map(esc);
  return parts.length ? new RegExp(` ${parts.join(' ?')}(s|es)? `) : null;
};
// (since 3.219) a synonym of several words is read only where the need says all of them: "headphones" alone is no "in-ear
// headphones", so it is looked for by its own word and not by the names of earbuds
// (since 3.228) and only where its last word is the thing asked for (a "vinyl record cleaner" is no record); under a name of two
// words the main word alone still counts ("Eco Pot" for a plant pot), as it did before the name had synonyms
const namesOf = (kern, need) => {
  const n = flat(need), says = (x) => (/\s/.test(x) ? pattern(x).test(n) : kernOf(x) === kern), is = (x) => kernOf(x) === kern && says(x);
  const s = Object.entries(DECIDE_CHECK.same).find(([k, v]) => is(k) || v.some(is));
  return s ? [...(/\s/.test(s[0]) && is(s[0]) ? [kern] : []), s[0], ...s[1]] : [kern];
};

// whether a title is the kind of item the need asks for
export function matchOf(need, title) {
  const kern = kernOf(need);
  if (!kern) return { need_words: [], in_title: [], strength: 'weak', why: 'the need names no item' };
  const t = flat(title), n = flat(need), found = namesOf(kern, need).filter((x) => pattern(x)?.test(t));
  const other = DECIDE_CHECK.other.filter((w) => t.includes(` ${w} `) && !n.includes(` ${w} `));
  const strength = found.length && !other.length ? 'strong' : 'weak';
  const why = strength === 'strong' ? `"${kern}" stands in the title` : !found.length ? `"${kern}" does not stand in the title: check that it is the thing meant` : `the title also names ${other.map((w) => `"${w}"`).join(', ')}, which the need does not: check that it is the thing meant`;
  return { need_words: [kern], in_title: found.map(lower), strength, why };
}

// the condition an offer states in its title or its link; new is never guessed
export function conditionOf(p) {
  const s = ` ${lower(`${p?.title || ''} ${p?.url || ''} ${p?.checkout || ''}`).replace(/[^a-z0-9]+/g, ' ')} `;
  if (/ (refurbished|renewed|reconditioned) /.test(s)) return 'refurbished';
  if (/ open box /.test(s)) return 'open_box';
  if (/ (pre owned|preowned|used|second hand) /.test(s)) return 'used';
  return 'unknown';
}
const CONDITION_WORD = { refurbished: 'refurbished', used: 'used', open_box: 'open box' };

// the product page a free price check can read: https, a /products/<handle> path, a numeric ?variant= kept and nothing else
export function productPage(u) {
  try {
    const x = new URL(String(u || '')), host = x.hostname.toLowerCase();
    if (x.protocol !== 'https:' || x.username || x.password || /(^|\.)amazon\.|(^|\.)amzn\.|(^|\.)a\.co$/.test(host)) return null;
    if (!/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:collections\/[^/]+\/)?products\/[^/]+\/?$/i.test(x.pathname)) return null;
    const v = x.searchParams.get('variant');
    return `https://${host}${x.pathname}${/^\d{1,20}$/.test(v || '') ? `?variant=${v}` : ''}`;
  } catch { return null; }
}
export const checkPrice = (base, u) => { const p = productPage(u); return p ? `${trim(base)}/deal?url=${encodeURIComponent(p)}` : null; };

const num = (x) => (Number.isFinite(x) ? Number(x) : null);
const money = (x, c) => `${Number(x).toFixed(Number.isInteger(x) ? 0 : 2)} ${c || ''}`.trim();
const hhmm = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? null : `${d.toISOString().slice(11, 16)} UTC`; };
const clip = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };
const keyOf = (o) => String(o?.url || o?.checkout || `${o?.store}|${o?.title}`);

// one other offer as the decision lists it: what the answer holds, its free check, its condition and how well it matches
const offerOf = (o, need, base) => Object.fromEntries(Object.entries({ title: o.title, price: o.price, currency: o.currency, store: o.store, url: o.url, checkout: o.checkout,
  check_price: checkPrice(base, o.url), condition: conditionOf(o), match: matchOf(need, o.title).strength }).filter(([, v]) => v !== undefined && v !== null && v !== ''));

// the lowest price the reasons name, when it is lower than the pick's ("lowest price seen then: 119.99 USD")
export function reasonLow(why, pick) {
  for (const w of Array.isArray(why) ? why : []) {
    const m = /^lowest price seen then: (\d+(?:\.\d+)?) ([A-Z]{3})$/.exec(String(w));
    if (m && Number(m[1]) < pick.price && m[2] === pick.currency) return { price: Number(m[1]), currency: m[2] };
  }
  return null;
}

// the sentence for the person, built only from the fields of this answer, at most DECIDE_CHECK.sayMax characters
export function sayOf({ need, pick, match, condition, elsewhere, unbacked, check, checkedAt, fast, stale = null }) {
  const cheaper = elsewhere.find((o) => o.currency === pick.currency && o.price < pick.price);
  const at = hhmm(checkedAt);
  const END = ' Nobody pays for a place.';
  // the lead names the need while there is room; at its last step (k 0) it says only that the match is not clear
  const lead = (k) => (match.strength !== 'weak' ? '' : k ? `No clear match for '${clip(need, k)}' in this ${fast ? 'fast ' : ''}answer; the closest item: ` : 'No clear match; the closest item: ');
  const note = (o) => [CONDITION_WORD[o.condition], o.match === 'weak' ? 'check that it is the same kind of item' : null].filter(Boolean).join('; ');
  const mid = (s) => (cheaper ? `Cheaper at ${clip(cheaper.store || 'another store', s)}: ${money(cheaper.price, cheaper.currency)}${note(cheaper) ? ` (${note(cheaper)})` : ''}.`
    : elsewhere.length ? `The lowest of ${elsewhere.length + 1} offers compared.` : 'No other store was compared in this answer.');
  // the sentence that no other store was compared may give way when another sentence already says what is missing
  const spare = !cheaper && !elsewhere.length && (Boolean(unbacked) || match.strength === 'weak');
  const low = unbacked ? ` A lower price (${money(unbacked.price, unbacked.currency)}) was seen for an item not listed here.` : '';
  const cond = CONDITION_WORD[condition] && !lower(pick.title).replace(/-/g, ' ').includes(CONDITION_WORD[condition]) ? `, ${CONDITION_WORD[condition]}` : '';
  // a stale reading opens the sentence with its age and the free check, so the pointer at the end is not said twice; its
  // age is said there, so the time of the reading is not said again (since 3.99.1; the answer keeps it in say.checked_at)
  const readAt = at && !stale ? `, read ${at}` : '';
  const body = ({ n, link, s = 40, said = true, compare = true, k = 40 }) => `${stale ? stale.lead : ''}${lead(k)}${clip(pick.title, n)}${cond} at ${clip(pick.store || 'the store', s)}: ${money(pick.price, pick.currency)}, from the store's catalog${readAt}.${said ? ` ${mid(s)}` : ''}${low}${check && compare && !stale ? ` Compare free before you buy: ${link ? check : 'check_price'}.` : ''}`;
  // the link first gives way, then the store's name shortens, then the sentence that no store was compared (when it is
  // spare), then the title, then the pointer to check_price (the field stays in the answer), then the need in the lead and
  // at last the need itself, so a stale weak answer still says its lower price whole
  const steps = [{ n: 80, link: true }, { n: 60, link: true }, { n: 80, link: false }, { n: 60, link: false },
    { n: 60, link: false, s: 24 }, { n: 40, link: false, s: 24 },
    ...(spare ? [{ n: 60, s: 24, said: false }, { n: 40, s: 24, said: false }, { n: 24, s: 24, said: false }] : []),
    { n: 24, s: 24, said: !spare }, { n: 16, s: 24, said: !spare }, { n: 16, s: 24, said: !spare, compare: false }, { n: 16, s: 24, said: !spare, compare: false, k: 20 },
    { n: 16, s: 24, said: !spare, compare: false, k: 0 }];
  for (const st of steps) { const t = `${body(st)}${END}`; if (t.length <= DECIDE_CHECK.sayMax) return t; }
  // the sentence never ends without its last words: what is too long is cut before them, never after
  return `${clip(body(steps[steps.length - 1]), DECIDE_CHECK.sayMax - END.length)}${END}`;
}

// a decide answer with its check: the decision gains check_price, compared, elsewhere, match, condition, say and, when its
// reasons name a lower price whose offer it does not hold, unbacked; every other field stays as it was
export function checkedDecision(out, { base = '', need = '', fast = false, cheap = null, checkedAt, minutes, others = [] } = {}) {
  const d = out?.decision, pick = d?.pick;
  if (!pick || num(pick.price) == null) return out;
  const pickKey = keyOf(pick), low = fast ? reasonLow(d.why, pick) : null;
  const held = fast ? (cheap && num(cheap.price) != null && keyOf(cheap) !== pickKey && (!low || cheap.price === low.price) ? [cheap] : [])
    : [d.cheapest, ...(Array.isArray(d.sameItemElsewhere) ? d.sameItemElsewhere : []),
      // the offers of the asked kind the same answer holds that cost less than the pick (one that gave way among them)
      ...(Array.isArray(others) ? others : []).filter((o) => o && o.currency === pick.currency && num(o.price) != null && o.price < pick.price && matchOf(need, o.title).strength === 'strong')].filter(Boolean);
  const seen = new Set([pickKey]), list = [];
  for (const o of held) { const k = keyOf(o); if (!seen.has(k) && num(o.price) != null) { seen.add(k); list.push(o); } }
  const elsewhere = list.sort((a, b) => (a.currency === b.currency ? a.price - b.price : 0)).slice(0, DECIDE_CHECK.elsewhere).map((o) => offerOf(o, need, base));
  const backed = low && elsewhere.some((o) => o.price === low.price && o.currency === low.currency);
  const unbacked = low && !backed ? low : null;
  const match = matchOf(need, pick.title), condition = conditionOf(pick), check = checkPrice(base, pick.url || pick.checkout);
  const at = checkedAt || out.decision.asOf || new Date().toISOString();
  const stale = fast ? staleOf(minutes) : null;
  const text = sayOf({ need, pick, match, condition, elsewhere, unbacked, check, checkedAt: at, fast, stale });
  const added = { check_price: check, compared: { stores: new Set(elsewhere.map((o) => o.store || o.url)).size, how: fast ? 'fast lane: one reading of the store catalogs' : 'asked the stores now' },
    elsewhere, match, condition, ...(unbacked ? { unbacked: true } : {}), ...(stale ? { stale: true, stale_rule: FRESH.rule } : {}), say: { text, checked_at: at }, check_rule: DECIDE_CHECK.rule };
  return { ...out, decision: { ...d, ...added } };
}

// the offers that decide again when the pick is not what was asked for, or null: a pick of another kind (weak) gives way when
// offers of the asked kind stand among the same products; a refurbished, used or open-box pick gives way to offers of the
// asked kind whose title and link name no such condition, unless the need asks for one ("refurbished earbuds")
export function strongOnly(need, products, pick) {
  if (!pick) return null;
  const asksUsed = /\b(refurb\w*|renewed|used|pre-?owned|second.hand|open.box)\b/i.test(String(need || ''));
  const kindOk = matchOf(need, pick.title).strength === 'strong';
  const condOk = asksUsed || conditionOf(pick) === 'unknown';
  if (kindOk && condOk) return null;
  const strong = (products || []).filter((p) => matchOf(need, p.title).strength === 'strong');
  const plain = asksUsed ? strong : strong.filter((p) => conditionOf(p) === 'unknown');
  return plain.length ? plain : !kindOk && strong.length ? strong : null;
}
