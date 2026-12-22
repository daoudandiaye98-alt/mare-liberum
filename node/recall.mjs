// Mare Liberum · finding a note again (since 3.251, OMEGA-05). A mind of a few hundred notes is asked in other words than it was written in. Two voices speak:
//   meaning   node/sense.mjs: the same word, the same meaning in four languages, a word that looks alike
//   wording   the reader's own order (node/readmodes.mjs): how rare a word is, three words in a row, a name as it is written, a figure where the question wants one
// Alone each misses what the other hears; the sum of both, each against its own best, found the right paragraph among the first five more often than either
// (tools/recall-wide.mjs, questions of strangers). No model, nothing leaves the node, a few hundredths of a second for 300 notes.
import { rank } from './sense.mjs';
import { ranked1, askedOf } from './readmodes.mjs';
export const RECALL = Object.freeze({ least: 0.05, wording: 0.25 });
// texts: strings, or { text, tag }. Best first: [{ i, s }], s from 0 to 2
export function recall(question, texts, { least = RECALL.least } = {}) {
  const q = String(question || ''), T = texts.map((t) => (typeof t === 'string' ? { text: t } : t)), a = new Array(T.length).fill(0), b = new Array(T.length).fill(0), asked = askedOf(q); if (!T.length || !q.trim()) return [];
  for (const x of rank(q, T.map((t) => (t.tag ? `${t.text} ${t.tag}` : t.text)), { least: 0 })) a[x.i] = x.s;
  if (asked.size) for (const x of ranked1(T.map((t, order) => ({ text: String(t.text || ''), heading: t.tag ? [String(t.tag)] : [], order, page: 0, tokens: Math.max(20, Math.ceil(String(t.text || '').length / 4)) })), q, asked)) b[x.order] = x.score || 0;
  const top = Math.max(...b) || 1; return T.map((_, i) => ({ i, s: a[i] + b[i] / top, m: a[i], w: b[i] / top })).filter((x) => x.m >= least || x.w >= RECALL.wording).sort((x, y) => y.s - x.s || x.i - y.i).map(({ i, s }) => ({ i, s }));
}
