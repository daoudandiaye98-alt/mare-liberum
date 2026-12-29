// Mare Liberum · what a documentation keeps for its own search field (since 3.282): two more ways into a whole handbook, for the many makers who write no file for agents.
//   MkDocs and its kin write every section of the site with its address and its text (search/search_index.json, search.json): FastAPI, uv, Ruff, Polars, vLLM, Argo CD, Traefik …
//   Sphinx writes which word stands on which page, the titles of all sections and the place of every function (searchindex.js): Python, NumPy, pandas, PyTorch, Blender, CMake, Solidity …
// The first is a whole text and is searched like one (node/fulltext.mjs). The second holds no text: it says which pages speak of the question and where on them, and those are read.
// On 29 December 2026 two of the last questions without an answer were of this kind (which variable moves Blender's user folder, which NumPy goes with Numba 0.61.2).
// A leaf, used inside the helper of node/fulltext.mjs. Everything here takes the file as a string and gives back plain values.
export const kindOf = (text) => (/^\s*\[\s*\{\s*"title"\s*:/.test(text.slice(0, 200)) ? 'titles' : /^\s*Search\.setIndex\(/.test(text.slice(0, 200)) ? 'sphinx' : /^\s*\{\s*"config"\s*:/.test(text.slice(0, 200)) ? 'sections' : 'text');
const NAMED = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", nbsp: ' ', para: '', hellip: '…', mdash: '—', ndash: '–', rarr: '→', times: '×', le: '≤', ge: '≥' };
const signs = (s) => s.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]{2,8}));/gi, (m, d, x, n) => { if (n) return NAMED[n.toLowerCase()] ?? m; const c = d ? Number(d) : parseInt(x, 16); return c > 31 && c < 0x110000 && !(c >= 0xd800 && c < 0xe000) ? String.fromCodePoint(c) : ' '; });
// a section as those files write it, back to lines: lists, table cells and programs keep their shape
export const linesOf = (html) => signs(String(html ?? '').replace(/<(?:script|style)\b[\s\S]*?<\/(?:script|style)>/gi, '').replace(/<pre\b[^>]*>(?:\s*<(?:span|a|div)\b[^>]*>\s*<\/(?:span|a|div)>)*\s*<code\b[^>]*>/gi, '\n```\n').replace(/<\/code>\s*<\/pre>/gi, '\n```\n').replace(/<li\b[^>]*>\s*(?:<p>)?/gi, '\n- ').replace(/<t[dh]\b[^>]*>/gi, ' | ').replace(/<\/?(?:p|div|br|ul|ol|table|tr|pre|h[1-6]|blockquote|details|summary|dd|dt)\b[^>]*>/gi, '\n').replace(/<code\b[^>]*>|<\/code>/gi, '`').replace(/<\/?[a-z][^>]*>/gi, '')).replace(/[ \t]+\n/g, '\n').replace(/(?<!`)`\n+`(?!`)|(?<!`)``(?!`)/g, '').replace(/\n{3,}/g, '\n\n').trim();

// ------------------------------------------------------------------ the sections of a site: one text, with the address of every piece
export function sectionsBook(raw, at, { piece = 2400 } = {}) {
  const j = JSON.parse(raw), rows = Array.isArray(j.docs) ? j.docs : Array.isArray(j.items) ? j.items : [], root = new URL(/\/search\/[^/]+$/.test(new URL(at).pathname) ? '..' : '.', at), pages = [], secs = [], byUrl = new Map(), parts = []; let len = 0;
  for (const r of rows) {
    let u; try { u = new URL(String(r?.location ?? ''), root); } catch { continue; } if (u.protocol !== 'https:') continue; const own = u.href; u.hash = ''; const title = linesOf(r.title).replace(/`/g, '').slice(0, 120), body = linesOf(r.text); let page = byUrl.get(u.href); if (page === undefined) { page = pages.push({ title: (Array.isArray(r.path) && r.level > 1 && r.path[0]) || title, url: u.href }) - 1; byUrl.set(u.href, page); } if (!body) continue;
    const head = title === pages[page].title ? '' : title; let left = `${title}\n${body}`; while (left) { let cut = left.length; if (cut > piece * 1.5) { cut = left.lastIndexOf('\n', piece); if (cut < piece / 3) cut = piece; } const t = `${left.slice(0, cut).trimEnd()}\n\n`; parts.push(t); secs.push({ a: len, b: len + t.length, page, head, u: own }); len += t.length; left = left.slice(cut).trimStart(); if (left) left = `${title} (goes on)\n${left}`; }
  }
  return { kind: 'sections', text: parts.join(''), pages, secs, chars: len, marked: true };
}

// ------------------------------------------------------------------ the words of a site: which page holds which
// older Sphinx writes a JavaScript object, whose names stand without quotation marks
const objectOf = (s) => { try { return JSON.parse(s); } catch { return JSON.parse(s.replace(/"(?:[^"\\]|\\.)*"|([{,]\s*)([A-Za-z_$][\w$]*|\d+)(\s*:)/g, (m, a, k, c) => (k === undefined ? m : `${a}"${k}"${c}`))); } };
const listed = (v) => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]);
export function sphinxBook(raw, at) {
  const j = objectOf(raw.slice(raw.indexOf('(') + 1, raw.lastIndexOf(')'))), root = new URL('.', at).href, docs = j.docnames || [], titles = (j.titles || []).map((t) => linesOf(t)), marks = docs.map(() => []);
  for (const [t, l] of Object.entries(j.alltitles || {})) for (const [d, a] of l) if (a && marks[d]) marks[d].push([linesOf(t), a]);
  // the functions, classes and options by their last name: "fromisoformat" → the page and the place of datetime.datetime.fromisoformat
  const names = new Map(), put = (n, d, a, whole) => { const k = n.toLowerCase(); if (k.length < 3 || !(d in docs)) return; let l = names.get(k); if (!l) names.set(k, l = []); if (l.length < 40) l.push([d, a, whole]); };
  for (const [pre, l] of Object.entries(j.objects || {})) for (const o of Array.isArray(l) ? l : Object.entries(l).map(([n, x]) => [...x, n])) { const [d, , , a, n] = o, whole = pre ? `${pre}.${n}` : n; put(String(n).split('.').pop(), d, a === '' ? whole : a === '-' ? `${pre}-${n}` : a, whole); }
  for (const [t, l] of Object.entries(j.indexentries || {})) { const n = t.replace(/\s*\(.*$/, '').split(/[;,]\s*/).pop().trim(); if (/^[\w.$-]{3,60}$/.test(n)) for (const [d, a] of l.slice(0, 6)) put(n.split('.').pop(), d, a, t); }
  return { kind: 'sphinx', text: '', root, docs, titles, marks, names, terms: j.terms || {}, inTitles: j.titleterms || {}, keys: null, pages: docs, secs: [], chars: raw.length };
}
// a site that writes the titles and addresses of all its pages into one file, the most read first (MDN: search-index.json). The words of a title and of its address are the index
export function titlesBook(raw, at) {
  const l = JSON.parse(raw).filter((r) => r?.title && r?.url), docs = [], titles = [], terms = {}, inTitles = {}, names = new Map(), put = (o, w, d) => { const add = (k) => { const v = Object.hasOwn(o, k) ? o[k] : (o[k] = []); if (v.at(-1) !== d) v.push(d); }; add(w); if (w.length > 4 && w.endsWith('ies')) add(`${w.slice(0, -3)}y`); else if (w.length > 3 && /[^s]s$/.test(w)) add(w.slice(0, -1)); };
  for (const r of l) { let u; try { u = new URL(r.url, at); } catch { continue; } if (u.protocol !== 'https:') continue; const d = docs.push(u.href) - 1, title = linesOf(r.title), path = decodeURI(u.pathname).split('/').slice(2); titles.push(title); for (const w of title.toLowerCase().match(/[\p{L}\p{N}_]+/gu) || []) put(inTitles, w, d); for (const w of path.join(' ').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []) put(terms, w, d);
    const last = path.at(-1).replace(/^[:@]+|_(?:static|event)$/g, ''), k = last.toLowerCase(); if (k.length > 2) { let x = names.get(k); if (!x) names.set(k, x = []); if (x.length < 40) x.push([d, '', path.slice(-2).join('.').replace(/_(?:static|event)$/, '')]); } }
  return { kind: 'sphinx', whole: true, text: '', root: '', docs, titles, marks: docs.map(() => []), names, terms, inTitles, keys: null, pages: docs, secs: [], chars: raw.length };
}
// Sphinx keeps the stem of a word ("environ", "variabl", "numpi"). A stem belongs to a word that begins with it and goes on with an ending
const ENDING = /^(?:e?s|e|ed|ing|ings|ion|ions|ation|ations|ator|ators|ative|er|ers|or|ors|ment|ments|al|ally|able|ible|ibility|ability|ly|ity|ities|ies|y|ness|ance|ence|ent|ant|ive|ively|ize|izes|ized|izing|ization|ise|ised|ful|less|ous|ate|ates|ated|ating|ary|ic|ical|ically|es)$/;
export const isStem = (t, w) => t === w || (t.length >= 3 && w.startsWith(t) && ENDING.test(w.slice(t.length))) || (t.length > 3 && t.endsWith('i') && w.length === t.length && w.startsWith(t.slice(0, -1)) && w.endsWith('y'));
function stemsOf(book, w) {
  if (!book.keys) { book.keys = new Map(); for (const where of ['terms', 'inTitles']) for (const k of Object.keys(book[where])) { const h = k.slice(0, 3); let s = book.keys.get(h); if (!s) book.keys.set(h, s = new Set()); s.add(k); } }
  return [...(book.keys.get(w.slice(0, 3)) || [])].filter((t) => isStem(t, w));
}
const pageAt = (book, d, dir) => (book.whole ? book.docs[d] : `${book.root}${dir ? book.docs[d].replace(/(?:^|(?<=\/))index$/, '').replace(/([^/])$/, '$1/') : `${book.docs[d]}.html`}`);
// the pages themselves, those nearest to the front first: what a reader of the maker's page here sees before asking
export const firstPages = (book, n = 60, dir = false) => (book.kind === 'sphinx' ? book.docs.map((x, d) => [x, d]).filter(([x]) => !/(?:^|\/)(?:genindex|search|py-modindex|404)$/.test(x)).map(([x, d]) => ({ title: book.titles[d] || x, url: pageAt(book, d, dir), deep: book.whole ? 0 : x.split('/').length })).sort((a, b) => a.deep - b.deep).slice(0, n).map(({ title, url }) => ({ title, url })) : (book.pages || []).filter((p) => p?.url && p.title).slice(0, n).map(({ title, url }) => ({ title, url })));
// words: [{ w, f }] as they were said; dir: the site writes its pages as folders; at: the versions the question names. → [{ title, url, sure, s }]
const OLD = /(?:^|\/)(?:whatsnew|changelog|changes|releases?|news|history|genindex|search|py-modindex)(?:[/.-]|$)/, VERSION = /\d+(?:\.\d+)+/g;
export function findSphinx(book, words, { n = 4, sure = 0.3, dir = false, at: named = [] } = {}) {
  const { docs, titles, marks } = book, N = docs.length || 1, hit = new Map(), of = (d) => { let h = hit.get(d); if (!h) hit.set(d, h = { s: 0, held: 0, a: '', exact: false }); return h; }; if (!words.length) return [];
  const idf = words.map(({ w, f = 1 }) => {
    const at = new Map(), dots = w.split('.').filter((x) => x && x !== 'prototype'); for (const p of dots) for (const t of stemsOf(book, p)) { for (const d of listed(book.terms[t])) at.set(d, Math.max(at.get(d) || 0, 1)); for (const d of listed(book.inTitles[t])) at.set(d, 2.4); }
    const v = f * Math.log(1 + (N - at.size + 0.5) / (at.size + 0.5)); for (const [d, x] of at) { const h = of(d); h.s += v * x; if (f >= 1) h.held += v; }
    // a name written as in a program (read_csv, Executor.map, RandomForestClassifier) says the page and the place on it; it weighs more than any other word
    const exact = /_|\./.test(w), all = book.names.get(dots.at(-1) || '') || [], here = all.filter(([, , whole]) => dots.length < 2 || whole.toLowerCase().includes(dots.slice(-2).join('.')));
    if (f >= 1 && here.length && (exact || here.length < 4)) { const seen = new Set(); for (const [d, a] of here) { const h = of(d); if (!seen.has(d)) { seen.add(d); h.s += (exact || book.whole ? 2 : 0.8) * Math.log(1 + N / here.length); if (!at.has(d)) h.held += v; } if (exact ? !h.exact : !h.a) { h.a = a; h.exact = exact; } } }
    return at.size || here.length ? v : f >= 1 ? Math.log(1 + N) * 0.5 : 0;
  }), full = idf.reduce((a, v, k) => a + ((words[k].f ?? 1) >= 1 ? v : 0), 0) || 1, wantsOld = words.some(({ w }) => /^(?:chang|releas|added|introduc|histor|deprecat|remov|new)/.test(w)), like = (x, y) => x === y || (x.length > 3 && y.length > 3 && x.slice(0, 6) === y.slice(0, 6) && Math.abs(x.length - y.length) < 5);
  // release notes: the newest speak of today, those of ten years ago hardly ever
  if (!book.age) { const l = docs.map((x, d) => [d, OLD.test(x) && !book.whole ? (x.match(VERSION) || []).at(-1) : null]).filter(([, v]) => v).sort((a, b) => a[1].localeCompare(b[1], 'en', { numeric: true })); book.age = new Map(l.map(([d], i) => [d, 0.55 + 0.45 * ((i + 1) / l.length)])); }
  return [...hit].filter(([, h]) => h.held).map(([d, h]) => {
    // the section whose title holds most of the words
    let best = null; if (!h.exact) for (const [t, a] of marks[d]) { const have = t.toLowerCase().match(/[\p{L}\p{N}_]+/gu) || [], c = words.reduce((x, { w, f = 1 }, k) => x + (f >= 1 && have.some((y) => like(y, w)) ? idf[k] : 0), 0) / Math.sqrt(have.length || 1); if (c > 0 && (!best || c > best.c)) best = { a, t, c }; }
    // a page about another version than the one that was asked for is hardly ever it
    const share = Math.min(1, h.held / full), title = titles[d] || docs[d], own = book.whole ? [] : docs[d].match(VERSION) || [], edition = !own.length ? 1 : own.some((v) => named.some((x) => x === v || x.startsWith(`${v}.`) || v.startsWith(`${x}.`))) ? 1.6 : named.length ? 0.35 : 1, page = pageAt(book, d, dir), a = h.exact ? h.a : best?.a || h.a;
    return { title: best && best.t !== title ? `${title} › ${best.t}` : title, url: a ? `${page}#${a}` : page, text: '', sure: Math.round(share * 100) / 100, s: Math.round((h.s + (best ? best.c : 0)) * (0.35 + 0.65 * share) * (book.whole ? (1 + 0.25 * (1 - d / N)) / (1 + 0.03 * (title.match(/[\p{L}\p{N}]+/gu) || []).length) * (/\/(?:Glossary|Learn_web_development|MDN|Games)\//.test(docs[d]) ? 0.6 : 1) : edition) * (edition === 1 ? book.age.get(d) || 1 : 1) * (OLD.test(docs[d]) && !wantsOld && edition <= 1 ? 0.5 : 1) * 100) / 100 };
  }).filter((r) => r.sure >= (book.whole ? sure * 0.6 : sure)).sort((a, b) => b.s - a.s).slice(0, n);
}
