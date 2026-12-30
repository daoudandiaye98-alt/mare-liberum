// Mare Liberum · proof of connected or used (3.211, "Verbindung oder Nutzung"): what an assistant asked is told apart from a
// connection its host only opened. It proves, without the network:
//   leaf     a tool called, a resource or a prompt read is a use; the handshake, a ping, a notification and a list are a connection;
//            a batch counts once and is a use when one call in it is; a body without a call is neither; the path alone decides a page
//   doors    through the node: the handshake of a host at /mcp, /mcp/app, /mcp/lean, the gateway, an alias, the event stream and a
//            private harbour counts connects only, a tool called at each of them counts one use
//   pages    ChatGPT on /site/<domain> is one use, /robots.txt and /.well-known/* are connects; a GET or HEAD of an MCP door, a HEAD
//            of a page and a probe for secrets count nothing
//   nobody   a program, a crawler, a browser and the sea's own calls count nothing at either kind of door
//   same     the app door, the open door and a page answer byte for byte the same with the counter, with a counter whose store
//            fails, and the same as a caller that is not counted; a store that fails never stops an answer
//   kept     the store holds only the assistants' names and two numbers: no address, tool, path, question or client string
//   shown    /funnel.json carries assistants (today, last_7_days, line, rule) and keeps every field it had; ?day= gives a past day
//            of the doors and the two numbers, says when nothing is kept, and answers 400 to a word that is no day or a day to come
//   told     llms.txt says what is counted and what never is; proof:assistuse in package.json
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/assistuse-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' }, '/robots.txt': { body: 'User-agent: *\nAllow: /\n', type: 'text/plain' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { createFunnel } = await imp('readpay.mjs');
const { ASSIST_USE, useOf, useOfPath, assistUseLine, createAssistUse, assistUseOf } = await imp('assistuse.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-assistuse-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net % 250 + 1}`;
const UA = {
  claude: 'Claude-User', code: 'Claude-User (claude-code/2.1.347)', own: 'MareLiberum-session/1.0', tool: 'curl/8.5.0',
  chatgpt: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
  gptbot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot',
  chrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};
const call = async (path, { ua = UA.claude, ip = fresh(), on = cfg, method = 'GET', body, headers = {} } = {}) => {
  const res = await core.handle(new Request(path.startsWith('http') ? path : BASE + path, { method, headers: { 'x-forwarded-for': ip, 'user-agent': ua, ...(body ? { 'content-type': 'application/json', accept: 'application/json, text/event-stream' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, on);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
let id = 0; const rpc = (method, params = {}) => ({ jsonrpc: '2.0', ...(method.startsWith('notifications/') ? {} : { id: ++id }), method, params });
const HELLO = () => rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'Anthropic/ClaudeAI', version: '1.0.0' } });
const TOOL = () => rpc('tools/call', { name: 'search', arguments: { q: 'a weather server nobody knows' } });
const funnel = async (q = '') => call(`/funnel.json${q}`, { ua: UA.tool, ip: '127.0.0.1', headers: { accept: 'application/json' } });
const now2 = async () => (await funnel()).j.assistants?.today || {};
const of = (t, k) => ({ uses: t?.[k]?.uses || 0, connects: t?.[k]?.connects || 0 });
// what a few requests add for one assistant
const added = async (key, fn) => { const a = of(await now2(), key); await fn(); const b = of(await now2(), key); return { uses: b.uses - a.uses, connects: b.connects - a.connects }; };
await call('/stats', { ua: UA.tool });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });

console.log('leaf');
await proof('a tool called, a resource or a prompt read is a use; the opening of a connection is none', async () => {
  for (const m of ['tools/call', 'resources/read', 'prompts/get']) assert.equal(useOf({ method: m }), 'uses', m);
  for (const m of ['initialize', 'ping', 'notifications/initialized', 'notifications/cancelled', 'tools/list', 'resources/list', 'resources/templates/list', 'prompts/list', 'logging/setLevel', 'tools/call/x']) assert.equal(useOf({ method: m }), 'connects', m);
});
await proof('a batch is a use when one call in it is, wherever it stands; a body without a call is neither', async () => {
  assert.equal(useOf([{ method: 'initialize' }, { method: 'tools/list' }, { method: 'tools/call' }]), 'uses'); assert.equal(useOf([{ method: 'tools/call' }, { method: 'ping' }]), 'uses');
  assert.equal(useOf([{ method: 'initialize' }, { method: 'tools/list' }]), 'connects');
  for (const none of [{}, [], null, undefined, 'tools/call', [null], { method: 7 }, { id: 1, result: {} }]) assert.equal(useOf(none), null, JSON.stringify(none));
});
await proof('the path alone decides a page: the files a program reads to find the door are a connection', async () => {
  for (const p of ['/robots.txt', '/.well-known/mcp.json', '/.well-known', '/.well-known/agent-card.json']) assert.equal(useOfPath(p), 'connects', p);
  for (const p of ['/', '/site/example.com', '/earn', '/robots.txt.html', '/e/x:mcp:robots.txt', '/well-known/x', '/open.json']) assert.equal(useOfPath(p), 'uses', p);
});
await proof('the line names the assistants that used the sea, most first, and the openings as one number', async () => {
  assert.equal(assistUseLine({ claude: { uses: 2, connects: 170 }, chatgpt: { uses: 65, connects: 1 } }), 'Assistants used the sea 67 times today (ChatGPT 65, Claude 2); 171 more requests only opened a connection.');
  assert.equal(assistUseLine({ claude: { uses: 0, connects: 4 } }), 'Assistants used the sea 0 times today; 4 more requests only opened a connection.');
  assert.equal(assistUseLine({}), 'Assistants used the sea 0 times today; 0 more requests only opened a connection.');
});
await proof('only the kind assistant is counted; a name the sea has no word for counts as other; a name of an object\'s own is no key', async () => {
  const k2 = memoryKv(), a = createAssistUse(k2, { now: () => '2026-12-15T10:00:00.000Z' });
  for (const kind of ['tool', 'crawler', 'ai-crawler', 'search-ai', 'browser', 'self', 'mcp-client', 'unknown', undefined]) assert.equal(a.count({ kind, name: 'Claude' }, 'uses'), false, String(kind));
  assert.equal(a.count({ kind: 'assistant', name: 'Claude' }, null), false); assert.equal(a.count({ kind: 'assistant', name: 'Claude' }, 'visits'), false);
  assert.equal(a.count({ kind: 'assistant', name: 'Muse' }, 'uses'), true); assert.equal(a.count({ kind: 'assistant', name: 'constructor' }, 'connects'), true); await a.settle();
  assert.deepEqual((await a.stats()).today, { other: { uses: 1, connects: 1 } });
});
await proof('a burst of requests loses none, the last seven days hold no eighth, a day stays as long as the funnel\'s', async () => {
  let at = '2026-11-23T10:00:00.000Z', ttl = null; const base = memoryKv(), k2 = { get: async (k) => { const v = await base.get(k); await new Promise((r) => setTimeout(r, 15)); return v; }, set: async (k, v, t) => { ttl = t; return base.set(k, v, t); } };
  const a = createAssistUse(k2, { now: () => at }), who = { kind: 'assistant', name: 'ChatGPT' };
  a.count(who, 'uses'); await a.settle(); at = '2026-11-24T10:00:00.000Z'; for (let i = 0; i < 25; i++) { a.count(who, i % 5 ? 'uses' : 'connects'); if (i === 12) await new Promise((r) => setTimeout(r, 3)); /* the second half comes while the first is being written */ } await a.settle();
  at = '2026-11-30T10:00:00.000Z'; a.count(who, 'uses'); const s = await a.stats();
  assert.deepEqual(s.today, { chatgpt: { uses: 1, connects: 0 } }); assert.deepEqual(s.last_7_days, { chatgpt: { uses: 21, connects: 5 } }, 'the 24th and the 30th; the 23rd is the eighth day');
  assert.deepEqual(await a.day('2026-11-23'), { chatgpt: { uses: 1, connects: 0 } }); assert.equal(ttl, 40 * 86400);
});
await proof('a write that fails is kept and written with the next one', async () => {
  let down = true; const base = memoryKv(), a = createAssistUse({ get: async (k) => base.get(k), set: async (k, v, t) => { if (down) throw new Error('down'); return base.set(k, v, t); } }, { now: () => '2026-12-15T10:00:00.000Z' });
  a.count({ kind: 'assistant', name: 'Claude' }, 'uses'); await a.settle(); down = false; a.count({ kind: 'assistant', name: 'Claude' }, 'connects'); await a.settle();
  assert.deepEqual(await base.get('assistuse:day:2026-12-15'), { claude: { uses: 1, connects: 1 } });
});

console.log('doors');
const opening = async (door) => { const st = []; for (const m of [HELLO(), rpc('notifications/initialized'), rpc('tools/list')]) st.push((await call(door, { method: 'POST', body: m })).status); return st; };
for (const door of ['/mcp', '/mcp/app', '/mcp/lean', '/mcp/gateway', '/api/mcp']) await proof(`${door}: the handshake and the list of tools are three connects and no use; a tool called is one use`, async () => {
  let st; assert.deepEqual(await added('claude', async () => { st = await opening(door); }), { uses: 0, connects: 3 }); assert.deepEqual(st, [200, 202, 200]);
  assert.deepEqual(await added('claude', async () => { const r = await call(door, { method: 'POST', body: TOOL() }); assert.equal(r.status, 200, r.text.slice(0, 200)); }), { uses: 1, connects: 0 });
});
await proof('a batch with the handshake, the list and a tool is one use; a batch of openings is one connect', async () => {
  assert.deepEqual(await added('claude', () => call('/mcp', { method: 'POST', body: [HELLO(), rpc('tools/list'), TOOL(), TOOL()] })), { uses: 1, connects: 0 });
  assert.deepEqual(await added('claude', () => call('/mcp', { method: 'POST', body: [HELLO(), rpc('tools/list')] })), { uses: 0, connects: 1 });
});
await proof('the event stream: opening it counts nothing by itself, a handshake posted is a connect, a tool posted is a use', async () => {
  const ip = '198.18.1.9'; let rd, ep;
  assert.deepEqual(await added('claude', async () => {
    const r = await core.handle(new Request(`${BASE}/sse`, { headers: { accept: 'text/event-stream', 'x-forwarded-for': ip, 'user-agent': UA.claude } }), db, cfg); assert.equal(r.status, 200);
    rd = r.body.getReader(); let t = ''; while (!ep) { t += Buffer.from((await rd.read()).value).toString('utf8'); ep = /data: (https:\S+sessionId=[0-9a-f]{32})/.exec(t)?.[1]; }
  }), { uses: 0, connects: 0 });
  assert.deepEqual(await added('claude', async () => { assert.equal((await call(ep, { method: 'POST', body: HELLO(), ip })).status, 202); }), { uses: 0, connects: 1 });
  assert.deepEqual(await added('claude', async () => { assert.equal((await call(ep, { method: 'POST', body: TOOL(), ip })).status, 202); }), { uses: 1, connects: 0 });
  await rd.cancel();
});
await proof('a private harbour\'s own MCP door counts the same way', async () => {
  assert.deepEqual(await added('claude', () => call('/harbour/mcp', { method: 'POST', body: HELLO() })), { uses: 0, connects: 1 });
  assert.deepEqual(await added('claude', () => call('/h/hk_000000000000000000000000/mcp', { method: 'POST', body: TOOL() })), { uses: 1, connects: 0 });
});

console.log('pages');
await proof('ChatGPT on /site/<domain> and Claude Code on /earn are one use each, under their own names', async () => {
  assert.deepEqual(await added('chatgpt', () => call('/site/example.com', { ua: UA.chatgpt })), { uses: 1, connects: 0 });
  assert.deepEqual(await added('claude_code', () => call('/earn', { ua: UA.code })), { uses: 1, connects: 0 });
});
await proof('/robots.txt and /.well-known/* are connects', async () => {
  assert.deepEqual(await added('chatgpt', async () => { await call('/robots.txt', { ua: UA.chatgpt }); await call('/.well-known/agent-card.json', { ua: UA.chatgpt }); }), { uses: 0, connects: 2 });
});
await proof('a GET of an MCP door, a HEAD of a page or a door and a probe for secrets count nothing', async () => {
  assert.deepEqual(await added('claude', async () => {
    for (const p of ['/mcp', '/mcp/app', '/mcp/lean', '/mcp/gateway', '/harbour/mcp']) await call(p, { headers: { accept: 'application/json' } });
    await call('/earn', { method: 'HEAD' }); await call('/wp-login.php');
  }), { uses: 0, connects: 0 });
});

console.log('nobody');
await proof('a program, a crawler, a browser and the sea\'s own calls count nothing, at an MCP door and on a page', async () => {
  const before = JSON.stringify(await now2());
  for (const ua of [UA.tool, UA.gptbot, UA.chrome, UA.own, 'claude-code/2.1.347', 'Muse']) { await call('/mcp', { ua, method: 'POST', body: HELLO() }); await call('/mcp', { ua, method: 'POST', body: TOOL() }); await call('/earn', { ua }); }
  assert.equal(JSON.stringify(await now2()), before);
});

console.log('same');
const BROKEN = { get: async (k) => { if (/^assistuse:/.test(k)) throw new Error('down'); return kv.get(k); }, set: async (k, v, t) => { if (/^assistuse:/.test(k)) throw new Error('down'); return kv.set(k, v, t); }, keys: (p) => kv.keys(p) };
await proof('the app door and the open door answer the same bytes with the counter, with one whose store fails and to a caller nobody counts', async () => {
  for (const door of ['/mcp/app', '/mcp', '/mcp/lean']) for (const m of [{ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }, { jsonrpc: '2.0', id: 2, method: 'ping' }, { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'no_such_tool', arguments: {} } }]) {
    const a = await call(door, { method: 'POST', body: m }), b = await call(door, { method: 'POST', body: m, on: { ...cfg, kv: BROKEN } }), c = await call(door, { method: 'POST', body: m, ua: 'proof-agent/1.0' });
    assert.equal(a.status, 200, door); assert.equal(b.text, a.text, `${door} ${m.method}, the store down`); assert.equal(c.text, a.text, `${door} ${m.method}, not counted`); assert.equal(b.status, a.status);
    assert.ok(!Object.keys(a.h).some((k) => /assist|uses/i.test(k)), 'no header tells');
  }
});
await proof('a page answers while the store of the counter is down, and /funnel.json too', async () => {
  const on = { ...cfg, kv: BROKEN }; assert.equal((await call('/earn', { ua: UA.chatgpt, on })).status, 200);
  const f = await call('/funnel.json', { ua: UA.tool, on }); assert.equal(f.status, 200); assert.ok(f.j.asked);
});

console.log('kept');
await proof('(since 3.259) of a page only its kind is kept: an entry, a site, one of the sea\'s own pages by name; never which entry or site, never what was tried', async () => {
  const { pageKindOf, topPages } = await import('../node/assistuse.mjs'), own = new Set(['/', '/connect', '/facts/exit-codes', '/guides/cut-llm-token-costs']);
  for (const [p, k] of [['/', '/'], ['/connect/', '/connect'], ['/facts/exit-codes.json', '/facts/exit-codes'], ['/e/urn:air:secret-shop.example', '/e'], ['/site/secret-shop.example', '/site'], ['/r/https://secret.example/page', '/r'], ['/search?q=secret', '/search'], ['/brain.md?q=secret', '/brain'], ['/guides/of-somebody', '/guides'], ['/wp-login.php', 'other'], ['/editor', 'other'], ['/secret-path', 'other']]) assert.equal(pageKindOf(p, own), k, p);
  const s = memoryKv(), a = createAssistUse(s, { now: () => '2026-12-24T10:00:00.000Z' }), who = { kind: 'assistant', name: 'ChatGPT' }; for (let i = 0; i < 3; i++) a.count(who, 'uses', '/e'); a.count(who, 'uses', '/connect'); a.count(who, 'connects', '/robots.txt'); a.count({ kind: 'browser', name: 'x' }, 'uses', '/e'); a.count(who, 'uses', '/<script>'); await a.settle();
  assert.deepEqual(await s.get('assistuse:pages:2026-12-24'), { chatgpt: { '/e': 3, '/connect': 1 } }); assert.deepEqual((await a.stats()).pages, { today: [{ page: '/e', uses: 3 }, { page: '/connect', uses: 1 }], last_7_days: [{ page: '/e', uses: 3 }, { page: '/connect', uses: 1 }], by_assistant: { chatgpt: [{ page: '/e', uses: 3 }, { page: '/connect', uses: 1 }] } }); assert.deepEqual(topPages({ a: { '/x': 1 }, b: { '/x': 2, '/y': 9 } }, 1), [{ page: '/y', uses: 9 }]);
  await call('/e/no-such-entry-4712', { ua: UA.chatgpt }); await call('/site/hidden-shop-4713.com', { ua: UA.chatgpt }); await assistUseOf(kv).settle(); const raw = JSON.stringify(await kv.get(`assistuse:pages:${new Date().toISOString().slice(0, 10)}`)); assert.match(raw, /"\/e":/); assert.match(raw, /"\/site":/); assert.ok(!/471[23]|hidden/.test(raw), raw);
});
await proof('the store holds only the assistants\' names and two numbers', async () => {
  await call('/mcp', { method: 'POST', ip: '203.0.113.77', body: rpc('tools/call', { name: 'search', arguments: { q: 'secret-question-4711' } }) }); await assistUseOf(kv).settle();
  const keys = kv.keys('assistuse:day:'); assert.ok(keys.length >= 1); assert.ok(kv.keys('assistuse:').every((k) => /^assistuse:(?:day|pages):\d{4}-\d{2}-\d{2}$/.test(k)));
  for (const k of keys) {
    assert.match(k, /^assistuse:day:\d{4}-\d{2}-\d{2}$/); const v = await kv.get(k), raw = JSON.stringify(v);
    for (const [name, c] of Object.entries(v)) { assert.ok([...Object.values(ASSIST_USE.names), 'other'].includes(name), name); assert.deepEqual(Object.keys(c).sort(), ['connects', 'uses']); assert.ok(Object.values(c).every((n) => Number.isSafeInteger(n) && n >= 0)); }
    for (const bad of ['203.0.113', '198.51', 'secret-question', 'search', 'example.com', 'User', 'Mozilla', '/mcp']) assert.ok(!raw.includes(bad), `${bad} is not kept`);
  }
});

console.log('shown');
await proof('/funnel.json carries assistants right before doors and keeps every field it had', async () => {
  const { j, h } = await funnel(); assert.equal(h['cache-control'], 'no-store');
  assert.deepEqual(Object.keys(j), ['day', 'asked', 'asked_by', 'asked_at', 'asked_rule', 'paid', 'paid_usd', 'tests', 'tests_usd', 'tests_rule', 'refused', 'refused_rule', 'what', 'till', 'arrivals', 'onward', 'to_store', 'deal_shape', 'api_buy', 'assistants', 'doors', 'treasury']);
  assert.deepEqual(Object.keys(j.assistants), ['today', 'last_7_days', 'pages', 'line', 'rule']); assert.match(j.assistants.line, /^Assistants used the sea \d+ times today \(.*Claude \d+/);
  assert.match(j.assistants.rule, /does not know whose assistant it is, so the scheduled runs of its own team are in both numbers/); assert.match(j.assistants.rule, /never which entry or which site\. Nothing else is kept, never an address, a tool name or a question/);
});
const TODAY = new Date().toISOString().slice(0, 10), back = (n) => new Date(Date.parse(TODAY) - n * 86400e3).toISOString().slice(0, 10);
await proof('?day= gives a past day as it was kept, the doors and the two numbers, and none of the fields that stand for today', async () => {
  const d = back(3); await kv.set(`funnel:${d}`, { asked: { check: 7, buy: 2 }, paid: { read: 1 }, micro: 10_000 }, 86400); await kv.set(`assistuse:day:${d}`, { chatgpt: { uses: 5, connects: 1 }, nonsense: { uses: 9 } }, 86400);
  const { j, status } = await funnel(`?day=${d}`); assert.equal(status, 200);
  assert.deepEqual(Object.keys(j), ['day', 'kept', 'asked', 'asked_by', 'asked_at', 'paid', 'paid_usd', 'tests', 'tests_usd', 'tests_rule', 'refused', 'refused_rule', 'what', 'assistants', 'today']);
  assert.equal(j.day, d); assert.equal(j.kept, true); assert.deepEqual(j.asked, { check: 7, buy: 2 }); assert.deepEqual(j.paid, { read: 1 }); assert.equal(j.paid_usd, '0.010000'); assert.deepEqual(j.assistants, { chatgpt: { uses: 5, connects: 1 } });
  const none = (await funnel(`?day=${back(300)}`)).j; assert.equal(none.kept, false); assert.deepEqual(none.asked, {}); assert.deepEqual(none.assistants, {});
});
await proof('?day= of today is today\'s whole answer; a word that is no day and a day to come are a 400', async () => {
  const a = (await funnel(`?day=${TODAY}`)).j, b = (await funnel()).j; assert.deepEqual(Object.keys(a), Object.keys(b)); assert.equal(a.day, TODAY);
  for (const bad of ['', 'yesterday', '2026-02-30', '2026-13-01', '2026-1-1', back(-1), '2026-12-01T00:00:00Z', '../funnel']) { const r = await funnel(`?day=${encodeURIComponent(bad)}`); assert.equal(r.status, 400, bad); assert.equal(r.j.error.code, 'INVALID_ARGUMENT'); assert.ok(!r.j.asked); }
});
await proof('a day whose count cannot be read is a 503, never a day of zeros', async () => {
  const d = back(2), r = await call(`/funnel.json?day=${d}`, { ua: UA.tool, on: cfg }); assert.equal(r.status, 200);
  const f = createFunnel({ kv: { get: async () => { throw new Error('down'); }, set: async () => {} } }); await assert.rejects(f.of(d));
  const was = db.funnel; db.funnel = f; try { const x = await funnel(`?day=${d}`); assert.equal(x.status, 503); assert.equal(x.h['retry-after'], '60'); } finally { db.funnel = was; }
});

console.log('told');
await proof('llms.txt says what is counted and what never is; the guidance of /openapi.json stays under 4,000 characters', async () => {
  const l = await call('/llms.txt', { ua: UA.tool, headers: { accept: 'text/plain' } });
  assert.ok(/\nConnected or used \(since 3\.211\): [^\n]*field assistants[^\n]*own team[^\n]*never an address[^\n]*funnel\.json\?day=YYYY-MM-DD/.test(l.text), 'llms.txt');
  for (const name of Object.keys(ASSIST_USE.names)) assert.ok(/\nConnected or used [^\n]*/.exec(l.text)[0].includes(name), name);
  const g = (await call('/openapi.json', { ua: UA.tool, headers: { accept: 'application/json' } })).j.info['x-guidance']; assert.ok(g.length < 4000, String(g.length));
});
await proof('every assistant the census names has its own key', async () => {
  const src = readFileSync(join(ROOT, 'node/callers.mjs'), 'utf8'), names = [...src.matchAll(/, 'assistant', '([^']+)'\]/g)].map((m) => m[1]); assert.ok(names.length >= 7);
  for (const n of names) assert.ok(Object.hasOwn(ASSIST_USE.names, n), n);
});
await proof('proof:assistuse in package.json', async () => {
  assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:assistuse'], 'node tools/assistuse-proof.mjs');
});
console.log(`${passed} of ${passed + failed} proofs hold`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const LEAF = 'node/assistuse.mjs', CORE = 'node/core.mjs', PAY = 'node/readpay.mjs', USED = 'assistUsed(useOf(msg));\n';
  const CONTROLS = [
    ['which entry it was is kept', LEAF, 'return m ? `/${m[1]}` : \'other\'', 'return m ? p : \'other\''],
    ['what was tried is kept', LEAF, '`/${m[1]}` : \'other\'', '`/${m[1]}` : p'],
    ['a tool called counted as a connection', LEAF, "new Set(['tools/call', 'resources/read', 'prompts/get'])", "new Set(['resources/read', 'prompts/get'])"],
    ['the list of tools counted as a use', LEAF, "new Set(['tools/call', ", "new Set(['tools/call', 'tools/list', "],
    ['a batch judged by its first call', LEAF, 'methods.some((m) => USES.has(m))', 'USES.has(methods[0])'],
    ['a body without a call counted', LEAF, '  if (!methods.length) return null;\n', ''],
    ['every page a use, robots.txt too', LEAF, "? 'connects' : 'uses');", "? 'uses' : 'uses');"],
    ['anyone counted, not only an assistant', LEAF, "who?.kind !== 'assistant' || ", ''],
    ['an eighth day in the last seven', LEAF, '{ length: ASSIST_USE.days }', '{ length: ASSIST_USE.days + 1 }'],
    ['a write that failed forgotten', LEAF, 'catch { pend[d] = sum(pend[d], b); }', 'catch {}'],
    ['two writes at the same moment', LEAF, 'const flush = () => (chain = chain.then(async () => {', 'const flush = () => (chain = Promise.resolve().then(async () => {'],
    ['a key nobody named shown from the store', LEAF, 'if (KEYS.has(key) && c', 'if (c'],
    ['the client string kept as the name', LEAF, ": 'other', d = now()", ": String(who.name), d = now()"],
    ['the node counting everyone as an assistant', CORE, "if (who.kind === 'assistant' && !ctx.head) assistUseOf(cfg.kv || db.kv)?.count(who, what, page);", "if (!ctx.head) assistUseOf(cfg.kv || db.kv)?.count({ ...who, kind: 'assistant' }, what, page);"],
    ['a HEAD counted', CORE, "if (who.kind === 'assistant' && !ctx.head) assistUseOf", "if (who.kind === 'assistant') assistUseOf"],
    ['an MCP door counted as a page too', CORE, 'if (!MCP_DOOR(path) && !immune.hostile(door)) assistUsed', 'if (!immune.hostile(door)) assistUsed'],
    ['a probe for secrets counted as a use', CORE, 'if (!MCP_DOOR(path) && !immune.hostile(door)) assistUsed', 'if (!MCP_DOOR(path)) assistUsed'],
    ['the pages forgotten', CORE, " assistUsed(useOfPath(path), who.kind === 'assistant' ? pageKindOf(path, HUB_SET) : null);", ' {}'],
    ['the gateway forgotten', CORE, `      ${USED}      for (const x of list) if (x?.method === 'initialize' && who.kind !== 'self') behind(cfg, installsOf(db, cfg).seen({ ua: req.headers.get('user-agent') || '', ip, path: GATEWAY.door`, "      for (const x of list) if (x?.method === 'initialize' && who.kind !== 'self') behind(cfg, installsOf(db, cfg).seen({ ua: req.headers.get('user-agent') || '', ip, path: GATEWAY.door"],
    ['the event stream forgotten', CORE, `      ${USED}      if (working) workMcp(sea, list`, '      if (working) workMcp(sea, list'],
    ['the private harbour forgotten', CORE, `        ${USED}        const hctx`, '        const hctx'],
    ['the MCP doors forgotten', CORE, `      ${USED}      // (since 3.161) /mcp and`, '      // (since 3.161) /mcp and'],
    ['the app door left uncounted', CORE, `      ${USED}      // (since 3.161) /mcp and`, `      if (!app) ${USED}      // (since 3.161) /mcp and`],
    ['an answer that changes for an assistant', CORE, '      const out = await rpc(msg);\n      // (since 3.250) a key', "      const out = await rpc(msg); if (out && who.kind === 'assistant') out.counted = true;\n      // (since 3.250) a key"],
    ['the field left out of /funnel.json', CORE, 'assistants: await assistUseOf(cfg.kv || db.kv)?.stats().catch(() => null) ?? null, doors:', 'doors:'],
    ['?day= ignored', CORE, "&& url.searchParams.has('day')) {", '&& false) {'],
    ['a day that cannot be read told as a wrong day', CORE, 'const asked = url.searchParams.get(\'day\') || \'\', past = await funnelOf(db, cfg).of(asked).catch(() => undefined);', 'const asked = url.searchParams.get(\'day\') || \'\', past = await funnelOf(db, cfg).of(asked).catch(() => null);'],
    ['a day to come answered', PAY, ' || d > day()) return null;', ') return null;'],
    ['a day forgotten told as a day of zeros', PAY, 'kept: there,', 'kept: true,'],
    ['the line left out of llms.txt', 'site/llms.txt', 'Connected or used (since 3.211): ', 'Connected: '],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-assistuse-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (txt.split(from).length !== 2) { missed++; console.log(`  FAIL control "${name}": the line to break stands ${txt.split(from).length - 1} times in ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, () => to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/assistuse-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
