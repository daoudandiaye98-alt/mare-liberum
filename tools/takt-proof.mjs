// Mare Liberum · proof of the Takt (since 3.248, node/takt.mjs): the active minutes are counted and shown, and nobody is charged for them.
//   minute    many usable answers in one minute are one Takt; the eleventh call in it begins another; ten a day are free, 50 is the most
//   nothing   an empty answer, an error, NO_REPLY, a HEAD and a paid door count nothing; over MCP only a tool call that brought something
//   header    every answer to a key the sea knows carries x-mare-takt: <Takte>/50; without a key, with a made-up one and at the app door none
//   honest    the sea's own calls, crawlers and programs that check a directory are not counted; no key and no address is written
//   switch    MARE_TAKT off counts nothing, count is the default, and on charges nothing and says so
// Negative controls: each rule broken in a copy of the tree, the proof must fail there.   node tools/takt-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomBytes } from 'node:crypto';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), BASE = 'https://mare.test';
for (const k of ['MARE_TAKT', 'MARE_TOLL', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_ROUTE_PRICE_CENTS']) delete process.env[k];
let passed = 0, failed = 0; const D = globalThis.Date; let T0 = D.parse('2026-12-19T10:00:00.000Z');
globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } };
const log = console.log; for (const k of ['error', 'warn', 'info', 'log']) console[k] = () => {};
const proof = async (name, fn) => { try { await fn(); passed++; log(`  ok   ${name}`); } catch (e) { failed++; log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href), MIN = 60_000;
const { TAKT, createTakt, takteOf, taktMode, usableIn, isLight, taktHeader } = await imp('takt.mjs');
const { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { immune } = await imp('immune.mjs'), { handle } = await imp('core.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-takt-')); process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(join(dir, 'sea.tsv'), ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
globalThis.fetch = async (u) => { throw new Error(`no network: ${String(u?.url ?? u).slice(0, 80)}`); };
const node = (takt) => { const db = createMem({ file: join(dir, 'sea.tsv'), base: BASE }), kv = memoryKv(), cfg = { base: BASE, kv, ledger: createLedger({}), pay: payConfig({}), waitUntil: () => {}, creditSweepMs: 0, ...(takt ? { takt } : {}) };
  const call = async (path, { method = 'GET', key = null, ua = 'proof-agent/1.0 (+https://example.org/agent)', ip = '198.51.100.7', body, headers = {}, accept = 'application/json' } = {}) => { const r = await handle(new Request(BASE + path, { method, headers: { 'user-agent': ua, 'x-forwarded-for': ip, accept, ...(key ? { authorization: `Bearer ${key}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg); const text = await r.text(); let j = null; try { j = JSON.parse(text); } catch {} return { status: r.status, h: Object.fromEntries(r.headers), text, j }; };
  return { call, kv, db, newKey: async (o) => (await call('/session?as=key', o)).j.key, days: async () => (await call('/takt.json')).j }; };
const N = node(); await N.call('/stats', { ip: '127.0.0.1' }); immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const ASK = '/brain?q=read+a+pdf+as+markdown&post=no', LAID = async (n) => { const r = await n.call('/lay?q=read+a+pdf+as+markdown&to=https://tool.example/md', { ip: '203.0.113.9' }); assert.equal(r.status, 200, r.text.slice(0, 200)); };
const RPC = (id, method, params) => ({ method: 'POST', accept: 'application/json, text/event-stream', body: { jsonrpc: '2.0', id, method, params } });

log('the minute');
await proof('one minute counts once, the eleventh call in it begins another; ten a day are free, 50 is the most; the next day begins at nothing', async () => {
  let t = D.parse('2026-12-19T08:00:00Z'); const kv = memoryKv(), b = createTakt({ kv, now: () => t, mode: 'count', timer: () => null });
  for (let i = 0; i < 10; i++) b.note('key|a'); assert.equal(b.look('key|a').minutes, 1); b.note('key|a'); assert.equal(b.look('key|a').minutes, 2, 'the eleventh');
  b.note('key|b', 25); assert.equal(b.look('key|b').minutes, 3, '25 at once');
  for (let i = 0; i < 8; i++) { t += MIN; b.note('key|a'); } assert.deepEqual(b.look('key|a'), { minutes: 10, takte: 0, cap: 50 }, 'ten are free'); t += MIN; assert.equal(taktHeader(b.note('key|a')), '1/50');
  for (let i = 0; i < 200; i++) { t += MIN; b.note('key|a'); } assert.equal(taktHeader(b.look('key|a')), '50/50'); assert.deepEqual([0, 10, 11, 60, 900].map(takteOf), [0, 0, 1, 50, 50]);
  const d = (await b.read()).today; assert.deepEqual([d.callers, d.active_minutes, d.takte, d.would_have_cost_usd, d.charged_usd], [2, 214, 50, 0.05, 0]);
  t = D.parse('2026-12-20T00:00:30Z'); assert.equal(taktHeader(b.look('key|a')), '0/50'); const n = await b.read(); assert.equal(n.yesterday.takte, 50); assert.equal(n.today.callers, 0);
  assert.ok(!JSON.stringify([...(kv.m || kv.dump?.() || [])]).includes('key|a'), 'only sums are written');
});
await proof('what counts nothing: an error, an empty body, NO_REPLY, empty lists, a HEAD, a paid door, a door of the till; over MCP a list of tools, a failed call and an empty one', async () => {
  const P = { path: '/brain', status: 200, text: '{"paths":[{"id":1}],"doors":[]}' }; assert.equal(usableIn(P), 1);
  for (const x of [{ status: 404 }, { method: 'HEAD' }, { text: '' }, { text: 'NO_REPLY\n' }, { text: '{"paths":[],"places":[],"doors":[1]}' }, { text: '{"error":"x"}' }, { path: '/x402/check' }, { path: '/route' }, { path: '/api/buy' }, { path: '/pull/plan' }]) assert.equal(usableIn({ ...P, ...x }), 0, JSON.stringify(x));
  assert.equal(usableIn({ ...P, path: '/r/https://a.example/', text: 'Error handling in Node\n\nA page.' }), 1, 'a page that begins with the word error is a page');
  const m = (r) => usableIn({ path: '/mcp', method: 'POST', status: 200, text: JSON.stringify({ jsonrpc: '2.0', id: 1, result: r }) });
  assert.equal(m({ content: [{ type: 'text', text: 'three ways' }] }), 1); assert.equal(m({ tools: [] }), 0); assert.equal(m({ isError: true, content: [{ type: 'text', text: 'x' }] }), 0); assert.equal(m({ content: [{ type: 'text', text: '{"results":[]}' }] }), 0); assert.equal(m({ content: [{ type: 'text', text: 'x' }], structuredContent: { results: [] } }), 0);
  assert.equal(usableIn({ path: '/mcp', method: 'POST', status: 200, text: 'event: message\ndata: {"jsonrpc":"2.0","id":1,"result":{"content":[{"type":"text","text":"a way"}]}}\n\n' }), 1, 'an answer as an event'); assert.ok(isLight('/sonar') && !isLight('/pricing'));
});

log('on the node');
let KEY = null;
await proof('an answer to a known key carries x-mare-takt, also one that counts nothing; one without a key or with a made-up key none; the page adds both up', async () => {
  await LAID(N); KEY = await N.newKey(); const free = await N.call(ASK); assert.equal(free.status, 200); assert.equal(free.h['x-mare-takt'], undefined);
  for (let i = 0; i < 12; i++) { T0 += MIN; const r = await N.call(ASK, { key: KEY }); assert.equal(r.h['x-mare-takt'], `${Math.max(0, i + 1 - 10)}/50`, `minute ${i + 1}`); assert.match(r.h['access-control-expose-headers'] || 'x-mare-takt', /x-mare-takt/); }
  const p = await N.call('/prices.json', { key: KEY }); assert.equal(p.h['x-mare-takt'], '2/50', 'shown, not counted'); assert.equal((await N.call('/x402/check?site=a.example', { key: KEY })).h['x-mare-takt'], '2/50');
  assert.equal((await N.call(ASK, { key: `mls_${'a'.repeat(32)}` })).h['x-mare-takt'], undefined, 'a made-up key');
  const d = (await N.days()).today; assert.deepEqual([d.callers, d.with_a_key, d.active_minutes, d.takte, d.would_have_cost_usd, d.charged_usd], [1, 1, 12, 2, 0.002, 0]);
});
await proof('the sea itself, a crawler and a program that checks a directory are not counted, though they send a key; nothing kept names a key or an address', async () => {
  const before = (await N.days()).today; for (const ua of ['MareLiberum-session/1.0', 'Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)', 'mcp-uptime-checker/1.0']) { T0 += MIN; const k = await N.newKey({ ip: `203.0.113.${Math.floor((T0 / MIN) % 200)}` }); const r = await N.call(ASK, { key: k, ua }); assert.equal(r.status, 200, ua); }
  assert.deepEqual((await N.days()).today, before); const kept = JSON.stringify(await N.kv.get(TAKT.key)); assert.ok(kept.includes('"minutes":12'), kept); assert.ok(!/mls_|key\||sid\||198\.51|203\.0/.test(kept), kept); assert.ok(Object.values(JSON.parse(kept)).every((x) => Object.values(x).every((v) => typeof v === 'number')), 'only sums');
});
await proof('an MCP session counts by the id this node signed: a tool call that brought something, not its initialize, not its list; its answers carry no header; the app door stays as it is', async () => {
  const init = await N.call('/mcp', RPC(1, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'proof-agent', version: '1' } })), sid = init.h['mcp-session-id']; assert.ok(sid, 'an id'); const before = (await N.days()).today;
  const list = await N.call('/mcp', { ...RPC(2, 'tools/list', {}), headers: { 'mcp-session-id': sid } }); assert.equal(list.status, 200); assert.deepEqual((await N.days()).today, before, 'a list is no use');
  T0 += MIN; const r = await N.call('/mcp', { ...RPC(3, 'tools/call', { name: 'think', arguments: { task: 'read a pdf as markdown' } }), headers: { 'mcp-session-id': sid } }); assert.equal(r.status, 200); assert.equal(r.h['x-mare-takt'], undefined);
  const now = (await N.days()).today; assert.deepEqual([now.mcp_sessions, now.active_minutes], [before.mcp_sessions + 1, before.active_minutes + 1], r.text.slice(0, 200));
  const app = await N.call('/mcp/app', { ...RPC(4, 'tools/list', {}), key: KEY }); assert.equal(app.h['x-mare-takt'], undefined);
});
await proof('the page and its data say the tariff, both days, what they would have cost, and that nothing is charged; no key lost a call or a cent by it', async () => {
  const p = await N.call('/takt', { accept: 'text/html' }); assert.equal(p.status, 200); assert.match(p.h['content-type'], /text\/html/); for (const w of ['One unit, one cap', 'Nothing is charged by the minute at the moment', '1 Takt = 0.001 USD', 'never more than 50 a day', '0.050 USD', 'Yesterday (2026-12-18)', 'What they would have cost', 'Flotte']) assert.ok(p.text.toLowerCase().includes(w.toLowerCase()), w);
  const j = await N.call('/takt'); assert.equal(j.j.charged, false); assert.deepEqual([j.j.passage.free_a_day, j.j.passage.at_most_a_day, j.j.passage.at_most_a_month], [10, 50, 1000]); assert.equal(j.j.today.charged_usd, 0);
  const prices = (await N.call('/prices.json')).j.skus; assert.deepEqual(j.j.offers.map((o) => o.id), prices.map((s) => s.id), 'the offers of the shop, no list of its own');
  assert.equal((await N.call('/session', { key: KEY })).j.calls_left, 40, 'no probe call was taken');
});
await proof('the switch: count by default and for a wrong word; off counts nothing and sets no header; on charges nothing and says so', async () => {
  assert.deepEqual([undefined, '', 'yes', 'OFF', 'on', 'count'].map((v) => taktMode(v ?? '')), ['count', 'count', 'count', 'off', 'on', 'count']);
  const O = node('off'); await LAID(O); const k = await O.newKey(); assert.equal((await O.call(ASK, { key: k })).h['x-mare-takt'], undefined); const o = await O.days(); assert.equal(o.today.callers, 0); assert.match(o.switch_note, /switched off/);
  const X = node('on'); await LAID(X); const kx = await X.newKey(); for (let i = 0; i < 12; i++) { T0 += MIN; await X.call(ASK, { key: kx }); } const x = await X.days(); assert.equal(x.charged, false); assert.equal(x.today.takte, 2); assert.equal(x.today.charged_usd, 0); assert.match(x.switch_note, /nobody is charged yet: no first day is published/); assert.equal((await X.call('/session', { key: kx })).j.calls_left, 40);
});

if (!process.argv.includes('--no-controls')) {
  log('negative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['every call is a Takt', 'node/takt.mjs', 'x.units += Math.ceil(x.n / TAKT.callsPerMinute) - before;', 'x.units += n;'],
    ['no free ten', 'node/takt.mjs', 'Math.max(0, minutes - TAKT.freeDay)', 'minutes'],
    ['no cap', 'node/takt.mjs', 'Math.min(TAKT.capDay, Math.max(0, minutes - TAKT.freeDay))', 'Math.max(0, minutes - TAKT.freeDay)'],
    ['an empty answer counts', 'node/takt.mjs', 'return emptyText(text) ? 0 : 1;', 'return 1;'],
    ['a list of tools counts', 'node/takt.mjs', 'Array.isArray(d?.result?.content) && ', 'd?.result && '],
    ['the sea itself counts', 'node/core.mjs', 'tk.ok = working && !ctx.house;', 'if (tk) tk.ok = true;'],
    ['a made-up key counts', 'node/core.mjs', 'if (keyed && !book.has(who) && !(await sessionsOf(db, cfg).peek(sv.h).catch(() => null))) return res;', ''],
    ['a header without a key', 'node/core.mjs', 'if (!keyed || !state) return res;', 'if (!state) return res;'],
    ['the app door changed', 'node/core.mjs', "if (book.mode === 'off' || path.startsWith('/mcp/app')) return res;", "if (book.mode === 'off') return res;"],
    ['the key is written', 'node/takt.mjs', '[`by_${kind}`]: 1 })', '[`by_${kind}`]: 1, [w]: 1 })'],
    ['off still counts', 'node/takt.mjs', "if (mode === 'off' || !w) return null; const d = roll()", 'if (!w) return null; const d = roll()', "if (book.mode === 'off' || path.startsWith('/mcp/app')) return res;", "if (path.startsWith('/mcp/app')) return res;"],
    ['on says it charges', 'node/takt.mjs', 'charged: !!CHARGING[law?.state], now: chargingNow(law)', "charged: mode === 'on', now: NOTHING"],
  ];
  let caught = 0;
  for (const [name, f, from, to, from2, to2] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-takt-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (s) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(s) }); const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (txt.split(from).length !== 2) { failed++; log(`  FAIL control "${name}": the line stands ${txt.split(from).length - 1} times in ${f}`); continue; }
      writeFileSync(fp, txt.replace(from, () => to)); if (from2) { const c = join(d2, 'node/core.mjs'), t2 = readFileSync(c, 'utf8'); assert.equal(t2.split(from2).length, 2); writeFileSync(c, t2.replace(from2, () => to2)); }
      const r = spawnSync(process.execPath, [join(d2, 'tools/takt-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 120_000 });
      if (r.status === 1 && /\n  FAIL /.test(r.stdout)) { caught++; log(`  ok   caught: ${name}`); } else { failed++; log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  log(`${caught} of ${CONTROLS.length} controls caught`);
}
log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
