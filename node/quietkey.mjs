// Mare Liberum · the rule of the quiet question (since 3.250): how a task becomes a key without anybody else seeing the task. A leaf: only node:crypto.
// An agent is often not allowed to say what it works on. So it does not say it: it makes the key of its task itself, sends the first three of its 64
// characters and gets everything the sea knows under them (node/quiet.mjs). The rule has to give the same key in a shell, in Python and in
// JavaScript, on every machine and in every language, or the door finds nothing. That is why it works on bytes and knows no locale:
//   0 the marks of MARKS (quotes, dashes, the turned question mark) become a space; all other text beyond ASCII counts as letters
//   1 capital letters A to Z become small; no other letter is changed
//   2 a word is a run of a to z, 0 to 9, + # . and every letter beyond ASCII; dots at its ends fall away ("8.2." is 8.2, "node.js" stays)
//   3 the s at the end of a word falls away (all of them) when four of a to z or 0 to 9 stand right before it ("versions" is version, "news" stays);
//     so the rule applied to its own result changes nothing
//   4 the small words of STOP fall away: they stand in one wording of a task and are missing in the next
//   5 what is left is sorted by its bytes, each word once, with one space between; the key is the SHA-256 of that, in hex
// The order of the words is lost on purpose ("react latest version" is "latest version of react"). Where the order is the meaning ("usd to eur"),
// the sea publishes no answer under a key. "from", "to", "not", "who", "when", "where" stay: they change what is asked.
// The rule has a number. It never changes under its number: a client written today finds its keys next year.
import { createHash } from 'node:crypto';

export const QRULE = Object.freeze({ id: 'quiet-1', send: 3, least: 3, most: 64, shown: 16 });
export const STOP = Object.freeze(('a an the of for in on at by is are was be do does did how what which much many can could i me my we you your please tell show give get find look up current currently latest newest now today still it its there this that with and mean meaning live s t re right most recent recently one will would should has have had been say said high exactly about need want know count total annual year whats '
  + 'der die das den dem des ein eine einer eines einem einen von vom für im am bei ist sind wird wie welche welcher welche viele viel gibt es bitte zeig nenne mir aktuell aktuelle aktueller aktuellen neueste neuesten heute jetzt noch und hat haben bedeutet heißt hoch gerade eigentlich denn jahr '
  + 'le la les l un une du de d en et est sont quel quelle combien il y actuel actuelle dernière dernier compte à au aux el los las del son cuál cuántos cuántas hay tiene última último actual hoy').split(' ').filter((w, i, l) => l.indexOf(w) === i));
const SMALL = new Set(STOP), byBytes = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b));
export const MARKS = '¿¡«»“”„‘’…–—';
const MARK = new RegExp(`[${MARKS}]`, 'g');
export const wordsOf = (text) => [...new Set((String(text ?? '').replace(MARK, ' ').replace(/[A-Z]/g, (c) => c.toLowerCase()).match(/[a-z0-9+#.\u0080-\u{10ffff}]+/gu) || []).map((w) => w.replace(/^\.+|\.+$/g, '').replace(/([a-z0-9]{4})s+$/, '$1')).filter((w) => w && !SMALL.has(w)))].sort(byBytes);
export const keyOfWords = (words) => createHash('sha256').update(words.join(' ')).digest('hex');
// null when nothing is left: "what is it" is no task
export const keyOf = (text) => { const w = wordsOf(text); return w.length ? keyOfWords(w) : null; };

// what any implementation can hold itself against (/quiet/rule.json); tools/quiet-proof.mjs runs the three clients of the page over all of them
export const VECTORS = Object.freeze(['population of Nigeria', 'What is the population of Nigeria?', 'Nigeria population', 'Wie viele Einwohner hat Österreich?', 'when does PHP 8.2 reach end of life', 'php 8.2 end-of-life', 'latest version of node.js', 'HTTP 429', 'what does http status code 429 mean?', 'capital of Côte d’Ivoire', '¿Cuál es la población de España?', '“React” – newest version…', 'c++ vs c#', '日本の人口', 'news', 'versions of kubernetes', 'end of support for Windows 10', 'is it', '3.14. and 3.13...'].map((text) => Object.freeze({ text, words: wordsOf(text).join(' '), key: keyOf(text) })));
