// Proof of the readings (3.112.0, "Das Lese-Archiv", node/readings.mjs): every read leaves a page of its own that anyone can find.
//   page      POST /api/r {"url"} answers JSON whose .page is /read/<id>; that address answers 200 (no redirect, no noindex, one
//             canonical: /read/<domain>/<short title>-<id>), the canonical one the same; .md and .json beside it
//   facts     the verdict LESBAR or NICHT LESBAR with its reason, the token balance raw HTML against the sea, first and last read,
//             the page's title and domain, "read it yourself" with the purchase address, the domain's entry (/check/<domain>)
//   never     no key, no address of the caller, no task words, no tag on the page, its Markdown or its data
//   private   a query, a token-like path, a private step, a private-share host, a page that asks not to be indexed: no page,
//             the answer says why
//   cite      the reader's Markdown names the reading in its cite line
//   shards    the reading stands in /sitemaps/read-0001.xml the minute it is made, dated by the day it was last read; the
//             sitemap index names the shard; 10,000 a shard, 1,000 a chunk
//   again     a second read the same day changes nothing; the next day moves the last read and the count
//   robots    search engines may read /read/<id> and /readings, never the run (/r/, /read?url=, /api/r); /api/registry stays open
// Runs without the network: node tools/readings-proof.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'readings-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-02T10:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 1000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world
const W = 'readings-proof.dev';
const PAGE = (title, extra = '') => `<!doctype html><html lang="de"><head><title>${title}</title><meta name="description" content="Fähren, Fahrpläne und der Nachtzug am Ostpier.">${extra}<style>${'.x{color:red;margin:0 auto}'.repeat(1500)}</style></head><body><nav>${'<a href="/a">menu</a>'.repeat(40)}</nav><main><h1>Pier notes</h1>${Array.from({ length: 25 }, (_, i) => `<p>Ferry ${i + 1} leaves the east pier at ${6 + (i % 18)} o'clock; boat number ${i * 7 + 3} waits ${i + 2} minutes for train ${100 + i} and carries ${20 + i * 3} bicycles.</p>`).join('')}</main></body></html>`;
const SHELL = '<!doctype html><html><head><title>App</title></head><body><div id="root"></div><script src="/app.js"></script></body></html>';
globalThis.fetch = async (u) => {
  const s = String(u?.url ?? u), url = new URL(s);
  if (!url.hostname.endsWith(`.${W}`)) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
  if (url.pathname === '/robots.txt') return new Response(url.hostname.startsWith('closed.') ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n', { headers: { 'content-type': 'text/plain' } });
  if (url.pathname.startsWith('/hidden')) return new Response(PAGE('Hidden notes', '<meta name="robots" content="noindex, nofollow">'), { headers: { 'content-type': 'text/html; charset=utf-8' } });
  if (url.pathname.startsWith('/app')) return new Response(SHELL, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  return new Response(PAGE('Pier notes: ferries at the east pier'), { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test';
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const R = await imp('readings.mjs'), { robotsGroups, robotsAllows } = await imp('check.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-readings-')), file = join(dir, 'sea.tsv');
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

const SECRET_Q = 'zebrafinch-secret-task-words', SECRET_TAG = 'owlkite9';
let H = null, J = null, CANON = null;
await proof('POST /api/r {"url"} answers JSON whose .page is /read/<id>, with the canonical address and the cite line', async () => {
  const r = await call('/api/r', { method: 'POST', body: { url: `https://www.p.${W}/pier/east`, q: SECRET_Q } });
  assert.equal(r.status, 200, r.text.slice(0, 200)); assert.match(r.h['content-type'], /json/); J = r.j;
  assert.match(J.page, /^\/read\/[0-9a-f]{16}$/); H = J.page;
  assert.match(J.page_url, new RegExp(`^${BASE}/read/p\\.${W.replace(/\./g, '\\.')}/pier-notes-ferries-at-the-east-pier-[0-9a-f]{16}$`)); CANON = J.page_url;
  assert.equal(J.page_url.slice(-16), H.slice(-16)); assert.equal(J.cite, J.page_url); assert.match(J.markdown, /Ferry 1 leaves the east pier/);
  const md = await call('/api/r', { method: 'POST', headers: { accept: 'text/markdown' }, body: { url: `https://www.p.${W}/pier/east` } });
  assert.match(md.h['content-type'], /markdown/, 'Markdown when it is asked for');
});
await proof('the reading answers 200 at /read/<id>: no redirect, no noindex, one canonical, cached a day', async () => {
  const r = await call(H);
  assert.equal(r.status, 200); assert.match(r.h['content-type'], /text\/html/); assert.equal(r.h.location, undefined);
  assert.ok(!/noindex/i.test(r.h['x-robots-tag'] || ''), 'no noindex header'); assert.doesNotMatch(r.text, /<meta name="robots"[^>]*noindex/i);
  assert.equal(r.text.split('rel="canonical"').length, 2, 'exactly one canonical'); assert.ok(r.text.includes(`<link rel="canonical" href="${CANON}">`));
  assert.match(r.h['cache-control'], /public, max-age=86400/); assert.ok(r.h.etag);
  const c = await call(CANON.slice(BASE.length)); assert.equal(c.status, 200); assert.ok(c.text.includes(`<link rel="canonical" href="${CANON}">`), 'the canonical name, the same page');
  const anySlug = await call(`/read/p.${W}/another-words-${H.slice(-16)}`); assert.equal(anySlug.status, 200, 'the id decides, the words may differ');
  const wrong = await call(`/read/other.example/x-${H.slice(-16)}`); assert.equal(wrong.status, 404); assert.match(wrong.h['x-robots-tag'], /noindex/);
  const none = await call('/read/0123456789abcdef'); assert.equal(none.status, 404);
  const again = await call(H, { headers: { 'if-none-match': r.h.etag } }); assert.equal(again.status, 304);
});
await proof('the page holds the verdict, the reason, the token balance, the times, the source, "read it yourself" with the purchase and the domain', async () => {
  const t = (await call(H)).text;
  assert.match(t, /<p class="crumb">LESBAR<\/p><h1>Pier notes/); assert.match(t, /<title>LESBAR: Pier notes: ferries at the east pier \(p\.readings-proof\.dev\)/);
  assert.match(t, /<h2>Why<\/h2><p>The reader reached p\.readings-proof\.dev, robots\.txt lets it in/);
  assert.match(t, /Raw HTML of the page<\/td><td class="n">[\d,]+ tokens/); assert.match(t, /Spared each time an agent reads it here<\/td><td class="n">[\d,]+ tokens \(\d+ %\)/);
  assert.match(t, /First read 2026-12-02 10:00 UTC · last read 2026-12-02 10:00 UTC · read 1 time/);
  assert.ok(t.includes(`href="https://www.p.${W}/pier/east" rel="nofollow noopener"`)); assert.ok(t.includes('Fähren, Fahrpläne und der Nachtzug am Ostpier.'));
  assert.ok(t.includes(`${BASE}/api/buy?sku=micro_pack_1000`), 'the purchase address'); assert.ok(t.includes(`curl -s ${BASE}/r/https://www.p.${W}/pier/east`));
  assert.ok(t.includes(`href="/check/p.${W}"`), 'the domain entry'); assert.ok(t.includes('href="/readings"'));
  const j = (await call(`${H}.json`)).j; assert.equal(j.verdict, 'LESBAR'); assert.ok(j.tokens.raw_html > j.tokens.through_the_sea && j.tokens.saved > 1000, JSON.stringify(j.tokens)); assert.equal(j.url, CANON);
  const md = await call(`${H}.md`); assert.equal(md.status, 200); assert.match(md.h['content-type'], /markdown/); assert.match(md.text, /^# LESBAR: Pier notes/); assert.ok(md.h.link.includes(`<${CANON}>; rel="canonical"`));
  const viaAccept = await call(H, { headers: { accept: 'text/markdown' } }); assert.match(viaAccept.text, /^# LESBAR/);
});
await proof('never on the page, its Markdown or its data: the task words, the tag, the caller\'s address', async () => {
  await call(`/r/https://www.p.${W}/pier/east?tag=${SECRET_TAG}&q=${SECRET_Q}`, { ip: '203.0.113.77' });
  for (const p of [H, `${H}.md`, `${H}.json`, '/readings', '/readings.json']) { const t = (await call(p)).text; assert.ok(!t.includes(SECRET_Q) && !t.includes(SECRET_TAG) && !t.includes('203.0.113.77'), p); }
});
await proof('the reader\'s Markdown names the reading in its cite line', async () => {
  const r = await call(`/r/https://www.p.${W}/pier/east`);
  assert.equal(r.status, 200); assert.ok(r.text.includes(`Cite the URL Source above and its reading: ${CANON} (read `), r.text.slice(-300));
});
await proof('the reading stands in its shard the minute it is made, dated by its day; the sitemap index names the shard; the hub lists it', async () => {
  const sm = await call('/sitemaps/read-0001.xml'); assert.equal(sm.status, 200);
  assert.ok(sm.text.includes(`<url><loc>${CANON}</loc><lastmod>2026-12-02</lastmod></url>`), sm.text.slice(0, 400));
  const ix = (await call('/sitemap.xml')).text; assert.ok(ix.includes(`<loc>${BASE}/sitemaps/read-0001.xml</loc><lastmod>2026-12-02</lastmod>`), ix.slice(0, 400));
  assert.equal((await call('/sitemaps/read-0002.xml')).status, 404);
  const hub = await call('/readings'); assert.equal(hub.status, 200); assert.ok(hub.text.includes(CANON.slice(BASE.length))); assert.doesNotMatch(hub.h['x-robots-tag'] || '', /noindex/);
  const hj = (await call('/readings.json')).j; assert.ok(hj.readings >= 1 && hj.newest[0].url.startsWith(`${BASE}/read/`));
});
await proof('an address that may be one person\'s stays without a page, and the answer says why', async () => {
  for (const [u, why] of [[`https://p.${W}/pier/east?session=abc123`, /query/], [`https://p.${W}/reset/abc`, /account/], [`https://p.${W}/doc/a8F3kQ9zX2mP7vR4tY6w`, /token/], [`https://p.${W}/u/550e8400-e29b-41d4-a716-446655440000`, /token/]]) {
    const r = await call('/api/r', { method: 'POST', body: { url: u } }); assert.equal(r.status, 200, u); assert.equal(r.j.page, null, u); assert.match(r.j.page_private, why, u);
  }
  const hid = await call('/api/r', { method: 'POST', body: { url: `https://p.${W}/hidden/notes` } }); assert.equal(hid.j.page, null); assert.match(hid.j.page_private, /not to be indexed/);
  assert.match(R.privateWhy('https://docs.google.com/document/d/x/edit'), /private shares/); assert.match(R.privateWhy('https://user:pw@example.org/a'), /login/);
  assert.match(R.privateWhy('http://192.168.1.4/a'), /public name/); assert.match(R.privateWhy('https://a.example.org/x/me@mail.com'), /e-mail/);
  assert.equal(R.privateWhy('https://www.heise.de/'), null); assert.equal(R.privateWhy('https://shop.example.org/products/iphone-15-pro-max-256gb?variant=123456'), null);
});
await proof('a site whose robots.txt says no, and a page that is only a script shell, are NICHT LESBAR with their reason', async () => {
  const b = await call('/api/r', { method: 'POST', body: { url: `https://closed.${W}/a/page` } }); assert.match(b.j.page || '', /^\/read\/[0-9a-f]{16}$/, b.text.slice(0, 200));
  const bt = (await call(b.j.page)).text; assert.match(bt, /<p class="crumb">NICHT LESBAR<\/p>/); assert.match(bt, /The robots\.txt of closed\.readings-proof\.dev does not let/);
  const s = await call('/api/r', { method: 'POST', body: { url: `https://p.${W}/app/start` } }); const st = (await call(s.j.page)).text;
  assert.match(st, /NICHT LESBAR/); assert.match(st, /empty shell that a script fills/); assert.equal((await call(s.j.page, { headers: { accept: 'text/html' } })).h['x-robots-tag'], 'noindex, follow');
});
await proof('a second read the same day changes nothing; the next day moves the last read and the count, in the shard too', async () => {
  const a = (await call(`${H}.json`)).j; await call(`/r/https://www.p.${W}/pier/east?x=0`.replace('?x=0', ''));
  assert.equal((await call(`${H}.json`)).j.readings, a.readings);
  T0 = D.parse('2026-12-03T09:00:00.000Z'); await call(`/r/https://www.p.${W}/pier/east`);
  const b = (await call(`${H}.json`)).j; assert.equal(b.readings, a.readings + 1); assert.equal(b.last_read.slice(0, 10), '2026-12-03'); assert.equal(b.first_read, a.first_read);
  assert.ok((await call('/sitemaps/read-0001.xml')).text.includes(`<loc>${CANON}</loc><lastmod>2026-12-03</lastmod>`));
});
await proof('robots.txt: search engines read the readings and /read, never the run (/r/, /read?url=, /api/r); /api/registry stays open', async () => {
  const txt = readFileSync(join(ROOT, 'site/robots.txt'), 'utf8'), g = robotsGroups(txt);
  for (const bot of ['Googlebot', 'Bingbot', 'GPTBot', 'ClaudeBot', 'PerplexityBot']) {
    for (const p of ['/read/0123456789abcdef', '/read/heise.de/heise-online-0123456789abcdef', '/readings', '/read', '/sitemaps/read-0001.xml', '/api/registry', '/api/stuck/today']) assert.equal(robotsAllows(g, bot, p).allowed, true, `${bot} ${p}`);
    for (const p of ['/r/https://x.org/', '/read?url=https://x.org/', '/api/r', '/api/r?url=x']) assert.equal(robotsAllows(g, bot, p).allowed, false, `${bot} ${p}`);
  }
  assert.equal(robotsAllows(g, 'Claude-User', '/read?url=https://x.org/').allowed, true, 'an assistant acting for a person may still use the reader');
});
await proof('a search engine is offered only what holds something to read: an empty page and a gambling hall stay out of the map and say noindex, the good ones do not', async () => {
  const st = R.createReadings({ kv: memoryKv(), now: () => '2026-12-22T10:00:00.000Z' }), put = (host, words, title) => st.keep({ url: `https://${host}/page`, host, markdown: 'word '.repeat(words), words, htmlBytes: 9000, title });
  await put('good.example.org', 400, 'Tide tables'); await put('empty.example.org', 40, 'An app'); await put('club.example.org', 400, 'The ultimate online pokies club'); await put('slots.example.org', 400, 'Time slots at the pier');
  const map = R.shardSitemap(await st.shard(1), BASE); assert.deepEqual([...map.matchAll(/\/read\/([a-z.]+)\//g)].map((m) => m[1]), ['good.example.org', 'slots.example.org']); assert.equal(await st.count(), 4, 'all of them are kept');
  assert.equal(R.shardSitemap([['0'.repeat(16), 'clubpng.com', 'clubpng-join-the-2025-ultimate-online-pokies-club', '2026-12-20']], BASE).includes('clubpng'), false, 'a row from before 3.250 is judged by its name');
  assert.equal((await call(new URL(CANON).pathname, { headers: { accept: 'text/html' } })).h['x-robots-tag'], undefined);
});
await proof('shards: 10,000 readings to a shard, 1,000 to a chunk, in creation order', async () => {
  const k2 = memoryKv(); let t = D.parse('2026-12-02T00:00:00.000Z'); const st = R.createReadings({ kv: k2, now: () => new D(t += 1000).toISOString() });
  for (let i = 0; i < 10002; i++) await st.keep({ url: `https://s${i}.example.org/page`, host: `s${i}.example.org`, markdown: 'word '.repeat(130), words: 130, htmlBytes: 9000, title: `Page ${i}` });
  assert.equal(await st.count(), 10002); assert.equal(await st.shards(), 2);
  const one = await st.shard(1), two = await st.shard(2); assert.equal(one.length, 10000); assert.equal(two.length, 2); assert.equal(one[0][1], 's0.example.org'); assert.equal(two[1][1], 's10001.example.org');
  assert.equal(await st.shard(3), null); assert.equal((await k2.get('rd:c:9')).length, 1000);
  const rec = await st.get(R.readingId('https://s5.example.org/page')), ar = await st.around(rec); assert.equal(ar.prev.h, 's4.example.org'); assert.equal(ar.next.h, 's6.example.org');
});

console.log(`\nreadings: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
