// Mare Liberum · what speaks against calling a line the answer (since 3.262, order OMEGA III, L1.2). A leaf: it imports nothing.
// A hundred questions nobody had asked before (docs/omega2/blind/set-7.json, 25 December 2026) got 68 right answers and 16 wrong ones, and a wrong one is worse
// than none: the agent stops looking. Read one by one, the wrong lines were of nine kinds, and none of them was about its subject. Each is named here with
// the reason an agent is told; the text stays in the answer, only nobody calls it the answer any more:
//   echo        the line says the question again under other names ("need: … · topic: …")
//   feed        the line is the head of a feed, with the address of the query in it
//   figure      a limit, a fee, a share or a year was asked for, and the line holds none
//   office      who holds an office was asked for, and the line names the deputy, the former one or a term that is over
//   turned      from A to B was asked for, and the page says from B to A
//   opposite    find was asked for, and the page says remove; installed, and it says available
//   number      an error with a number of its own (413), and neither the page nor the line knows that number
//   thin        a forum's answer to another question: its title holds less than half of what was asked
//   chatter     somebody tells what happened to him, or announces his own thing
//   subject     when was X founded, and the sentence says when Y was
// What the maker of a fact says itself, and what two places say independently, never comes here (stage verified, node/sonarjudge.mjs).
const fold = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ß/g, 'ss');
const COMMON = new Set('a an the of in on at to for from by with and or is are was were be been do does did how what which who whose when where why can could should i you my your it its this that as into not no than then der die das den dem des ein eine einen einem einer und oder ist sind war waren wie was wer wann wo welche welcher welches von vom zu zum zur im am auf fur mit le la les de du des un une et est sont que quel quelle el los las un una es son cual quien command commands query property method function way best use using show get code error example list string'.split(' '));
const stem = (w) => (w.length > 4 ? w.replace(/(?:ings?|ed|es|s|en|e)$/, '') : w), wordsOf = (s) => (fold(s).match(/[\p{L}\d][\p{L}\d+#.]*[\p{L}\d+#]|[\p{L}\d]/gu) || []);
const keysOf = (s) => [...new Set(wordsOf(s).filter((w) => !COMMON.has(w)))];
const holds = (text, w) => { const s = stem(w); return s.length < 3 ? new RegExp(`(?<![\\p{L}\\d])${s.replace(/[.+#]/g, '\\$&')}(?![\\p{L}\\d])`, 'u').test(text) : text.includes(s); };

const FIGURE = /(?<![\p{L}])(?:rate limits?|limits?|maximum|minimum|max|min|quota|how (?:many|much|long|big|large|old)|size of|half[- ]life|halbwertszeit|threshold|freibetrag|freigrenze|schwelle|höchst\p{L}*|percentage|percent|share of|anteil|quote)(?![\p{L}])/iu, FEE = /(?<![\p{L}])(?:fees?|charges?|commission|gebühr\p{L}*|kosten|provision|cuota|frais)(?![\p{L}])/iu;
const YEAR = /(?<![\p{L}])(?:what year|which year|in welchem jahr|year (?:the|when|in which|of)|jahr (?:der|des|in dem))(?![\p{L}])/iu, TROUBLE = /error|exception|failed|failure|cannot|can't|unable|denied|refused|fehler|reached|exceeded/i, CODE = /\bE[A-Z]{4,}\b/;
const OFFICE = /^(?:who|wer)(?:['’]s| is| ist| leads| heads)?\s+(?:the |der |die )?(?:current )?((?:managing |executive |general |federal |prime )?(?:director|president|minister|chancellor|chair\p{L}*|secretary|ceo|governor|head|king|queen|pope|mayor|\p{L}*kanzler\p{L}*|\p{L}*präsident\p{L}*|\p{L}*minister\p{L}*|chef\p{L}*|generalsekretär\p{L}*|vorsitzende\p{L}*|bürgermeister\p{L}*))(?![\p{L}])/iu;
const LESSER = /(?:deputy|vice|former|ex|assistant|acting|interim|then|first|stellvertret\p{L}*|vize|ehemalig\p{L}*|fruher\p{L}*)[\s-]+(?:\p{L}+\s+){0,2}/u;
const PAIRS = [[/\b(?:find|show|list|get|display|detect|identify|count|check|search)\b|finde|anzeigen/, /\b(?:remove|delete|drop|eliminate|dedup\w*|get rid)\b|entfern|losch/], [/\binstalled\b/, /\bavailable\b/], [/\bpush\w*\b/, /\b(?:clon\w+|pull\w*|fetch\w*)\b/], [/\benabl\w+\b/, /\bdisabl\w+\b/], [/\bencod\w+\b/, /\bdecod\w+\b/], [/\bencrypt\w*\b/, /\bdecrypt\w*\b/], [/\binstall\b/, /\buninstall\w*\b/], [/\bimport\w*\b/, /\bexport\w*\b/], [/\bstart\w*\b/, /\bstop\w*\b/], [/\bincrease\w*\b/, /\b(?:decrease|reduce)\w*\b/], [/\bcompress\w*\b/, /\b(?:de|un)compress\w*\b/], [/\bupload\w*\b/, /\bdownload\w*\b/], [/\bcreate\w*\b/, /\b(?:delete|destroy|drop)\w*\b/]];
const opposed = (goal, title) => PAIRS.some(([a, b]) => { for (const [p, q] of [[a, b], [b, a]]) if (p.test(goal) && !q.test(goal) && q.test(title) && !p.test(title)) return true; return false; });
// "string to datetime" against "datetime object to a string": the same two words, the other way round
export function turned(goal, title) {
  const m = /(\p{L}[\p{L}\d+#.]*)(?:\s+(?:object|file|files|format|value|type|array|column))?\s+(?:to|into|in|zu|nach)\s+(?:an?\s+|the\s+)?(\p{L}[\p{L}\d+#.]*)/u.exec(fold(goal)); if (!m || !/convert|parse|cast|turn|change|transform|umwandel|to\b/.test(fold(goal)) || COMMON.has(m[1]) && m[1] !== 'string') return false;
  const t = fold(title), i = t.search(new RegExp(`(?<![\\p{L}])${m[1].replace(/[.+#]/g, '\\$&')}`, 'u')), k = t.search(new RegExp(`(?<![\\p{L}])${m[2].replace(/[.+#]/g, '\\$&')}`, 'u')); return i >= 0 && k >= 0 && k < i && /\s(?:to|into|in|zu|nach)\s/.test(t.slice(k, i));
}
const CHATTER = /^\W*(?:show|ask|tell|launch) hn\b|\b\d+ points? and \d+ comments?\b|^\W*(?:i|we|my|our|hi|hello|hey|dear|thanks|ich|wir|hallo)\b(?!\W*(?:\w+\W+){0,2}(?:recommend|suggest|would use|use|solved|fixed|had to|managed))/i;
const PASSIVE = /^(.*?)(?<![\p{L}])(?:was|were|wurde|wurden|fue|fut)(?![\p{L}])(.*)$/u, PRONOUN = /^\W*(?:it|she|he|they|this|er|sie|es|dies\p{L}*)\W*$/u;

// goal: what was asked · line: what would be called the answer · title, source, by: the page it stands on · voted: a forum's answer
// → the reason in words an agent can use, or null
export function doubtOf({ goal, line, title = '', source = '', voted = false, made = false, body = '' }) {
  const g = fold(goal), raw = String(line ?? ''), l = fold(raw), head = fold(title), all = `${head} ${l} ${fold(body)}`, trouble = TROUBLE.test(goal) || CODE.test(goal), keys = keysOf(goal); if (!l.trim()) return null;
  if (/search_query=|arxiv\.org\/api\/\w|<feed|xmlns=/.test(l)) return 'a work named in the list: this is the head of the list';
  if (/(?:^|· |; )(?:[\w.]+\.)?(?:need|ask|topic|query|label|understood\.\w+): /.test(l)) { const said = l.replace(/(?:^|(?<=[·;] ))[\w.]+: /g, ''), fresh = keysOf(said).filter((w) => !/^\w{8,12}$/.test(w) || !/\d/.test(w)).filter((w) => !holds(g, w)); if (fresh.length < 2) return 'an answer: this says the question again'; }
  if (/\bdoi (?:of|for|von|zu)\b/.test(g) && !/10\.\d{4}/.test(g) && /[?&](?:search|query)=/.test(source) && keys.filter((w) => !/^(?:doi|paper|article|study|\d+)$/.test(w)).length < 4) return 'the work itself: these words are a topic, not a title. Ask with its full title';
  if (!made && YEAR.test(goal) && !/\b(?:1\d{3}|20\d\d)\b/.test(l)) return 'the year itself';
  if (!made && !trouble && FEE.test(goal) && !/\d\s?%|[$€£¥]\s?\d|\d[\d.,]*\s?(?:eur|usd|euro|dollar|cent|gbp|percent|prozent|free|kostenlos)/.test(l) && !/\bfree of charge|kostenlos|no fees?\b/.test(l)) return 'the fee itself, with its number';
  if (!made && !trouble && FIGURE.test(goal) && !(l.match(/(?<![\p{L}\d.,])\d[\d.,]*/gu) || []).some((x) => !g.includes(x.replace(/[.,]+$/, ''))) && !/\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve|unlimited|no limit|ein|zwei|drei|vier|funf|sechs|zehn|unbegrenzt)\b/.test(l)) return 'the number that was asked for';
  const office = OFFICE.exec(goal)?.[1]; if (office) { const o = fold(office).split(' ').pop(), rx = new RegExp(`(?<![\\p{L}])${LESSER.source}${o}`, 'u'); if (!LESSER.test(`${g} `) && rx.test(l)) return `who is ${office} now: the line names a deputy, a former or an acting one`; if (new RegExp(`${o}[^.;·]{0,90}\\b(?:from|von|between)\\b[^.;·]{0,20}(?:19|20)\\d\\d[^.;·]{0,12}(?:to|until|bis|–|-)\\s?(?:19|20)\\d\\d`, 'u').test(l)) return `who is ${office} now: the term the line names is over`; }
  if (!voted && CHATTER.test(raw)) return 'a source that states it: this is somebody\'s own story or announcement';
  if (/^(?:when|wann|cuando|quand)\b/.test(g) || YEAR.test(goal)) { const m = PASSIVE.exec(l.split(/(?<=[.!?])\s/)[0]); if (m && !made) { const own = keys.filter((w) => !/^(?:founded|established|built|signed|introduced|launched|gegrundet|gebaut|eingefuhrt|unterzeichnet|invented|erfunden|created|born|geboren|year|jahr)$/.test(w) && !/^\d+$/.test(w)), near = m[1].slice(-90); if (own.length && !PRONOUN.test(near) && near.trim() && own.filter((w) => new RegExp(`(?<![\\p{L}])${stem(w).replace(/[.+#]/g, '\\$&')}`, 'u').test(near)).length * 2 < own.length) return 'a sentence about this: it says when something else was'; } }
  if (voted || head) {
    if (head && turned(goal, title)) return 'the way asked for: the page goes the other way round';
    if (head && opposed(g, head)) return 'what was asked for: the page is about the opposite';
  }
  if (voted) {
    const own = trouble ? (g.match(/(?<![\p{L}\d.])\d{3,}(?![\p{L}\d.])/gu) || []) : []; if (own.some((x) => !all.includes(x))) return `${own.find((x) => !all.includes(x))}: the answer found is about another case`;
    const n = keys.filter((w) => holds(head, w)).length; if (head && keys.length > 2 && (n / keys.length < 0.5 || (keys.length > 3 && keys.filter((w) => !holds(all, w)).length > 1))) return 'an answer to this question: the one found answers another one';
  }
  return null;
}
