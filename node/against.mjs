// Mare Liberum · what speaks against an answer that names the right words (since 3.256, order OMEGA II P0-F). A leaf: it imports nothing.
// The judge (node/sonarjudge.mjs) looks for the words of a question and the form of its answer in one piece of text. A near miss has both: "The reduced VAT
// rate in France is 5.5 %", "Sydney is not the capital of Australia", "Shinzo Abe was prime minister of Japan until 2020". On 23 December 2026 nine of
// twenty-four such sentences were called answered. Here a sentence is read for six things that make it the answer to another question:
//   not       the sentence denies it                                other     the value stands beside another country than the one asked for
//   kind      a reduced rate, a rent, a former holder, a used one   than      the value belongs to the first of two things that are compared
//   year      a figure of another year than the one asked for       thing     a name one or two letters off (ethanol, methanol; Niger, Nigeria)
//   deed      (since 3.257) who did it did it to something else: "Edison invented the carbon microphone", in an article about the telephone
// It only takes away: what it does not understand stays as the judge found it. It reads a sentence, it does not know whether the sentence is true.
const NOT = /(?<![\p{L}])(?:not|never|no longer|neither|cannot|isn['’]?t|wasn['’]?t|aren['’]?t|doesn['’]?t|didn['’]?t|nicht|kein(?:e[mnrs]?)?|niemals|n['’]est (?:pas|plus)|no es)(?![\p{L}])/u, BUT = /(?<![\p{L}])(?:not only|not just|nicht nur|not including|not to be confused|if not|whether or not|do not forget)(?![\p{L}])/u;
// words that make a thing of the asked kind another thing: they speak against it unless the question says them too
const KIND = [
  [/(?<![\p{L}])(?:vat|gst|tax|taxes|\w*steuer\w*|mwst|tva|iva|rate|\w*satz)(?![\p{L}])/u, /(?<![\p{L}])(?:(?:super[- ]?)?reduced|reduziert\w*|ermassigt\w*|lower rate|zero[- ]rat\w*|parking rate|proposed|planned|geplant\w*|reduit\w*|intermediate)(?![\p{L}])/u, 'a rate for some things only'],
  [/(?<![\p{L}])(?:prices?|costs?|preis\w*|kostet|kosten|how much|wie teuer|prix|precio)(?![\p{L}])/u, /(?<![\p{L}])(?:rent\w*|leas\w*|miet\w*|(?:a|per|pro|\/) ?(?:month|monat|week|woche|day|tag)|monthly|used|refurbished|gebraucht\w*|second[- ]hand|trade[- ]in|cases? for|cover for|controllers? for|charger|replacement|repair\w*|insurance|skins?|hulle\w*|zubehor)(?![\p{L}])/u, 'the price of something else about it'],
  [/^(?:who|wer) (?:is|are|ist|sind)(?![\p{L}])|(?<![\p{L}])(?:current|aktuell\w*|today|heute|now)(?![\p{L}])/u, /(?<![\p{L}])(?:former\w*|formerly|ex-\w+|ehemalig\w*|fruher\w*|previous|until (?:19|20)\d\d|bis (?:19|20)\d\d|resigned|stepped down|zuruckgetreten|was succeeded|served from|deceased|died in)(?![\p{L}])/u, 'somebody who was it before'],
];
// who wrote, invented, painted …: the clause that names the person has to name the thing too, or point at it
const DEED = [[/invent|erfand|erfunden/, /\binvent(?:ed|or|ing|s)?\b|\berfand\b|\berfunden\b/], [/discover|entdeck/, /\bdiscover\w*|\bentdeck\w*/], [/wrote|written|schrieb|geschrieben/, /\b(?:wrote|written|schrieb|geschrieben)\b/], [/paint|malte|gemalt/, /\bpaint(?:ed|ing|s)?\b|\bmalte\b|\bgemalt\b/], [/built|build|baute|gebaut|erbaut/, /\b(?:built|baute|gebaut|erbaut)\b/], [/found(?:ed|er)|grundete|gegrundet/, /\bfounde(?:d|rs?)\b|\bgrundete\b|\bgegrundet\b/], [/direct|regie/, /\bdirected\b|\bregie\b/], [/compos|komponier/, /\bcompos(?:ed|er)\b|\bkomponier\w*/]];
const ITSELF = /(?<![\p{L}])(?:it|its|this|them|the (?:novel|book|play|poem|song|painting|picture|work|film|movie|device|machine|company|firm|theory|law|element|piece|opera|symphony|building|invention|discovery|first)|the first \p{L}+|der roman|das (?:buch|werk|bild|gemalde|gerat|lied|stuck)|die (?:oper|firma)|es|ihn)(?![\p{L}])/u;
const FULL = /(?<![\p{L}])(?:standard|regular|normal\w*|general|full|regelsatz|regelsteuersatz|allgemein\w*|voll\w*)(?![\p{L}])/u;
const MORE = /(?<![\p{L}])(?:lower|higher|taller|shorter|longer|deeper|smaller|larger|bigger|heavier|lighter|faster|slower|hotter|colder|older|younger|less|more|fewer|hoher|kleiner|grosser|niedriger|langer|kurzer|tiefer|schneller|langsamer|schwerer|leichter|alter|junger|weniger|mehr)(?![\p{L}])[^.;]{0,30}?(?<![\p{L}])(?:than|als)(?![\p{L}])|(?<![\p{L}])(?:(?:half|twice|double|a third|a quarter|a tenth|(?:two|three|four|five|ten) times) (?:of|that of|the size of|as \p{L}+ as|the)|compared (?:to|with)|as (?:tall|high|long|deep|big|large|heavy|fast|old|many) as|halb so \p{L}+ wie|doppelt so \p{L}+ wie|im vergleich zu)(?![\p{L}])/u;
// one word in two of its endings: price, prices; methane is not methanol
const same = (x, w) => { const stem = w.replace(/(?:es|en|e|s|n)$/, ''); return x.startsWith(stem) && /^(?:e|s|es|n|en|er|ern|em|ns|r|d|ed|ing|a|i)?$/.test(x.slice(stem.length)); };
const CLAUSE = /\s*(?:[;–—]|,(?!\d)| (?:but|while|whereas|although|though|and|aber|wahrend|und|sondern|mais|pero) )\s*/u, near = (a, b) => { if (a === b || Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 2 || a.startsWith(b) && /^(?:s|es|n|en|e)$/.test(a.slice(b.length)) || b.startsWith(a) && /^(?:s|es|n|en|e)$/.test(b.slice(a.length))) return false; const d = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return d[b.length] <= 2; };
// goal, sentence and value folded alike (small letters, no accents); words: [{ w, rx, land }] what the question names; lands(text): the countries a text names, as { cc }
export function speaksAgainst(goal, sentence, value, { words = [], lands = () => [] } = {}) {
  const g = String(goal), s = String(sentence), v = String(value ?? ''), at = v ? s.indexOf(v) : -1, parts = s.split(CLAUSE), mine = at < 0 ? s : parts.find((p) => p.includes(v)) || s;
  if (NOT.test(mine) && !BUT.test(mine) && !NOT.test(g)) return 'not: the sentence denies it';
  // an odd word in another clause speaks against the value too, unless the clause of the value says that it is the full one: "The standard VAT rate is
  // 20%, and reduced rates apply to food" answers the question, "6% VAT on food and basics as a reduced rate" does not
  for (const [asked, odd, why] of KIND) if (asked.test(g) && odd.test(s) && !odd.test(g)) { const m = odd.exec(mine) || (FULL.test(mine) ? null : odd.exec(s)); if (m && !g.includes(m[0].trim())) return `kind: ${why}`; }
  { const d = /^(?:who|wer) /.test(g) && DEED.find(([q]) => q.test(g)); if (d) { const m = d[1].exec(mine); if (m) {
    // what was invented stands right behind the verb, or before it where the sentence is turned round (was invented by): a word of the goal in a clause further on is not it
    const back = /(?:was|were|been|is|are|wurden?|ist|sind)(?: \p{L}+){0,2} $/u.test(mine.slice(0, m.index)) || /^\p{L}*(?:erfunden|geschrieben|gemalt|gebaut|erbaut|gegrundet)$/u.test(m[0]), thing = back ? mine : mine.slice(m.index + m[0].length).replace(/^ (?:of|der|des|von) /, ' ').split(/(?<![\p{L}])(?:which|that|who|whose|where|when|with|for|by|from|to|in|on|at|after|before|and|der|die|das|mit|fur|und)(?![\p{L}])|[,;:.]/u).find((x) => /\p{L}{3}/u.test(x)) || '';
    if (!words.some((w) => w.rx?.test(thing)) && !ITSELF.test(thing) && !(back && ITSELF.test(mine))) return 'deed: it is said of another thing'; } } }
  const years = (x) => new Set(x.match(/(?<![\d.,])(?:19|20)\d\d(?![\d.,]\d|\d)/g) || []), gy = years(g), sy = years(s); if (gy.size && sy.size && /\d/.test(v) && ![...gy].some((y) => sy.has(y))) return `year: it is of ${[...sy][0]}`;
  if (/\d/.test(v)) {
    const asked = new Set(lands(g).map((c) => c.cc)); if (asked.size === 1) { const here = lands(mine).map((c) => c.cc); if (here.length && !here.some((c) => asked.has(c))) return 'other: it is of another country'; }
    const m = MORE.exec(s); if (m && words.length) { const tail = s.slice(m.index + m[0].length), head = s.slice(0, m.index); if (at >= 0 && at < m.index + m[0].length && words.some((w) => w.rx.test(tail) && !w.rx.test(head))) return 'than: the value is of what it is compared with'; }
  }
  // a name the question has and the sentence has not, but one a letter or two beside it
  const toks = [...new Set(s.match(/[\p{L}]{4,}/gu) || [])]; for (const w of words) if (w.w.length > 4 && !w.land && !toks.some((x) => same(x, w.w))) { const t = toks.find((x) => near(x, w.w)); if (t) return `thing: ${t} is not ${w.w}`; }
  return null;
}
