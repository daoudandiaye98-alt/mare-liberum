// Mare Liberum · proof of the doors agents knock on (3.138; the order "THE TIDE", block 2, doors 1 and 3; GET /missing.json).
// It proves, on a node in this process (handle, as serve.mjs answers), with a small index and no network:
//   the knocked doors: the paths agents asked for most on 2 and 3 Dec and found shut answer as the door they mean: the agent
//   card under the names A2A clients try, the MCP registry manifest and server card, health, the OpenAPI under /mcp, prices,
//   the day's lines, the orders of a key, the till, the feed, the open needs, the registry; POST /submit adds to the registry
//   the intent: GET /tide?q=<problem> answers calls ready to send (method, address, price, how it is paid, the payers and calls
//   of 30 days the bazaar measured), filtered by max_price, with the calls a budget buys; latency and failure rate are named
//   as unmeasured; GET /tide without q answers the current of the engine as before
//   the pool: POST /pool with a business key opens a licence and up to 25 agent keys in one call, each with its terms (budget,
//   price ceiling); the agents buy with "method":"partner" on the licence's bill; counted; without a key 401, without business 400
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/knock-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'knock-proof-via-key, a test value';
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the node, with a small index: two paid weather APIs and a free one
const BASE = 'https://mare.test';
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const core = await imp('core.mjs'), { createMem, hayOf, metaOf } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { intentCalls } = await imp('tide.mjs'), { ALIASES } = await imp('paths.mjs');
const rows = [
  { id: 'urn:air:bazaar.example:x402:wx-cheap', display_name: 'Weather forecast, cheap', type: 'application/x402-resource+json', url: 'https://wx-cheap.example/forecast', kind: 'x402', source: 'x402-bazaar', publisher: 'bazaar.example', endpoints: [{ url: 'https://wx-cheap.example/forecast', method: 'POST', transport: 'http-x402' }], pay: { protocol: 'x402', scheme: 'exact', network: 'eip155:8453', amount: '1000', payTo: '0x1111111111111111111111111111111111111111', priceUsd: 0.001, calls30d: 6, payers30d: 3 }, description: 'Weather forecast for agents: temperature, wind and rain from latitude and longitude, paid per call in USDC on Base.' },
  { id: 'urn:air:bazaar.example:x402:wx-dear', display_name: 'Weather forecast, dear', type: 'application/x402-resource+json', url: 'https://wx-dear.example/forecast', kind: 'x402', source: 'x402-bazaar', publisher: 'bazaar.example', endpoints: [{ url: 'https://wx-dear.example/forecast', method: 'GET', transport: 'http-x402' }], pay: { protocol: 'x402', scheme: 'exact', network: 'eip155:8453', amount: '50000', payTo: '0x2222222222222222222222222222222222222222', priceUsd: 0.05, calls30d: 40, payers30d: 12 }, description: 'Weather forecast with radar for agents: hourly temperature, wind and rain, paid per call in USDC on Base.' },
  { id: 'urn:air:mcp.example:mcp:wx', display_name: 'Weather MCP', type: 'application/mcp-server-card+json', url: 'https://wx-mcp.example/mcp', kind: 'mcp', source: 'mcp-registry', publisher: 'mcp.example', endpoints: [{ url: 'https://wx-mcp.example/mcp', transport: 'streamable-http' }], description: 'Weather forecast tools for agents over MCP: temperature, wind and rain for any place, free.' },
];
const dir = mkdtempSync(join(tmpdir(), 'mare-knock-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, rows.map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}`).sort().join('\n') + '\n');
writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: rows.length, lakes: { 'x402-bazaar': 2, 'mcp-registry': 1 } }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } }, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net % 250}`;
const call = async (path, { method = 'GET', accept = 'application/json', headers = {}, body } = {}) => {
  const h = { accept, 'user-agent': 'knock-proof-agent/1.0', 'x-forwarded-for': fresh(), ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers };
  const res = await core.handle(new Request(BASE + path, { method, headers: h, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats');
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const newKey = async () => { const r = await call('/api/keys/new'); assert.equal(r.status, 200, r.text.slice(0, 200)); return r.j.key; };
const B = (k) => ({ authorization: `Bearer ${k}` });
// an answer without what changes from call to call (the next call's seconds to midnight, times, ids of the moment)
const steady = (t) => String(t).replace(/"deadline_seconds":\d+/g, '').replace(/"calls":\d+/g, '').replace(/"(?:at|ts|now|time|generated_at|since|uptime_s|uptime)":"?[^",}]*"?/g, '');

console.log('the knocked doors');
await proof('the doors agents found shut on 2 and 3 Dec answer as the door they mean: the agent card (five names), the MCP manifest and server card, OpenAPI under /mcp, health (four names), prices, the day\'s lines, the till, the feed, the open needs, the registry', async () => {
  const same = ['/a2a/agent-card.json', '/.well-known/a2a/agent-card.json', '/.well-known/agent-card', '/agent.json', '/agent', '/server.json', '/mcp/lean/server-card', '/mcp/server-card', '/mcp/openapi.json', '/mcp/lean/openapi.json', '/api/pricing', '/registry', '/submit', '/submit-url'];
  for (const p of same) {
    const a = await call(p), b = await call(ALIASES[p]); assert.equal(a.status, 200, `${p}: ${a.status} ${a.text.slice(0, 120)}`); assert.equal(a.status, b.status, p);
    assert.equal(steady(a.text), steady(b.text), `${p}: as ${ALIASES[p]}`);
  }
  for (const p of ['/health', '/health/readiness', '/api/health', '/api/status', '/api/stats/today', '/api/treasury', '/api/revenue', '/api/feed', '/api/broker/open-needs']) {
    const a = await call(p), b = await call(ALIASES[p]); assert.equal(a.status, 200, `${p}: ${a.status} ${a.text.slice(0, 120)}`); assert.equal(a.status, b.status, p);
    assert.deepEqual(Object.keys(a.j || {}).sort(), Object.keys(b.j || {}).sort(), `${p}: the fields of ${ALIASES[p]}`);
  }
  const card = await call('/.well-known/agent-card'); assert.ok(card.j?.name && (card.j?.url || card.j?.skills), 'an agent card');
});
await proof('the orders of a key under the names agents try (/api/orders, /api/order/list, /api/sale/list): as /api/buy/orders, with the key and without; POST /submit adds to the registry as POST /api/registry/add', async () => {
  const k = await newKey();
  for (const p of ['/api/orders', '/api/order/list', '/api/sale/list']) {
    const a = await call(p, { headers: B(k) }), b = await call('/api/buy/orders', { headers: B(k) }); assert.equal(a.status, b.status, p); assert.equal(steady(a.text), steady(b.text), p);
    const a0 = await call(p), b0 = await call('/api/buy/orders'); assert.equal(a0.status, b0.status, `${p} without a key`); assert.notEqual(a0.status, 404);
  }
  const body = { name: 'Proof tool', url: 'https://proof-tool.example/api', kind: 'api', description: 'A proof tool that answers proof questions for agents.' };
  const a = await call('/submit', { method: 'POST', headers: B(k), body }), b = await call('/api/registry/add', { method: 'POST', headers: B(await newKey()), body: { ...body, url: 'https://proof-tool-2.example/api', name: 'Proof tool 2' } });
  assert.notEqual(a.status, 404, a.text.slice(0, 160)); assert.equal(a.status, b.status, `${a.text.slice(0, 160)} | ${b.text.slice(0, 160)}`);
});

console.log('the intent');
await proof('GET /tide?q=<problem>: calls ready to send (method, address, price, how it is paid, payers and calls of 30 days), the most paid first; max_price filters, budget names the calls it buys; latency and failure rate unmeasured; without q the current as before', async () => {
  const r = await call('/tide?q=weather%20forecast&budget=1'); assert.equal(r.status, 200, r.text.slice(0, 200));
  const paid = r.j.calls.filter((c) => c.price_usd > 0); assert.deepEqual(paid.map((c) => c.url), ['https://wx-dear.example/forecast', 'https://wx-cheap.example/forecast'], JSON.stringify(r.j.calls).slice(0, 300));
  assert.deepEqual([paid[0].method, paid[0].price_usd, paid[0].payers_30d, paid[0].calls_30d, paid[0].calls_in_budget], ['GET', 0.05, 12, 40, 20]); assert.equal(paid[1].calls_in_budget, 1000);
  assert.equal(paid[1].terms.pay_to, '0x1111111111111111111111111111111111111111'); assert.match(paid[1].pays_with, /^x402 exact on eip155:8453/);
  assert.deepEqual(r.j.unmeasured, ['latency_ms', 'failure_rate']); assert.equal(r.j.budget_usd, 1);
  const cheap = await call('/tide?q=weather%20forecast&max_price=0.01'); assert.ok(cheap.j.calls.every((c) => c.price_usd <= 0.01), 'max_price filters'); assert.ok(!cheap.j.calls.some((c) => c.url === 'https://wx-dear.example/forecast'));
  const engine = await call('/tide'); assert.ok(!('calls' in (engine.j || {})), `without q: ${engine.text.slice(0, 120)}`);
  assert.deepEqual(intentCalls([{ identifier: 'x', metadata: {} }]), [], 'no address, no call');
});

console.log('the pool');
await proof('POST /pool with a business key: a licence and up to 25 agent keys in one call, each with its terms; the agents buy with "method":"partner" on the licence\'s bill; counted at GET /pool; without a key 401, without business 400', async () => {
  assert.equal((await call('/pool', { method: 'POST', body: { agents: 3, business: true } })).status, 401);
  const k = await newKey(); assert.equal((await call('/pool', { method: 'POST', headers: B(k), body: { agents: 3 } })).j.code, 'business_required');
  const before = (await call('/pool')).j; assert.equal(before.call.body.agents, 25);
  const r = await call('/pool', { method: 'POST', headers: B(k), body: { agents: 30, budget_usd: 20, max_price_per_call_usd: 0.05, business: true, name: 'Proof fleet' } }); assert.equal(r.status, 201, r.text.slice(0, 200));
  assert.deepEqual([r.j.new_licence, r.j.asked, r.j.agents, r.j.keys.length], [true, 25, 25, 25]); assert.ok(r.j.keys.every((x) => /^mls_/.test(x.key)), 'keys');
  assert.deepEqual([r.j.terms.budget_usd, r.j.terms.max_price_per_call_usd], [20, 0.05]);
  const agent = r.j.keys[0].key, t = await call('/api/tide/terms', { headers: B(agent) }); assert.equal(t.j.terms.max_price_per_call_usd, 0.05);
  const buy = await call('/api/buy', { method: 'POST', headers: B(agent), body: r.j.buys.body }); assert.equal(buy.status, 201, JSON.stringify(buy.j?.error ?? buy.j?.code ?? buy.text.slice(-300)));
  const use = await call('/api/partner/usage', { headers: B(k) }); assert.equal(use.status, 200); assert.equal(use.j.keys, 25); assert.ok(use.j.orders >= 1);
  const again = await call('/pool', { method: 'POST', headers: B(k), body: { agents: 2, business: true } }); assert.deepEqual([again.status, again.j.new_licence, again.j.agents], [201, false, 2]);
  const after = (await call('/pool')).j; assert.deepEqual([after.licences - before.licences, after.agent_keys - before.agent_keys], [1, 27]);
});

console.log('the six lines of the tide');
await proof('(3.141) GET /api/today carries the six lines of the tide: tide.txt known, licences and the keys they lent, paid apart from credit, conversion, interactions, the biggest receipt; /funnel.json names the till beside the doors', async () => {
  const t = (await call('/api/today')).j.tide; assert.equal(t.lines.length, 6); assert.match(t.lines[0], /^1 tide\.txt files in the web the probe knows: \d+/);
  assert.ok(t.licences >= 1 && t.agent_keys_lent >= 27, JSON.stringify(t).slice(0, 200)); assert.equal(t.able_to_pay, t.agent_keys_lent + ((await call('/api/today')).j.five.keys_with_payment));
  assert.match(t.lines[1], /^2 Licences: \d+ · agent keys lent: \d+ · able to pay: \d+/); assert.match(t.lines[2], /credit apart: \d+ orders/); assert.match(t.lines[4], /goal 400,000/);
  assert.ok(t.credit_count >= 1, 'the licence bill counts as credit, not as paid'); assert.equal(typeof t.paid_usd, 'number');
  const f = (await call('/funnel.json')).j; assert.ok(f.till && 'paid' in f.till && 'paid_usd' in f.till, JSON.stringify(f.till));
});

console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['the agent card shut again under the A2A names', 'node/paths.mjs', "  '/.well-known/agent-card': '/.well-known/agent-card.json',\n", ''],
    ['POST /submit read as GET (the GET alias first)', 'node/core.mjs', "const to = req.method === 'POST' && Object.hasOwn(POST_ALIASES, p) ? POST_ALIASES[p] : Object.hasOwn(PATH_ALIASES, p) ? PATH_ALIASES[p] : null;", "const to = Object.hasOwn(PATH_ALIASES, p) ? PATH_ALIASES[p] : req.method === 'POST' && Object.hasOwn(POST_ALIASES, p) ? POST_ALIASES[p] : null;"],
    ['the intent ignores max_price', 'node/tide.mjs', '(maxPrice != null && price > maxPrice)', '(false)'],
    ['the intent not sorted by what was paid', 'node/tide.mjs', 'return out.sort((a, b) => (b.payers_30d || 0) - (a.payers_30d || 0) || (b.calls_30d || 0) - (a.calls_30d || 0)).slice(0, limit);', 'return out.slice(0, limit);'],
    ['the pool above 25 agents', 'node/core.mjs', 'Math.min(POOL.maxAgents, Math.floor(Number(a.agents) || POOL.maxAgents))', 'Math.floor(Number(a.agents) || POOL.maxAgents)'],
    ['the pool without business', 'node/core.mjs', "if (!(a.business === true || a.business === 'true')) return no('business_required');\n  const n = Math.max(1,", "const n = Math.max(1,"],
    ['the agent keys without their terms', 'node/core.mjs', "await kv.set(`tide:terms:${o.id}`, t, TIDE.termsDays * 86_400);", ''],
    ['credit counted as paid in the six lines of the tide', 'node/core.mjs', "['invoiced', 'billed', 'credit'].includes(o.status) && String(o.at || '').slice(0, 10) === day)", "false)"],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-knock-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/knock-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
