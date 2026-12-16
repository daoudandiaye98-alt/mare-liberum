// Mare Liberum · a name that is only a kind of product (since 3.229). On 16 Dec 2026 the deal check was asked about a "Jump Rope"
// and took three other makers' jump ropes for the same item, because each title carries those two words. A match by title rests
// on a name that tells one product from another; "Jump Rope", "Soy Candle" or "Phone Case" does not.
//   plain   every word of the name is a word of the buying needs (node/needlist.mjs), or a colour or a size. One word beyond
//           them (Navi Sofa, Urban Loop Keychain) makes it the name of a product, and nothing changes for it
//   maker   for a plain name an offer is the same item only when its title or its store also names the maker of the page. Of 398
//           open records that compared a page with two offers or more (16 Dec 2026), 9 had a plain name; the offers of their own
//           maker (Homecourt, Salt & Stone, Billie) stay, other makers' candles and phone cases go
// The words come in the form the caller gives them (node/deal.mjs wordsOf), so both texts are read the same way.
import { NEEDS } from './needlist.mjs';

// products of one maker that stand in the list of needs themselves: these words name a product, not a kind
const NAMED = new Set(['apple watch', 'iphone', 'lego']);
// words a maker's name ends with and stores leave out: Cabau Lifestyle sells as Cabau
const COMPANY = new Set('lifestyle co company inc llc ltd limited gmbh brand brands shop store official eu uk us usa'.split(' '));
const single = (w) => (w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w);
let kinds = null;

// Whether a name is only a kind of product; `besides` holds the words that never tell two products apart (colours, sizes).
export function plainName(name, wordsOf, besides = new Set()) {
  kinds ||= new Set(NEEDS.flatMap((n) => wordsOf(n)).map(single));
  const w = wordsOf(name).filter((x) => !besides.has(x)).map(single);
  return w.length > 0 && !NAMED.has(w.join(' ')) && w.every((x) => kinds.has(x));
}

// The maker's name as stores write it: its words in order, without the ending of a company, or '' when nothing is left.
export function makerOf(brand, wordsOf) {
  const w = wordsOf(brand); while (w.length > 1 && COMPANY.has(w.at(-1))) w.pop();
  return w.join(' ');
}

// Whether an offer names that maker: in its title or its store's name as whole words in order, or in the host of its store.
export function namesMaker(maker, offer, wordsOf) {
  if (!maker) return false;
  const in_ = (t) => ` ${wordsOf(t).join(' ')} `.includes(` ${maker} `), tight = maker.replace(/ /g, '');
  return in_(offer?.title) || in_(offer?.store) || (tight.length > 3 && String(offer?.host || '').replace(/[^a-z0-9]/g, '').includes(tight));
}
