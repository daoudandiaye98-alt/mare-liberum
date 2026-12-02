// Proof of the numbers with a date (3.114.0, traffic order B3/B5, node/numbers.mjs) on top of 3.113.0's counters (node/orderh.mjs):
//   worst     /api/worst/readability: the failed reads of 7 days per registrable domain, the industry only from the name; dated
//   pages     /api/stuck/today, /api/registry, /api/beacon/count as a page (Accept: text/html, .html) with the date in the heading;
//             their JSON stays 3.113.0's
//   beacon    POST /api/beacon/check {"site"}: the sea reads robots.txt and llms.txt; with the line there the site counts (once);
//             mareliberum.dev never
//   day       /day/<date>: the four numbers of one day, kept once the day is over; /sitemaps/days.xml in the index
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


await proof('/api/worst/readability: the failed reads of 7 days per registrable domain, the industry only from the name; the date in field and heading; a page', async () => {
  for (let i = 0; i < 3; i++) await call(`/r/https://closed.${W}/a${i}`);
  await call(`/r/https://www.${W}/broken/x`); await call(`/r/https://www.${W}/fine`);
  const j = (await call('/api/worst/readability')).j; assert.equal(j.date, TODAY); assert.match(j.heading, /^2 Dec 2026: the \d+ domains?/);
  const d = j.domains.find((x) => x.domain === W); assert.ok(d, JSON.stringify(j).slice(0, 400)); assert.equal(d.failed_reads, 4, 'subdomains merged'); assert.equal(d.industry, null); assert.ok(j.by_reason.length >= 1);
  assert.equal(N.industryOf('news.example.org'), 'news and media'); assert.equal(N.industryOf('www.bundesregierung.bund.de'), 'government'); assert.equal(N.industryOf('quietharbour.dev'), null);
  assert.equal(N.registrable('a.b.example.co.uk'), 'example.co.uk'); assert.equal(N.registrable('www.heise.de'), 'heise.de'); assert.equal(N.registrable('x.y.z.example.com'), 'example.com');
  const p = await call('/api/worst/readability', { headers: HTML }); assert.match(p.text, /<h1>2 Dec 2026: the \d+ domains? AI agents could read least often<\/h1>/);
  assert.equal((await call('/api/worst/readability.json', { headers: HTML })).j.date, TODAY);
});
await proof('the numbers of 3.113.0 as pages with the date in the heading; their JSON stays as it was', async () => {
  const sj = (await call('/api/stuck/today')).j; assert.equal(sj.day, TODAY); assert.ok('agents_stuck' in sj, 'the JSON of 3.113.0');
  const sp = await call('/api/stuck/today', { headers: HTML }); assert.match(sp.h['content-type'], /html/); assert.match(sp.text, new RegExp(`<h1>2 Dec 2026: ${sj.agents_stuck} agents stuck at a free limit</h1>`)); assert.match(sp.text, /<time datetime="2026-12-02">/);
  assert.match((await call('/api/stuck/today.html')).text, /<h1>2 Dec 2026:/);
  const rj = (await call('/api/registry')).j; assert.ok(Array.isArray(rj.entries)); const rp = await call('/api/registry', { headers: HTML }); assert.match(rp.text, new RegExp(`<h1>2 Dec 2026: ${rj.entries.length} tools agents use, ranked by calls</h1>`));
  const bp = await call('/api/beacon/count', { headers: HTML }); assert.match(bp.text, /<h1>2 Dec 2026: \d+ other sites carry the Mare Liberum beacon<\/h1>/);
});
await proof('POST /api/beacon/check: the sea reads robots.txt and llms.txt; a site with the line counts once; mareliberum.dev never; nonsense is refused', async () => {
  const c0 = (await call('/api/beacon/count')).j.count;
  const one = await call('/api/beacon/check', { method: 'POST', body: { site: 'beacon-one.dev' } }); assert.equal(one.status, 200, one.text); assert.equal(one.j.counted, true); assert.equal(one.j.count_now, c0 + 1); assert.equal(one.j.where, 'llms.txt');
  const again = await call('/api/beacon/check?site=beacon-one.dev'); assert.equal(again.j.count_now, c0 + 1, 'once');
  const sub = await call('/api/beacon/check', { method: 'POST', body: { site: 'sub.beacon-one.dev' } }); assert.equal(sub.j.where, 'robots.txt');
  const none = await call('/api/beacon/check', { method: 'POST', body: { site: 'no-beacon.dev' } }); assert.equal(none.j.found, false);
  const own = await call('/api/beacon/check', { method: 'POST', body: { site: 'mareliberum.dev' } }); assert.equal(own.j.counted, false);
  assert.equal((await call('/api/beacon/check', { method: 'POST', body: { site: '127.0.0.1' } })).status, 400);
  const j = (await call('/api/beacon/count')).j; assert.ok(j.sites.some((s) => s.host === 'beacon-one.dev')); assert.ok(!j.sites.some((s) => /mareliberum/.test(s.host)));
});
await proof('every reader answer carries X-Mare-Tokens-Saved, the same number as X-Mare-Tokens-Saved-Raw-Html, exposed to the browser', async () => {
  const r = await call(`/r/https://www.${W}/fine/again`); assert.equal(r.status, 200);
  assert.match(r.h['x-mare-tokens-saved'] || '', /^\d+$/, JSON.stringify(r.h).slice(0, 200)); assert.equal(r.h['x-mare-tokens-saved'], r.h['x-mare-tokens-saved-raw-html']); assert.match(r.h['access-control-expose-headers'], /x-mare-tokens-saved,/);
  assert.match(r.h['x-mare-next-step'], /^https:\/\//); assert.ok(r.h['x-mare-cost-eur']);
});
await proof('/day/<date>: the four numbers of one day, dated, one page a day; a day gone is kept as first seen after it ended; /sitemaps/days.xml lists every day, the index names it', async () => {
  const p = await call('/day/2026-12-02', { headers: HTML }); assert.equal(p.status, 200); assert.match(p.text, /<h1>2 Dec 2026: the four numbers of Mare Liberum<\/h1>/); assert.match(p.text, /still move/);
  const j = (await call('/day/2026-12-02.json')).j; assert.equal(j.date, TODAY); assert.equal(j.final, false); assert.ok(j.failed_reads.day >= 4); assert.ok(j.beacon.sites >= 1); assert.equal(j.failed_reads.least_readable_7d[0].domain, W);
  assert.equal((await call('/day/2026-11-01')).status, 404); assert.equal((await call('/day/2026-12-09')).status, 404, 'no day after today');
  assert.ok((await call('/sitemaps/days.xml')).text.includes(`<loc>${BASE}/day/2026-12-02</loc><lastmod>2026-12-02</lastmod>`)); assert.ok((await call('/sitemap.xml')).text.includes(`${BASE}/sitemaps/days.xml`));
  T0 = D.parse('2026-12-03T08:00:00.000Z');
  const k = (await call('/day/2026-12-02.json')).j; assert.equal(k.final, true); assert.match((await call('/day/2026-12-02', { headers: HTML })).h['cache-control'], /max-age=86400/);
  await call('/api/beacon/check', { method: 'POST', body: { site: 'beacon-two.dev' } }); await call(`/r/https://closed.${W}/later`);
  assert.deepEqual((await call('/day/2026-12-02.json')).j, k, 'a day gone does not change');
});

console.log(`\nnumbers: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
