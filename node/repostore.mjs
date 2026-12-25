// Mare Liberum · the store of the chart of repositories (since 3.240): one packed file, read in place, beside the heap.
// Layout after gunzip: one line of JSON (the head), the words (sorted, one a line), the rows (one JSON array a line), a weight of
// one byte for every row (how known and alive it is), the places (for every word the rows that hold it, as steps from one to the
// next, each with a weight of one byte), then four tables: where each word starts, where its places start, how many rows hold it,
// where each row starts. With a folder the file is unpacked there once and the rows and the places stay on the disk: the node reads
// the few kilobytes a question needs, the machine keeps them warm, and nothing of it weighs on the memory of the node. Without a
// folder everything is held in one buffer, which the garbage collector never walks.
import { createReadStream, createWriteStream, existsSync, mkdirSync, openSync, readSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, closeSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { createGunzip, gunzipSync, gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { termsOf, cutWords } from './repowords.mjs';

// words of a task that say little about what it wants; a language named in a task is a condition, not a topic
export const WEAK = new Set('run set turn send write read check play put keep start work create build add take look go call home file data app text web online server system machine computer service automation management simple multiple own many different various any type kind want site bulk sample short long'.split(' '));
const LANG = Object.freeze(Object.assign(Object.create(null), { python: /^(?:Python|Jupyter Notebook|Cython)$/, javascript: /^(?:JavaScript|TypeScript)$/, typescript: /^TypeScript$/, nodejs: /^(?:JavaScript|TypeScript)$/, rust: /^Rust$/, golang: /^Go$/, java: /^(?:Java|Kotlin)$/, kotlin: /^Kotlin$/, php: /^PHP$/, ruby: /^Ruby$/, csharp: /^C#$/, dotnet: /^C#$/, swift: /^Swift$/, cpp: /^C\+\+$/, dart: /^Dart$/, elixir: /^Elixir$/ }));
// how much each part counts (found on one half of 3,000 descriptions of repositories in other people's words; the other half was
// only used to measure: tools/goldmine)
export const TUNE = Object.freeze({ lift: 1.6, full: 4, known: 2, plain: 7, base: .15, pair: .55, cap: 1, firm: .45, named: .5, off: .85 });
const varint = (out, n) => { while (n > 127) { out.push((n & 127) | 128); n >>>= 7; } out.push(n); };
const plainName = (s) => String(s).toLowerCase().split('/').pop().replace(/\.(?:js|py|rs|io)$/, '').replace(/[^a-z0-9]/g, '');
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

// rows: [{row: [...], terms: Map(word → weight 0..1), prior: 0..1}], the best known first; row[0] is the name the row is asked by
export function packStore({ rows, fields, functions = [], head = {} }) {
  const post = new Map();
  rows.forEach((r, i) => { for (const [w, x] of r.terms) { const b = Math.max(1, Math.min(255, Math.round(x * 255))); (post.get(w) || post.set(w, []).get(w)).push(i, b); } });
  const words = [...post.keys()].map((w) => [w, Buffer.from(w)]).sort((a, b) => Buffer.compare(a[1], b[1])), m = words.length, n = rows.length;
  const wordOff = new Uint32Array(m + 1), postOff = new Uint32Array(m + 1), count = new Uint32Array(m), rowOff = new Uint32Array(n + 1), wl = [], pl = []; let o = 0, p = 0;
  words.forEach(([w, b], i) => { wordOff[i] = o; o += b.length + 1; wl.push(b, Buffer.from('\n')); const l = post.get(w), out = []; let last = -1; for (let k = 0; k < l.length; k += 2) { varint(out, l[k] - last); out.push(l[k + 1]); last = l[k]; } postOff[i] = p; count[i] = l.length / 2; const c = Buffer.from(out); p += c.length; pl.push(c); });
  wordOff[m] = o; postOff[m] = p; o = 0;
  const rl = rows.map((r, i) => { const b = Buffer.from(`${JSON.stringify(r.row)}\n`); rowOff[i] = o; o += b.length; return b; }); rowOff[n] = o;
  const W = Buffer.concat(wl), R = Buffer.concat(rl), P = Buffer.concat(pl), prior = Buffer.from(rows.map((r) => Math.max(0, Math.min(255, Math.round(r.prior * 255))))), T = (t) => Buffer.from(t.buffer, t.byteOffset, t.byteLength);
  const h = Buffer.from(`${JSON.stringify({ v: 1, ...head, fields, rows: n, words: m, functions, bytes: [W.length, R.length, P.length] })}\n`);
  return gzipSync(Buffer.concat([h, W, R, prior, P, T(wordOff), T(postOff), T(count), T(rowOff)]), { level: 9 });
}

// the packed file, unpacked once into a folder under a name that says which one it is; older copies go
export async function unpack(gz, dir, name) {
  mkdirSync(dir, { recursive: true }); const s = statSync(gz), file = join(dir, `${name}-${s.size.toString(36)}-${Math.round(s.mtimeMs).toString(36)}.bin`);
  if (!existsSync(file)) { const tmp = `${file}.${process.pid}`; await pipeline(createReadStream(gz), createGunzip(), createWriteStream(tmp, { mode: 0o640 })); renameSync(tmp, file); }
  for (const f of readdirSync(dir)) if (f.startsWith(`${name}-`) && join(dir, f) !== file) { try { unlinkSync(join(dir, f)); } catch { /* it goes the next time */ } }
  return file;
}

// (since 3.262) the best `most` of many, without sorting the many: a common word stands in fifty thousand rows, and sorting them all for ten was the dearest line of a question. A heap with the
// weakest on top; equal points go by the row, the smaller number first, as the sorting did
export function keepBest(most) {
  const D = [], S = [], C = [], under = (i, j) => S[i] < S[j] || (S[i] === S[j] && D[i] > D[j]), swap = (i, j) => { [D[i], D[j]] = [D[j], D[i]]; [S[i], S[j]] = [S[j], S[i]]; [C[i], C[j]] = [C[j], C[i]]; };
  const down = (i) => { for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < D.length && under(l, m)) m = l; if (r < D.length && under(r, m)) m = r; if (m === i) return; swap(i, m); i = m; } };
  return {
    add(d, s, c) { if (D.length < most) { D.push(d); S.push(s); C.push(c); let i = D.length - 1; while (i) { const p = (i - 1) >> 1; if (!under(i, p)) break; swap(i, p); i = p; } } else if (most > 0 && (s > S[0] || (s === S[0] && d < D[0]))) { D[0] = d; S[0] = s; C[0] = c; down(0); } },
    list: () => D.map((d, i) => [d, S[i], C[i]]).sort((a, c) => c[1] - a[1] || a[0] - c[0]),
  };
}

// source: {file: an unpacked file} or {gz: a buffer, packed or not}
export function openStore({ file = null, gz = null }) {
  const fd = file ? openSync(file, 'r') : null, b = fd === null ? (gz[0] === 0x1f ? gunzipSync(gz) : gz) : null, size = fd === null ? b.length : statSync(file).size;
  const cut = fd === null ? (a, l) => b.subarray(a, a + l) : (a, l) => { const x = Buffer.allocUnsafe(l); let k = 0; while (k < l) { const r = readSync(fd, x, k, l - k, a + k); if (!r) throw new Error('the store is shorter than its tables say'); k += r; } return x; };
  let e = 0, first = Buffer.alloc(0); while ((e = first.indexOf(10)) < 0) { if (first.length >= size) throw new Error('not a store'); first = cut(0, Math.min(size, first.length + 65536)); }
  const head = JSON.parse(first.toString('utf8', 0, e)), n = head.rows, m = head.words, [lw, lr, lp] = head.bytes, F = Object.fromEntries(head.fields.map((k, i) => [k, i]));
  const aW = e + 1, aR = aW + lw, aX = aR + lr, aP = aX + n, aT = aP + lp; if (aT + (m + 1) * 8 + m * 4 + (n + 1) * 4 !== size) throw new Error('the store does not add up');
  const W = fd === null ? cut(aW, lw) : Buffer.from(cut(aW, lw)), prior = Buffer.from(cut(aX, n)); let at = aT;
  const tab = (len) => { const t = new Uint32Array(len); Buffer.from(t.buffer).set(cut(at, len * 4)); at += len * 4; return t; }, wordOff = tab(m + 1), postOff = tab(m + 1), count = tab(m), rowOff = tab(n + 1);
  const score = new Float32Array(n), hits = new Float32Array(n);
  // (since 3.262) the lines of the rows asked for last are kept as text: a question looks at a hundred and twenty rows, mostly the well-known ones, and each was a reading of its own
  const lines = new Map(), lineAt = (i) => { let s = lines.get(i); if (s === undefined) { s = cut(aR + rowOff[i], rowOff[i + 1] - rowOff[i] - 1).toString('utf8'); if (fd !== null) { if (lines.size >= 6000) lines.delete(lines.keys().next().value); lines.set(i, s); } } return s; }, row = (i) => JSON.parse(lineAt(i));
  // names are looked up often (a page, a link): a hash leads to the row, the row itself is read to be sure
  const order = new Uint32Array(n), keys = new Uint32Array(n); { const all = cut(aR, lr), h = new Uint32Array(n); for (let i = 0; i < n; i++) { const a = rowOff[i] + 2; h[i] = hash(all.toString('utf8', a, all.indexOf(34, a)).toLowerCase()); order[i] = i; } order.sort((x, y) => h[x] - h[y]); for (let i = 0; i < n; i++) keys[i] = h[order[i]]; }
  const whereIs = (name) => { const s = String(name).toLowerCase(), h = hash(s); let lo = 0, hi = n; while (lo < hi) { const mid = (lo + hi) >> 1; if (keys[mid] < h) lo = mid + 1; else hi = mid; } for (; lo < n && keys[lo] === h; lo++) if (String(row(order[lo])[0]).toLowerCase() === s) return order[lo]; return -1; };
  const findWord = (w) => { const k = Buffer.from(w); let lo = 0, hi = m - 1; while (lo <= hi) { const mid = (lo + hi) >> 1, c = W.compare(k, 0, k.length, wordOff[mid], wordOff[mid + 1] - 1); if (!c) return mid; if (c < 0) lo = mid + 1; else hi = mid - 1; } return -1; };
  const idf = (w) => { const wi = findWord(w); return [wi, wi < 0 ? 0 : Math.log(1 + (n - count[wi] + .5) / (count[wi] + .5))]; };
  const each = (wi, fn) => { const P = cut(aP + postOff[wi], postOff[wi + 1] - postOff[wi]); let p = 0, d = -1; while (p < P.length) { let s = 0, x = 0, c; do { c = P[p++]; x |= (c & 127) << s; s += 7; } while (c & 128); d += x; fn(d, P[p++]); } };
  // the functions a task asks for: every word of one of their phrases stands in the task
  const fns = (head.functions || []).map((f, i) => ({ i, id: f.id, group: f.group, label: f.label, ph: f.phrases.map((p) => [...new Set(cutWords(p))]).filter((p) => p.length) }));
  const functionsOf = (task) => {
    const have = new Set(cutWords(task)), worth = new Map([...have].map((w) => [w, idf(w)[1] || 4])), out = [];
    for (const f of fns) { let best = 0; for (const p of f.ph) if (p.every((w) => have.has(w))) { let s = 0; for (const w of p) s += worth.get(w); if (s > best) best = s; } if (best) out.push({ i: f.i, s: best }); }
    return out.sort((a, c) => c.s - a.s).slice(0, 4);
  };
  // (since 3.262) how plainly a task names one of the functions, and how many telling words it has, without looking at a single row: whoever only wants to know
  // whether it is a question for a tool at all asks this first (node/repos.mjs, toolsFor). The numbers are those of the search
  const feel = (task) => { const single = [...termsOf(task).keys()].filter((w) => !w.includes('_')); if (!single.length) return { full: 0, firm: 0 }; const words = F.language === undefined ? single : single.filter((w) => !LANG[w]), ask = words.length ? words : single; let all = 0; for (const w of ask) { const [wi, x0] = idf(w); all += (wi < 0 ? 5 : x0) * (WEAK.has(w) ? .35 : 1); } return { full: Math.round(Math.min(1, (functionsOf(task)[0]?.s || 0) / Math.max(all, .1)) * 100) / 100, firm: ask.filter((w) => !WEAK.has(w)).length }; };
  // question → rows. The words add up, weighed by how rare they are; rows that hold more of the question rise; a function the task
  // names lifts its rows; how known and how alive a row is decides between equals, the more the plainer the task is
  function search(task, { limit = 10, lift = 1, known = 1, only = null, min = 0, tune = TUNE, more = null } = {}) {
    const T = tune, terms = termsOf(task), touched = [], single = [...terms.keys()].filter((w) => !w.includes('_')), pairs = [...terms.keys()].filter((w) => w.includes('_')); if (!single.length) return { total: 0, rows: [], functions: [], full: 0, best: 0, firm: 0 };
    const langs = F.language === undefined ? [] : single.map((w) => LANG[w]).filter(Boolean), words = langs.length ? single.filter((w) => !LANG[w]) : single, ask = words.length ? words : single, add = (wi, g) => each(wi, (d, b2) => { if (!score[d]) touched.push(d); score[d] += g * b2 / 255; });
    let all = 0; for (const w of ask) { const [wi, x0] = idf(w), x = (wi < 0 ? 5 : x0) * (WEAK.has(w) ? .35 : 1), step = WEAK.has(w) ? 1 : 3; all += x; if (wi >= 0) each(wi, (d, b2) => { if (!score[d]) touched.push(d); score[d] += x * b2 / 255; hits[d] += step * Math.min(1, b2 / (255 * T.firm)); }); }
    for (const w of pairs) { const [wi, x] = idf(w); if (wi >= 0) add(wi, T.pair * (w.split('_').some((y) => WEAK.has(y) || LANG[y]) ? .5 : 1) * x); }
    const fs = functionsOf(task), top = fs[0]?.s || 1, full = Math.min(1, (fs[0]?.s || 0) / Math.max(all, .1)), most = ask.reduce((a, w) => a + (WEAK.has(w) ? 1 : 3), 0), fame = known * (T.known + T.plain * full);
    const bare = single.length <= 2 ? plainName(task) : '', take = langs.length || only || more || bare ? Math.max(120, limit * 6) : limit, best = keepBest(take); let held = 0;
    // a task that is the name of a function wants the repositories of that function: the others step back
    const inside = full >= .45 && T.off < 1 ? new Set() : null;
    for (const f of fs) { const wi = findWord(`fn:${fns[f.i].id}`); if (wi >= 0) { add(wi, lift * (T.lift + T.full * full) * (f.s / top) ** 2); if (inside && f.s >= .6 * top) each(wi, (d) => inside.add(d)); } }
    for (const d of touched) { const cover = hits[d] / most, raw = score[d] * (T.base + (1 - T.base) * cover), s0 = (T.cap ? T.cap * all * (1 - Math.exp(-raw / (T.cap * all))) : raw) + fame * prior[d] / 255, s = inside && !inside.has(d) ? s0 * T.off : s0; score[d] = 0; hits[d] = 0; if (s > min) { held++; best.add(d, s, cover); } }
    const res = [];
    for (const [d, s, cover] of best.list()) { const r = row(d); if (only && !only(r)) continue; const l = r[F.language], k = langs.length ? (langs.some((x) => x.test(l || '')) ? 1.12 : !l || /^(?:Shell|HTML|CSS|Jupyter Notebook|C\+\+|C)$/.test(l) ? .9 : .72) : 1; res.push({ i: d, s: s * k + (more ? more(r) : 0) + (bare && bare === plainName(r[0]) ? T.named * all + 2 : 0), cover, row: r }); }
    if (langs.length || more || bare) res.sort((a, c) => c.s - a.s);
    return { total: held, functions: fs.map((f) => fns[f.i].id), full: Math.round(full * 100) / 100, best: all + T.lift + fame, firm: ask.filter((w) => !WEAK.has(w)).length, rows: res.slice(0, limit).map((x) => ({ ...x, s: Math.round(x.s * 100) / 100, cover: Math.round(x.cover * 100) / 100 })) };
  }
  // the rows of one function, the strongest and best known first
  const listOf = (id, { limit = 50, from = 0 } = {}) => { const wi = findWord(`fn:${id}`), l = []; if (wi < 0) return { total: 0, rows: [] }; each(wi, (d, b2) => l.push([d, b2 / 255 * .5 + prior[d] / 255])); l.sort((a, c) => c[1] - a[1] || a[0] - c[0]); return { total: l.length, rows: l.slice(from, from + limit).map(([d]) => ({ i: d, row: row(d) })) }; };
  const sizeOf = (id) => { const wi = findWord(`fn:${id}`); return wi < 0 ? 0 : count[wi]; };
  return { head, n, words: m, size, row, at: whereIs, search, feel, listOf, sizeOf, functionsOf: (t) => functionsOf(t).map((f) => fns[f.i].id), functions: fns.map(({ ph, ...f }) => f), has: (w) => findWord(w) >= 0, object: (r) => Object.fromEntries(head.fields.map((k, i) => [k, r[i]]).filter(([, v]) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length))), close: () => { if (fd !== null) closeSync(fd); } };
}
export const readStore = (gzFile) => openStore({ gz: readFileSync(gzFile) });
