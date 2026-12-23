// Mare Liberum · proof that who joined stays (node/joined.mjs), since 3.255
//   stays    a domain that joined is found before and after a start of the node, also of the real server on its state on disk
//   gives way what the index holds by now is left to the index; a domain that joined again stands with what it says now
//   guarded  a name that is no domain is kept nowhere; there is a most for a domain and for all of them
//   told     the list the build reads names a domain the minute it joined
// Negative controls at the end. No network. node tools/joined-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proof, finish, noNetwork, nodeOf, ROOT, BASE } from './omega-kit.mjs';
const netFetch = globalThis.fetch; let card = { entries: [{ identifier: 'urn:air:maker.example:site:app', displayName: 'Quillwright', type: 'text/html', url: 'https://maker.example/', description: 'A desktop studio for quill calligraphy' }] };
noNetwork((u) => (u === 'https://maker.example/.well-known/ard.json' ? new Response(JSON.stringify(card), { headers: { 'content-type': 'application/json' } }) : /^https:\/\/maker\.example\//.test(u) ? new Response('', { status: 404 }) : null));
const { JOINED, keepJoined, bringBack } = await import('../node/joined.mjs'), { memoryKv } = await import('../node/flow.mjs'), { createMem, metaOf, hayOf } = await import('../node/mem.mjs'), { createBridge, bridgeAnswer } = await import('../node/bridge.mjs'), { journalKv } = await import('../node/journal.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-joined-')); process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
const find = async (n, q) => (await n.ask(`/api/search?q=${encodeURIComponent(q)}`)).j.results.map((r) => r.identifier), start = (n, kv) => bringBack(kv, { has: async (id) => !!(await n.db('mare_get', { id })), add: (rows) => n.db('mare_upsert', { rows }) });
const kv = memoryKv(); let ROW = null;
await proof('a domain joins, is found at once, and is found again by the node that starts after this one; without the kept entries it would be gone', async () => {
  const one = await nodeOf({ cfg: { kv } }), r = await one.ask('/join', { method: 'POST', body: { url: 'maker.example' } }); assert.equal(r.s, 200, r.x); assert.deepEqual(r.j.joined, ['urn:air:maker.example:site:app']); assert.match(r.j.next, /stay through a restart/); assert.deepEqual(await find(one, 'quill calligraphy studio'), ['urn:air:maker.example:site:app']);
  const kept = await kv.get(`${JOINED.key}maker.example`); assert.equal(kept.rows.length, 1); ROW = kept.rows[0]; assert.ok(Date.parse(kept.t) > 0);
  const two = await nodeOf({ cfg: { kv } }); assert.deepEqual(await find(two, 'quill calligraphy studio'), [], 'a new node knows nothing by itself'); assert.deepEqual(await start(two, kv), { rows: 1, domains: 1 }); assert.deepEqual(await find(two, 'quill calligraphy studio'), ['urn:air:maker.example:site:app']);
  card = { entries: [{ ...card.entries[0], description: 'A desktop studio for brush lettering' }] }; await two.ask('/join', { method: 'POST', body: { url: 'maker.example' }, ip: '203.0.113.77' }); const three = await nodeOf({ cfg: { kv } }); await start(three, kv); assert.deepEqual(await find(three, 'brush lettering'), ['urn:air:maker.example:site:app']); assert.deepEqual(await find(three, 'calligraphy'), []);
});
await proof('what the index holds is left to the index; a name that is no domain is kept nowhere; a most for one domain and for all; the newest first', async () => {
  const line = `${ROW.id}\t${metaOf(ROW)}\t${hayOf(ROW)}\t${JSON.stringify(ROW)}\n`, n = await nodeOf({ cfg: { kv }, sea: line }); assert.deepEqual(await start(n, kv), { rows: 0, domains: 0 });
  const k = memoryKv(); for (const h of ['javascript:alert(1)', 'a b.com', '', null, '../x.dev', `${'a'.repeat(120)}.dev`]) assert.equal(await keepJoined(k, h, [ROW]), false, String(h)); assert.equal(await keepJoined(k, 'x.dev', []), false); assert.equal(await keepJoined(k, 'x.dev', null), false);
  await keepJoined(k, 'big.dev', Array.from({ length: JOINED.each + 50 }, (_, i) => ({ id: `urn:air:big.dev:x:${i}` }))); assert.equal((await k.get(`${JOINED.key}big.dev`)).rows.length, JOINED.each);
  const hosts = ['big.dev']; for (let i = 0; i < 60; i++) { const h = `h${i}.dev`; hosts.push(h); await keepJoined(k, h, Array.from({ length: i === 59 ? 150 : JOINED.each }, (_, j) => ({ id: `urn:air:${h}:x:${j}` }))); } hosts.push('gone.dev', 'no domain'); await k.set('joins', hosts, 999);
  const got = [], r = await bringBack(k, { has: () => false, add: async (rows) => { got.push(...rows); } }); assert.equal(r.rows, JOINED.rows); assert.equal(got.length, JOINED.rows); assert.equal(got[0].id, 'urn:air:h59.dev:x:0'); assert.ok(!got.some((x) => /big\.dev/.test(x.id)), 'the oldest waits for the build');
  assert.deepEqual(await bringBack(memoryKv(), { has: () => false, add: async () => assert.fail('nothing to add') }), { rows: 0, domains: 0 });
});
await proof('the list the build reads names a domain the minute it joined, plain names only, and still answers when the list cannot be read', async () => {
  const at = async (joins) => { const b = createBridge({ look: async () => new Response('{}'), sea: { joins } }); b.S.seeds.joins = ['morning.dev']; return (await (await bridgeAnswer('/bridge/seeds.txt', { bridge: b, base: BASE })).text()).trim().split('\n'); };
  assert.deepEqual(await at(() => ['maker.example', 'morning.dev', 'javascript:alert(1)', '<b>x.dev']), ['morning.dev', 'maker.example']); assert.deepEqual(await at(() => { throw new Error('no state'); }), ['morning.dev']); assert.deepEqual(await at(async () => null), ['morning.dev']);
});
await proof('the real server on its state on disk: killed and started again, it finds who joined', async () => {
  const state = join(dir, 'node'); (await import('node:fs')).mkdirSync(state); { const disk = journalKv(join(state, 'sea.ndjson')); await disk.ready; await keepJoined(disk, 'maker.example', [ROW]); await disk.set('joins', ['maker.example'], 86400); await disk.save(); }
  const port = await new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
  const up = async () => { const c = spawn(process.execPath, [join(ROOT, 'serve.mjs'), String(port)], { cwd: ROOT, env: { PATH: process.env.PATH, HOME: process.env.HOME, MARE_STATE: state, MARE_BOOKS: 'off', MARE_CREW: 'off', MARE_BRIDGE: 'off', MARE_RECEIPTS: 'off', MARE_DOCK: 'off', MARE_PAYOUT: 'off', MARE_SONAR_BENCH: 'off', MARE_WAYS: 'off', MARE_POSEIDON_BEAT: 'off', MARE_ECHO: 'off', MARE_KNOWN: 'off' }, stdio: ['ignore', 'pipe', 'pipe'] }); process.on('exit', () => c.kill('SIGKILL')); let log = ''; for (const s of [c.stdout, c.stderr]) s.on('data', (d) => { log += d; }); for (let i = 0; i < 300 && !/Mare Liberum on/.test(log); i++) await new Promise((r) => setTimeout(r, 100)); assert.match(log, /Mare Liberum on/, log.slice(-400)); return { log: () => log, end: async () => { c.kill('SIGKILL'); await once(c, 'exit'); } }; };
  for (let k = 0; k < 2; k++) { const s = await up(), r = await (await netFetch(`http://127.0.0.1:${port}/api/search?q=quill+calligraphy`, { headers: { 'user-agent': 'proof-agent/1.0' } })).json(); assert.equal(r.results[0]?.identifier, ROW.id, `start ${k + 1}`); assert.match(s.log(), /1 entries of 1 domains that joined/); await s.end(); }
  assert.match(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:joined'] || '', /joined-proof/);
});
await finish('joined-proof.mjs', [
  ['what was read is not kept', 'node/core.mjs', 'noteJoin(host, good)', 'noteJoin(host)'],
  ['nobody is brought back at the start', 'serve.mjs', 'await bringBack(kv,', 'await (async () => {})(kv,'],
  ['the index is overwritten', 'node/joined.mjs', '!(await has(r.id))', 'true'],
  ['any name is kept', 'node/joined.mjs', '!hostOk(host) || ', ''],
  ['one domain may keep everything', 'node/joined.mjs', 'rows: rows.slice(0, JOINED.each)', 'rows'],
  ['all of them may come back', 'node/joined.mjs', 'kept.rows.slice(0, JOINED.rows - rows)', 'kept.rows'],
  ['the oldest first', 'node/joined.mjs', '.slice(-JOINED.hosts).reverse()', '.slice(-JOINED.hosts)'],
  ['the build hears of it in the morning only', 'node/bridge.mjs', ': await bridge.joinsNow())', ': bridge.S.seeds.joins)'],
  ['the list carries what is no name', 'node/bridge.mjs', "(Array.isArray(l) ? l : []).filter((h) => typeof h === 'string' && h.length <= 100 && /^[a-z0-9.-]+\\.[a-z]{2,}$/.test(h))", '(Array.isArray(l) ? l : [])'],
]);
