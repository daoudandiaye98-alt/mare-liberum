// Mare Liberum · what two shop titles both say about the item itself (order OMEGA-25, since 3.250). On 22 Dec 2026 the matching of the deal
// check was measured for the first time against pairs other people had labelled (4,400 pairs of shop titles, Web Data Commons, gold standard
// v2): 83.0 % of what it called the same item was the same item, and it found 26.1 % of the pairs that are. The rules below were written on
// one half of those pairs and then measured on the other: there precision went from 80.9 to 90.2 %, and what it finds from 25.8 to 47.0 %. That is far from
// the 99 % the order names as its target, so a match stays "as far as the titles say" (artifacts/omega/wirtschaft-matching/report.json).
//   code     letters and digits together, six signs or more with three digits ("417772-B21", "ST31000340AS"), or a number of seven to fourteen
//            digits. The same code in both and none that differs: the same item, however few words they share. One differs on each side: another
//   amount   both name what it holds (64 GB, 5000 mAh) or the reach of a lens, and not the same: another one
//   colour   both name a colour and share none. Silver and gold count here, because both sides speak of it
//   for      men, women or children, and the sole of a football shoe (FG, SG, TF): one letter apart, and another item
// Every rule needs both titles to speak; what only one says decides nothing. A leaf: it imports nothing.
const NOT = /^(?:\d+(?:gb|tb|mb|mhz|ghz|mah|wh|w|v|mm|cm|ml|l|g|kg|lb|lbs|oz|in|ft|hz|rpm|bit|pcs|pack|ct|x\d+)|\d+x\d+\w*|(?:19|20)\d\d\w?|ddr\d\w*|gddr\d\w*|mp3|mp4|usb\d*|wifi\d*|h26[45]|ip\d\dk?|lga\d+|ln\d{5}|\d{4}[hux]q?|e\d\d{4}\w*)$/i;
const plain = (t) => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
const codeLike = (w) => (/^\d{7,14}$/.test(w) || (w.length >= 6 && /[a-z]/.test(w) && (w.match(/\d/g) || []).length >= 3)) && !NOT.test(w);
export function codesOf(text) {
  const t = plain(text).replace(/[®™©"'@]/g, ' '), out = new Set(); const words = t.split(/[^a-z0-9\-/._#]+/).map((w) => w.replace(/^[-/._#]+|[-/._#]+$/g, '')).filter(Boolean);
  for (const w of words) { const j = w.replace(/[-/._#]/g, ''); if (codeLike(j) && (w === j || /\d/.test(j))) out.add(j); }
  // a code written with a gap where another shop writes a hyphen: a piece of five digits or more, and a short piece with a digit right behind it
  const w = t.split(/[^a-z0-9]+/).filter(Boolean); for (let i = 0; i + 1 < w.length; i++) if (/\d/.test(w[i]) && /^(?=.*\d)[a-z0-9]{2,5}$/.test(w[i + 1]) && w[i].length >= 5 && !NOT.test(w[i]) && !NOT.test(w[i + 1]) && codeLike(w[i] + w[i + 1])) out.add(w[i] + w[i + 1]);
  return out;
}
const apart = (x, y) => [...x].some((c) => !y.has(c)) && [...y].some((c) => !x.has(c)), both = (x, y) => [...x].filter((c) => y.has(c));
// amounts that make another version of the same thing: what a memory holds, the reach of a lens, and the short numbers of a model (i7 4790)
const amounts = (t) => new Set([...plain(t).matchAll(/(?<![\d.])(\d+(?:\.\d+)?)\s?(gb|tb|mah)\b/g)].map((m) => `${m[1]}${m[2]}`)), reach = (t) => new Set([...plain(t).matchAll(/\b(\d{1,3})\s?-\s?(\d{2,3})\s?mm\b/g)].map((m) => `${m[1]}-${m[2]}`)), short = (t) => new Set(plain(t).split(/[^a-z0-9]+/).filter((w) => /^\d{4,5}[a-z]{0,2}$/.test(w) && !/^(?:19|20)\d\d$/.test(w)));
export function codeSays(a, b) {
  { const x = amounts(a), y = amounts(b); if (x.size && y.size && apart(x, y)) return 'other'; } { const x = reach(a), y = reach(b); if (x.size && y.size && (x.size !== y.size || !both(x, y).length)) return 'other'; }
  const x = codesOf(a), y = codesOf(b); if (!x.size || !y.size) return null; const shared = both(x, y);
  // codes in both and one more on each side: a part they share (the processor, the server it fits) inside two different things
  const only = [[...x].filter((c) => !y.has(c)), [...y].filter((c) => !x.has(c))], family = only[0].some((c) => only[1].some((d) => c.startsWith(d) || d.startsWith(c)));
  if (only[0].length && only[1].length) return family ? null : 'other'; if (!shared.length) return null;
  return apart(short(a), short(b)) ? null : 'same';
}
// who a thing is made for, and the sole under a football shoe: words one letter apart that make another item
const FOR = { men: 'men mens herren homme hombre', women: 'women womens lady ladies damen femme mujer', kids: 'kids kid junior jr youth boys girls kinder gs ps td toddler infant enfant' }, SOLE = { fg: 'fg', sg: 'sg', ag: 'ag', tf: 'tf', ic: 'ic' };
const kindsOf = (map) => { const m = new Map(Object.entries(map).flatMap(([k, v]) => v.split(' ').map((w) => [w, k]))); return (t) => new Set(plain(t).replace(/['’]s\b/g, 's').split(/[^a-z0-9]+/).map((w) => m.get(w)).filter(Boolean)); };
const meantFor = kindsOf(FOR), soleOf = kindsOf(SOLE);
export function madeFor(a, b) { for (const of of [meantFor, soleOf]) { const x = of(a), y = of(b); if (x.size && y.size && !both([...x], y).length) return 'other'; } return null; }
const COLOURS = { black: 'black schwarz noir nero', white: 'white weiss blanc bianco', grey: 'grey gray grau gris', silver: 'silver silber argent', gold: 'gold golden', red: 'red rot rouge', blue: 'blue blau bleu navy', green: 'green grun vert', pink: 'pink', brown: 'brown braun', purple: 'purple violet lila', yellow: 'yellow gelb', beige: 'beige cream' };
const KIND = new Map(Object.entries(COLOURS).flatMap(([k, v]) => v.split(' ').map((w) => [w, k])));
export const coloursOf = (t) => new Set(plain(t).split(/[^a-z]+/).map((w) => KIND.get(w)).filter(Boolean));
export function colourSays(a, b) { const x = coloursOf(a), y = coloursOf(b); return x.size && y.size && ![...x].some((c) => y.has(c)) ? 'other' : null; }
// the one question the deal check asks: 'other', 'same' or null (the titles do not say)
export function titlesSay(a, b) { const c = codeSays(a, b); return c === 'other' || colourSays(a, b) || madeFor(a, b) ? 'other' : c; }
