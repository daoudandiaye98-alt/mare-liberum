// Proof of the four numbers (3.113.0, "Zahlen mit Datum", node/numbers.mjs): each answers 200 with today's date in its field and
// heading, as JSON and as a page; and the reader's header X-Mare-Tokens-Saved.
//   stuck     /api/stuck/today counts the agents that got a 402 today (the contact book), the week beside it, the way in one line
//   worst     /api/worst/readability counts failed reads per registrable domain (robots.txt, the site's error, a shell, thin text)
//   registry  POST /api/registry/add with a key: free, no approval, at most 20 a key a day; GET /api/registry sorted by calls (an
//             agent resolving an entry, once per network and day)
//   beacon    POST /api/beacon/check {"site"}: the sea reads llms.txt and robots.txt; a site with the line counts once per
//             registrable domain (subdomains merged); mareliberum.dev never counts; /api/beacon/count says how many
//   header    every reader answer carries X-Mare-Tokens-Saved (the same number as X-Mare-Tokens-Saved-Raw-Html)
// Runs without the network: node tools/numbers-proof.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'numbers-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-02T10:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 1000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

const W = 'numbers-proof.dev', LINE = 'Mare-Liberum: https://mareliberum.dev/mcp';
const PAGE = `<!doctype html><html><head><title>Notes</title></head><body><main>${Array.from({ length: 40 }, (_, i) => `<p>Line ${i} about boats number ${i * 3} and the harbour.</p>`).join('')}</main></body></html>`;
const FILES = { 'beacon-one.dev/llms.txt': `# Beacon one\n${LINE}\n`, 'sub.beacon-one.dev/robots.txt': `User-agent: *\nAllow: /\n# ${LINE}\n`, 'beacon-two.dev/robots.txt': 'User-agent: *\nAllow: /\n', 'beacon-two.dev/llms.txt': '# two\nLESBAR: https://mareliberum.dev/proof/beacon-two.dev/abc\n', 'mareliberum.dev/llms.txt': `${LINE}\n` };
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
const N = await imp('numbers.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-numbers-')), file = join(dir, 'sea.tsv');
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
const newKey = async () => (await call('/api/keys/new')).j.key;

await proof('/api/stuck/today: the agents with a 402 today, the week beside it, the way in one line; the date in field and heading; a page with the date', async () => {
  const before = (await call('/api/stuck/today')).j; assert.equal(before.date, TODAY); assert.match(before.heading, /^2 Dec 2026: \d+ agents stuck/);
  for (const ua of ['agent-one/1.0', 'agent-two/2.0']) { const r = await call('/route?q=find+usdc+price', { method: 'POST', ua, ip: `203.0.113.${ua.length}` }); assert.equal(r.status, 402, r.text.slice(0, 120)); }
  const j = (await call('/api/stuck/today')).j; assert.equal(j.stuck_today, before.stuck_today + 2, JSON.stringify(j).slice(0, 300)); assert.ok(j.answers_402_today >= 2);
  assert.equal(j.week.by_day.length, 7); assert.equal(j.week.by_day[0].date, TODAY); assert.equal(j.week.stuck, j.week.by_day.reduce((s, d) => s + d.stuck, 0)); assert.match(j.how, /402/);
  const p = await call('/api/stuck/today', { headers: HTML }); assert.equal(p.status, 200); assert.match(p.h['content-type'], /html/); assert.match(p.text, /<time datetime="2026-12-02">2 Dec 2026<\/time>/); assert.match(p.text, /<h1>2 Dec 2026: \d+ agents stuck/);
  assert.equal((await call('/api/stuck/today.html')).h['content-type'].includes('html'), true);
});
await proof('/api/worst/readability: failed reads per registrable domain by cause, the industry only from the name; the date in field and heading', async () => {
  for (let i = 0; i < 3; i++) await call(`/r/https://closed.${W}/a${i}`);
  await call(`/r/https://www.${W}/broken/x`); await call(`/r/https://www.${W}/fine`);
  const j = (await call('/api/worst/readability')).j; assert.equal(j.date, TODAY); assert.match(j.heading, /^2 Dec 2026: the \d+ domains/);
  const d = j.domains.find((x) => x.domain === W); assert.ok(d, JSON.stringify(j.domains)); assert.equal(d.failures, 4); assert.equal(d.robots, 3); assert.equal(d.site_error, 1); assert.equal(d.industry, null);
  assert.equal(N.industryOf('news.example.org'), 'news and media'); assert.equal(N.industryOf('www.bundesregierung.bund.de'), 'government'); assert.equal(N.industryOf('quietharbour.dev'), null);
  assert.equal(N.registrable('a.b.example.co.uk'), 'example.co.uk'); assert.equal(N.registrable('www.heise.de'), 'heise.de'); assert.equal(N.registrable('x.y.z.example.com'), 'example.com');
  const p = await call('/api/worst/readability', { headers: HTML }); assert.match(p.text, /<h1>2 Dec 2026: the \d+ domains AI agents could read least often<\/h1>/);
});
await proof('/api/registry: free to add with a key, no approval, deduplicated, 20 a key a day; sorted by real calls, once per network and day', async () => {
  const k = await newKey(), B = { authorization: `Bearer ${k}` };
  assert.equal((await call('/api/registry/add', { method: 'POST', body: { name: 'Tide tables', url: 'https://tides.example.org/mcp', kind: 'mcp' } })).status, 401);
  const a = await call('/api/registry/add', { method: 'POST', headers: B, body: { name: 'Tide tables', url: 'https://tides.example.org/mcp', kind: 'mcp', description: 'High and low water for any harbour.' } });
  assert.equal(a.status, 201, a.text); assert.match(a.j.entry.id, /^[0-9a-f]{12}$/); assert.equal(a.j.entry.at, `${BASE}/api/registry/${a.j.entry.id}`);
  const b = await call('/api/registry/add', { method: 'POST', headers: B, body: { name: 'Wind', url: 'https://wind.example.org/api', kind: 'api' } }); assert.equal(b.status, 201);
  assert.equal((await call('/api/registry/add', { method: 'POST', headers: B, body: { name: 'Tide again', url: 'https://tides.example.org/mcp?x=1', kind: 'mcp' } })).j.known, true, 'the same address is the same entry');
  assert.equal((await call('/api/registry/add', { method: 'POST', headers: B, body: { name: 'Bad', url: 'http://10.0.0.1/x' } })).status, 400);
  const ip = '203.0.113.50'; await call(`/api/registry/${b.j.entry.id}`, { ip }); await call(`/api/registry/${b.j.entry.id}`, { ip }); await call(`/api/registry/${b.j.entry.id}`, { ip: '203.0.114.9' });
  const j = (await call('/api/registry')).j; assert.equal(j.date, TODAY); assert.match(j.heading, /^2 Dec 2026: 2 tools/); assert.equal(j.tools[0].name, 'Wind'); assert.equal(j.tools[0].calls_7d, 2, 'two networks, the same network once'); assert.equal(j.tools[1].calls_7d, 0);
  const k2 = await newKey(); for (let i = 0; i < 20; i++) assert.equal((await call('/api/registry/add', { method: 'POST', headers: { authorization: `Bearer ${k2}` }, body: { name: `T${i}`, url: `https://t${i}.example.org/` } })).status, 201);
  assert.equal((await call('/api/registry/add', { method: 'POST', headers: { authorization: `Bearer ${k2}` }, body: { name: 'T21', url: 'https://t21.example.org/' } })).status, 429);
  const p = await call('/api/registry', { headers: HTML }); assert.match(p.text, /<h1>2 Dec 2026: 22 tools agents use, sorted by real calls<\/h1>/);
});
await proof('/api/beacon/check counts a site whose llms.txt or robots.txt carries the line, once per registrable domain; mareliberum.dev never; /api/beacon/count says how many, dated', async () => {
  assert.equal((await call('/api/beacon/count')).j.count, 0);
  const one = await call('/api/beacon/check', { method: 'POST', body: { site: 'beacon-one.dev' } }); assert.equal(one.status, 201, one.text); assert.equal(one.j.count_now, 1); assert.match(one.j.where, /llms\.txt/);
  const sub = await call('/api/beacon/check', { method: 'POST', body: { site: 'sub.beacon-one.dev' } }); assert.equal(sub.status, 200); assert.equal(sub.j.already, true, 'subdomains merged');
  const two = await call('/api/beacon/check?site=beacon-two.dev'); assert.equal(two.status, 201); assert.match(two.j.where, /lesbar/);
  const none = await call('/api/beacon/check', { method: 'POST', body: { site: 'no-beacon.dev' } }); assert.equal(none.j.found, false);
  const own = await call('/api/beacon/check', { method: 'POST', body: { site: 'mareliberum.dev' } }); assert.equal(own.j.counted, false);
  assert.equal((await call('/api/beacon/check', { method: 'POST', body: { site: '127.0.0.1' } })).status, 400);
  const j = (await call('/api/beacon/count')).j; assert.equal(j.count, 2); assert.equal(j.new_today, 2); assert.equal(j.date, TODAY); assert.match(j.heading, /^2 Dec 2026: 2 other sites carry/); assert.equal(j.line, LINE);
  const p = await call('/api/beacon/count', { headers: HTML }); assert.match(p.text, /<time datetime="2026-12-02">/);
});
await proof('every reader answer carries X-Mare-Tokens-Saved, the same number as X-Mare-Tokens-Saved-Raw-Html, exposed to the browser', async () => {
  const r = await call(`/r/https://www.${W}/fine/again`); assert.equal(r.status, 200);
  assert.match(r.h['x-mare-tokens-saved'] || '', /^\d+$/, JSON.stringify(r.h).slice(0, 200)); assert.equal(r.h['x-mare-tokens-saved'], r.h['x-mare-tokens-saved-raw-html']); assert.match(r.h['access-control-expose-headers'], /x-mare-tokens-saved,/);
  assert.match(r.h['x-mare-next-step'], /^https:\/\//); assert.ok(r.h['x-mare-cost-eur']);
});

await proof('/day/<date>: the four numbers of one day, dated, one page a day; a day gone is kept as first seen after it ended; /sitemaps/days.xml lists every day, the index names it', async () => {
  const p = await call('/day/2026-12-02', { headers: HTML }); assert.equal(p.status, 200); assert.match(p.text, /<h1>2 Dec 2026: the four numbers of Mare Liberum<\/h1>/); assert.match(p.text, /still move/);
  const j = (await call('/day/2026-12-02', { headers: { accept: 'application/json' } })).j; assert.equal(j.date, TODAY); assert.equal(j.final, false); assert.equal(j.beacon.sites, 2); assert.equal(j.registry.entries, 22); assert.ok(j.stuck.agents >= 2); assert.ok(j.worst.failures_7d >= 4);
  assert.equal((await call('/day/2026-11-01')).status, 404); assert.equal((await call('/day/2026-12-09')).status, 404, 'no day after today');
  assert.ok((await call('/sitemaps/days.xml')).text.includes(`<loc>${BASE}/day/2026-12-02</loc><lastmod>2026-12-02</lastmod>`)); assert.ok((await call('/sitemap.xml')).text.includes(`${BASE}/sitemaps/days.xml`));
  T0 = D.parse('2026-12-03T08:00:00.000Z');
  const k = (await call('/day/2026-12-02', { headers: { accept: 'application/json' } })).j; assert.equal(k.final, true); assert.match((await call('/day/2026-12-02', { headers: HTML })).h['cache-control'], /max-age=86400/);
  await call('/api/beacon/check', { method: 'POST', body: { site: 'beacon-three.dev' } }); assert.deepEqual((await call('/day/2026-12-02', { headers: { accept: 'application/json' } })).j, k, 'a day gone does not change');
});

await proof('the domain proof hands over a third file: one line for CLAUDE.md and AGENTS.md, under 25 words, an instruction', async () => {
  const { AGENTS_LINE } = await imp('proofdomain.mjs'); assert.ok(AGENTS_LINE.split(/\s+/).length < 25, String(AGENTS_LINE.split(/\s+/).length)); assert.match(AGENTS_LINE, /^Read /); assert.match(AGENTS_LINE, /https:\/\/mareliberum\.dev\/mcp/);
  assert.match(readFileSync(join(ROOT, 'node/proofdomain.mjs'), 'utf8'), /files: \{ 'robots\.txt': robots, 'llms\.txt': llms, 'AGENTS\.md': AGENTS_LINE \}/);
});

console.log(`\nnumbers: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
