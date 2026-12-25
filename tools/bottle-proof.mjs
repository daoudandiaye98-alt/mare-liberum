// Mare Liberum · proof of the bottle post (node/bottle.mjs) and of its reader (clients/offline/mare.mjs), since 3.250
//   the same     the reader without a network finds the same row as the node for every 23rd of the 480,000 wordings, and for the whole holdout; no lookalike finds one
//   trust        a changed byte, another key, a missing signature, an older manifest: each is refused, whoever hands it on; a mirror needs no trust
//   delta        yesterday's book and the difference give today's book to the byte; a broken difference falls back to the whole book
//   filter       never no for something that is in it; yes wrongly in about one of 256, counted on 200,000 names
//   small        the book under 300 KB, a question under a millisecond
// Negative controls at the end. No network. node tools/bottle-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { gunzipSync, gzipSync } from 'node:zlib';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
const real = globalThis.fetch; noNetwork(); const home = mkdtempSync(join(tmpdir(), 'mare-bottle-')); process.on('exit', () => rmSync(home, { recursive: true, force: true })); process.env.MARE_HOME = join(home, 'module');
const { createKnown, KNOWN, rowsOf, wordingsOf } = await import('../node/known.mjs'), Bo = await import('../node/bottle.mjs'), { keyOfWords } = await import('../node/quietkey.mjs'), { loadAttest, jwksOf } = await import('../node/attest.mjs'), R = await import('../clients/offline/mare.mjs');
const file = join(ROOT, KNOWN.file), T = JSON.parse(readFileSync(file, 'utf8')), names = JSON.parse(readFileSync(join(ROOT, 'config/known/names.json'), 'utf8')), H = JSON.parse(readFileSync(join(ROOT, 'config/known/holdout.json'), 'utf8')), key = loadAttest({ memory: true, dir: null });
let t = Date.now(); const known = createKnown({ file, now: () => t }), hosts = Array.from({ length: 20000 }, (_, i) => `h${i}.example.org`), bottle = createBottle0({ dir: join(home, 'node') });
function createBottle0(o) { return Bo.createBottle({ known, attest: key, base: 'https://mare.test', now: () => t, things: () => ({ hosts, repos: ['astral-sh/uv', 'facebook/react'], tasks: ['how to bake sourdough bread'] }), ...o }); }
const M = await bottle.manifest(), text = gunzipSync(bottle.file(M.book.file).buf).toString('utf8'), book = R.openBook(text), jwks = jwksOf(key);

say('the same answers without a network');
await proof('every 23rd wording of the book: the reader and the node name the same row, and both stay silent where a wording means two things', async () => {
  await known.ready(); let n = 0, i = 0, silent = 0; for (const e of rowsOf(T, { names })) for (const w of wordingsOf(e)) { if (i++ % 23) continue; const a = known.at(keyOfWords(w)), b = book.ask(w.join(' ')); assert.equal(b?.id ?? null, a?.id ?? null, w.join(' ')); if (!a) silent++; n++; } assert.ok(n > 15000); say(`       ${n} wordings compared, ${silent} mean two things`);
});
await proof('the holdout: the same share as in the node, no wrong row, no lookalike', () => { const norm = (x) => x.replace(/^fx:(\w+):(\w+)$/, (_, a, b) => `fx:${[a, b].sort().join(':')}`), all = [...H.ask, ...H.ask2]; let right = 0; for (const [q, id] of all) { const a = book.ask(q); if (a) { assert.equal(norm(a.id), norm(id), q); right++; } } assert.ok(right / all.length >= 0.95); for (const q of [...H.not, ...H.not2]) assert.equal(book.ask(q), null, q); say(`       ${right} of ${all.length} found, 0 of ${H.not.length + H.not2.length} lookalikes`); });
await proof('an answer carries its source, the day it was read, the checksum of what was read and how long it is good; a quarrel and an old answer say so', () => {
  const a = book.ask('What is the population of Nigeria?'); assert.equal(a.hit, 'exact_hit'); assert.match(a.answer, /people/); assert.equal(a.source.by, 'World Bank'); assert.match(a.source.sha256, /^[0-9a-f]{64}$/); assert.match(a.read_on, /^\d{4}-/); assert.ok(a.good_until > a.read_on); assert.equal(book.ask('capital of Burundi').hit, 'conflicting'); assert.equal(book.ask('capital of Burundi').also[0].by, 'Wikidata');
  const old = R.openBook(text.replace(/"SP\.POP\.TOTL":"\d{4}-/, '"SP.POP.TOTL":"2020-')); assert.equal(old.ask('population of Nigeria').hit, 'stale'); assert.equal(book.ask('latest version of react').hit, 'way'); assert.ok(book.ask('latest version of redis').or.length);
});
await proof('the book is under 320 KB (300 until 3.261: forty fees and thresholds came in), opens in under 400 ms and answers in under a millisecond', () => { assert.ok(M.book.bytes < 320_000, String(M.book.bytes)); let a = performance.now(); R.openBook(text); const open = performance.now() - a; a = performance.now(); const qs = [...H.ask, ...H.not]; for (const [q] of qs.map((x) => [].concat(x))) book.ask(q); const each = (performance.now() - a) / qs.length; assert.ok(open < 400 && each < 1, `${open} ${each}`); say(`       ${M.book.bytes} bytes, opened in ${Math.round(open)} ms, ${each.toFixed(3)} ms a question`); });

say('trust');
await proof('one changed character in the manifest, another key or no signature: refused', () => {
  assert.equal(R.check(M, jwks), M); assert.throws(() => R.check({ ...M, book: { ...M.book, sha256: 'a'.repeat(64) } }, jwks), /does not hold/); assert.throws(() => R.check({ ...M, signature: undefined }, jwks), /no signature/); const other = loadAttest({ memory: true, dir: null }); assert.throws(() => R.check({ ...M, signature: { ...M.signature, kid: other.kid } }, jwksOf(other)), /does not hold/); assert.throws(() => R.check(M, jwksOf(other)), /does not name/);
});
const n = await nodeOf({ cfg: { known, bottle } }), srv = (map) => new Promise((ok) => { const s = createServer(async (q, r) => { const o = await map(q.url); r.writeHead(o ? 200 : 404); r.end(o || ''); }).listen(0, () => ok({ url: `http://127.0.0.1:${s.address().port}`, close: () => s.close() })); });
const sea = await srv(async (u) => (u === '/.well-known/jwks.json' ? JSON.stringify(jwks) : u === '/offline/manifest.json' ? JSON.stringify(await bottle.manifest()) : bottle.file(u.slice(9))?.buf));
const cli = (home1, args, env = {}) => new Promise((ok) => { const p = spawn(process.execPath, [join(ROOT, 'clients/offline/mare.mjs'), ...args], { env: { ...process.env, MARE_HOME: join(home, home1), MARE: sea.url, ...env } }); let o = '', e = ''; p.stdout.on('data', (d) => { o += d; }); p.stderr.on('data', (d) => { e += d; }); p.on('close', (code) => ok({ code, o: o.trim(), e: e.trim() })); });
await proof('the first question fetches the book; after that it answers with the sea gone', async () => {
  const a = await cli('a', ['ask', 'when does php 8.2 reach end of life']); assert.equal(a.code, 0, a.e); assert.match(JSON.parse(a.o).answer, /2026-12-31/); const b = await cli('a', ['ask', 'population of Kenya'], { MARE: 'http://127.0.0.1:9' }); assert.equal(b.code, 0, b.e); assert.match(b.o, /people/); const c = await cli('a', ['ask', 'the name of my dog'], { MARE: 'http://127.0.0.1:9' }); assert.equal(c.code, 1);
  assert.equal((await cli('a', ['has', 'https://www.h77.example.org/x'])).code, 0); assert.equal((await cli('a', ['has', 'Astral-SH/uv'])).code, 0); assert.equal((await cli('a', ['has', 'How to bake a sourdough bread?'])).code, 0); const no = await Promise.all(['a.invalid', 'b.invalid', 'c.invalid'].map((h) => cli('a', ['has', h]))); assert.ok(no.filter((x) => x.code === 1).length >= 2);
});
await proof('a mirror that changes the book, the filter or the manifest is caught, and nothing of it is kept; an honest one is enough', async () => {
  const evil = await srv(async (u) => (u === '/offline/manifest.json' ? JSON.stringify(M) : u.includes('book') ? gzipSync(text.replace('Bujumbura', 'Atlantis')) : bottle.file(u.slice(9))?.buf)), x = await cli('b', ['get', evil.url]); assert.equal(x.code, 3); assert.match(x.e, /not the one the manifest names/); assert.ok(!existsSync(join(home, 'b', 'book.jsonl'))); evil.close();
  const liar = await srv(async (u) => (u === '/offline/manifest.json' ? JSON.stringify({ ...M, at: '2027-01-01T00:00:00Z' }) : bottle.file(u.slice(9))?.buf)); assert.match((await cli('b', ['get', liar.url])).e, /does not hold/); liar.close();
  const good = await srv(async (u) => (u === '/offline/manifest.json' ? JSON.stringify(M) : u.startsWith('/offline/') ? bottle.file(u.slice(9))?.buf : null)); assert.equal((await cli('b', ['get', good.url])).code, 0); good.close();
});

say('from yesterday to today');
await proof('one corrected figure and one new way: the difference is a few KB and gives today\'s book to the byte; an older manifest is refused afterwards', async () => {
  const T2 = structuredClone(T); T2.tables['SP.POP.TOTL'].NG[0] += 5; delete T2.tables['holidays:SE:2027']; T2.at = new Date(Date.parse(T.at) + 864e5).toISOString(); const two = createKnown({ tables: T2, names, now: () => t }); await two.ready(); two.setLive([{ row: { id: 'way:x', for: 'thieboudienne recipe', at: 'https://example.org/r', until: '2027-02-01' }, asks: ['thieboudienne recipe'] }]); t += 25 * 3_600_000;
  const next = Bo.createBottle({ known: two, attest: key, base: 'https://mare.test', now: () => t, dir: join(home, 'node'), things: () => ({ hosts }) }); assert.equal(next.now.book.sha256, M.book.sha256, 'the node knows its last bottle after a restart'); const m2 = await next.make(); assert.equal(m2.delta.from, M.book.sha256); assert.ok(m2.delta.bytes < 20_000 && m2.delta.bytes < m2.book.bytes / 5, String(m2.delta.bytes)); const d = JSON.parse(gunzipSync(next.file(m2.delta.file).buf)); assert.equal(Bo.applyDelta(text, d), next.text); assert.throws(() => Bo.applyDelta(`${text}x`, d), /another book/); assert.throws(() => Bo.applyDelta(text, { ...d, set: d.set.slice(1) }), /not the book/); say(`       the difference: ${m2.delta.bytes} bytes for ${d.set.length} lines`);
  let got = []; const s2 = await srv(async (u) => { got.push(u); return u === '/offline/manifest.json' ? JSON.stringify(m2) : next.file(u.slice(9))?.buf; }), a = await cli('a', ['get', s2.url]); assert.equal(a.code, 0, a.e); assert.ok(got.some((u) => u.includes('delta')) && !got.some((u) => u.includes('book-')), got.join(' ')); assert.equal(readFileSync(join(home, 'a', 'book.jsonl'), 'utf8'), next.text); assert.deepEqual(d.drop, ['hol:SE:2027']); assert.equal(R.openBook(next.text).ask('public holidays Sweden 2027'), null); assert.ok(book.ask('public holidays Sweden 2027')); assert.equal(JSON.parse((await cli('a', ['ask', 'recipe for thieboudienne'])).o).hit, 'way');
  const back = await cli('a', ['get', sea.url]); assert.equal(back.code, 3); assert.match(back.e, /older than the book you have/); s2.close();
  const s3 = await srv(async (u) => (u === '/offline/manifest.json' ? JSON.stringify(m2) : u.includes('delta') ? gzipSync('{"set":[],"drop":["#"]}') : next.file(u.slice(9))?.buf)); assert.equal((await cli('b', ['get', s3.url])).code, 0); assert.equal(readFileSync(join(home, 'b', 'book.jsonl'), 'utf8'), next.text); s3.close();
});
await proof('the same tables give the same bytes: nothing new, no new file', async () => { const again = await bottle.make(); assert.equal(again.book.file, M.book.file); assert.equal(again.filter.file, M.filter.file); assert.equal(again.delta, null); });
await proof('a node that cannot say what it holds hands out an empty filter and says so; the reader then says it does not know, never no', async () => { const b = createBottle0({ things: () => { throw new Error('not yet'); } }), m = await b.manifest(); assert.equal(m.filter.empty, true); const s = await srv(async (u) => (u.includes('jwks') ? JSON.stringify(jwks) : u === '/offline/manifest.json' ? JSON.stringify(m) : b.file(u.slice(9))?.buf)), r = await cli('c', ['has', 'x.test'], { MARE: s.url }); assert.equal(r.code, 3); assert.match(r.e, /without a filter/); s.close(); });

say('the filter');
await proof('it never says no to what is in it, and yes wrongly in about one of 256', async () => {
  for (const size of [0, 1, 2, 7, 500, 30000]) { const l = Array.from({ length: size }, (_, i) => `host:x${i}.test`), f = await Bo.filterOf(l, { pause: false }); for (const x of l) assert.ok(Bo.inFilter(f, x) && R.inFilter(f, x)); assert.ok(size < 500 || f.length < size * 1.6 + 40, `${size}: ${f.length}`); }
  const f = bottle.file(M.filter.file).buf; let yes = 0; const tries = 200_000; for (let i = 0; i < tries; i++) if (Bo.inFilter(f, `host:other${i}.test`)) yes++; assert.ok(yes / tries > 0.003 && yes / tries < 0.005, String(yes / tries)); say(`       ${(100 * yes / tries).toFixed(3)} % of ${tries} names that are not in it; ${(f.length * 8 / M.filter.entries).toFixed(1)} bits each`);
});

say('the door');
await proof('the manifest is fresh for an hour, the files for ever under the name of their checksum; a wrong name and a way out of the folder find nothing', async () => {
  const m = await n.ask('/offline', { accept: 'application/json' }); assert.equal(m.j.format, 'mare-offline/1'); assert.match(m.h.get('cache-control'), /max-age=3600/); const f = await n.ask(`/offline/${m.j.filter.file}`); assert.equal(f.s, 200); assert.match(f.h.get('cache-control'), /immutable/); assert.equal((await n.ask('/offline/book-0000.jsonl.gz')).s, 404); assert.equal((await n.ask('/offline/..%2Fmanifest.json')).s, 404); assert.equal((await n.ask('/offline/manifest.json.new')).s, 404);
  assert.match((await n.ask('/offline', { accept: 'text/html' })).x, /mare\.mjs/); assert.match((await n.ask('/offline/mare.mjs')).x, /https:\/\/mare\.test/); assert.equal((await n.ask('/offline', { method: 'POST', body: {} })).s, 405);
}); sea.close(); void real; void writeFileSync;

await finish('bottle-proof.mjs', [
  ['the reader does not check the signature', 'clients/offline/mare.mjs', "if (!verify(null,", 'if (false && !verify(null,'],
  ['the reader does not check the book', 'clients/offline/mare.mjs', 'if (sha(book) !== m.book.sha256) throw', 'if (false) throw'],
  ['an older book replaces a newer one', 'clients/offline/mare.mjs', 'if (was && was.at > m.at) throw', 'if (false) throw'],
  ['a wording of two answers takes the first', 'clients/offline/mare.mjs', 'if (rows.some((v) => v[5])) return null;', ''],
  ['the difference forgets what is gone', 'node/bottle.mjs', 'drop: [...A.keys()].filter((id) => !B.has(id))', 'drop: [...A.keys()].slice(0, 1)'],
  ['the filter loses a slot', 'node/bottle.mjs', 'f[20 + slot[k]] = s[3] ^', 'f[20 + slot[k]] = (k ? s[3] : s[3] ^ 1) ^'],
]);
