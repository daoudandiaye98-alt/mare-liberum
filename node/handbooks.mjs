// Mare Liberum · the handbooks (since 3.282): a question that names a product goes to what its maker wrote, not to a general search.
// On 29 December 2026 we paid agents of strangers to ask the brain one question they had met at work and to look it up themselves in the same turn. Of 65 pairs their own search was better
// in 51 and ours in 2. Nearly all of these questions named a product (Taskmarket 13, Node.js 9, x402, Solana, MCP, Cloudflare), and the right answer stood on a page of its handbook. The
// brain never got there: the open search engines it may use hardly know such pages, and then it opened the encyclopedia.
// The makers have solved the finding themselves. Many publish one file for agents, llms.txt, with every page of the handbook, its address and a line about it; many more keep a file for the
// search field of their own site (node/sitesearch.mjs), and Mozilla one table per feature that says since when a browser has it (node/sincewhen.mjs). This module knows where the files of some
// 270 makers lie (config/handbooks.json, made by tools/handbooks-build.mjs), reads the one a question names, and says which pages speak of it. Those are read, by the mind (node/mind.mjs) and
// for whoever asks here:
//   GET /handbooks?q=<question>      the pages of the named maker's handbook that fit best, and with read=1 the passage of the first
//   GET /handbooks.json              every maker, its words, the address of its index
// What is kept: the index of a maker for a day, in memory. Never a question, never who asked.
// A leaf: get(url, { ms, max }) → { status, text, url } is handed in.
import { readFileSync } from 'node:fs';
import { createFullText, termsOf, titleKey } from './fulltext.mjs';
import { asksSupport, compatOf, featureOf } from './sincewhen.mjs';

export const HANDBOOKS = Object.freeze({ path: '/handbooks', data: '/handbooks.json', format: 'mare.handbooks/1', dayMs: 24 * 3600e3, againMs: 10 * 60e3, ms: 2200, most: 48, rows: 12_000, bytes: 2_600_000, nested: 2, top: 4, pieces: 4, atOnce: 6, q: 400, small: 8, least: 0.12, clear: 0.45 });
let file = null; export const bookList = () => (file ||= JSON.parse(readFileSync(new URL('../config/handbooks.json', import.meta.url), 'utf8')));
// the first pages of the makers without an index for agents (title and address), counted with the list: who looks at the page of such a maker sees them at once, and no crawler makes us fetch a search file
let begin = null; const firstRows = (id) => { try { begin ||= JSON.parse(readFileSync(new URL('../config/handbooks-first.json', import.meta.url), 'utf8')); } catch { begin = {}; } return Object.hasOwn(begin, id) ? begin[id].map(([title, url]) => ({ title, url })) : null; };
const list = (x) => (Array.isArray(x) ? x : []), lower = (s) => String(s ?? '').toLowerCase();
// words of a text: "getMultipleAccounts" is get, multiple, accounts and the whole; "eth_getLogs" too
const STOP = new Set('a an the of in on at for to and or by with from as is are was were be been it its this that these those there here do does did done can could should would may might must will how what which who when where why many much long far than then into out up down over under per each any all some one two no not only same own you your i me my we our they their he she his her if so such about after before between during through using use used get gets got set sets need needs needed want wants find tell say says mean means meaning called call name named does value values current latest new exactly exact really actually please was wie viele viel was ist sind der die das den dem ein eine einen und oder mit von für auf im zu zum zur bei wann wo warum welche welcher welches kann'.split(' '));
const END = /(?:ing|ed|ion|er|or|ment|al|able|e)$/, cutEnd = (w) => w.replace(END, (x, at) => (at > 3 ? '' : x));
const stem = (w) => (w.length < 5 || /\d/.test(w) ? w : cutEnd(cutEnd(w.replace(/if(?:ications?|ied|ies|iers?)$/, 'ify').replace(/ies$/, 'y').replace(/(?:sses|shes|ches|xes)$/, (x) => x.slice(0, -2)).replace(/([^s])s$/, '$1')))); // versioning, versions and version are one word
export function tokens(s) {
  const out = []; for (const raw of String(s ?? '').normalize('NFKC').match(/[\p{L}\p{N}][\p{L}\p{N}_]*/gu) || []) { const whole = raw.toLowerCase(), parts = raw.replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2').replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2').replace(/_/g, ' ').toLowerCase().split(' ').filter(Boolean); if (parts.length > 1) out.push(whole.replace(/_/g, '')); for (const p of parts) out.push(stem(p)); }
  return out;
}
// what a question means and a handbook calls otherwise: whoever asks how many are allowed wants the page about limits. Counts less than a word that was said
const MEANS = [[/\b(?:how (?:many|much|large|big|long)|max(?:imum)?|at most|up to|limits?|caps?|capped|quotas?|allow(?:ed|s)?|exceed\w*|too (?:many|large|long)|rate.?limit\w*|free)\b/i, 'limits quotas'], [/\b(?:costs?|prices?|priced|pricing|fees?|charged?|charges|billed|billing|free tier|pay)\b/i, 'pricing fees billing'], [/\b(?:addresses|address|contract|deployed)\b/i, 'addresses contracts deployments'],
  [/\b(?:errors?|status(?: code)?|fails?|failed|failing|code \d{3,5}|\b[45]\d\d\b)\b/i, 'errors troubleshooting status'], [/\b(?:latest|current|newest|which) (?:\w+ ){0,4}versions?\b|\bversion string\b/i, 'versioning versions releases'], [/\b(?:env(?:ironment)?(?: var\w*)?)\b/i, 'environment variables configuration'], [/\b(?:install\w*|set ?up|get(?:ting)? started)\b/i, 'installation quickstart'], [/\b(?:auth\w*|sign(?:ed|ing)? in|log ?in|api key|token)\b/i, 'authentication keys'], [/\b(?:refund\w*|withdraw\w*|payout\w*|settle\w*)\b/i, 'withdrawals payouts settlement']];
export const meant = (q, have) => [...new Set(MEANS.filter(([re]) => re.test(q)).flatMap(([, w]) => tokens(w)))].filter((w) => !have.includes(w));
// the words as they were said, for a search file that keeps stems of its own (Sphinx, node/sitesearch.mjs); "Executor.map" stays one name
export const spoken = (q, names = []) => { const own = new Set(names.filter((n) => !/[_.]/.test(n)).flatMap((n) => lower(n).split(/[ -]+/))), said = [...new Set(lower(q).match(/[\p{L}_][\p{L}\p{N}_]*(?:\.[\p{L}_][\p{L}\p{N}_]*)*/gu) || [])].filter((w) => w.length > 1 && !STOP.has(w) && !own.has(w)), more = [...new Set(MEANS.filter(([re]) => re.test(q)).flatMap(([, w]) => w.split(' ')))].filter((w) => !said.includes(w)); return [...said.slice(0, 16).map((w) => ({ w, f: 1 })), ...more.slice(0, 6).map((w) => ({ w, f: 0.3 }))]; };
// (since 3.283) of a name in several words only what stands in the maker's own name is taken out: "GitHub Actions maximum workflow file size" is still about actions, "the Messages API" about messages. And words that
// every question for a number has ("default", "maximum", "number") find no page while there is another one. whole: in the text itself they count, for there "at most" and "up to" stand beside the number
const SOFT = new Set(tokens('default maximum max minimum min number'));
export const asked = (q, names = [], name = '', whole = false) => { const own = new Set(name ? tokens(name) : names.flatMap(tokens)), all = [...new Set(tokens(q))], left = all.filter((w) => w.length > 1 && !STOP.has(w) && !own.has(w)), firm = left.filter((w) => !SOFT.has(w)); return firm.length && !whole ? firm : left.length ? left : all.filter((w) => !STOP.has(w)); };

// ------------------------------------------------------------------ the file of a maker: "- [title](address): what stands there", under headings
export function rowsOf(text, at) {
  const out = [], seen = new Set(); let under = '';
  const put = (title, address, more) => { let u; try { u = new URL(address, at); } catch { return; } if (u.protocol !== 'https:' || u.username || /\.(?:png|jpe?g|svg|gif|webp|zip|pdf|mp4|json|ya?ml)$/i.test(u.pathname)) return; u.hash = ''; if (seen.has(u.href) || out.length >= HANDBOOKS.rows) return; seen.add(u.href);
    out.push({ title: title.replace(/[*`[\]]/g, '').trim().slice(0, 160), url: u.href, what: more.replace(/^[\s:–—*|-]+|[\s*|]+$/g, '').replace(/[*`]/g, '').slice(0, 260), under, index: /(?:^|\/)(?:llms[\w-]*\.txt|_llms\/[\w/-]+\.txt)$/.test(u.pathname) }); };
  for (const l of String(text ?? '').slice(0, HANDBOOKS.bytes).split('\n')) {
    // (since 3.283) GitHub hands out the list of all its pages as plain paths, one on a line
    if (l[0] === '/' && l.length < 300 && /^\/[\w@.~%+-]+(?:\/[\w@.~%+-]+)+$/.test(l.trim())) { const w = l.trim().split('/').slice(2).map((x) => x.replace(/[-_]+/g, ' ')); under = w.slice(0, -1).join(' › ').slice(0, 80); put(w.at(-1)[0].toUpperCase() + w.at(-1).slice(1), l.trim(), w.length > 1 ? w.slice(0, -1).join(' › ') : ''); continue; }
    const h = /^#{1,6}\s+(.{1,160})/.exec(l); if (h && !/\]\(/.test(l)) { under = h[1].replace(/[#*`]/g, '').trim().slice(0, 80); continue; }
    // some write a page as "- Its title: https://address" without brackets
    if (!l.includes('](')) { const y = /^\s*(?:[-*+]|\d+[.)])\s+([^\n]{2,200}?)\s*(?::|–|—|\s-)\s+<?(https:\/\/[^\s<>)\]]+)>?\s*(.{0,260})$/.exec(l); if (y) put(y[1], y[2].replace(/[.,;]$/, ''), y[3]); continue; } const m = [...l.matchAll(/\[((?:[^[\]\n]|\[[^[\]\n]*\]){1,220})\]\(\s*<?([^\s)>]+)>?(?:\s+"[^"]*")?\s*\)/g)];
    m.forEach((x, i) => put(x[1], x[2], l.slice(x.index + x[0].length, m[i + 1]?.index ?? l.length)));
  }
  return out;
}
// every word of the file with the rows it stands in and what it counts there: in the title 3, in the address 2, elsewhere 1
export function shelf(rows) {
  const post = new Map(), sizes = rows.map((r) => Math.max(1, new Set(tokens(r.title)).size));
  rows.forEach((r, i) => { const w = new Map(), put = (s, n) => { for (const t of tokens(s)) if (!(w.get(t) >= n)) w.set(t, n); }; put(`${r.what} ${r.under}`, 1); let p = ''; try { p = decodeURIComponent(new URL(r.url).pathname); } catch { p = r.url; } put(p.replace(/\.(?:md|mdx|html?|txt)$/, ''), 2); put(r.title, 3); for (const [t, n] of w) { let l = post.get(t); if (!l) post.set(t, l = []); l.push(i, n); } });
  return { rows, post, sizes };
}
// the rows that speak of what is asked, the best first. sure: how much of the question, by weight, the row holds; a word that stands on every page weighs next to nothing
const ASIDE = /(?:^|\/)(?:changelog|release-notes?|releases?|blog|migration|migrate|archive|v\d+[\d.]*|legacy|deprecated|pricing|careers|community|examples?|showcase|glossary)(?:[/.]|$)/i;
export function rank({ rows, post, sizes }, words, { n = HANDBOOKS.top, also = [] } = {}) {
  const N = rows.length || 1, terms = [...words.map((w) => [w, 1]), ...also.filter((w) => !words.includes(w)).map((w) => [w, 0.45])], idf = terms.map(([w, f]) => { const l = post.get(w); return f * (l ? Math.log(1 + N / (l.length / 2)) : f === 1 ? Math.log(1 + N) * 0.6 : 0); }), all = idf.slice(0, words.length).reduce((a, b) => a + b, 0) || 1, s = new Map();
  terms.forEach(([w], k) => { const l = post.get(w); if (l) for (let j = 0; j < l.length; j += 2) { const x = s.get(l[j]) || { s: 0, c: 0, t: 0 }; x.s += idf[k] * (l[j + 1] === 3 ? 2.2 : l[j + 1] === 2 ? 1.5 : 1); x.c += idf[k]; if (l[j + 1] === 3) x.t++; s.set(l[j], x); } });
  // a handbook that keeps its old editions has the same page many times: the newest stands for all of them, a draft for none
  const l = [...s].map(([i, x]) => ({ ...rows[i], sure: Math.min(1, x.c / all), s: x.s * (0.35 + 0.65 * Math.min(1, x.c / all)) * (1 + 0.5 * (x.t / sizes[i])) * (ASIDE.test(rows[i].url) && !rows[i].chosen && !words.some((w) => /^(?:changelog|releas|migrat|pric|deprecat|exampl|glossary)/.test(w)) ? 0.55 : 1) })).sort((a, b) => b.s - a.s || a.url.length - b.url.length).slice(0, n * 6), editions = new Map();
  for (const r of l) { const e = EDITION.exec(r.url), k = e ? r.url.replace(EDITION, '/*/') : r.url, was = editions.get(k); if (!was) editions.set(k, { r, e: e?.[1] || '' }); else if (e && (was.e === 'draft' || (e[1] !== 'draft' && e[1].localeCompare(was.e, 'en', { numeric: true }) > 0))) { was.r = { ...r, s: Math.max(r.s, was.r.s) }; was.e = e[1]; } }
  return [...editions.values()].map((x) => x.r).sort((a, b) => b.s - a.s || a.url.length - b.url.length).slice(0, n);
}
const EDITION = /\/(draft|\d{4}-\d{2}-\d{2}|v?\d+(?:\.(?:\d+|x))*)\//;
// (since 3.283) a maker who keeps each edition of his text under its date: what an older one says may be over. "Which header names the session" was answered from the MCP edition of 2025-11-25, and since that of 2026-07-28 there are
// no sessions. The newest edition stands first, an older one behind it and with its date, and the one a question names before all
const DATED = /\/(\d{4}-\d{2}-\d{2})\//, NAMES_DAY = /(?<![\d-])(20\d\d-\d\d-\d\d)(?![\d-])/;
export function newestEdition(rows) { const n = new Map(); for (const r of rows) { const e = DATED.exec(r.url)?.[1]; if (e) n.set(e, (n.get(e) || 0) + 1); } const l = [...n].filter(([, k]) => k >= 5).map(([e]) => e).sort(); return l.length > 1 ? l[l.length - 1] : null; }
export function byEdition(rows, q, newest) {
  if (!newest) return rows; const want = NAMES_DAY.exec(String(q || ''))?.[1] || newest, is = (r) => DATED.exec(r.url)?.[1]; if (!rows.some((r) => { const e = is(r); return e && e !== want; })) return rows;
  return rows.map((r) => { const e = is(r); return !e || e === want ? r : { ...r, s: r.s * 0.5, title: /\bedition\b/.test(r.title) ? r.title : `${r.title} (edition ${e}, ${e < want ? 'an older one' : 'a newer one'})` }; }).sort((a, b) => b.s - a.s);
}

// whole: the searcher of the whole texts (node/fulltext.mjs); null leaves it at the indexes
// (since 3.283) a question for a number nobody may pass is answered on the page where the maker lists his limits, and the title of that page holds none of its words: "What is the maximum number of items in a
// DynamoDB transaction" stands in "Constraints in Amazon DynamoDB". That page is read beside the best two
const LIMITED = /\b(?:max(?:imum)?|limits?|limited|quotas?|at most|up to|largest|longest|biggest|highest|how (?:many|much|large|big|long|often)|size of|per (?:second|minute|hour|day|month))\b|\b(?:höchst\w*|maximal\w*|grenzen?|wie (?:viele|lange|groß|oft))\b/i, LISTED = /\b(?:quotas?|limits|rate limit|limitations|constraints)\b/i, PLAINLY = new Set(['and', 'the', 'of', 'for', 'in', 'on', 'an', ...tokens('quota quotas limit limits limitation limitations constraint constraints service services amazon aws api rate in for of the and on an account resource resources plan plans usage your default')]);
export function limitPages(rows, q, words = [], says = []) {
  if (!LIMITED.test(q)) return []; const own = new Set(says.flatMap((x) => tokens(x))), said = new Set(tokens(q).filter((w) => !STOP.has(w) && !SOFT.has(w) && !PLAINLY.has(w))), l = []; for (const r of rows) { if (r.index || !LISTED.test(r.title) || ASIDE.test(r.url)) continue; const t = tokens(r.title), hit = t.filter((w) => words.includes(w)).length; let at = ''; try { at = decodeURIComponent(new URL(r.url).pathname); } catch {} l.push([t.filter((w) => !own.has(w) && !PLAINLY.has(w) && !words.includes(w)).length - hit * 0.7 - new Set(tokens(at.replace(/[/.-]+/g, ' ')).filter((w) => said.has(w) && !t.includes(w))).size * 0.6, r]); } return l.sort((a, b) => a[0] - b[0] || a[1].url.length - b[1].url.length).slice(0, 2).filter(([x]) => x < 2).map(([, r]) => r);
}
export function createHandbooks({ books = [], at = null, get, now = () => Date.now(), log = () => {}, whole = undefined } = {}) {
  const full = whole === undefined ? createFullText({ get, now, log }) : whole;
  const word = (w, api = false) => `(?<![\\p{L}\\p{N}_])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '[ -]')}(?![\\p{L}\\p{N}_]${api ? '' : '|\\.(?=[\\p{L}])'})`; // api: "numpy.bool" speaks of NumPy, "stripe.com" not of Stripe's handbook
  const all = list(books).map((b) => ({ ...b, host: new URL(b.at).hostname.replace(/^www\./, ''), loose: new Set((b.near ? b.says.filter((w) => !/[ .\d]|^use[a-z]{4,}$/.test(w)) : []).map(lower)) })), byId = new Map(all.map((b) => [b.id, b]));
  // the pattern of a maker is made when the first word of one of his names stands in a question, not before: hundreds of them at once would hold the node for a third of a second at its first question
  const names = (b) => (b.re ||= new RegExp([...b.says].sort((x, y) => y.length - x.length).map((w) => word(w, !!b.sphinx)).join('|'), 'iu')), beside = (b) => (b.nearby ||= new RegExp(b.near.map((w) => word(w)).join('|'), 'iu')), heads = new Map(), WORDS = /[\p{L}\p{N}_]+/gu; for (const b of all) for (const w of b.says) for (const k of (lower(w).match(WORDS) || []).slice(0, 1)) heads.set(k, (heads.get(k) || new Set()).add(b));
  const kept = new Map(), busy = new Map(), st = { asked: 0, named: 0, found: 0, opened: 0, failed: 0 };
  // which makers a question names: a name that means nothing else first, then in the order they stand. (since 3.283) A board for paid work goes before the tools it works with: "how old must a GitHub account be at
  // Frantic" is a question about the rules of Frantic
  function named(q, most = 2) {
    const t = String(q ?? '').slice(0, HANDBOOKS.q), out = [], here = new Set((lower(t).match(WORDS) || []).flatMap((w) => [...(heads.get(w) || [])])); for (const b of all) { if (!here.has(b)) continue; const m = names(b).exec(t); if (!m) continue; const w = lower(m[0]), doubt = b.loose.has(w); if (doubt && !beside(b).test(t.slice(0, m.index) + ' '.repeat(m[0].length) + t.slice(m.index + m[0].length))) continue; out.push({ b, at: m.index, doubt, long: m[0].length, exact: /^\s*(?:version|v)?\s*\d+\.\d/i.test(t.slice(m.index + m[0].length)) }); } // "which NumPy goes with Numba 0.61.2" is a question about Numba
    // "Claude Code" is not also "Claude", "react native" not also "react": the longer name at the same place stands alone
    return out.filter((x) => !out.some((y) => y !== x && y.at <= x.at && y.at + y.long >= x.at + x.long && y.long > x.long)).sort((x, y) => !!y.b.alone - !!x.b.alone || x.doubt - y.doubt || y.exact - x.exact || x.at - y.at).slice(0, most).map((x) => x.b);
  }
  // one file, once a day; after a failure not again for ten minutes, and what was read before stands as long
  // a maker without an index: its few long pages stand in the list itself, or it is searched by its own search file alone (sphinx, bare). more: pages an index leaves out
  const asRows = (l) => list(l).map(([title, url, what]) => ({ title, url, what, under: '', index: false })), written = new Map(all.filter((b) => b.rows || b.sphinx || b.bare).map((b) => [b.at, { t: 0, shelf: shelf(asRows(b.rows)), small: null }])), more = new Map(all.filter((b) => b.more).map((b) => [b.at, asRows(b.more).map((r) => ({ ...r, chosen: true }))]));
  // a maker whose file names hardly a page: the pages of its site (they come a little later than the file), by the words of their addresses ("https://402index.io/verify" for the question about its verification file)
  async function siteRows(at, have) {
    let r = null; try { r = await get(new URL('/sitemap.xml', at).href, { ms: 10_000, max: 600_000 }); } catch {} if (r?.status !== 200 || !/<urlset/i.test(r.text || '')) return []; const host = new URL(at).hostname, out = [];
    for (const [, u0] of r.text.matchAll(/<loc>\s*([^<\s]{8,300})\s*<\/loc>/gi)) { let u; try { u = new URL(u0.replace(/&amp;/g, '&')); } catch { continue; } u.hash = ''; const parts = u.pathname.split('/').filter(Boolean); if (u.hostname !== host || u.protocol !== 'https:' || !parts.length || parts.length > 4 || u.search || have.has(u.href) || parts.some((p) => /^[\da-f-]{16,}$|^\d+$|^0x/i.test(p))) continue; have.add(u.href); out.push({ title: parts.at(-1).replace(/\.(?:html?|md)$/, '').replace(/[-_]+/g, ' '), url: u.href, what: '', under: parts.slice(0, -1).join(' '), index: false, site: true }); if (out.length >= 300) break; }
    return out;
  }
  function open(url) {
    if (written.has(url)) return Promise.resolve(written.get(url));
    const c = kept.get(url); if (c && now() - c.t < (c.shelf ? HANDBOOKS.dayMs : HANDBOOKS.againMs)) { kept.delete(url); kept.set(url, c); return Promise.resolve(c.shelf ? c : null); } if (busy.has(url)) return busy.get(url).then((x) => x || (c?.shelf ? c : null)); if (busy.size >= HANDBOOKS.atOnce) return Promise.resolve(c?.shelf ? c : null);
    const p = (async () => { let r = null; try { r = await get(url, { ms: 8000, max: HANDBOOKS.bytes }); } catch (e) { log('mare_handbooks', e?.message); } const text = r?.status === 200 && r.text && !/^\s*<(?:!doctype|html)/i.test(r.text) ? r.text : null; if (!text) { st.failed++; kept.set(url, { ...(c || {}), t: c?.shelf ? now() - HANDBOOKS.dayMs + HANDBOOKS.againMs : now() }); return c?.shelf ? c : null; }
      st.opened++; const rows = [...rowsOf(text, r.url || url), ...(more.get(url) || [])]; const x = { t: now(), shelf: shelf(rows), small: rows.filter((y) => !y.index).length < HANDBOOKS.small && !rows.some((y) => y.index) ? { url: r.url || url, text: text.slice(0, 40_000) } : null }; kept.set(url, x); while (kept.size > HANDBOOKS.most) kept.delete(kept.keys().next().value); if (x.small) siteRows(x.small.url, new Set(rows.map((y) => y.url))).then((l) => { if (l.length) x.shelf = shelf([...rows, ...l]); }, () => {}); return x; })().finally(() => busy.delete(url));
    busy.set(url, p); return p;
  }
  const inTime = (p, ms) => new Promise((ok) => { const t = setTimeout(() => ok(null), Math.max(0, ms)); t.unref?.(); Promise.resolve(p).then((v) => { clearTimeout(t); ok(v); }, () => { clearTimeout(t); ok(null); }); });
  // the pages of one book that speak of the question. A maker with many products keeps an index of indexes: the one or two that fit are opened too
  // (since 3.282) and out of the whole text of the handbook, where the maker publishes it: the pieces that speak of the question, with their page, before the pages the index names. Cloudflare keeps a
  // whole text for each of its products beside the index of that product
  const FULLS = /\/llms\.txt$/, clean = (u) => u.replace(/\.(?:mdx?|html)$/, '').replace(/\/(?:index)?$/, '');
  async function look(b, q, { n = HANDBOOKS.top, ms = HANDBOOKS.ms } = {}) {
    const end = now() + ms, words = asked(q, b.says, b.name), also = meant(q, words), index = byIndex(b, q, { n, ms }); const near = (b.with || []).map((id) => byId.get(id)).filter((x) => x?.full); if (!full || !(b.full || b.fulls || b.sphinx || near.length)) return index;
    const told = asked(q, b.says, b.name, true), terms = termsOf(q, told, meant(q, told)), of = async (id, url, at) => { const x = await inTime(open(at), end - now()); return full.ask({ id, url, titles: () => (x ? x.shelf.rows.filter((r) => !r.index).map((r) => [titleKey(r.title), r.url]) : []) }, terms, { ms: end - now(), n: HANDBOOKS.pieces }); };
    if (b.sphinx) { const table = b.compat && asksSupport(q), got = (await inTime(full.ask({ id: b.id, url: b.file || `${b.at}searchindex.js` }, spoken(table ? featureOf(q) : q, b.compat ? ['mdn'] : b.says), { ms, n, dir: !!b.dir, at: q.match(/(?<![\d.])\d+(?:\.\d+)+/g) || [] }), ms)) || []; const rows = editions(b, q, got.map((r) => ({ title: r.title, url: r.url, book: b.id, name: b.name, sure: r.sure, s: r.s }))); if (!table || !rows.length) return rows; const c = await inTime(compatOf(rows[0], q, { get }), end - now()); return c ? [{ ...c, book: b.id, name: b.name, sure: rows[0].sure, s: 10 + rows[0].s, piece: true }, ...rows] : rows; }
    const pieces = near.length ? Promise.all(near.map((x) => of(x.id, x.full, x.at).then((l) => (l || []).map((r) => ({ ...r, by: x }))))).then((l) => l.flat().sort((a, c) => c.s - a.s).slice(0, HANDBOOKS.pieces)) : b.full ? of(b.id, b.full, b.at) : (async () => { const x = await inTime(open(b.at), ms), into = x ? rank(x.shelf, words, { n: n * 3, also }).filter((r) => r.index && FULLS.test(r.url)).slice(0, 1) : []; return into.length ? of(`${b.id}:${new URL(into[0].url).pathname}`, into[0].url.replace(FULLS, '/llms-full.txt'), into[0].url) : null; })();
    const [pages, got] = await Promise.all([index, inTime(pieces, ms)]), found = (got || []).map((r) => ({ title: r.title, url: r.url || b.full, book: r.by?.id || b.id, name: r.by?.name || b.name, sure: r.sure, s: 10 + r.s, text: r.text, piece: true })), at = new Set(found.map((r) => clean(r.url)));
    const dated = [...found, ...pages.filter((r) => !at.has(clean(r.url)))]; return dated.some((r) => DATED.test(r.url)) ? byEdition(dated, q, newestEdition((await inTime(open(b.at), Math.max(50, end - now())))?.shelf.rows || [])) : dated;
  }
  // "in Blender 4.5": a site that keeps every edition under an address of its own has the page of that edition. It is read first, the newest one after it. ed: "latest>{xy}" says how the maker writes it
  const editions = (b, q, rows) => {
    if (!b.ed || !rows.length) return rows; const v = b.says.map((w) => new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s+(?:version|release|v))?\\s*v?(\\d+(?:\\.\\d+){1,3})`, 'iu').exec(q)?.[1]).find(Boolean); if (!v) return rows;
    const [from, to] = b.ed.split('>'), seg = to.replace('{xy}', v.split('.').slice(0, 2).join('.')).replace('{v}', v), old = b.at.replace(new RegExp(`/${from}/`), `/${seg}/`); return old === b.at ? rows : [...rows.slice(0, 2).filter((r) => r.url.startsWith(b.at)).map((r) => ({ ...r, title: `${r.title} (edition ${seg})`, url: old + r.url.slice(b.at.length), s: r.s * 1.2 })), ...rows].slice(0, HANDBOOKS.top + 1);
  };
  async function byIndex(b, q, { n = HANDBOOKS.top, ms = HANDBOOKS.ms } = {}) {
    const end = now() + ms, left = () => end - now(), said = asked(q, b.says, b.name), also = meant(q, said), x = await inTime(open(b.at), ms); if (!x) return []; const alias = new Set(b.says.flatMap(tokens)), known = said.filter((w) => !alias.has(w) || x.shelf.post.has(w)), words = known.length ? known : said; /* another way to write the maker's name that his own pages do not use is no word of the question */ const tell = (r) => ({ title: r.title, url: r.url, what: r.what || undefined, book: b.id, name: b.name, sure: Math.round(r.sure * 100) / 100, s: r.s });
    // a short file is a text of its own: it stands first, except where one of its pages plainly speaks of the question
    if (x.small) { const l = rank(x.shelf, words, { n: 3, also }).map(tell), clear = l.filter((r) => r.sure >= HANDBOOKS.clear); return [...clear, { title: `${b.name}: what its maker tells agents`, url: x.small.url, book: b.id, name: b.name, sure: 0.5, s: 1, text: x.small.text }, ...l.filter((r) => !clear.includes(r))].slice(0, n); }
    const best = rank(x.shelf, words, { n: n * 3, also }), into = best.filter((r) => r.index).slice(0, HANDBOOKS.nested), pages = best.filter((r) => !r.index); const lists = [...limitPages(x.shelf.rows, q, words, b.says)]; const more = into.length && left() > 150 ? (await Promise.all(into.map((r) => inTime(open(r.url), left()).then((y) => (y ? lists.push(...limitPages(y.shelf.rows, q, words, [...b.says, r.title]).slice(0, 1)) && 0 || rank(y.shelf, words.filter((w) => !new Set(tokens(r.title)).has(w)), { n, also }).filter((p) => !p.index).map((p) => ({ ...p, s: p.s * 1.15 })) : []))))).flat() : [];
    const seen = new Set(), out = [...pages, ...more].filter((r) => r.sure >= HANDBOOKS.least && !seen.has(r.url) && seen.add(r.url)).sort((a, c) => c.s - a.s).slice(0, n), add = lists.filter((r) => !out.slice(0, n - 1).some((y) => y.url === r.url)).slice(0, 2).map((r) => ({ ...r, sure: 0.5, s: (out[1]?.s || out[0]?.s || 1) * 0.99 })); if (!out.length && !add.length && b.rows) return x.shelf.rows.slice(0, 1).map((r) => tell({ ...r, sure: 0.3, s: 1 })); return (add.length ? [...out.filter((r) => !add.some((y) => y.url === r.url)).slice(0, Math.max(2, n - add.length)), ...add].sort((a, c) => c.s - a.s) : out).map(tell);
  }
  const turns = (a, b) => a.flatMap((r, i) => (b[i] ? [r, b[i]] : [r])).concat(b.slice(a.length)); // "which NumPy goes with Numba" names two makers, and either may know
  return {
    size: all.length, pages: all.reduce((a, b) => a + (b.pages || 0), 0), at, all, get: (id) => byId.get(id) || null, named,
    // → [{ title, url, what, book, name, sure, text? }]; hosts: addresses somebody already thought of (the plan of the mind), so a maker that is not named is known by its site
    async pages_for(q, { hosts = [], n = HANDBOOKS.top, ms = HANDBOOKS.ms } = {}) {
      st.asked++; const by = named(q), h = list(hosts).map((u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } }).filter(Boolean); for (const b of all) if (by.length < 2 && !by.includes(b) && h.some((x) => x === b.host || (x.endsWith(`.${b.host}`) && b.host.split('.').length > 2))) by.push(b); if (!by.length) return []; st.named++;
      const got = await Promise.all(by.map((b) => look(b, q, { n, ms }))), of = (l, piece) => l.filter((r) => !!r.piece === piece), out = by.length === 1 ? got[0] : [...of(got[0], true).slice(0, 3), ...of(got[1], true).filter((r) => r.sure >= 0.5).slice(0, 2), ...turns(of(got[0], false), of(got[1], false).filter((r) => r.sure >= 0.45)).slice(0, n)]; if (out.length) st.found++; return out.map(({ s: _s, ...r }) => r);
    },
    // what stands in the index of one maker, as it is written there
    async rows(id, ms = 5000) { const b = byId.get(id); if (b && (b.sphinx || b.bare)) { const l = firstRows(b.id); if (l || !full) return l || []; } if (b && full && (b.sphinx || b.bare)) return full.pages({ id: b.id, url: b.full || b.file || `${b.at}searchindex.js` }, { ms, dir: !!b.dir }); const x = b && await inTime(open(b.at), ms); return x ? x.shelf.rows : []; },
    look: (id, q, o) => (byId.has(id) ? look(byId.get(id), q, o).then((l) => l.map(({ s: _s, ...r }) => r)) : Promise.resolve([])),
    stats: () => ({ ...st, in_memory: kept.size, ...(full ? { whole: full.stats() } : {}) }), stop: () => full?.stop?.(),
  };
}
