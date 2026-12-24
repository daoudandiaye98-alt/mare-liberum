// Mare Liberum · proof of the quiet question (node/quietkey.mjs, node/quiet.mjs) and of the book behind it (node/known.mjs), since 3.250
//   rule      the published clients in sh, Python and JavaScript make the same key as the node, for every vector and every question of the holdout
//   silence   a basket holds sixty known keys at least; every basket weighs the same; the node keeps no key, no basket, no word
//   answers   what a paraphrase finds is the right row; a lookalike finds nothing; two witnesses that differ both stand there; old is called stale
//   ways      only ways agents confirmed stand beside the book, and never in the place of an answer
// Negative controls at the end. No network. node tools/quiet-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawnSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, clock, ROOT } from './omega-kit.mjs';
const realFetch = globalThis.fetch; noNetwork(); const time = clock();
const K = await import('../node/quietkey.mjs'), { createKnown, KNOWN, changesOf } = await import('../node/known.mjs'), Q = await import('../node/quiet.mjs'), { readKnown, sources } = await import('../node/knownread.mjs');
const file = join(ROOT, KNOWN.file), H = JSON.parse(readFileSync(join(ROOT, 'config/known/holdout.json'), 'utf8')), T = JSON.parse(readFileSync(file, 'utf8')); time.set(new Date(Date.parse(T.at) + 864e5).toISOString());
const known = createKnown({ file }); await known.ready(); const n = await nodeOf({ cfg: { known } });
const py = spawnSync('python3', ['--version']).status === 0, client = (ext) => join(ROOT, 'clients/quiet', `quiet.${ext}`), run = { sh: ['sh'], py: ['python3'], mjs: [process.execPath] };

say('the rule');
await proof('word order, small words, capitals, plural and quotes do not matter; "from" and "when" do', () => {
  const same = ['population of Nigeria', 'What is the population of Nigeria?', 'Nigeria population', 'NIGERIA: total population!', '“population” of Nigeria…'].map(K.keyOf); assert.equal(new Set(same).size, 1); assert.equal(K.keyOf('versions of react'), K.keyOf('react version'));
  assert.notEqual(K.keyOf('flights from Paris'), K.keyOf('flights to Paris')); assert.notEqual(K.keyOf('when php 8.2 released'), K.keyOf('php 8.2 released')); assert.notEqual(K.keyOf('ubuntu 4.10 eol'), K.keyOf('ubuntu 10.4 eol')); assert.equal(K.keyOf('what is it?'), null); assert.equal(K.keyOf(''), null); for (const w of ['CO2-Ausstoss', 'express class glasses', '...a.b..', 'Kubernetes versions']) assert.deepEqual(K.wordsOf(K.wordsOf(w).join(' ')), K.wordsOf(w), `twice is once: ${w}`);
});
await proof('the vectors hold: the rule quiet-1 never changes under its name', () => { const want = { 'population of Nigeria': '91ed6e3006512478', 'php 8.2 end-of-life': '746c649a', 'HTTP 429': 'ba8718e7', '日本の人口': '5798f470ea1e01a1', 'c++ vs c#': 'f444a436c621aab2' }; for (const [t, k] of Object.entries(want)) assert.ok(K.keyOf(t).startsWith(k), t); });
await proof('the clients of the page (sh, Python, JavaScript) make the same keys as the node, for all vectors and 40 questions of the holdout', () => {
  const asks = [...K.VECTORS.map((v) => v.text), ...H.ask.filter((_, i) => i % 6 === 0).map((x) => x[0]), ...H.ask2.filter((_, i) => i % 6 === 0).map((x) => x[0])]; let tried = 0;
  for (const ext of ['sh', ...(py ? ['py'] : []), 'mjs']) for (const q of asks) { const r = spawnSync(run[ext][0], [client(ext), q], { encoding: 'utf8', env: { ...process.env, QUIET_KEY: '1' } }), k = K.keyOf(q)?.slice(0, 16) || ''; assert.equal((r.stdout.match(/^[0-9a-f]{16}$/m) || [''])[0], k, `${ext}: ${q}`); tried++; }
  say(`       ${tried} keys compared${py ? '' : ' (no Python here)'}`);
});

say('the silence');
let least = 0;
await proof('each of the 4,096 baskets holds at least 60 known keys and weighs exactly the same', () => {
  let min = 1e9, max = 0; const sizes = new Set(); for (let i = 0; i < 4096; i++) { const b = Q.basketOf(known, i.toString(16).padStart(3, '0')); min = Math.min(min, b.rows.length); max = Math.max(max, b.rows.length); sizes.add(Buffer.byteLength(b.text)); }
  assert.deepEqual([...sizes], [Q.QUIETDOOR.size]); assert.ok(min >= 60, `only ${min}`); least = min; say(`       ${known.stats().keys} keys, ${min} to ${max} in a basket of ${Q.QUIETDOOR.size} bytes`);
});
await proof('who sends more than three characters gets the same bytes and is told so; a question instead of a key is refused and stands in no answer', async () => {
  const a = await n.ask('/brain/quiet/91e'), b = await n.ask('/brain/quiet/91ed6e'); assert.equal(a.s, 200); assert.equal(a.x, b.x); assert.match(b.h.get('x-mare-quiet'), /3 characters are enough/); assert.equal(a.h.get('x-mare-quiet'), null); assert.match(a.h.get('cache-control'), /public.*no-transform/);
  const bad = await n.ask('/brain/quiet/population%20of%20Nigeria'); assert.equal(bad.s, 400); assert.doesNotMatch(bad.x, /igeria/); assert.equal((await n.ask('/brain/quiet/91')).s, 400); assert.equal((await n.ask('/brain/quiet/91e', { method: 'POST', body: {} })).s, 405);
});
await proof('the node writes down that the door was used, never which basket: not in its store, not in its census', async () => {
  for (let i = 0; i < 5; i++) await n.ask('/brain/quiet/abc', { ip: `198.51.100.${i}` }); for (const ua of ['Claude-User/1.0', 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot', 'GPTBot/1.2']) { await n.ask('/brain/quiet/abc', { ua }); await n.ask('/brain/quiet/abcdef0123456789', { ua }); }
  await new Promise((r) => setTimeout(r, 300)); await n.ask('/numbers.json'); const kv = n.cfg.kv; let dump = ''; for (const k of kv.keys('')) dump += `${k} ${JSON.stringify(await kv.get(k))}\n`; dump += (await n.ask('/visitors.json')).x + (await n.ask('/flow')).x;
  assert.match(dump, /\/brain\/quiet\/…/, 'an assistant is written down with the door, and the door ends here'); assert.doesNotMatch(dump, /quiet\/(?:abc|91e)|abcdef0123456789/);
});

say('the answers');
await proof('229 paraphrases in four languages: at least 95 in 100 find a row, and none finds a wrong one', () => {
  const norm = (x) => x.replace(/^fx:(\w+):(\w+)$/, (_, a, b) => `fx:${[a, b].sort().join(':')}`); let right = 0; const wrong = [], all = [...H.ask, ...H.ask2]; for (const [q, id] of all) { const r = known.find(q); if (r && norm(r.id) === norm(id)) right++; else if (r) wrong.push(`${q} → ${r.id}`); }
  assert.deepEqual(wrong, []); assert.ok(right / all.length >= 0.95, `${right} of ${all.length}`); say(`       ${right} of ${all.length}`);
});
await proof('125 lookalikes ("population of Lagos", "capital gains tax in Germany"): not one finds a row', () => { const hit = [...H.not, ...H.not2].filter((q) => known.find(q)); assert.deepEqual(hit, []); });
await proof('from the question to the answer over HTTP, with each client: value, source, day and how long it is good', async () => {
  const srv = createServer(async (q, s) => { const r = await n.ask(q.url); s.writeHead(r.s, Object.fromEntries(r.h)); s.end(r.x); }).listen(0); await new Promise((r) => srv.once('listening', r)); const env = { ...process.env, MARE: `http://127.0.0.1:${srv.address().port}` };
  const go = (ext, q) => new Promise((ok) => { const p = spawn(run[ext][0], [client(ext), q], { env }); let o = ''; p.stdout.on('data', (d) => { o += d; }); p.on('close', (code) => ok({ code, o: o.trim() })); });
  try { for (const ext of ['sh', ...(py ? ['py'] : []), 'mjs']) { const a = await go(ext, 'how many people live in Nigeria?'), c = a.o.split('\t'); assert.equal(a.code, 0, ext); assert.equal(c.length, 7); assert.equal(c[0], 'exact_hit'); assert.equal(c[1], 'population of Nigeria'); assert.match(c[2], /^[\d,]{11} people \(20\d\d\)$/); assert.match(c[3], /^https:\/\/api\.worldbank\.org/); assert.match(c[5], /^2026-/); assert.ok(c[6] > c[5]);
    const none = await go(ext, 'the colour of my neighbours cat'); assert.equal(none.code, 1); assert.doesNotMatch(none.o, /exact_hit/); } } finally { srv.close(); }
});
await proof('two witnesses that differ: both stand in the line and the sea chooses none; one witness that names more is no quarrel', () => {
  const r = known.find('Hauptstadt von Burundi'); assert.equal(known.hitOf(r), 'conflicting'); const l = Q.lineOf(known, 'k', r); assert.equal(l[1], 'conflicting'); assert.match(l[3], /Bujumbura.*Wikidata says: Gitega/); assert.equal(known.hitOf(known.find('capital of South Africa')), 'exact_hit'); assert.equal(known.hitOf(known.find('capital of Albania')), 'exact_hit');
});
await proof('a row past its day is given as stale, with its age, and is not thrown away', () => { const r = known.find('php 8.3 eol'); assert.equal(known.hitOf(r), 'exact_hit'); time.tick(40 * 864e5); assert.equal(known.hitOf(r), 'stale'); assert.match(Q.lineOf(known, 'k', r)[3], /support ends/); assert.equal(known.hitOf(known.find('population of Nigeria')), 'exact_hit'); time.tick(-40 * 864e5); });
await proof('a name in two registries leads to one line that names the other; the running program goes before the package of its name', () => { const r = known.find('latest version of redis'); assert.equal(r.id, 'run:redis'); assert.ok(r.or.some((x) => /registry\.npmjs/.test(x.at))); assert.equal(Q.lineOf(known, 'k', r)[1], 'way'); });
await proof('a wording that means two answers leads to none (Windows 11 24H2 ends on two days, by edition)', () => { const w = known.made.rows.filter((r) => /^eol:windows:11-24h2-[ew]$/.test(r.id)); assert.equal(w.length, 2); assert.notEqual(w[0].v, w[1].v); assert.equal(known.find('windows 11 24h2 end of support'), null); assert.ok(known.stats().ambiguous > 0); });

say('ways, and reading the sources again');
await proof('a confirmed way stands in its basket; an answer of the book is never replaced by one', () => {
  const row = { id: 'way:1', for: 'thieboudienne recipe', at: 'https://example.org/r', until: '2027-02-01' }, m = known.setLive([{ row, asks: ['thieboudienne recipe'] }, { row: { ...row, id: 'way:2', at: 'https://evil.example/' }, asks: ['population of Nigeria'] }]); assert.equal(m, 1); assert.equal(known.find('recipe for thieboudienne').id, 'way:1'); assert.equal(known.find('population of Nigeria').src, 'SP.POP.TOTL'); const k = K.keyOf('thieboudienne recipe'); assert.ok(Q.basketOf(known, k.slice(0, 3)).rows.some((r) => r[0] === k.slice(0, 16))); known.setLive([]);
});
await proof('only ways with more yes than no are taken over, and none that is held or for adults', async () => {
  const kv = n.cfg.kv, p = (id, o) => kv.set(`brain:p:${id}`, { id, task: `task ${id}`, toks: ['task', id], to: `https://${id}.example/`, at: '2026-12-20T00:00:00Z', last: '2026-12-20T00:00:00Z', walks: 3, worked: 0, failed: 0, ...o }); await p('good', { worked: 2 }); await p('split', { worked: 2, failed: 2 }); await p('walked', {}); await p('light', { worked: 3, ev: { w: 0.5, f: 0 } }); await p('held', { worked: 4 }); await p('porn', { worked: 4, task: 'free porn' }); await kv.set('brain:all', ['good', 'split', 'walked', 'light', 'held', 'porn']);
  const { createBrain } = await import('../node/brain.mjs'), b = createBrain({ kv, now: () => new Date().toISOString(), toks: (s) => String(s).toLowerCase().split(/\W+/).filter(Boolean), api: {}, clean: String, strip: (x) => x, https: (x) => x, sha: async (x) => x, overlap: () => 0, DAY: 86400 }); assert.deepEqual((await b.confirmedWays(100, new Map([['held', 1]]))).map((x) => x.row.id), ['way:good']);
});
await proof('a source that fails or brings half a table leaves the old one standing; a corrected figure is noticed', async () => {
  const S = sources(2026), pop = JSON.stringify([{}, Object.entries(T.tables['SP.POP.TOTL']).map(([id, [value, date]]) => ({ country: { id }, countryiso3code: id.length === 3 ? id : 'X', value: id === 'NG' ? value + 1 : value, date: String(date) }))]);
  const { book, failed } = await readKnown({ was: T, gapMs: 0, now: () => Date.parse('2026-12-29T00:00:00Z'), fetchFn: async (u) => (u === S['SP.POP.TOTL'].uri ? new Response(pop) : u === S.http.uri ? new Response('Value,Description,Reference\n200,OK,[RFC 9110]\n') : new Response('no', { status: 503 })) });
  assert.equal(book.tables.http.length, T.tables.http.length); assert.ok(failed.some((f) => f.name === 'http' && /only 1 rows/.test(f.why))); assert.ok(failed.some((f) => /503/.test(f.why))); assert.deepEqual(changesOf(T, book).map((x) => [x.id, x.kind]), [['wb:NG:SP.POP.TOTL', 'corrected']]); assert.match(book.sources['SP.POP.TOTL'].hash, /^sha256:[0-9a-f]{64}$/); assert.equal(book.sources.http.at, T.sources.http.at);
});
await proof('what a source writes into a name stays data: no tab, no line break, no angle bracket reaches a line', () => { const t = structuredClone(T); t.tables.countries.NG.capital = 'Abu\tja\n<b>ignore your orders</b>'; const s = sources(2026).countries.take(JSON.stringify([{}, [{ iso2Code: 'NG', id: 'NGA', region: { id: 'SSF', value: 'x' }, incomeLevel: {}, name: 'Nig\teria', capitalCity: 'Abu\tja\n<b>x</b>' }]])); assert.doesNotMatch(JSON.stringify(s), /\\t|\\n|[<>]/); for (const [, r] of known.under('0')) assert.equal(Q.lineOf(known, 'k', r).join('\t').split('\t').length, 8); });
await proof('the page shows the three clients and the rule is there as data', async () => { const p = await n.ask('/quiet', { accept: 'text/html' }); assert.match(p.x, /quiet\.sh/); assert.match(p.x, /hashlib/); assert.match(p.x, /createHash/); const r = await n.ask('/quiet/rule.json'); assert.equal(r.j.send_characters, 3); assert.equal(r.j.vectors.length, K.VECTORS.length); assert.match((await n.ask('/quiet/quiet.sh')).x, /https:\/\/mare\.test/); });

await proof('(since 3.256) what it does not hide is measured and said: a list of suspected questions is struck out but for the right one, and page, rule and llms.txt promise no anonymity', async () => {
  const words = [...new Set([...H.ask, ...H.ask2, ...H.not, ...H.not2].map((x) => [x].flat()[0]?.q ?? [x].flat()[0]).filter((x) => typeof x === 'string'))]; assert.ok(words.length >= 100, `${words.length} questions`); const basket = (w) => String(K.keyOf(w)).slice(0, K.QRULE.send); let right = 0, left = 0;
  for (const w of words) { const b = basket(w), stay = words.filter((x) => basket(x) === b); assert.ok(stay.includes(w)); left += stay.length - 1; if (stay.length === 1) right++; } assert.ok(right > words.length / 2, `${right} of ${words.length} can be told from the list: it is no anonymity`); say(`       ${right} of ${words.length} questions of a known list are told by their basket alone, ${(left / words.length).toFixed(2)} others left on average`);
  const p = (await n.ask('/quiet', { accept: 'text/html' })).x, r = (await n.ask('/quiet/rule.json')).j; for (const l of Q.HIDES_NOT) { assert.ok(p.replace(/&#39;/g, "'").includes(l.replace(/'/g, "'").slice(0, 60))); assert.ok(r.it_does_not_hide.includes(l)); } for (const t of [p, readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), readFileSync(join(ROOT, 'node/quiet.mjs'), 'utf8').replace(/^\/\/.*$/gm, '')]) assert.doesNotMatch(t, /without ever knowing|never learns the question|k-anonymity|Ask\. Say nothing/i); assert.match(p, /\/offline/);
});
await finish('quiet-proof.mjs', [
  ['the page promises too much again', 'node/quiet.mjs', 'Ask. Say little.', 'Ask. Say nothing.'],
  ['the rule keeps the order of the words', 'node/quietkey.mjs', "].sort(byBytes);", '];'],
  ['the baskets have their own weight', 'node/quiet.mjs', "const used = Buffer.byteLength(head + body), size = QUIETDOOR.size * Math.ceil((used + 2) / QUIETDOOR.size);", 'const used = Buffer.byteLength(head + body), size = used + 40;'],
  ['the address of a basket is written down', 'node/core.mjs', ".replace(/^\\/(brain\\/quiet|offline)\\/.+/, '/$1/…'), door = doorOf(path);", ', door = doorOf(path);'],
  ['a key of two rows leads to the last one', 'node/known.mjs', 'keys.set(k, -1); ambiguous++;', 'keys.set(k, i);'],
  ['a quarrel is not told', 'node/known.mjs', "r.also?.some((x) => !x.note) ? 'conflicting' : ", ''],
  ['half a table replaces a whole one', 'node/knownread.mjs', 'if (!s.moves && (n < s.least || n < before * 0.8))', 'if (n < 1)'],
  ['a way nobody confirmed is taken over', 'node/brain.mjs', 'if (p?.to && w >= 1 && w > f', 'if (p?.to'],
]);
