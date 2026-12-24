// Mare Liberum · a long page is searched whole (since 3.261). The reader hands out 60,000 characters of a page; a question asked of it (mode=focused, evidence_only, structured) was asked of
// those alone. In RFC 9110 the answer to "what may Retry-After hold" stands behind character 200,000: the cut gave another passage and did not say that five sixths had never been looked at.
// Now the whole text of a long page stays in memory for an hour beside the reader's own copy, and the question goes over all of it, in a helper beside the node, so that nobody waits for it.
// What was not searched is said. Kept: texts of public pages by their address, never a question and never who asked.
import { aside } from './aside.mjs';
import { readMode } from './readmodes.mjs';

export const LONG = Object.freeze({ over: 60_000, most: 1_500_000, all: 12_000_000, pages: 40, ms: 3600e3, helperMs: 8000 });
export function createLong({ clock = Date.now } = {}) {
  const at = new Map(); let sum = 0; const drop = (k) => { const v = at.get(k); if (v) { at.delete(k); sum -= v.text.length; } };
  return {
    keep(url, text) { const k = String(url || ''), t = String(text || '').slice(0, LONG.most); drop(k); if (!k || t.length <= LONG.over) return false; at.set(k, { text: t, until: clock() + LONG.ms }); sum += t.length; while (at.size > LONG.pages || sum > LONG.all) drop(at.keys().next().value); return at.has(k); },
    get(url) { const k = String(url || ''), v = at.get(k); if (!v) return null; if (v.until < clock()) { drop(k); return null; } at.delete(k); at.set(k, v); return v.text; },
    get size() { return at.size; }, get chars() { return sum; },
  };
}
export const long = createLong();
// the cut of one read page. r: the reader's answer; o: { mode, q, budget }; run: the helper beside the node
export async function modeOf(r, o, { store = long, run = aside } = {}) {
  if (!r.truncated) return readMode(r, o); const text = store.get(r.final || r.url), part = (why) => ({ ...readMode(r, o), searched: `the first ${LONG.over.toLocaleString('en-US')} characters of the page: ${why}` }); if (!text) return part(/pdf/.test(r.type || '') ? 'the reader takes no more of a PDF' : 'the rest was not kept');
  try { const m = await run(new URL('./readmodes.mjs', import.meta.url).href, 'readMode', [{ markdown: text, title: r.title, final: r.final, url: r.url }, o], { ms: LONG.helperMs }); return m.mode === 'full' ? { ...m, markdown: r.markdown, searched: `all ${text.length.toLocaleString('en-US')} characters; no passage fits, here are the first ${LONG.over.toLocaleString('en-US')}` } : { ...m, ...(m.whole ? { whole: `the page is ${text.length.toLocaleString('en-US')} characters long; mode=full gives its first ${LONG.over.toLocaleString('en-US')}` } : {}), searched: `all ${text.length.toLocaleString('en-US')} characters of the page` }; } catch { return part('the page is too long to be searched whole in time'); }
}
// (for /research) what a long page says to several questions, out of the whole of it; null when the whole is not here or takes too long
export async function forQuestions(r, qs, { store = long, run = aside } = {}) { const text = r?.truncated ? store.get(r.final || r.url) : null; if (!text) return null; try { return (await run(new URL('./readmodes.mjs', import.meta.url).href, 'forAll', [text, qs, { title: r.title }], { ms: LONG.helperMs })) || null; } catch { return null; } }
// for the tools that hand a page over cut to a question (POST /search in the forms of others)
export async function cutLong(r, question, opts) { const m = await modeOf(r, { mode: 'focused', q: question }, opts); return m.mode === 'focused' ? `(Cut to the question: ${m.tokens} of ${m.tokens_of_page} tokens${m.searched ? `, from ${m.searched}` : ''}. Ask without a question for the page.)\n\n${m.markdown}` : r.markdown; }
