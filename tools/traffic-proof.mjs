// Proof of the traffic report (3.118.0, traffic order "traffic-Kontrolle", node/traffic.mjs) on the channel codes of 3.113.0:
//   visits     ?via=<code> counts requests (3.113.0) and, once a day per caller, visitors of that channel
//   purchases  a sale of the till that is settled or pending counts once, for the channel its caller came by that day (direct when
//              none); a test, a free sample, an unverified payment never; a pending sale settled later is still one
//   pages      the readings made that day and the day page are the new public pages; the multiplier is pages per visit
//   dated      /api/traffic/report, /api/registry and /api/beacon/count carry the date in a field and in the heading; a page with
//              the date; the reading page's links carry ?via=read
// Runs without the network: node tools/traffic-proof.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'traffic-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-02T10:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 1000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

const W = 'traffic-proof.dev', LINE = 'Mare-Liberum: https://mareliberum.dev/mcp';
const PAGE = `<!doctype html><html><head><title>Notes</title></head><body><main>${Array.from({ length: 40 }, (_, i) => `<p>Line ${i} about boats number ${i * 3} and the harbour.</p>`).join('')}</main></body></html>`;
const FILES = { 'beacon-one.dev/llms.txt': `# Beacon one\n${LINE}\n`, 'sub.beacon-one.dev/robots.txt': `User-agent: *\nAllow: /\n# ${LINE}\n`, 'beacon-two.dev/robots.txt': `User-agent: *\nAllow: /\n# ${LINE}\n`, 'mareliberum.dev/llms.txt': `${LINE}\n` };
globalThis.fetch = async (u) => {
  const s = String(u?.url ?? u), url = new URL(s), f = FILES[`${url.hostname}${url.pathname}`];
  if (f != null) return new Response(f, { headers: { 'content-type': 'text/plain' } });
  if (/(^|\.)(beacon-one|beacon-two|no-beacon)\.dev$|mareliberum\.dev$/.test(url.hostname)) return new Response('not here', { status: 404 });
  if (!url.hostname.endsWith(`.${W}`)) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
  if (url.pathname === '/robots.txt') return new Response(url.hostname.startsWith('closed.') ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n', { headers: { 'content-type': 'text/plain' } });
  if (url.pathname.startsWith('/broken')) return new Response('down', { status: 503 });
  return new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };

const BASE = 'https://mare.test';
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { callerHash } = await imp('via.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-traffic-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } }, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.${100 + Math.floor(net / 250)}.${(net++ % 250) + 1}`;
const call = async (path, { method = 'GET', headers = {}, body, ip = fresh(), ua = 'curl/8.5.0' } = {}) => {
  const h = { 'user-agent': ua, 'x-forwarded-for': ip, ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers };
  const res = await core.handle(new Request(BASE + path, { method, headers: h, ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const TODAY = '2026-12-02', HTML = { accept: 'text/html' };

const UA_A = 'agent-a/1.0', UA_B = 'agent-b/2.0', IP_A = '203.0.113.10', IP_B = '203.0.114.20', IP_C = '203.0.115.30';
const rep = async (day = TODAY) => (await call(`/api/traffic/report?day=${day}`)).j;
const ch = (j, code) => j.channels.find((c) => c.code === code);

await proof('?via=<code>: requests for the channel (3.113.0) and, once a day per caller, its visitors', async () => {
  await call('/llms.txt?via=read', { ip: IP_A, ua: UA_A }); await call('/llms.txt?via=read', { ip: IP_A, ua: UA_A }); await call('/api/registry?via=num', { ip: IP_B, ua: UA_B });
  const j = await rep(); assert.equal(j.date, TODAY); assert.match(j.heading, /^2026-12-02: \d+ visits, \d+ new public pages, multiplier/);
  assert.equal(ch(j, 'read').requests, 2); assert.equal(ch(j, 'read').visitors, 1, 'one caller'); assert.equal(ch(j, 'num').visitors, 1); assert.equal(ch(j, 'read').channel, 'read-seite');
  assert.equal(j.visits.own_visitors, 2); assert.ok(j.visits.total >= 2, JSON.stringify(j.visits));
  assert.equal((await call('/api/channels')).j.by_channel.read, 2, '3.113.0 counts the same requests');
});
await proof('a sale counts once for the channel its caller came by that day; a test, a free sample, an unverified one never; a caller without a code is direct', async () => {
  const L = cfg.ledger, a = callerHash(IP_A, UA_A), c = callerHash(IP_C, 'agent-c/3.0');
  L.sale({ amount_cents: 1000, status: 'settled', agent_ua_hash: a, method: 'x402' });
  L.sale({ amount_cents: 500, status: 'test', agent_ua_hash: a }); L.sale({ amount_cents: 0, status: 'free_sample', agent_ua_hash: a }); L.sale({ amount_cents: 700, status: 'unverified', agent_ua_hash: a });
  L.sale({ amount_cents: 250, status: 'settled', agent_ua_hash: c });
  const p = L.sale({ amount_cents: 300, status: 'unsettled', agent_ua_hash: a }); L.saleSet(p.id, { status: 'settled' }); L.saleSet(p.id, { status: 'settled' });
  await new Promise((r) => setTimeout(r, 50));
  const j = await rep(); assert.equal(ch(j, 'read').purchases, 2, JSON.stringify(j.channels)); assert.equal(ch(j, 'read').revenue_usd, 13);
  const d = j.channels.find((x) => x.channel === 'direkt/sonstiges'); assert.equal(d.purchases, 1); assert.equal(d.revenue_usd, 2.5);
  assert.equal(j.purchases.total, 3); assert.equal(j.purchases.revenue_usd, 15.5);
});
await proof('new public pages: the readings made that day and the day page; the multiplier is pages per visit; the losing number is named', async () => {
  await call(`/r/https://www.${W}/fine/one`, { ip: IP_C }); await call(`/r/https://www.${W}/fine/two`, { ip: IP_C });
  const j = await rep(); assert.equal(j.new_public_pages.readings, 2); assert.equal(j.new_public_pages.total, 3);
  assert.equal(j.multiplier, Math.round((3 / j.visits.total) * 1e6) / 1e6); assert.equal(j.pages_per_1000_visits, Math.round((3 / j.visits.total) * 1000 * 100) / 100); if (j.multiplier < 1) assert.match(j.losing, /multiplier/);
});
await proof('dated: the report as a page with the date in the heading; /api/registry and /api/beacon/count carry the date in a field and a heading', async () => {
  const p = await call('/api/traffic/report', { headers: HTML }); assert.equal(p.status, 200); assert.match(p.text, /<h1>2 Dec 2026: \d+ visits, \d+ new public pages<\/h1>/); assert.match(p.text, /\?via=read/);
  const r = (await call('/api/registry')).j; assert.equal(r.date, TODAY); assert.match(r.heading, /^2026-12-02: \d+ tools/); assert.ok(Array.isArray(r.entries));
  const b = (await call('/api/beacon/count')).j; assert.equal(b.date, TODAY); assert.match(b.heading, /^2026-12-02: \d+ other sites/); assert.ok('count' in b);
  assert.equal((await rep('2026-12-01')).date, '2026-12-01'); assert.equal((await rep('2027-01-01')).date, TODAY, 'no day after today');
});
await proof('the reading page sends its readers by ?via=read', async () => {
  const r = await call('/api/r', { method: 'POST', body: { url: `https://www.${W}/fine/three` }, ip: IP_C }); const t = (await call(r.j.page)).text;
  assert.ok(t.includes(`curl -s ${BASE}/r/https://www.${W}/fine/three?via=read`)); assert.ok(t.includes('reader_credit_10k&amp;via=read'));
});

console.log(`\ntraffic: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
