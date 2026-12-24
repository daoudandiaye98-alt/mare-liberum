// Mare Liberum · the bottle post (since 3.250, order G-02): the cheapest call is the one that never comes. Everything the sea knows that does not move
// by the day, in one signed file an agent keeps beside itself: no network, no waiting, nobody who hears the question.
//   GET /offline                    the manifest: which files, how long, their SHA-256, the day, signed with the sea's own key (Ed25519 over RFC 8785)
//   GET /offline/book-<sha>.jsonl.gz    the book of known answers (node/known.mjs): sources, wordings, answers and ways, one JSON value on a line
//   GET /offline/delta-<a>-<b>.json.gz  what changed from yesterday's book to today's, a few KB; what comes out has to have the SHA-256 the manifest names
//   GET /offline/filter-<sha>.bin       a filter that says without a network whether the sea holds anything about a host, a repository or a task
//   GET /offline/mare.mjs           the reader: one file, nothing to install (clients/offline/mare.mjs)
// The names of the files are their own checksums and never change their bytes, so any CDN, any mirror and any friend may hand them on: whoever reads
// them checks the signature and the checksum and has to trust nobody on the way.
// The wordings are not multiplied out here. The quiet door needs a key for each of 480,000 wordings (3.8 MB of keys nothing can press); the book says
// "these phrases, these names" once, and the reader puts them together: some 230 KB for the same answers.
import { createHash } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { QRULE, STOP, MARKS, wordsOf } from './quietkey.mjs';
import { ASKS } from './known.mjs';
import { jcs } from './pathsign.mjs';
import { BANGS } from './bangs-data.mjs';
import { breathe, slowly, spent } from './wordix.mjs';
import { page, esc } from './pages.mjs';

export const BOTTLE = Object.freeze({ path: '/offline', format: 'mare-offline/1', book: 'mare-book/1', keepDays: 7, everyMs: 864e5, lateMs: 3_600_000, max: 2_000_000 });
const sha = (b) => createHash('sha256').update(b).digest('hex'), CORS = { 'access-control-allow-origin': '*' }, W = (l) => [...new Set(l.map((x) => wordsOf(x).join(' ')))];

// ---------------------------------------------------------------- the book, line by line, in the order of the ids: the same content gives the same bytes on every machine
// (since 3.261) a list of programs goes into the bottle without the address of each: the first three, each with name and licence (stars move every day); the address of the first is the source of the row
const short = (cls, a) => (a && (cls === 'instead' || cls === 'need') ? a.split('; ').slice(0, 3).map((x) => x.replace(/\((?:github|gitlab)\.com\/[^,)]+(?:, )?/, '(').replace(/, parts under another licence| with limits on its use/, (m) => (m[0] === ',' ? '' : ', limited')).replace(/(?:, )?[\d,]+ stars\)$/, ')').replace(/ \(\)$/, '')).join('; ') : a);
export function linesOf(known, live = known.live) {
  const T = known.tables, L = new Map(), put = (id, ...v) => L.set(id, JSON.stringify([id, ...v])), until = {}, groups = new Map(), twice = new Map();
  for (const [c, by] of Object.entries(ASKS)) put(`a:${c}`, Object.fromEntries(Object.entries(by).map(([l, p]) => [l, W(p)])));
  // a name that stands in several registries: the order in which the lines go before each other (node/known.mjs)
  for (const e of known.entries()) if (!e.row.a) for (const n of e.names['*'] || []) if (/^(?:run|npm|pypi)$/.test(e.cls === 'runtime' ? 'run' : e.cls)) { const k = wordsOf(n).join(' '); (twice.get(k) || twice.set(k, []).get(k)).push(e.row.id); }
  const nth = new Map(); for (const l of twice.values()) if (new Set(l).size > 1) [...new Set(l)].forEach((id, i) => nth.set(id, i));
  for (const e of known.entries()) {
    const r = e.row, cc = /^(?:wb|iso|vat|hol):([A-Z]{2,3})\b/.exec(r.id)?.[1], src = r.src || ''; if (src || !r.a) until[src] ||= r.until; /* the ways share one day; an answer without a table of its own carries its day itself */ let names = Object.fromEntries(Object.entries(e.names).map(([l, n]) => [l, W(n)]));
    if (cc) { const g = `n:${cc}`; if (!groups.has(g)) { groups.set(g, 1); put(g, names); } names = g; }
    const more = { ...(r.also ? { also: r.also } : {}), ...(e.texts ? { texts: W(e.texts) } : {}), ...(r.until !== until[src] ? { until: r.until } : {}), ...(nth.has(r.id) ? { nth: nth.get(r.id) } : {}) };
    put(r.id, e.cls, names, e.tails?.join('|') ? e.tails : 0, r.for, short(e.cls, r.a) || 0, r.at, r.f || 0, src, Object.keys(more).length ? more : 0);
  }
  for (const [, r] of live) put(r.id, 0, 0, 0, r.for, 0, r.at, 0, '', { texts: W([r.for]), until: r.until });
  put('#', { format: BOTTLE.book, rule: QRULE.id, marks: MARKS, small: STOP, tables_at: T.at, until, sources: Object.fromEntries(Object.entries(T.sources).map(([k, s]) => [k, { by: s.by, uri: s.uri, at: s.at, hash: s.hash, licence: s.licence }])) });
  return [...L].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, l]) => l);
}
const mapOf = (text) => new Map(text.split('\n').filter(Boolean).map((l) => [JSON.parse(l)[0], l]));
// what has to be done to a to get b: the lines that are new or differ, and the ids that are gone
export function deltaOf(a, b) { const A = mapOf(a), B = mapOf(b); return { format: 'mare-delta/1', from: sha(a), to: sha(b), set: [...B].filter(([id, l]) => A.get(id) !== l).map(([, l]) => l), drop: [...A.keys()].filter((id) => !B.has(id)) }; }
export function applyDelta(a, d) { if (sha(a) !== d.from) throw new Error('this delta starts from another book'); const A = mapOf(a); for (const id of d.drop) A.delete(id); for (const l of d.set) A.set(JSON.parse(l)[0], l); const out = `${[...A].sort(([x], [y]) => (x < y ? -1 : 1)).map(([, l]) => l).join('\n')}\n`; if (sha(out) !== d.to) throw new Error('what came out is not the book the delta names'); return out; }

// ---------------------------------------------------------------- the filter: a binary fuse filter with eight bits a slot (Graf and Lemire 2022). It never says no to
// something that is in it, and yes to one in 256 that is not; it takes 9 bits for each entry, a Bloom filter with the same error takes 11.5
const mix = (h) => { h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };
const wordsAt = (item) => { const d = createHash('sha256').update(item).digest(); return [d.readUInt32BE(0), d.readUInt32BE(4), d.readUInt32BE(8), d.readUInt32BE(12)]; };
const slots = (w, seed, len, count) => { const a = Math.floor((mix(w[0] ^ seed) / 4294967296) * count * len); return [a, (a + len) ^ (mix(w[1] ^ seed) & (len - 1)), (a + 2 * len) ^ (mix(w[2] ^ seed) & (len - 1)), mix(w[3] ^ seed) & 255]; };
export async function filterOf(items, { pause = true } = {}) {
  const list = [...new Set(items)], n = list.length, K = new Uint32Array(n * 4), len = n < 2 ? 4 : Math.min(262144, 2 ** Math.floor(Math.log(n) / Math.log(3.33) + 2.25)), cap = Math.round(n * (n < 2 ? 0 : Math.max(1.125, 0.875 + 0.25 * Math.log(1e6) / Math.log(n)))), count = Math.max(1, Math.ceil(cap / len) - 2), size = (count + 2) * len;
  for (let i = 0; i < n; i++) { K.set(wordsAt(list[i]), i * 4); if (pause && i % 256 === 255 && spent()) await (pause === 'gentle' ? slowly : breathe)(); }
  for (let seed = 1; seed < 200; seed++) {
    const cnt = new Uint32Array(size), xor = new Uint32Array(size), at = (i) => slots([K[i * 4], K[i * 4 + 1], K[i * 4 + 2], K[i * 4 + 3]], seed, len, count);
    for (let i = 0; i < n; i++) { const s = at(i); for (let j = 0; j < 3; j++) { cnt[s[j]]++; xor[s[j]] ^= i; } } if (pause && spent()) await (pause === 'gentle' ? slowly : breathe)();
    const q = [], order = new Uint32Array(n), slot = new Uint32Array(n); let done = 0; for (let p = 0; p < size; p++) if (cnt[p] === 1) q.push(p);
    while (q.length) { const p = q.pop(); if (cnt[p] !== 1) continue; const i = xor[p], s = at(i); order[done] = i; slot[done++] = p; for (let j = 0; j < 3; j++) { cnt[s[j]]--; xor[s[j]] ^= i; if (cnt[s[j]] === 1) q.push(s[j]); } }
    if (done < n) continue; if (pause && spent()) await (pause === 'gentle' ? slowly : breathe)();
    const f = Buffer.alloc(20 + size); f.write('MBF8', 0, 'latin1'); f.writeUInt32BE(seed, 4); f.writeUInt32BE(len, 8); f.writeUInt32BE(count, 12); f.writeUInt32BE(n, 16);
    for (let k = n - 1; k >= 0; k--) { const s = at(order[k]); f[20 + slot[k]] = 0; f[20 + slot[k]] = s[3] ^ f[20 + s[0]] ^ f[20 + s[1]] ^ f[20 + s[2]]; }
    return f;
  }
  throw new Error('no seed fits these entries');
}
export const inFilter = (f, item) => { const s = slots(wordsAt(item), f.readUInt32BE(4), f.readUInt32BE(8), f.readUInt32BE(12)); return (f[20 + s[0]] ^ f[20 + s[1]] ^ f[20 + s[2]]) === s[3]; };
// how a thing is written into the filter: the reader writes it the same way
export const ITEM = Object.freeze({ host: (h) => `host:${String(h).toLowerCase().replace(/^www\./, '')}`, repo: (r) => `repo:${String(r).toLowerCase()}`, task: (t) => `task:${wordsOf(t).join(' ')}` });

// the websites whose own search the router knows (node/bangs-data.mjs)
export const searchHosts = () => [...new Set(BANGS.split('\n').map((l) => l.split('\t')[2]).filter((h) => /\./.test(h || '')))];

// ---------------------------------------------------------------- the bottles of this node: made once a day, the last ones kept under dir so an old name still opens
// things(): { hosts, repos, tasks } for the filter
export function createBottle({ known, attest = null, dir = null, base = 'https://mareliberum.dev', things = async () => ({}), now = Date.now, log = () => {}, pause = true } = {}) {
  const at = dir ? join(dir, 'offline') : null, files = new Map(); let M = null, book = null, making = null, tried = 0;
  const keep = (name, buf, type) => { files.set(name, { buf, type, at: now() }); if (at) { mkdirSync(at, { recursive: true }); writeFileSync(join(at, `${name}.new`), buf); renameSync(join(at, `${name}.new`), join(at, name)); } };
  const TYPE = (n) => (n.endsWith('.gz') ? 'application/gzip' : 'application/octet-stream');
  const fileOf = (name) => { const x = files.get(name); if (x) return x; if (!at || !/^(?:book|delta|filter)-[0-9a-f-]+\.(?:jsonl\.gz|json\.gz|bin)$/.test(name) || !existsSync(join(at, name))) return null; return { buf: readFileSync(join(at, name)), type: TYPE(name) }; };
  // where the node stood before its last start
  try { if (at && existsSync(join(at, 'manifest.json'))) { M = JSON.parse(readFileSync(join(at, 'manifest.json'), 'utf8')); const b = fileOf(M.book.file); book = b ? gunzipSync(b.buf).toString('utf8') : null; if (!book || sha(book) !== M.book.sha256) { M = null; book = null; } } } catch (e) { log('mare_bottle', e?.message); M = null; book = null; }
  // a file older than keepDays that no manifest of today names goes; until then a mirror that is a day behind still finds what it was told
  const clear = () => { const live = new Set([M.book.file, M.filter.file, M.delta?.file]), old = now() - BOTTLE.keepDays * 864e5; for (const [n, x] of files) if (!live.has(n) && x.at < old) files.delete(n); if (at) for (const n of readdirSync(at)) { const f = join(at, n); try { if (/^(?:book|delta|filter)-/.test(n) && !live.has(n) && statSync(f).mtimeMs < old) unlinkSync(f); } catch { /* gone already */ } } };
  async function make() {
    const t0 = performance.now(); await known.ready(); const text = `${linesOf(known).join('\n')}\n`, id = sha(text); if (pause) await (pause === 'gentle' ? slowly : breathe)();
    const t = await Promise.resolve().then(things).catch((e) => { log('mare_bottle', `the filter: ${e?.message}`); return {}; }), items = [...(t.hosts || []).map(ITEM.host), ...(t.repos || []).map(ITEM.repo), ...(t.tasks || []).map(ITEM.task)].filter((x) => !/:$/.test(x)).slice(0, BOTTLE.max), was = M, wasBook = book, lame = !items.length, f = lame && was?.filter && fileOf(was.filter.file)?.buf || await filterOf(items, { pause }), fid = sha(f);
    // (memLevel 6: blocks end earlier, and this text gets a hundredth smaller by it)
    const name = `book-${id.slice(0, 24)}.jsonl.gz`, fname = `filter-${fid.slice(0, 24)}.bin`, gz = was?.book.sha256 === id ? null : gzipSync(text, { level: 9, memLevel: 6 }); if (gz) keep(name, gz, TYPE(name)); if (was?.filter?.sha256 !== fid) keep(fname, f, TYPE(fname));
    let delta = was?.book.sha256 === id ? was.delta || null : null; if (wasBook && was.book.sha256 !== id) { const d = Buffer.from(JSON.stringify(deltaOf(wasBook, text))), dz = gzipSync(d, { level: 9 }), dn = `delta-${was.book.sha256.slice(0, 24)}-${id.slice(0, 24)}.json.gz`; if (dz.length < (gz?.length || 0) * 0.7) { keep(dn, dz, TYPE(dn)); delta = { file: dn, bytes: dz.length, sha256: sha(d), from: was.book.sha256, to: id }; } }
    const st = known.stats(), body = { format: BOTTLE.format, issuer: base, at: new Date(now()).toISOString(), good_until: new Date(now() + 30 * 864e5).toISOString().slice(0, 10), rule: QRULE.id,
      book: { file: name, bytes: gz?.length ?? was.book.bytes, sha256: id, unpacked: Buffer.byteLength(text), answers: st.answers, ways: st.rows - st.answers + st.live, read_at: st.read_at }, filter: { file: fname, bytes: f.length, sha256: fid, entries: f.readUInt32BE(16), says_yes_wrongly: '1 in 256', ...(f.readUInt32BE(16) ? {} : { empty: true }) }, delta, previous: was && was.book.sha256 !== id ? { at: was.at, book: was.book.sha256 } : was?.previous || null, reader: `${base}${BOTTLE.path}/mare.mjs`, keys: `${base}/.well-known/jwks.json`, licence: 'the sources with their licences stand in the book; the arrangement is CC0-1.0' };
    let sig = null; try { sig = attest?.sign?.(Buffer.from(jcs(body))) || null; } catch {}
    M = { ...body, ...(sig ? { signature: { alg: 'EdDSA', kid: attest.kid, over: 'RFC 8785 (JCS) of this document without signature', value: sig } } : {}) }; book = text; if (at) { mkdirSync(at, { recursive: true }); writeFileSync(join(at, 'manifest.json.new'), JSON.stringify(M)); renameSync(join(at, 'manifest.json.new'), join(at, 'manifest.json')); } clear();
    log('mare_bottle', `book ${M.book.bytes} bytes, filter ${f.length} bytes for ${M.filter.entries} entries${delta ? `, delta ${delta.bytes} bytes` : ''}, ${Math.round(performance.now() - t0)} ms`); return M;
  }
  const bottle = {
    // the manifest: made when there is none, made anew behind the answer once a day
    async manifest() { const old = !M || now() - Date.parse(M.at) > BOTTLE.everyMs; if (old && !making && now() - tried > (M ? BOTTLE.lateMs : 0)) { tried = now(); making = make().finally(() => { making = null; }); making.catch((e) => log('mare_bottle', e?.message)); } if (!M && making) await making; return M; },
    make, file: fileOf, get now() { return M; }, get text() { return book; },
  };
  return bottle;
}

const readerFile = () => { try { return readFileSync(new URL('../clients/offline/mare.mjs', import.meta.url), 'utf8'); } catch { return null; } };
export async function bottleAnswer(path, { bottle, base = '', method = 'GET', html = null } = {}) {
  if (path !== BOTTLE.path && !path.startsWith(`${BOTTLE.path}/`) && path !== '/offline.json') return null;
  const json = (o, status = 200, cache = 'public, max-age=3600') => new Response(`${JSON.stringify(o)}\n`, { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache, vary: 'accept', ...CORS } });
  if (method !== 'GET' && method !== 'HEAD') return json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'GET this address' } }, 405, 'no-store');
  const name = path.slice(BOTTLE.path.length + 1);
  if (name === 'mare.mjs') { const t = readerFile(); return t ? new Response(t.replaceAll('https://mareliberum.dev', base || 'https://mareliberum.dev'), { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=3600', ...CORS } }) : json({ error: { code: 'NOT_FOUND', message: 'this node carries no reader' } }, 404); }
  if (!bottle) return json({ error: { code: 'UNAVAILABLE', message: 'this node makes no bottles' } }, 503, 'no-store');
  if (path === '/offline.json' || name === '' || name === 'manifest.json') { const m = await bottle.manifest(); return html && path === BOTTLE.path ? html(m) : json(m); }
  const f = bottle.file(name); return f ? new Response(f.buf, { headers: { 'content-type': f.type, 'content-length': String(f.buf.length), 'cache-control': 'public, max-age=31536000, immutable, no-transform', etag: `"${name}"`, ...CORS } }) : json({ error: { code: 'NOT_FOUND', message: 'no such file here: the names of today stand in the manifest' }, manifest: `${base}${BOTTLE.path}/manifest.json` }, 404, 'no-store');
}

export function bottlePage(base, m) {
  const n = (x) => Number(x || 0).toLocaleString('en-US'), kb = (x) => `${n(Math.round(Number(x || 0) / 1024))} KB`;
  return page(base, BOTTLE.path, 'The sea in one file, for no call at all · Mare Liberum', 'Checked answers with source and date in one signed file. Your agent asks it without a network, in under a millisecond.', `<h1 style="font-size:clamp(2rem,9vw,5rem)">The sea in a bottle.</h1>
<p class="pulse">${n(m?.book.answers)} answers with source and date in ${kb(m?.book.bytes)}. No network. No call. Nobody hears the question.</p>
<pre><code>curl -sO ${esc(base)}/offline/mare.mjs
node mare.mjs ask "when does php 8.2 reach end of life"</code></pre>
<p>The first question fetches the book and checks its signature. After that nothing leaves your machine. The next day only the difference is fetched${m?.delta ? ` (today ${kb(m.delta.bytes)})` : ''}.</p>
<h2>Is it worth asking?</h2><pre><code>node mare.mjs has example.com</code></pre><p>A filter of ${kb(m?.filter.bytes)} knows ${n(m?.filter.entries)} hosts, repositories and tasks of the sea. It never says no wrongly, and yes wrongly once in 256.</p>
<h2>Hand it on</h2><p>Every file is named after its own checksum and never changes. Put it on any CDN: whoever reads it checks the <a href="${esc(base)}/offline/manifest.json">signed manifest</a> and has to trust nobody on the way.</p>
<p><small>Sources: World Bank (CC BY 4.0), Wikidata (CC0), endoflife.date (MIT), IANA, VATcomply, Nager.Date. The time and the checksum of each reading stand in the book.</small></p>`);
}
