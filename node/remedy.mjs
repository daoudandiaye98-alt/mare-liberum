// Mare Liberum · the answer behind a question of a forum (since 3.257). Asked blind on 23 December 2026, the sea answered "nginx 413 request entity too large fix" with
// the title of a question on Stack Overflow, and "No module named 'cv2'" with somebody else's lament: it had found people with the same trouble and called that the
// answer. The Stack Exchange interface hands the answers over in the same call when it is asked for them (SEFILTER), so nothing more is opened. This leaf picks:
//   a question counts when at least half of what was asked stands in its title and three quarters of it in title, tags and answer, every number included
//   an answer counts when its asker accepted it or readers voted it above zero; the best question is the one that fits best, then the one whose answer has most votes
// What comes back is the answer as short Markdown under the title of its question, with its votes, its link and its licence (CC BY-SA 4.0 asks for both).
//   remedyOf(items, marks)   { title, link, accepted, score, line, text } or null
//   troubled(goal)          does the goal report something that went wrong, or ask how it is put right?
//   remedies(text)          does a passage say what to do about it?   laments(text)   or does it only say that somebody has the same trouble?
export const SEFILTER = '%21%29RbguYB6LbVfdcI0lErk6R62oUM2.KcC%29hrL'; // questions with title, link, tags, score and their answers (body, votes, accepted); made with /2.3/filters/create
// the named characters of Latin letters by their parts (&eacute; is e with an acute accent), and the few others that turn up in text
const MARK = { acute: '\u0301', grave: '\u0300', circ: '\u0302', uml: '\u0308', tilde: '\u0303', cedil: '\u0327', ring: '\u030a', caron: '\u030c' }, SIGNS = { szlig: 'ß', aelig: 'æ', AElig: 'Æ', oelig: 'œ', OElig: 'Œ', oslash: 'ø', Oslash: 'Ø', euro: '€', pound: '£', yen: '¥', copy: '©', reg: '®', deg: '°', middot: '·', bull: '•', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', bdquo: '„', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—', hellip: '…', times: '×', frac12: '½', sup2: '²', sup3: '³', iexcl: '¡', iquest: '¿' };
export const namedChar = (e) => { const m = /^([a-z])(acute|grave|circ|uml|tilde|cedil|ring|caron)$/i.exec(e); return m ? `${m[1]}${MARK[m[2].toLowerCase()]}`.normalize('NFC') : SIGNS[e] ?? null; };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" }, decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => ENT[e.toLowerCase()] ?? namedChar(e) ?? (/^#x/i.test(e) ? String.fromCodePoint(parseInt(e.slice(2), 16) || 32) : /^#/.test(e) ? String.fromCodePoint(Number(e.slice(1)) || 32) : m));
export const plainOf = (html, max = 2400) => { const t = decode(String(html || '').replace(/<pre[^>]*>\s*(?:<code[^>]*>)?([^]*?)(?:<\/code>)?\s*<\/pre>/gi, (_, c) => `\n\`\`\`\n${c.replace(/<[^>]+>/g, '').trim()}\n\`\`\`\n`).replace(/<code[^>]*>([^<]*)<\/code>/gi, '`$1`').replace(/<li[^>]*>/gi, '\n- ').replace(/<h\d[^>]*>/gi, '\n**').replace(/<\/h\d>/gi, '**\n').replace(/<(?:p|br|ul|ol|blockquote|hr)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/[\p{Cf}]/gu, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); return t.length > max ? `${t.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : t; };
const fold = (s) => String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss').toLowerCase();

const MEANS = /\b(?:meaning|what (?:is|are|does)|means?|bedeut\w*|was (?:ist|heisst)|difference|unterschied)\b/i;
const TROUBLE = /\berrors?\b|\w(?:error|exception)\b|\berr!|\bfatal:|\bexceptions?\b|\btraceback\b|\bcannot\b|\bcan['’]?t\b|\bfail(?:ed|ure|s|ing)?\b|\bunable to\b|\bnot found\b|\bno module named\b|\brefus(?:ed|ing)\b|\bdenied\b|\bnot working\b|\bdoes(?:n['’]t| not) work\b|\bis (?:not|undefined)\b|\bis present on the requested\b|\btoo large\b|\btimed? ?out\b|\bcrash\w*|\bfix(?:ing)?\b|\bsolve\b|\bfehler\w*|\bbehebe\w*|\bgeht nicht\b|\bfunktioniert nicht\b/i;
export const troubled = (goal) => TROUBLE.test(String(goal || '')) && !MEANS.test(String(goal || ''));
const REMEDY = /\b(?:solution|solved?|fix(?:ed|es)?|resolv\w+|workaround|instead|try|run|use|using|add(?:ing)?|set(?:ting)?|install\w*|change|replace|remove|update|upgrade|downgrade|increas\w+|enabl\w+|disabl\w+|configur\w+|make sure|ensure|restart|you (?:can|need|should|must|have)|needs? to|have to|has to|caused by|because|losung|losen|behebe\w*|setze|andere|erhohe|verwende\w*|nutze|type|press|click|open|choose|select|enter|execute|call|drucke|klicke|gib|wahle|offne)\b|```|`[^`]{4,}`/i;
const LAMENT = /\b(?:i am getting|i['’]m getting|i get\b|i got\b|i keep getting|getting (?:this|the|an|below|following)\b|i (?:have|['’]ve) tried|i tried|i am trying|i['’]m trying|please help|any help|help me|what (?:am|can|could|should|do) i|any ideas?|how (?:can|do|should) i|does anyone|has anyone|ich bekomme|bekomme ich|kann mir jemand)\b/i;
export const remedies = (text) => REMEDY.test(fold(text)), laments = (text) => LAMENT.test(String(text || ''));

// the words of the goal that must stand somewhere: beginnings of words, small and general ones left out, and its numbers
const GENERAL = /^(?:error|errors|erro|err|fix|fixe|solv|code|how|help|issue|problem|fata|exceptio|fehle|behebe|when|mean|way|get)$/;
// title: with the tags of the question. strict: a question that reports no trouble has to stand in the title almost whole: "sqlite maximum database size" is not "maximum number of rows in sqlite"
// (since 3.259) what is to be done with the thing: "how to find large files" got the answer for "quickly create a large file", every other word being the same. Two questions that name different
// deeds are two questions, however alike they are; a title that names several deeds needs only one of them to be asked for
const DEEDS = [/^(?:find|search|locat|list|show|check|detect|identif|display|print|view)/, /^(?:creat|generat|mak|build|writ|sav|export)/, /^(?:delet|remov|clean|clear|drop|uninstall|purg|eras)/, /^(?:add|append|insert|install|attach)/, /^(?:renam|chang|edit|updat|modif|replac|convert|chmod)/, /^(?:cop|clon|duplicat|download|fetch)/, /^(?:start|run|launch|enabl|execut|open)/, /^(?:stop|kill|disabl|terminat|cancel|abort|clos|exit)/, /^(?:read|pars|load|import)/, /^(?:undo|revert|restor|reset|recover)/, /^(?:count|sum(?!mar)|measur)/, /^(?:sort|order(?!ed))/, /^(?:merg|join|combin|concat)/, /^(?:split|slic|separat)/, /^(?:compar)/];
const deedsOf = (text) => { const s = new Set(); for (const w of fold(text).split(/[^\p{L}]+/u)) DEEDS.forEach((rx, i) => { if (rx.test(w)) s.add(i); }); return s; };
export const otherDeed = (asked, title) => { const a = deedsOf(asked), t = deedsOf(title); return a.size > 0 && t.size > 0 && ![...a].some((x) => t.has(x)); };
function fits(title, all, { words, figures }, strict = false) { const w = words.filter((x) => !GENERAL.test(x)), t = fold(title), a = fold(all), n = w.length || 1; if (figures.some((f) => !new RegExp(`(?<![\\d.])${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\d)`).test(a))) return 0; const inT = w.filter((x) => t.includes(x)).length / n, inA = w.filter((x) => a.includes(x)).length / n; return inT >= (strict ? 0.75 : 0.5) && inA >= 0.75 ? inT + inA / 2 : 0; }
// the beginning of the answer, without a greeting or the name of a source before it: whoever answers says the main thing first, and a sentence out of the middle turned some answers round
function lineOf(text, max = 300) { const flat = text.replace(/```\n?/g, ' ').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim(), cuts = flat.split(/(?<=[.!?:])\s+(?=[\p{Lu}`$#-])/u); let i = 0; while (i < cuts.length - 1 && i < 3 && (/^(?:hi|hello|hey|source|update\w*|edit\w*|note|disclaimer|tl;?dr|ps|thanks?|well|ok|yes|no|i (?:had|faced|ran into|got|was facing|also|was having|experienced))\b/i.test(cuts[i]) && !/`/.test(cuts[i]))) i++; const s = cuts.slice(i).join(' ').replace(/^(?:source|update\w*|edit\w*): ?\S+ /i, ''); return s.length > max ? `${s.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : s; }
// the best answer of one question: { id, score, accepted, text, line }, or null where none was voted for or accepted
export function answerOf(q) { const a = (q?.answers || []).filter((x) => x?.body && (x.is_accepted || x.score > 0)).sort((x, y) => (y.score + (y.is_accepted ? 3 : 0)) - (x.score + (x.is_accepted ? 3 : 0)))[0]; if (!a) return null; const text = plainOf(a.body); return text.length < 20 ? null : { id: a.answer_id, score: a.score, accepted: !!a.is_accepted, text, line: lineOf(text) }; }
// what a forum is asked: the words of the trouble. "fix" in the question led past the answer 439 people had voted for, to one about a fix that did not work
export const askForum = (words) => { const l = String(words || '').split(/\s+/).filter((w) => !/^(?:fix|fixe[sd]?|fixing|solve[ds]?|solution|issue|problem|help|how|to|fehler|beheben|lösen|lösung|please)$/i.test(w)); return l.length > 1 ? l.join(' ') : String(words || ''); };
// rows of the search that carry such an answer ("Answer (439 votes, accepted; nginx, php): …", with the tags of its question): the one that fits the goal best, or null. rows: [{ title, url, body }]
const VOTED = /^Answer \((\d+) votes(, accepted)?(?:; ([^)]{0,120}))?\): /;
// goal: the question itself, for its deed (marks leave "find" and "show" out)
export function votedOf(rows, marks, strict = false, goal = '') {
  let best = null; for (const r of rows || []) { const m = VOTED.exec(r.body || ''); if (!m) continue; if (strict && otherDeed(goal, r.title)) continue; const t = `${r.title} ${m[3] || ''}`, fit = fits(t, `${t} ${r.body}`, marks, strict); if (!fit) continue; const rank = fit * 4 + Math.log10(1 + Number(m[1])) + (/`/.test(r.body) ? 0.4 : 0) + (m[2] ? 0.3 : 0); if (!best || rank > best.rank) best = { rank, row: r, votes: Number(m[1]), accepted: !!m[2], line: r.body.slice(m[0].length) }; }
  return best;
}
// marks: { words, figures } of the goal, as marksOf of node/sonarjudge.mjs reads them
export function remedyOf(items, marks) {
  let best = null;
  for (const q of Array.isArray(items) ? items : []) {
    const a = answerOf(q); if (!a) continue; const title = decode(String(q.title || '')).trim(), { text } = a, fit = fits(`${title} ${(q.tags || []).join(' ')}`, `${title} ${(q.tags || []).join(' ')} ${text}`, marks); if (!fit) continue;
    const rank = fit * 4 + Math.log10(1 + Math.max(0, a.score)) + (/`/.test(text) ? 0.4 : 0) + (a.accepted ? 0.3 : 0); if (!best || rank > best.rank) best = { rank, title, link: `${String(q.link || '').split('?')[0]}#${a.id}`, accepted: a.accepted, score: a.score, line: a.line, text: `# ${title}\n\n${text}\n\nSource: ${String(q.link || '').split('?')[0]} (answer ${a.id}, ${a.score} votes${a.accepted ? ', accepted by the asker' : ''}; CC BY-SA 4.0)` };
  }
  if (!best) return null; const { rank, ...out } = best; return out;
}
