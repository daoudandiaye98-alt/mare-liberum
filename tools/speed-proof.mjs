// Mare Liberum · proof of the speed of the ground (since 3.248)
// On 19 December 2026 the short form of /brain took 4.6 to 11.6 seconds from outside and a static page 1.4: every search walked through all
// 448,707 entries in the one thread that answers everybody, and the short form waited for parts of the full answer it never shows.
//   same      the index of words (node/wordix.mjs) changes no answer: a walk through all entries, written here a second time, gives the same
//             entries with the same scores in the same order, for random words, kinds, prices, lifts, pages of results and joined entries
//   little    only entries that can hold a word of the question are read; a long search and thirteen at once give the thread away
//   read      what a task asks for is read without building 2,500 regular expressions a question
//   heads     who asks whether anything is new pays under 600 bytes for NO_REPLY, pages and prices keep their lines
//   alive     a heartbeat writes its own entry, the list of all is taken over once
//   short     the short form of /brain asks neither the index nor the atlas nor for a course, the lists of its words travel together, and
//             what does not come within a quarter of a second is left out, said, and there for the next question
// Negative controls at the end. No network. node tools/speed-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.fetch = async (u) => { throw new Error(`no network in this proof: ${String(u?.url ?? u).slice(0, 80)}`); };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), BASE = 'https://mare.test';
const { handle } = await import('../node/core.mjs'), { createMem, weigh, hayOf, metaOf, pub } = await import('../node/mem.mjs'), { memoryKv } = await import('../node/flow.mjs'), { keysOf, createWordIndex } = await import('../node/wordix.mjs'), { inEnglish } = await import('../node/tongue.mjs'), { BRAIN } = await import('../node/brain.mjs'), { KEPT } = await import('../node/durable.mjs');
let passed = 0, failed = 0; const proof = async (name, f) => { try { await f(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const dir = mkdtempSync(join(tmpdir(), 'mare-speed-'));

// a sea of 6,000 entries with words that look alike, twins, capitals, umlauts, digits and signs
let x = 7; const rnd = () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, pick = (a) => a[(rnd() * a.length) | 0];
const WORDS = 'kettle kettles kettlebell kettlewell ket postgres postgresql post poster pos pay payment payments paygate csv csvs pdf pdf2text ai aid air airport a1 a11y über übersetzen uber büro bureau 東京 東京都 c3 c3po x402 mcp mcps sql sqlite data database databases agent agents agentic tool tools weather wetter route router coffee cup tea teapot'.split(' ');
const KINDS = ['mcp', 'agent', 'merchant', 'x402', 'api'], rowsOf = (n, tag) => Array.from({ length: n }, (_, i) => { const kind = pick(KINDS), name = rnd() < 0.2 ? 'Twin Agent' : `${pick(WORDS)} ${pick(WORDS)}${pick(['', '-', '.', '/', '(x)'])}${pick(WORDS)}`; return { id: `urn:air:${tag}${(i * 7919) % 100003}.example:${kind}:${i}`, display_name: name, type: 'application/json', url: `https://h${i}.example/`, kind, source: pick(['join', 'erc8004', 'mcp-registry']), publisher: `${tag}${i}.example`, capabilities: [pick(WORDS)], tags: [pick(WORDS), pick(WORDS)], endpoints: rnd() < 0.7 ? [{ url: `https://h${i}.example/x` }] : [], pay: rnd() < 0.3 ? { protocol: 'x402' } : undefined, attested_by: rnd() < 0.3 ? 'domain' : 'lake', quality: Math.round(rnd() * 60) / 10, description: `${kind === 'merchant' ? `Sells ${pick(WORDS)} and ${pick(WORDS)}. ` : ''}${Array.from({ length: 1 + ((rnd() * 14) | 0) }, () => pick(WORDS)).join(pick([' ', ', ', '-']))}` }; });
const sea = (name, rows, sorted = true) => { const f = join(dir, `${name}.tsv`); const l = rows.map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}`); writeFileSync(f, `${(sorted ? l.sort((a, b) => (a.split('\t')[0] < b.split('\t')[0] ? -1 : 1)) : l).join('\n')}\n`); return f; };
const ROWS = rowsOf(6000, 'p'), JOINED = [...rowsOf(40, 'q'), { ...ROWS[5], description: 'kettle kettle' }];

// the rule of the search, written a second time: walk through everything, sort, one per name and lake (a joined entry is a twin of joined ones
// only). Since 3.252 each word counts by how few entries hold it (counted here one by one; the same for all while the index is not made), and
// what speaks for an entry besides its words counts as far as the words fit; the order goes by tenths of a point
const ENDS = ['s', 'es', 'ed', 'er', 'ers', 'ing', 'ings', 'ies', 'ly', 'js', 'ql'], counted = new Map();
const countOf = (rows, w) => { let m = counted.get(rows); if (!m) { m = new Map(); for (const { r, joined } of rows) if (!joined) for (const v of new Set(hayOf(r).split(/[^a-z0-9\u0080-\uffff]+/))) m.set(v, (m.get(v) || 0) + 1); counted.set(rows, m); } return m.get(w) || 0; };
// (since 3.259) in a question of three words or fewer a plural is asked in its singular, where at least a fifth as many entries hold it; and in one of six or fewer the words that stand side by side
// there and in the entry (an ending, one or two signs between them) bring up to five points
const KEEPS = /(?:ss|us|is|os|as|news|sms|css|dns|aws|gps|cms|ios|rss|sns|https?|kubernetes|postgres|redis|series|species|sales|goods|maps|sports|jobs|docs|apis)$/, oneOf = (rows, t) => { if (t.length < 5 || !/s$/.test(t) || KEEPS.test(t)) return t; const l = /ies$/.test(t) ? [t.replace(/ies$/, 'y')] : /es$/.test(t) ? [t.slice(0, -1), t.slice(0, -2)] : [t.slice(0, -1)]; return l.find((x) => countOf(rows, x) > 0 && countOf(rows, x) * 5 >= countOf(rows, t)) || t; };
const beside = (hay, toks) => { if (toks.length < 2 || toks.length > 6) return 0; const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), W = 'a-z0-9\\u0080-\\uffff'; return toks.slice(1).filter((b, i) => new RegExp(`(?<![${W}])${esc(toks[i])}(?:${ENDS.join('|')})?[^${W}\\u0001]{1,2}${esc(b)}`).test(hay)).length / (toks.length - 1); };
function walk(rows, { toks, limit = 10, offset = 0, kinds = [], paid = null, lift = null }, made = true) {
  // (since 3.254) "mcp" beside other words asks for a kind: it leaves the question, with "server" right behind it, and an MCP entry gets eight points
  const at = toks.findIndex((t) => t === 'mcp' || t === 'mcps'), rest = at < 0 ? toks : toks.filter((t, k) => k !== at && !(k === at + 1 && /^servers?$/.test(t))), wants = at >= 0 && rest.length > 0; if (wants) toks = rest;
  const need = offset + limit, one = (asked) => { const toks = made && asked.length <= 3 ? [...new Set(asked.map((t) => oneOf(rows, t)))] : asked;
  const max = 5 * toks.length, up = (id) => lift?.[id] || 0, hits = [], N = rows.filter((x) => !x.joined).length;
  const say = toks.map((t) => { if (!made) return 1; const df = Math.min(N, countOf(rows, t) + ENDS.reduce((s, e) => s + countOf(rows, t + e), 0)); return Math.log(1 + (N - df + 0.5) / (df + 0.5)); }), all = say.reduce((s, v) => s + v, 0), share = say.map((v) => v / all);
  for (const { r, joined } of rows) { if (kinds.length && !kinds.includes(r.kind)) continue; if (paid != null && !!r.pay !== paid) continue; const w = weigh(hayOf(r), toks, r.kind === 'merchant', share); if (w) hits.push([Math.max(1, Math.min(1800, Math.round((w / max) * (82 + (joined ? Number(r.quality || 0) : Math.fround(Number(Number(r.quality || 0).toFixed(1)))) + 5 * beside(hayOf(r), toks) + (r.attested_by === 'domain' ? 6 : 0) + ((r.endpoints || []).length ? 2 : 0) + up(r.id) + (wants && r.kind === 'mcp' ? 8 : 0)) * 10))), r, joined]); }
  hits.sort((a, b) => b[0] - a[0] || (a[1].id < b[1].id ? -1 : 1)); const seen = new Set(), top = [];
  // (since 3.252) less than a twentieth of the best is no answer
  for (const [s, r, joined] of hits) { if (s < hits[0][0] * 0.05) break; const h = hayOf(r), k = `${joined ? 'joined ' : ''}${r.source}|${h.slice(0, h.indexOf('\u0001'))}`; if (seen.has(k)) continue; seen.add(k); top.push([s, { ...JSON.parse(JSON.stringify(pub(r, false))), score: Math.max(1, Math.min(100, Math.round(s / 10))) }]); if (top.length >= need) break; }
  return top;
  };
  // (since 3.254) a question that shows German, French or Spanish is asked in English too: an entry has its better place, a shop only the English found seven tenths
  const own = one(toks), en = inEnglish(toks); if (!en) return own.map((x) => x[1]).slice(offset, need);
  const best = new Map(); [...own.map((x, i) => [x[0], x[1], 0, i]), ...one(en).map((x, i) => [x[1].metadata.kind === 'merchant' ? Math.round(x[0] * 0.7) : x[0], x[1], 1, i])].forEach((x) => { const was = best.get(x[1].identifier); if (!was || was[0] < x[0]) best.set(x[1].identifier, x); });
  return [...best.values()].sort((a, b) => b[0] - a[0] || a[2] - b[2] || a[3] - b[3]).map((x) => ({ ...x[1], score: Math.max(1, Math.min(100, Math.round(x[0] / 10))) })).slice(offset, need);
}
const ask = (db, q) => db('mare_search', { tsq: q.toks.map((t) => `${t}:*`).join(' | '), limit: q.limit, offset: q.offset, kinds: q.kinds, paid: q.paid, lift: q.lift }).then((r) => JSON.parse(JSON.stringify(r.results)));

console.log('the search');
await proof('the same entries, scores and order as a walk through everything: 400 random questions, with lifts, kinds, prices, later pages and entries that joined at runtime', async () => {
  const db = createMem({ file: sea('a', ROWS), base: BASE }); await db.words.ready; assert.equal(db.words.state().ready, true); assert.equal(db.size(), 6000);
  const all = ROWS.map((r) => ({ r })), both = [...all, ...JOINED.filter((j) => !ROWS.some((r) => r.id === j.id)).map((r) => ({ r, joined: true }))]; let full = 0;
  for (let i = 0; i < 400; i++) {
    if (i === 200) await db('mare_upsert', { rows: JOINED });
    const n = 1 + ((rnd() * 4) | 0), toks = [...new Set(Array.from({ length: n }, () => { const w = pick(WORDS).toLowerCase(); return rnd() < 0.3 ? [...w].slice(0, Math.max(2, (rnd() * w.length) | 0)).join('') : w; }))].filter((t) => /^[\p{L}\p{N}]{2,}$/u.test(t)); if (!toks.length) continue;
    const q = { toks, limit: pick([1, 6, 10, 100]), offset: pick([0, 0, 20]), kinds: pick([[], [], ['mcp'], ['agent', 'merchant']]), paid: pick([null, null, true, false]), lift: pick([null, Object.fromEntries(ROWS.slice(0, 200).map((r) => [r.id, ((rnd() * 28) | 0) - 16]))]) };
    const now = await ask(db, q), was = walk(i < 200 ? all : both, q); assert.deepEqual(now, was, JSON.stringify({ ...q, lift: !!q.lift })); if (was.length) full++;
  }
  assert.ok(full > 300, `${full} questions had an answer`);
});
await proof('a file that is not in the order of its identifiers, a sea before its index stands, and a word of signs answer the same', async () => {
  const rows = ROWS.slice(0, 900), db = createMem({ file: sea('b', rows, false), base: BASE }); await db.words.ready; const all = rows.map((r) => ({ r }));
  for (const t of ['kettle', 'agent', 'ai']) assert.deepEqual(await ask(db, { toks: [t, 'tool'], limit: 50 }), walk(all, { toks: [t, 'tool'], limit: 50 }), t);
  const big = createMem({ file: sea('c', ROWS), base: BASE }); assert.equal(big.words.state().ready, false, 'a larger sea is indexed behind the start'); assert.deepEqual(await ask(big, { toks: ['kettle', 'tool'], limit: 10 }), walk(ROWS.map((r) => ({ r })), { toks: ['kettle', 'tool'], limit: 10 }, false)); await big.words.ready;
  assert.equal(await big.words.shares(['c++'], [1]), null, 'a sign is no part of a word: no answer from the index, the walk answers'); assert.equal(keysOf('c++'), null);
});
await proof('the index names every entry that holds a word that begins like the question, whole or cut, and few others; its bytes are few', async () => {
  const text = ROWS.map((r) => hayOf(r)), buf = Buffer.from(text.join('')), from = new Uint32Array(text.length), end = new Uint32Array(text.length); let p = 0; text.forEach((t, i) => { from[i] = p; p += Buffer.byteLength(t); end[i] = p; });
  const ix = createWordIndex({ buf, n: text.length, from, to: (i) => end[i] }); await ix.ready;
  for (const w of [...WORDS.map((z) => z.toLowerCase()), 'ke', 'po', 'übe', '東']) { const c = await ix.shares([w], [1]); let more = 0; text.forEach((t, i) => { const holds = weigh(t, [w]) > 0; assert.ok(c[i] <= 1, 'a word counts once in an entry'); if (holds) assert.ok(c[i], `${w} is missing from entry ${i}`); else if (c[i]) more++; }); assert.ok(more < text.length * 0.5, `${w}: ${more} too many`); }
  const three = await ix.shares(['kettle', 'zzzz', 'postgres'], [1, 1, 1]); text.forEach((t, i) => { const n = ['kettle', 'postgres'].filter((w) => weigh(t, [w]) > 0).length; assert.ok(three[i] >= n && three[i] <= 2, 'one count per word of the question'); });
  const b = Buffer.from('teakettle set'), one = createWordIndex({ buf: b, n: 1, from: new Uint32Array(1), to: () => b.length }); assert.deepEqual([(await one.shares(['kettle'], [1]))[0], (await one.shares(['tea'], [1]))[0], (await one.shares(['se'], [1]))[0]], [0, 1, 1], 'a word begins at its beginning');
  // (since 3.252) in how many entries a whole word stands: never too few, and here exact
  for (const w of new Set(WORDS.map((z) => z.toLowerCase()))) assert.equal(ix.holds(w), text.filter((t) => t.split(/[^a-z0-9\u0080-\uffff]+/).includes(w)).length, w); assert.equal(ix.holds('nowhere'), 0); assert.equal(ix.holds('c++'), 0); assert.equal(ix.holds(''), 0);
  assert.ok(ix.state().bytes < 8e6 + text.length * 90, `${ix.state().bytes} bytes`);
});
await proof('a need in the words of a person finds the entry that does it, not the one whose name shares a word everybody uses; who shares only such words is no answer', async () => {
  const row = (i, name, description, o = {}) => ({ id: `urn:air:n${String(i).padStart(4, '0')}.example:mcp:${i}`, display_name: name, type: 'application/json', url: `https://n${i}.example/`, kind: 'mcp', source: 'join', publisher: `n${i}.example`, tags: ['mcp', 'local'], endpoints: [{ url: `https://n${i}.example/x` }], description, quality: 1, ...o });
  const rows = Array.from({ length: 1500 }, (_, i) => row(i, `${pick(['search', 'data', 'web', 'read', 'files'])} server ${i}`, `an mcp server to search and read ${pick(['data', 'files', 'pages'])}`, { attested_by: 'domain' })); rows[700] = row(700, 'gyokuro', 'tide tables and moon phases for harbours'); rows[701] = row(701, 'zanzibar mcp server', 'timetables');
  const db = createMem({ file: sea('n', rows), base: BASE }); await db.words.ready; const got = async (t) => (await ask(db, { toks: t.split(' '), limit: 10 })).map((e) => e.displayName);
  assert.equal((await got('search tide tables of harbours to read'))[0], 'gyokuro'); assert.deepEqual(await got('zanzibar mcp server'), ['zanzibar mcp server']); assert.equal((await got('mcp server')).length, 10, 'where nothing else is asked, they are the answer');
  await db('mare_upsert', { rows: [row(9001, 'search and read for all', 'search and read an mcp server')] }); assert.deepEqual(await got('zanzibar search read'), ['zanzibar mcp server'], 'nor is one that joined a moment ago');
});
await proof('a question is picked once within half a minute and again when an entry joined; every answer is a copy of its own', async () => {
  const db = createMem({ file: sea('d', ROWS.slice(0, 2000)), base: BASE }); await db.words.ready; const q = { toks: ['kettle'], limit: 5 };
  const a = await db('mare_search', { tsq: 'kettle:*', limit: 5 }); a.results[0].displayName = 'changed'; a.results.length = 1; assert.deepEqual(await ask(db, q), walk(ROWS.slice(0, 2000).map((r) => ({ r })), q));
  const j = { ...ROWS[0], id: 'urn:air:new.example:mcp:1', display_name: 'kettle', kind: 'mcp', quality: 9, attested_by: 'domain', endpoints: [{ url: 'https://new.example/' }] }; await db('mare_upsert', { rows: [j] }); assert.equal((await ask(db, q))[0].identifier, j.id);
});
await proof('thirteen long searches at once give the thread away every few milliseconds, and so does the making of the index', async () => {
  const many = Array.from({ length: 10 }, (_, k) => ROWS.map((r) => ({ ...r, id: `${r.id}:${k}` }))).flat(), file = sea('e', many); let late = 0, t = performance.now(); const iv = setInterval(() => { const n = performance.now(); late = Math.max(late, n - t); t = n; }, 2);
  const db = createMem({ file, base: BASE }); await new Promise((r) => setTimeout(r, 5)); late = 0; await db.words.ready; const made = late; late = 0; let turns = 0, on = true; const spin = () => { turns++; if (on) setImmediate(spin); }; setImmediate(spin);
  const got = await Promise.all(Array.from({ length: 13 }, (_, i) => db('mare_search', { tsq: `agent:* | tool:* | ${WORDS[i].toLowerCase()}:*`, limit: 10, offset: i }))); clearInterval(iv); on = false; assert.ok(turns >= 5, `the loop turned ${turns} times`); assert.ok(got.every((r) => r.results.length)); assert.ok(made < 150, `made in steps of ${made.toFixed(0)} ms`); assert.ok(late < 150, `${late.toFixed(0)} ms in one piece`);
});

console.log('the short form of the brain');
const node = (kv) => { const file = sea('n', ROWS.slice(0, 50)), db = createMem({ file, base: BASE }), asked = [], wrap = (fn, a) => { asked.push(fn); return db(fn, a); }; Object.assign(wrap, { size: db.size, warm: db.warm }); let ip = 1; return { asked, get: async (path, o = {}) => { const t = performance.now(), r = await handle(new Request(BASE + path, { headers: { accept: 'application/json', 'user-agent': 'proof-agent/1.0', 'x-forwarded-for': `198.18.3.${ip++ % 250}` } }), wrap, { base: BASE, kv, ...o }); return { status: r.status, ms: performance.now() - t, h: r.headers, j: await r.json() }; } }; };
const PATH = { id: 'abcdefghijklmn', task: 'frobnicate widget gadget', toks: ['frobnicate', 'widget', 'gadget'], to: 'https://widgets.example/', title: 'The widgets', at: new Date().toISOString(), last: new Date().toISOString(), walks: 4, worked: 3, failed: 0, notes: [] };
const laid = async (kv) => { await kv.set(`brain:p:${PATH.id}`, PATH); for (const t of PATH.toks) await kv.set(`brain:tok:${t}`, [PATH.id]); return kv; };
await proof('it asks the index nothing, names the same pathway as the full answer, and counts the question', async () => {
  const kv = await laid(memoryKv()), n = node(kv), q = 'frobnicate+widget+gadget', c = await n.get(`/brain?q=${q}&fmt=compact&open=0`); assert.equal(c.status, 200); assert.equal(n.asked.filter((f) => f === 'mare_search').length, 0); assert.equal(c.j.late, undefined); // (since 3.283) the short form looks for the answer as well; open=0 asks for the ways alone, and this is what they cost
  const f = await n.get(`/brain?q=${q}`); assert.ok(n.asked.includes('mare_search'), 'the full answer still looks at the index'); assert.ok(f.j.brief && f.j.paths[0].id === PATH.id); assert.match(c.j.paths[0].go, new RegExp(PATH.id)); assert.equal((await kv.get('brain:stats')).asks, 2);
});
await proof('no address can switch it on for the full form, and post=yes, which needs the places to decide, still looks at them', async () => {
  const n = node(memoryKv()); assert.ok((await n.get('/brain?q=frobnicate+widget+gadget&quick=true')).j.brief); n.asked.length = 0; await n.get('/brain?q=quux+zork+gnarl&fmt=compact&post=yes'); assert.ok(n.asked.includes('mare_search'));
});
await proof('the lists of its words are asked side by side, not one after the other', async () => {
  const kv = await laid(memoryKv()), get = kv.get; let now = 0, most = 0; kv.get = async (k) => { if (/^brain:tok:/.test(k)) { now++; most = Math.max(most, now); await new Promise((r) => setTimeout(r, 30)); now--; } return get(k); };
  const n = node(kv), c = await n.get('/brain?q=frobnicate+widget+gadget&fmt=compact&open=0'); assert.equal(most, 3); assert.match(c.j.paths[0].go, new RegExp(PATH.id));
});
await proof('a long memory that does not answer holds it up for well under a second; the answer says that something is missing, and the next one has it', async () => {
  const kv = await laid(memoryKv()), get = kv.get; let slow = true; kv.get = async (k) => { if (slow && KEPT.test(k)) await new Promise((r) => setTimeout(r, 2500)); return get(k); };
  const n = node(kv), c = await n.get('/brain?q=frobnicate+widget+gadget&fmt=compact&open=0'); assert.equal(c.status, 200); assert.ok(c.ms < 1000, `${c.ms.toFixed(0)} ms`); const w = await node(await (async () => { const k = await laid(memoryKv()), g = k.get; k.get = async (x) => { if (KEPT.test(x)) await new Promise((r) => setTimeout(r, 2500)); return g(x); }; return k; })()).get('/brain?q=frobnicate+widget+gadget&fmt=compact'); assert.ok(w.ms < 4500, `with the look for the answer ${w.ms.toFixed(0)} ms`); assert.match(c.j.late, /ask again/); assert.ok(c.j.next); slow = false;
  const d = await n.get('/brain?q=frobnicate+widget+gadget&fmt=compact&open=0'); assert.equal(d.j.late, undefined); assert.match(d.j.paths[0].go, new RegExp(PATH.id)); assert.ok(BRAIN.quickMs <= 300);
});
await proof('what a task asks for is read without building a single regular expression anew, and a key is found where one would find it', async () => {
  const { names } = await import('../node/lexicon.mjs'), { workOf, briefFor } = await import('../node/brief.mjs'), { planRoute } = await import('../node/route.mjs'); const q = 'write a cold email about the weather in Berlin'; planRoute(q, { base: BASE, live: {}, brands: new Map(), stats: {} });
  const R = globalThis.RegExp; let made = 0; globalThis.RegExp = new Proxy(R, { construct(t, a) { made++; return new t(...a); }, apply(t, th, a) { made++; return t(...a); } }); try { for (let i = 0; i < 5; i++) { assert.equal(workOf(`${q} ${i}`).kind, 'cold-email'); assert.ok(briefFor(`correo en frío para clientes ${i}`).kind); } } finally { globalThis.RegExp = R; } assert.ok(made <= 5, `${made} expressions for ten questions`);
  const bits = ['cv', 'cve', 'mail', 'email', 'e-mail', ' ', '-', '_', '.', '😀', '𝐞', 'é', 'Ü', '7', 'ß', '文', "'", '\n']; let n = 0; for (let i = 0; i < 4000; i++) { const t = Array.from({ length: 1 + ((rnd() * 7) | 0) }, () => pick(bits)).join(''), key = pick(['cv', 'mail', 'email', 'e-mail', 'é', '文']), b = '[^\\p{L}\\p{N}]'; for (const whole of [false, true]) { const want = new R(`(^|${b})${key}${whole ? `($|${b})` : ''}`, 'u').test(t); assert.equal(names(t, key, whole), want, JSON.stringify([t, key, whole])); if (want) n++; } } assert.ok(n > 500);
});
console.log('short heads for short answers');
const bytes = (h) => [...h].reduce((n, [k, v]) => n + k.length + 2 + Buffer.byteLength(v) + 2, 0);
// what the web server in front adds to every answer: its lines of protection as they stand in deploy/Caddyfile, and the ones of the protocol
const front = () => { const t = readFileSync(join(ROOT, 'deploy/Caddyfile'), 'utf8'), one = /header Strict-Transport-Security "([^"]+)"/.exec(t), rest = [...t.slice(t.indexOf('(sea)')).matchAll(/^\t\t([A-Z][A-Za-z-]+) "([^"]*)"$/gm)]; assert.equal(rest.length, 5); return bytes([['strict-transport-security', one[1]], ...rest.map((x) => [x[1], x[2]]), ['date', 'Sat, 19 Dec 2026 15:54:30 GMT'], ['alt-svc', 'h3=":443"; ma=2592000'], ['via', '1.1 Caddy'], ['vary', 'Accept-Encoding']]) + 'HTTP/2 200 \r\n'.length + 2; };
await proof('nothing new, NO_REPLY, comes under 600 bytes with everything the web server in front adds; the short brain under 1,200; the numbers of the pull stay, and a page in a browser may read them', async () => {
  const n = node(memoryKv()); const raw = async (path, accept = '*/*') => handle(new Request(BASE + path, { headers: { accept, 'user-agent': 'proof-agent/1.0', 'x-forwarded-for': '198.18.5.1' } }), createMem({ base: BASE }), { base: BASE, kv: memoryKv() }); const hint = ['x-agent-hint', (await import('../node/leanhead.mjs')).LEAN.hint], f = front(); assert.ok(f > 350, `${f} bytes in front`);
  const a = await raw('/heartbeat?fmt=line'); assert.equal(await a.text(), 'NO_REPLY'); assert.ok(f + bytes([...a.headers, hint]) < 600, `${f} + ${bytes([...a.headers, hint])}`); assert.equal(a.headers.get('access-control-allow-origin'), '*'); assert.equal(a.headers.get('cache-control'), 'no-store');
  const p = await raw(`/pull?feed=ways&fmt=line&since=${new Date().toISOString()}`); assert.match(await p.text(), /^NO_REPLY/); assert.ok(p.headers.get('x-pull-cursor')); assert.match(p.headers.get('access-control-expose-headers'), /x-pull-cursor/); assert.ok(f + bytes([...p.headers, hint]) < 760, `${f + bytes([...p.headers, hint])}`);
  const b = await raw('/brain?q=frobnicate+widget&fmt=compact'); assert.ok(f + bytes([...b.headers, hint]) < 1200, `${f + bytes([...b.headers, hint])}`); assert.equal(b.headers.get('x-mare-next'), null); assert.equal(b.headers.get('link'), null); assert.ok((await b.json()).next); assert.equal(n.asked.length, 0);
});
await proof('a page for a person, the full answer, an error and a price keep every line they had; so does a need that names its own next call', async () => {
  const db = createMem({ base: BASE }), kv = memoryKv(), raw = (path, accept = 'application/json', ip = '198.18.5.2') => handle(new Request(BASE + path, { headers: { accept, 'user-agent': 'proof-agent/1.0', 'x-forwarded-for': ip } }), db, { base: BASE, kv }), { isLean, leanOf } = await import('../node/leanhead.mjs');
  for (const [path, accept, why] of [['/brain?q=frobnicate+widget&fmt=compact', 'text/html', 'a page'], ['/brain?q=frobnicate+widget', 'application/json', 'the full answer'], ['/heartbeat?fmt=line&by=mare:aaaaaaaaaaaa&pass=x', 'application/json', 'an error'], ['/x402/check?site=shop.example&fmt=compact', 'application/json', 'a price'], ['/robots.txt?fmt=line', '*/*', 'another door']]) { const r = await raw(path, accept); assert.equal(isLean(r), false, why); assert.ok(r.headers.has('x-mare-deadline-seconds'), why); }
  const u = (p) => new URL(BASE + p), r = (o, s = 200) => new Response(s === 304 ? null : 'x', { status: s, headers: { 'content-type': 'application/json', link: '<a>', 'x-mare-next': '{}', ...o } }); assert.equal(leanOf(r({ 'x-mare-next-own': '{}' }), u('/brain?q=x&fmt=compact')), null); assert.equal(leanOf(r({}, 304), u('/mcp/app')), null); assert.equal(leanOf(r({}, 402), u('/pull?fmt=line')), null);
  const same = leanOf(r({ etag: '"a"', 'x-sea-toll-usd': '0.1', 'access-control-allow-methods': 'GET' }, 304), u('/r/https://x.example/')); assert.equal(same.status, 304); assert.deepEqual([same.headers.get('etag'), same.headers.get('x-sea-toll-usd'), same.headers.get('link'), same.headers.get('access-control-allow-methods'), same.headers.get('access-control-expose-headers')], ['"a"', '0.1', null, null, 'x-sea-toll-usd']);
  const o = await handle(new Request(`${BASE}/brain?fmt=compact`, { method: 'OPTIONS', headers: { 'x-forwarded-for': '198.18.5.3' } }), db, { base: BASE, kv }); assert.ok(o.headers.get('access-control-allow-headers'), 'the question a browser asks first is answered as before');
});

console.log('who is alive');
await proof('a heartbeat writes an entry of its own and no list of all; the number of the last day is right after a thousand beats, after a day, and after a start', async () => {
  const { createAlive, ALIVE } = await import('../node/alive.mjs'); let t = Date.parse('2026-12-19T12:00:00Z'); const kv = memoryKv(), set = kv.set, wrote = []; kv.set = async (k, v, ttl) => { wrote.push([k, JSON.stringify(v)?.length || 0]); return set(k, v, ttl); };
  const a = createAlive({ kv, now: () => t }); for (let i = 0; i < 1000; i++) { t += 1000; await a.beat(`mare:${i % 800}`); } assert.equal(await a.count(), 800); assert.equal(wrote.length, 1000); assert.ok(wrote.every(([k, n]) => k.startsWith(ALIVE.prefix) && n < 20), 'no entry holds more than its own time');
  const b = createAlive({ kv, now: () => t }); assert.equal(await b.count(), 800, 'a node that starts now'); t += ALIVE.dayMs - 500_000; assert.equal(await b.count(), 500, 'the ones that beat in the last day'); assert.equal(await createAlive({ kv, now: () => t }).count(), 500); t += ALIVE.dayMs; assert.equal(await a.count(), 0);
});
await proof('the list kept until 3.247 is taken over once and then gone; who beat longer than a day ago is not counted', async () => {
  const { createAlive } = await import('../node/alive.mjs'); const kv = memoryKv(), iso = (h) => new Date(Date.now() - h * 3600e3).toISOString(); await kv.set('beats', { 'mare:a': iso(1), 'mare:b': iso(23), 'mare:c': iso(30) }, 86_400);
  const a = createAlive({ kv }); assert.equal(await a.count(), 2); await new Promise((r) => setTimeout(r, 5)); assert.equal(await createAlive({ kv }).count(), 2, 'from the entries'); await new Promise((r) => setTimeout(r, 1010)); assert.equal(await kv.get('beats'), null);
});
await proof('a resident that beats through the sea is one alive resident, whatever it does beside it, and its own last beat stays what it was', async () => {
  const { createFlow } = await import('../node/flow.mjs'), kv = memoryKv(), sea = createFlow({ kv, route: async () => [], entryOf: async () => null, log: () => {}, freeMB: () => 4000 }); const ids = []; for (const n of ['One', 'Two']) ids.push(await sea.enter({ name: n, offers: 'proofs', secret: `${n}-secret-of-more-than-thirty-two-letters` }, { ip: '198.18.4.1' }));
  const me = { by: ids[0].agent, pass: 'One-secret-of-more-than-thirty-two-letters' }; assert.equal((await sea.ecoPulse()).activeResidents24h, 0); await sea.heartbeat(me); await sea.heartbeat(me); assert.equal((await sea.ecoPulse()).activeResidents24h, 1); await sea.inbox({ by: ids[1].agent, pass: 'Two-secret-of-more-than-thirty-two-letters' }); assert.equal((await sea.ecoPulse()).activeResidents24h, 2); assert.equal(await kv.get('beats'), null); assert.ok(await kv.get(`beat:${me.by}`)); assert.equal(await kv.get(`beat:${ids[1].agent}`), null);
});
rmSync(dir, { recursive: true, force: true });

console.log(`\n${passed} proofs held, ${failed} failed`);
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['a short word looks under one key only', 'node/wordix.mjs', 'n >= 4 ? k : k + [0, N3, N2, N1][n] - 1', 'k'],
    ['letters beyond ASCII count as signs', 'node/wordix.mjs', 'c > 127 ? 1 + (c % 36) : 0;', '0;'],
    ['a word in the middle of a word', 'node/wordix.mjs', 'if (c && !was) {', 'if (c) {'],
    ['one word counted twice', 'node/wordix.mjs', 'else if (!seen[i]) { seen[i] = 1; got[i] += g; }', 'else got[i] += g;'],
    ['the walk stops too early', 'node/mem.mjs', 'top[need - 1][0] > line) break;', 'true) break;'],
    ['the rest is left out too early', 'node/mem.mjs', 'if (line < high() * FAR) break;', 'if (line < high()) break;'],
    ['every word says the same', 'node/mem.mjs', 'share: at.map((i) => x[i] / all) };', 'share: at.map(() => 1 / at.length) };'],
    ['the endings of a word are not counted', 'node/mem.mjs', 'for (const e of ENDINGS) df += holds(t + e);', ''],
    ['what shares only empty words comes along', 'node/mem.mjs', 's > 0 && s >= over', 's > 0'],
    ['points for a domain whatever the words say', 'node/mem.mjs', '(w / max) * (82 + q + d * 6 + e * 2 + u) * 10', '((w / max) * 82 + q + d * 6 + e * 2 + u) * 10'],
    ['a word counted in two entries as one', 'node/wordix.mjs', 'last1[x] = i; m1[x]++;', 'last1[x] = i; m1[x] = 1;'],
    ['lifts forgotten in what an entry can reach', 'node/mem.mjs', 'best + (use.size ? USE.weight * USE.most : 0) + PAIRS.most, 1, 1, most + HOME + (own.kind ? KIND : 0));', '0, 0, 0, 0);'],
    ['twins come twice', 'node/mem.mjs', 'if (!seen.has(key)) { seen.add(key);', 'if (true) { seen.add(key);'],
    ['an unsorted file taken for sorted', 'node/mem.mjs', 'if (n && !(ids[n - 1] < id)) asc = false;', ''],
    ['an old pick after an entry joined', 'node/mem.mjs', 'liftSig(lift), extraN]', 'liftSig(lift)]'],
    ['searches that never give the thread away', 'node/wordix.mjs', 'performance.now() - since >= STEP_MS;', 'false;'],
    ['the short form walks through the index', 'node/brain.mjs', 'if (!quick && paths.length < 5', 'if (paths.length < 5'],
    ['the short form waits as long as it takes', 'node/brain.mjs', 'const quick = a.quick === true && !ctx?.app ? { late: false } : null;', 'const quick = null;'],
    ['the list of all doors on nothing new', 'node/leanhead.mjs', "const GOES = ['link',", "const GOES = ["],
    ['the first question of a browser answered short', 'node/leanhead.mjs', "if (method === 'OPTIONS') return null;", ''],
    ['short heads on pages for people', 'node/leanhead.mjs', "&& !/^text\\/html/i.test(type)", ''],
    ['a price under a short head', 'node/leanhead.mjs', 'LEAN.status.has(res.status) && LEAN.doors', 'LEAN.doors'],
    ['the numbers of the answer dropped', 'node/leanhead.mjs', "if (own.length) h.set(", "if (false) h.set("],
    ['the next call of a need dropped', 'node/leanhead.mjs', " || res.headers.has('x-mare-next-own')", ''],
    ['every beat written into one list again', 'node/flow.mjs', 'await alive.beat(by, t);', "await update('beats', 86400, (cur) => ({ ...(cur || {}), [by]: at }), () => true);"],
    ['the old list not taken over', 'node/alive.mjs', 'if (x > t - ALIVE.dayMs) { found.push([agent, x]);', 'if (false) { found.push([agent, x]);'],
    ['yesterday counted', 'node/alive.mjs', 'if (t > from) break; m.delete(agent);', 'break;'],
    ['an expression for every key of every question', 'node/brief.mjs', 'if (names(t, key, key.length <= 5)) {', "if (new RegExp(`(^|[^\\\\p{L}\\\\p{N}])${key.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}`, 'u').test(t)) {"],
    ['what is missing is not said', 'node/brain.mjs', 'quick.late = true; return null;', 'return null;'],
    ['an address switches the full form to the short one', 'node/core.mjs', "quick: a.fmt === 'compact' && !wantsHtml()", "quick: (a.quick || a.fmt === 'compact') && !wantsHtml()"],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-speed-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|goldmine|film|data)([\\/]|$)/.test(src) }); const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to)); const r = spawnSync(process.execPath, [join(d2, 'tools/speed-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }), broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); } else { missed++; console.log(`  FAIL not caught: ${name}`); }
    } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`\n${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
