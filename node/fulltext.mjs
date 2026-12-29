// Mare Liberum · the whole handbook (since 3.282): not only the index of a maker, but every word of it.
// Some 130 of the 179 makers whose index stands in config/handbooks.json publish a second file for agents, llms-full.txt: the text of all their pages in one. An index knows what a page is
// called; the answer to "how many tasks does one list request return at most" stands in the middle of a page that is called API Reference. On 29 December 2026 the brain found no answer to
// 17 of 65 questions of strangers' agents, and for nine of them the sentence stood in such a file.
// So the file of the maker a question names is fetched once a day, cut at its headings, and searched word by word; the three or four pieces that speak of the question go to whoever asked,
// each with the page it stands on. Nothing of it is written to a disk or kept beyond a day, and nothing of the question is kept at all.
// Such a file has up to 17 million letters. The node has one thread that answers everybody, so the text lives in a helper of its own (node/fulltext-worker.mjs) with a memory of its own;
// what was asked for longest ago goes when that is full, and a helper that falls over is started again with the next question.
//   createFullText({ get, helper }) → { ask({ id, url, titles }, terms, { ms }) → [{ title, url, text, sure }] or null while it is not there yet, stats() }
// A leaf. get(url, { ms, max }) → { status, text, url }; helper: false keeps everything in this thread (proofs, and places without helpers).
import { Worker } from 'node:worker_threads';
import { kindOf, sectionsBook, sphinxBook, titlesBook, findSphinx, firstPages } from './sitesearch.mjs';

export const FULL = Object.freeze({ most: 17_000_000, hold: 40_000_000, least: 3000, dayMs: 24 * 3600e3, againMs: 30 * 60e3, getMs: 45_000, askMs: 2600, top: 4, perPage: 3, piece: 2400, small: 240, shown: 2600, window: 420, sure: 0.3, heapMb: 512 });
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), plain = (s) => String(s ?? '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\{#[\w-]+\}/g, '').replace(/[*`_#[\]]/g, '').replace(/\s+/g, ' ').trim(), titleKey = (s) => plain(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export { titleKey };

// ------------------------------------------------------------------ what is looked for
// words that say the same in a handbook. A question asks for the maximum, the page says "up to 100"
const SAME = { maximum: ['max', 'at most', 'up to', 'limit', 'cap'], max: ['maximum', 'at most', 'up to', 'limit'], minimum: ['min', 'at least'], min: ['minimum', 'at least'], limit: ['max', 'maximum', 'up to', 'at most', 'quota'], environ: ['env'], env: ['environment'], paramet: ['param', 'argument'], fee: ['cost', 'charge', 'price'], cost: ['price', 'fee', 'charge'], price: ['cost', 'fee', 'pricing'], timeout: ['time-out', 'times out', 'time out'], decim: ['base unit', 'atomic'], unit: ['decimals'], delet: ['remov'], remov: ['delet'], repositor: ['repo'], authentic: ['auth'], config: ['configur', 'setting'], withdraw: ['payout'], payout: ['withdraw'] };
const sort = (w) => (/^[a-z]{4,}$/.test(w) ? (w.endsWith('y') ? `${esc(w.slice(0, -1))}(?:y|ie)[a-z]*` : `${esc(w)}[a-z]*`) : `${esc(w)}(?:e?s)?(?![a-z0-9])`);
// words: the stems of what is asked (node/handbooks.mjs), also: what is meant besides. Names written with a capital inside, a line or a dot ("eth_getLogs", "maxDuration", "llms.txt") are looked for as they stand and weigh most
export function termsOf(q, words, also = []) {
  const names = [...new Set((String(q).match(/[A-Za-z_$][\w$]*(?:[.-][\w$]+)*/g) || []).filter((w) => w.length > 3 && (/_|[a-z][A-Z]|\d/.test(w) || /[a-z]\.[a-z]/i.test(w))))].slice(0, 6), inName = new Set(names.map((n) => n.toLowerCase().replace(/[^a-z0-9]/g, '')));
  return [...names.map((n) => ({ p: `${esc(n)}(?![A-Za-z0-9_])`, f: 1.6 })), ...words.filter((w) => !inName.has(w)).slice(0, 14).map((w) => ({ p: [sort(w), ...(SAME[w] || []).map((s) => (/\s/.test(s) ? esc(s) : sort(s)))].join('|'), f: 1 })), ...also.filter((w) => !words.includes(w)).slice(0, 8).map((w) => ({ p: sort(w), f: 0.3 }))];
}

// ------------------------------------------------------------------ the file, cut into pages and pieces
// how makers mark where a page begins: "Source: https://…" under its title (most of them), "URL: …", front matter with url or canonical, a line with the source. Where nothing marks it the title of
// a first or second heading is looked up in the index of the maker (titles: title → address); what is found nowhere stays with the address of the file
const MARK = /^(?:---\s+\[Document source\]\((https?:\/\/[^)\s]+)\)|(?:\*\*)?(?:Source|URL|source_url|url|canonical(?:_url)?|source)(?:\*\*)?:(?:\*\*)?\s*["'<]?((?:https:\/)?\/[^\s"'>]+))/, HEAD = /^(#{1,4})\s+(\S.*)$/, FENCE = /^\s*(?:```|~~~)/;
export function cutBook(text, at, titles = null) {
  const pages = [], secs = [], len = text.length, abs = (u) => { try { const x = new URL(u, at); x.hash = ''; return x.protocol === 'https:' ? x.href.replace(/\.mdx?$/, (m) => m) : null; } catch { return null; } };
  let marks = 0; for (let i = 0, n = 0; i < len && n < 400_000; n++) { let e = text.indexOf('\n', i); if (e < 0) e = len; if (e - i < 400 && /^[-*SUuc]/.test(text[i]) && MARK.test(text.slice(i, e))) marks++; i = e + 1; if (marks > 2) break; }
  const byMark = marks > 2, path = ['', '', '', '']; let page = -1, start = 0, fence = false, h1At = -9, h1 = '', line = 0, from = 0, inAt = -9, inTitle = '', inFrom = 0;
  const title = () => pages[page]?.title || '', close = (end) => { if (end - start > 0 && text.slice(start, Math.min(end, start + 400)).trim()) secs.push({ a: start, b: end, page, head: path.filter(Boolean).filter((h, i, l) => l.indexOf(h) === i && h !== title()).join(' › ').slice(0, 180) }); start = end; };
  for (let i = 0; i < len; line++) {
    let e = text.indexOf('\n', i); if (e < 0) e = len; const l = e - i < 600 ? text.slice(i, e).replace(/\r$/, '') : '', c = l[0];
    // a program that is never closed would swallow every page behind it: a title with its source under it ends each program
    if (fence && byMark) { if (c === '#' && l[1] === ' ') { inAt = line; inTitle = plain(l.slice(2)).slice(0, 120); inFrom = i; } else if (inAt >= 0 && line - inAt <= 3 && MARK.test(l)) { fence = false; h1At = inAt; h1 = inTitle; from = inFrom; } }
    if (FENCE.test(l)) fence = !fence;
    else if (!fence && byMark && (c === '-' || c === '*' || c === 'S' || c === 'U' || c === 'u' || c === 'c' || c === 's') && MARK.test(l)) {
      const m = MARK.exec(l), u = abs(m[1] || m[2]); if (u && pages[page]?.url !== u) { const mine = line - h1At <= 3; if (mine) { if (start < from) close(from); start = from; } else close(i); page = pages.push({ title: mine ? h1 : '', url: u }) - 1; path.fill(''); }
    } else if (!fence && c === '#') { const m = HEAD.exec(l); if (m) { const n = m[1].length, t = plain(m[2]).slice(0, 120); if (n === 1) { h1At = line; h1 = t; from = i; if (byMark) { if (page >= 0 && !pages[page].title) pages[page].title = t; } else { const u = titles?.get(titleKey(t)); if (u || !titles?.size) { close(i); page = pages.push({ title: t, url: u || at }) - 1; path.fill(''); } } } else if (n === 2 && !byMark && titles?.has(titleKey(t))) { close(i); page = pages.push({ title: t, url: titles.get(titleKey(t)) }) - 1; path.fill(''); }
      if (i - start >= FULL.small && start !== i) close(i); path[n - 1] = t; for (let k = n; k < 4; k++) path[k] = ''; } }
    else if (!l.trim() && !fence && i - start > FULL.piece) close(i);
    if (i - start > FULL.piece * 3) close(i); // a table or a program without one empty line
    i = e + 1;
  }
  close(len); return { pages, secs, chars: len, marked: byMark };
}

// ------------------------------------------------------------------ the search
// every place where a word of the question stands, in one run over the text; then each piece by how many of the words it holds, how rare they are, how near they stand to each other
// and whether its headings name them
export function findIn(text, book, terms, { n = FULL.top, sure = FULL.sure } = {}) {
  const { secs, pages } = book, K = terms.length; if (!K || !secs.length) return []; const re = new RegExp(`(?<![A-Za-z0-9])(?:${terms.map((t) => `(${t.p})`).join('|')})`, 'gi'), hits = new Map(); let s = 0;
  for (let m, k = 0; (m = re.exec(text)) && k < 400_000; k++) { while (s < secs.length && secs[s].b <= m.index) s++; if (s >= secs.length) break; let g = 1; while (g <= K && m[g] === undefined) g++; let h = hits.get(s); if (!h) hits.set(s, h = []); if (h.length < 400) h.push(m.index, g - 1); if (!m[0].length) re.lastIndex++; }
  const df = new Array(K).fill(0); for (const h of hits.values()) { const seen = new Set(); for (let j = 1; j < h.length; j += 2) seen.add(h[j]); for (const k of seen) df[k]++; }
  const N = secs.length, idf = terms.map((t, k) => t.f * Math.log(1 + (N - df[k] + 0.5) / (df[k] + 0.5))), full = idf.reduce((a, w, k) => a + (terms[k].f < 1 ? 0 : w), 0) || 1, avg = Math.max(200, book.chars / N), one = terms.map((t) => new RegExp(`(?<![A-Za-z0-9])(?:${t.p})`, 'i')), out = [];
  for (const [i, h] of hits) {
    const x = secs[i], tf = new Array(K).fill(0); for (let j = 1; j < h.length; j += 2) tf[h[j]]++; const dl = (x.b - x.a) / avg; let v = 0, held = 0; for (let k = 0; k < K; k++) if (tf[k]) { v += idf[k] * (tf[k] * 2.2) / (tf[k] + 1.2 * (0.3 + 0.7 * Math.min(4, dl))); if (terms[k].f >= 1) held += idf[k]; } if (!held) continue;
    out.push({ i, v: v * (0.35 + 0.65 * held / full), held });
  }
  out.sort((a, b) => b.v - a.v); for (const r of out.slice(0, 60)) {
    const x = secs[r.i], h = hits.get(r.i), t = `${pages[x.page]?.title || ''} ${x.head}`; let named = 0, by = 0; const pt = pages[x.page]?.title || '', size = Math.max(1, (pt.match(/[\p{L}\p{N}]{3,}/gu) || []).length); for (let k = 0; k < K; k++) { if (one[k].test(t)) named += idf[k]; if (one[k].test(pt)) by++; } const share = Math.min(1, by / size); // a page called Withdrawals is the page about withdrawals
    // the piece of the piece where most of it stands together
    let best = 0, where = h[0]; for (let j = 0; j < h.length; j += 2) { const seen = new Set(); let w = 0; for (let q = j; q < h.length && h[q] - h[j] < FULL.window; q += 2) if (!seen.has(h[q + 1])) { seen.add(h[q + 1]); w += idf[h[q + 1]]; } if (w > best) { best = w; where = h[j]; } }
    r.s = (r.v + (0.8 + 0.8 * share) * named) * (0.65 + 0.35 * Math.min(1, best / full)); r.where = where; r.sure = Math.min(1, (r.held + Math.min(named, full - r.held) * 0.5) / full);
  }
  const l = out.slice(0, 60).sort((a, b) => b.s - a.s), per = new Map(), same = new Set(), got = []; for (const r of l) { const x = secs[r.i], p = pages[x.page], k = `${p?.url || ''}|${p?.url && !/\/llms[\w-]*\.txt$/.test(p.url) ? '' : x.head.split(' › ')[0]}`; if (r.sure < sure || (per.get(k) || 0) >= FULL.perPage || r.s < l[0].s * 0.35) continue; const body = pieceOf(text, x, r.where), twin = body.slice(0, 400); if (same.has(twin)) continue; same.add(twin); per.set(k, (per.get(k) || 0) + 1); got.push({ title: [p?.title, x.head].filter(Boolean).join(' › ').slice(0, 200), url: x.u || p?.url || '', text: body, sure: Math.round(r.sure * 100) / 100, s: Math.round(r.s * 100) / 100 }); if (got.length >= n) break; } return got;
}
// at most so many letters, begun at a line before the place where the words stand together
function pieceOf(text, x, where) { let a = x.a, b = x.b; if (b - a > FULL.shown) { a = Math.max(x.a, Math.min(where - Math.round(FULL.shown * 0.35), x.b - FULL.shown)); if (a > x.a) { const e = text.indexOf('\n', a); if (e > 0 && e < where) a = e + 1; } b = Math.min(x.b, a + FULL.shown); } return text.slice(a, b).replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim(); }

// ------------------------------------------------------------------ the shelf in the helper: the texts, the one asked for longest ago goes first
export function createShelf({ hold = FULL.hold } = {}) {
  const books = new Map(); const size = () => [...books.values()].reduce((a, b) => a + b.size, 0); // the words of a site take about three times their file as objects
  return {
    put(id, raw, at, titles) { const kind = kindOf(raw), book = kind === 'sphinx' ? sphinxBook(raw, at) : kind === 'titles' ? titlesBook(raw, at) : kind === 'sections' ? sectionsBook(raw, at) : cutBook(raw, at, titles ? new Map(titles) : null), text = kind === 'text' ? raw : book.text; delete book.text; books.delete(id); books.set(id, { text, book, size: book.kind === 'sphinx' ? raw.length * 3 : text.length }); const gone = []; while (books.size > 1 && size() > hold) { const k = books.keys().next().value; books.delete(k); gone.push(k); } return { pages: book.pages.length, pieces: book.secs.length, gone }; },
    ask(id, terms, o) { const b = books.get(id); if (!b) return null; books.delete(id); books.set(id, b); return b.book.kind === 'sphinx' ? findSphinx(b.book, terms.filter((t) => t.w), o) : findIn(b.text, b.book, terms.filter((t) => t.p), o); },
    pages: (id, n, dir) => (books.has(id) ? firstPages(books.get(id).book, n, dir) : null), drop: (id) => books.delete(id), ids: () => [...books.keys()], size,
  };
}

// ------------------------------------------------------------------ the node's side
export function createFullText({ get, now = () => Date.now(), helper = true, log = () => {}, hold = FULL.hold } = {}) {
  const state = new Map(), busy = new Map(), st = { asked: 0, found: 0, loaded: 0, failed: 0, fell: 0, ms: null }; let w = null, inside = helper ? null : createShelf({ hold }), n = 0; const waits = new Map();
  const fall = (why) => { if (!w) return; const old = w; w = null; st.fell++; state.clear(); for (const f of waits.values()) f(null); waits.clear(); log('mare_fulltext', `the helper is gone: ${why}`); old.terminate().catch(() => {}); };
  const start = () => { if (w || inside) return; try { w = new Worker(new URL('./fulltext-worker.mjs', import.meta.url), { workerData: { hold }, resourceLimits: { maxOldGenerationSizeMb: FULL.heapMb } }); w.unref(); const me = w; w.on('message', (m) => { const f = waits.get(m.n); if (f) { waits.delete(m.n); f(m.err ? null : m.ok); if (m.err) log('mare_fulltext', m.err); } }); w.on('error', (e) => { if (w === me) fall(e?.message); }); w.on('exit', () => { if (w === me) fall('it ended'); }); } catch { inside = createShelf({ hold }); } };
  // a call into the helper; one that does not come back in time counts as nothing, and a helper that is silent for half a minute is let go
  const tell = (op, args, ms) => { start(); if (inside) { try { return Promise.resolve(inside[op](...args)); } catch (e) { log('mare_fulltext', e?.message); return Promise.resolve(null); } } const id = ++n; return new Promise((ok) => { const t = setTimeout(() => { if (waits.delete(id)) { ok(null); if (ms >= 25_000) fall('it does not answer'); } }, ms); t.unref?.(); waits.set(id, (v) => { clearTimeout(t); ok(v); }); w.postMessage({ n: id, op, args }); }); };
  // a file is fetched once a day, and after a failure not again for half an hour; two at a time
  function load(b) {
    const s = state.get(b.id), t = now(); if (s && t - s.t < (s.ok ? FULL.dayMs : FULL.againMs)) return Promise.resolve(s.ok); if (busy.has(b.id)) return busy.get(b.id); if (busy.size >= 2) return Promise.resolve(false);
    const p = (async () => { let r = null; try { r = await get(b.url, { ms: FULL.getMs, max: FULL.most }); } catch (e) { log('mare_fulltext', e?.message); } const text = r?.status === 200 && typeof r.text === 'string' && r.text.length >= FULL.least && r.text.length < FULL.most * 0.995 && !/^\s*<(?:!doctype|html)/i.test(r.text) ? r.text : null; const x = text ? await tell('put', [b.id, text, r.url || b.url, b.titles ? [...b.titles()] : null], 30_000) : null; if (!x) { st.failed++; state.set(b.id, { t: now(), ok: false }); return false; }
      for (const k of x.gone || []) state.delete(k); st.loaded++; state.set(b.id, { t: now(), ok: true, pages: x.pages, pieces: x.pieces }); return true; })().finally(() => busy.delete(b.id)); busy.set(b.id, p); return p;
  }
  const inTime = (p, ms) => new Promise((ok) => { const t = setTimeout(() => ok(null), Math.max(0, ms)); t.unref?.(); Promise.resolve(p).then((v) => { clearTimeout(t); ok(v); }, () => { clearTimeout(t); ok(null); }); });
  return {
    // null: the text is not there (yet); the loading goes on, so the next question has it
    async ask(b, terms, { ms = FULL.askMs, n: top = FULL.top, dir = false, at = [] } = {}) { if (!b?.url || !terms?.length) return null; st.asked++; const t0 = now(), end = t0 + ms; if (!(await inTime(load(b), ms))) return null; const l = await inTime(tell('ask', [b.id, terms, { n: top, dir, at }], Math.max(200, end - now())), Math.max(200, end - now())); if (l === null) { if (!busy.has(b.id) && !waits.size) state.delete(b.id); return null; } if (l.length) st.found++; st.ms = now() - t0; return l; },
    async pages(b, { ms = FULL.askMs, n: top = 60, dir = false } = {}) { return b?.url && await inTime(load(b), ms) ? (await inTime(tell('pages', [b.id, top, dir], ms), ms)) || [] : []; },
    has: (id) => !!state.get(id)?.ok, stats: () => ({ ...st, in_memory: [...state].filter(([, s]) => s.ok).map(([id, s]) => ({ id, pages: s.pages, pieces: s.pieces })) }), stop: () => { if (w) { const o = w; w = null; return o.terminate(); } return null; },
  };
}
