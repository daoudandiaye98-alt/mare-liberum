// Mare Liberum · proof of the gift shelf with a price record (3.115, "Das Geschenk-Regal mit Preisbeleg"): gift ideas under a
// budget at /seen/gifts-2026/under-<limit>-<currency>, each a product page the sea measured on the store's own page in the last
// 72 hours and found in stock (node/gifts.mjs, node/giftscall.mjs). It proves, with a node in memory and records written as the
// deal check keeps them (the line of /seen and the record itself):
//   shelf    only pages measured at most 72 hours ago, in stock, in the shelf's currency, at or under the limit, never an Amazon
//            page; one line per page (the newest measurement), the cheapest first; each line names when it was measured, its
//            record and its free check
//   verdict  the first sentence counts the items and stores, names the newest check with its year and hour and says the order is
//            by price and nobody paid for a place; the next says it proves prices, not taste; below 10 lines it says so and noindex
//   asked    ?under=&currency= (or &country=) answers 302 to one of the nine shelves; any other limit is a list of its own that
//            says noindex; a limit or currency the shelves cannot hold is a 400; /seen/gifts answers 301, the query kept
//   found    a shelf stands in the IndexNow lists and in /sitemaps/seen.xml only from 10 lines, with the overview of the year
//   reads    a read is counted per UTC day by the name the caller gives itself, in /seen.json gifts.reads; the sea's own calls and a
//            HEAD are not counted, and the limit or currency asked for is never kept
//   told     until Christmas Eve /for/bots, llms.txt and both copies of the deal-check skill name the shelves; after it the
//            shelves say they are final and noindex, and /for/bots no longer names them
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/gifts-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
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
process.env.MARE_VIA_SECRET = 'gifts-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-02T09:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 1_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const { giftsAskedSentence, GIFTS_FIXED } = await imp('giftscall.mjs');

// ------------------------------------------------------------------ the world: no network but the IndexNow post, which is kept
const posts = [];
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s === 'https://api.indexnow.org/indexnow') { posts.push(JSON.parse(o.body)); return new Response('', { status: 202 }); }
  throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
};
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
{ const say = console.log; console.log = (...a) => { if (!/^mare_/.test(String(a[0] ?? ''))) say(...a); }; }

// ------------------------------------------------------------------ the node: the records in memory
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' }, '/deal-check.md': { body: readFileSync(join(ROOT, 'site/deal-check.md'), 'utf8'), type: 'text/markdown; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-gifts-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: { ...payConfig({}) }, site: SITE, waitUntil: () => {}, creditSweepMs: 0, watchSeed: [], indexnowKey: 'giftsproofkey0123456789ab' };
const AGENT = 'gifts-proof-agent/1.0', CHATGPT = 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot';
const call = async (path, { accept = 'application/json', ip = '198.51.100.7', ua = AGENT, method = 'GET' } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { accept, 'user-agent': ua, 'x-forwarded-for': ip } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const sea = core.seaOf(db, cfg, BASE);

// one record as the deal check keeps it: its line in seen:recent (newest first) and the record itself under seen:rec:<id>
let n = 0;
const put = async ({ store, slug, price, currency, at, in_stock = true }) => {
  const id = (++n).toString(16).padStart(16, 'a'), url = `https://${store}/products/${slug}`;
  await kv.set(`seen:rec:${id}`, { id, seen_at: at, store, product: { name: `Thing ${slug}`, price, currency, in_stock, url } }, 90 * 86400);
  const recent = (await kv.get('seen:recent')) || [];
  const line = { id, at, name: `Thing ${slug}`, store, price, currency, word: 'no-comparison', n: 0, ix: false, save: null, lp: false, fs: null };
  await kv.set('seen:recent', [line, ...recent].sort((a, b) => (a.at < b.at ? 1 : -1)), 90 * 86400);
  return { id, url };
};
const H = (h) => `2026-12-02T${String(h).padStart(2, '0')}:00:00.000Z`;
// eight pages in EUR at or under 50 (one 80 hours old, one out of stock, one Amazon page, one measured twice), one above 50,
// four in USD and two in GBP
const E = {};
E.a0 = await put({ store: 'a.shop.test', slug: 'mug', price: 14, currency: 'EUR', at: H(5) });
E.a = await put({ store: 'a.shop.test', slug: 'mug', price: 12, currency: 'EUR', at: H(8) });
E.b = await put({ store: 'b.shop.test', slug: 'scarf', price: 30, currency: 'EUR', at: H(7) });
E.c = await put({ store: 'c.shop.test', slug: 'lamp', price: 45, currency: 'EUR', at: '2026-12-01T10:00:00.000Z' });
E.d = await put({ store: 'd.shop.test', slug: 'socks', price: 20, currency: 'EUR', at: '2026-11-30T12:00:00.000Z' });
E.e = await put({ store: 'e.shop.test', slug: 'candle', price: 25, currency: 'EUR', at: H(6) });
E.old = await put({ store: 'f.shop.test', slug: 'old-book', price: 9, currency: 'EUR', at: '2026-11-29T05:00:00.000Z' });
E.out = await put({ store: 'g.shop.test', slug: 'sold-out', price: 11, currency: 'EUR', at: H(7), in_stock: false });
E.amz = await put({ store: 'www.amazon.de', slug: 'b0-thing', price: 8, currency: 'EUR', at: H(7) });
E.big = await put({ store: 'h.shop.test', slug: 'coat', price: 70, currency: 'EUR', at: H(7) });
for (const [i, p] of [[1, 10], [2, 22], [3, 49], [4, 15]]) await put({ store: `u${i}.shop.test`, slug: `usd-${i}`, price: p, currency: 'USD', at: H(7) });
for (const [i, p] of [[1, 18], [2, 40]]) await put({ store: `g${i}.shop.test`, slug: `gbp-${i}`, price: p, currency: 'GBP', at: H(7) });

const S = '/seen/gifts-2026';
const sitemapLocs = async () => [...(await call('/sitemaps/seen.xml', { accept: 'application/xml' })).text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const LEAD5 = 'Gifts under 50 EUR with a price measured on the store\'s own product page in the last 72 hours: 5 items from 5 stores, newest check 2 Dec 2026, 08:00 UTC; ordered by price, nobody paid for a place. This page proves prices, not taste: it does not say what makes a good gift. Fewer than 10 measured items under this limit right now.';

console.log('the gift shelf');
await proof('shelf: under 50 EUR holds exactly the five pages measured in the last 72 hours, in stock, in EUR and no Amazon page, the cheapest first, one line per page', async () => {
  const r = await call(`${S}/under-50-eur.json`), j = r.j; assert.equal(r.status, 200);
  assert.deepEqual(j.lines.map((x) => x.price), [12, 20, 25, 30, 45]);
  assert.deepEqual(j.lines.map((x) => x.id), [E.a.id, E.d.id, E.e.id, E.b.id, E.c.id], 'the newest measurement of a page, never the older one');
  for (const x of j.lines) { assert.equal(x.currency, 'EUR'); assert.ok(/^2026-1[12]-\d{2}T/.test(x.measured_at), 'each line says when it was measured'); assert.equal(x.record, `${BASE}/seen/${x.id}`); assert.equal(x.check_price, `${BASE}/deal?url=${encodeURIComponent(x.url)}`); }
  assert.ok(!JSON.stringify(j).includes('amazon'), 'never an Amazon page'); assert.ok(!JSON.stringify(j).includes('sold-out'), 'never a page out of stock'); assert.ok(!JSON.stringify(j).includes('old-book'), 'never older than 72 hours');
  assert.equal(j.items, 5); assert.equal(j.stores, 5); assert.equal(j.newest_check, H(8));
});
await proof('shelf: the page module itself leaves out a row older than 72 hours, even one the gatherer let through', async () => {
  const { giftsShelf } = await imp('gifts.mjs'), row = (id, at) => ({ id, at, name: 'x', store: 's.test', url: `https://s.test/products/${id}`, price: 10, currency: 'EUR', in_stock: true });
  const out = giftsShelf([row('aaaaaaaaaaaaaaa1', '2026-11-29T08:00:00.000Z'), row('aaaaaaaaaaaaaaa2', '2026-11-29T10:00:00.000Z')], { under: 50, currency: 'EUR' }, '2026-12-02T09:00:00.000Z');
  assert.deepEqual(out.map((x) => x.id), ['aaaaaaaaaaaaaaa2']);
});
await proof('verdict: the first sentence counts items and stores with the newest check and its year, by price and nobody paid; then prices, not taste; below 10 lines noindex', async () => {
  const r = await call(`${S}/under-50-eur.json`), j = r.j;
  assert.equal(j.headline, 'Gifts under 50 EUR, measured: 5 items from 5 stores');
  assert.equal(j.lead, LEAD5);
  assert.equal(j.indexable, false); assert.equal(r.h['x-robots-tag'], 'noindex');
  assert.ok(!/\bbest\b/i.test(JSON.stringify(j)), 'never "best"');
  const h = (await call(`${S}/under-50-eur`, { accept: 'text/html' })).text;
  assert.ok(h.includes(`<h1>${j.headline}</h1>\n<p class="lead">${LEAD5.replace(/'/g, '&#39;')}</p>`), 'the page says it first');
  assert.ok(h.includes('<meta name="robots" content="noindex,follow">'));
  assert.ok(h.includes('"><small>2 Dec 2026, 08:00 UTC</small></td></tr>'), 'the time of each measurement, with its year');
  for (const x of j.lines) assert.ok(h.includes(`<a href="${BASE}/deal?url=${encodeURIComponent(x.url)}" rel="nofollow">check it now</a>`), x.url);
});
await proof('shelf: under 50 USD holds only USD, under 25 GBP only GBP, under 100 EUR the coat as well', async () => {
  assert.deepEqual((await call(`${S}/under-50-usd.json`)).j.lines.map((x) => [x.price, x.currency]), [[10, 'USD'], [15, 'USD'], [22, 'USD'], [49, 'USD']]);
  assert.deepEqual((await call(`${S}/under-25-gbp.json`)).j.lines.map((x) => x.price), [18]);
  assert.deepEqual((await call(`${S}/under-100-eur.json`)).j.lines.map((x) => x.price), [12, 20, 25, 30, 45, 70]);
});
await proof('asked: ?under=50&currency=EUR and ?under=50&country=DE answer 302 to the shelf; another limit is a list of its own with noindex; nonsense is a 400', async () => {
  const a = await call(`${S}?under=50&currency=EUR`, { accept: 'text/html' }); assert.equal(a.status, 302); assert.equal(a.h.location, `${BASE}${S}/under-50-eur`);
  const b = await call(`${S}.json?under=50&currency=eur`); assert.equal(b.status, 302); assert.equal(b.h.location, `${BASE}${S}/under-50-eur.json`);
  const c = await call(`${S}?under=50&country=DE`, { accept: 'text/html' }); assert.equal(c.status, 302); assert.equal(c.h.location, `${BASE}${S}/under-50-eur`);
  const g = await call(`${S}.json?under=25&country=GB`); assert.equal(g.h.location, `${BASE}${S}/under-25-gbp.json`);
  const d = await call(`${S}.json?under=40&currency=EUR`); assert.equal(d.status, 200); assert.equal(d.h['x-robots-tag'], 'noindex'); assert.equal(d.j.indexable, false);
  assert.deepEqual(d.j.lines.map((x) => x.price), [12, 20, 25, 30]); assert.ok(d.j.lead.startsWith('Gifts under 40 EUR with a price measured'));
  const dh = await call(`${S}?under=40&currency=EUR`, { accept: 'text/html' }); assert.ok(dh.text.includes('<meta name="robots" content="noindex,follow">'));
  for (const q of ['under=0&currency=EUR', 'under=50&currency=JPY', 'under=50&country=JP', 'under=abc&currency=USD', 'under=20000&currency=USD', 'under=50']) assert.equal((await call(`${S}.json?${q}`)).status, 400, q);
});
await proof('fixed: /seen/gifts answers 301 to /seen/gifts-2026, its JSON to the JSON, the query kept', async () => {
  const a = await call('/seen/gifts', { accept: 'text/html' }); assert.equal(a.status, 301); assert.equal(a.h.location, `${BASE}${S}`);
  const b = await call('/seen/gifts.json?under=50&currency=EUR'); assert.equal(b.status, 301); assert.equal(b.h.location, `${BASE}${S}.json?under=50&currency=EUR`);
  assert.equal(GIFTS_FIXED.to, S);
  assert.equal((await call(`${S}/under-60-eur.json`)).status, 404, 'only the nine shelves have an address of their own');
});
await proof('overview: /seen/gifts-2026 lists the nine shelves with their counts and addresses; noindex while no shelf may be indexed', async () => {
  const r = await call(`${S}.json`), j = r.j; assert.equal(r.status, 200); assert.equal(j.shelves.length, 9); assert.equal(j.indexable, false); assert.equal(r.h['x-robots-tag'], 'noindex');
  const e50 = j.shelves.find((s) => s.under === 50 && s.currency === 'EUR'); assert.deepEqual([e50.items, e50.page], [5, `${BASE}${S}/under-50-eur`]);
  assert.ok(j.lead.includes('This page proves prices, not taste'));
  const h = (await call(S, { accept: 'text/html' })).text; assert.ok(h.includes(`<a href="${S}/under-50-eur">under 50 EUR</a>`));
});
await proof('found: below 10 lines no shelf stands in /sitemaps/seen.xml; with 10 USD lines under 50 it does, with the overview, and IndexNow is told', async () => {
  assert.ok(!(await sitemapLocs()).some((x) => x.includes('/seen/gifts')));
  for (let i = 5; i <= 10; i++) await put({ store: `u${i}.shop.test`, slug: `usd-${i}`, price: 20 + i, currency: 'USD', at: H(8) });
  const j = (await call(`${S}/under-50-usd.json`)).j; assert.equal(j.items, 10); assert.equal(j.indexable, true);
  const r = await call(`${S}/under-50-usd`, { accept: 'text/html' }); assert.ok(!r.text.includes('noindex')); assert.equal(r.h['x-robots-tag'], undefined);
  const locs = await sitemapLocs(); assert.ok(locs.includes(`${BASE}${S}/under-50-usd`), 'the shelf in the sitemap'); assert.ok(locs.includes(`${BASE}${S}`), 'the overview with it');
  assert.ok(!locs.includes(`${BASE}${S}/under-50-eur`), 'never a shelf that says noindex');
  const out = await core.indexNowDaily(db, BASE, sea, cfg); assert.equal(out.status, 202);
  const list = posts.at(-1).urlList; assert.ok(list.includes(`${BASE}${S}/under-50-usd`)); assert.ok(!list.includes(`${BASE}${GIFTS_FIXED.path}`), 'the 301 address is never told');
});
await proof('reads: reads of the shelves are counted by name in /seen.json gifts.reads; the sea\'s own calls and a HEAD are not; the limit asked for is never kept', async () => {
  T0 = D.parse('2026-12-03T09:00:00.000Z');
  const s0 = (await call('/seen.json')).j; assert.ok(!s0.gifts, 'no reads yet today');
  await call(`${S}/under-50-usd`, { accept: 'text/html', ua: CHATGPT, ip: '20.0.0.1' });
  await call(`${S}.json?under=40&currency=USD`, { ua: CHATGPT, ip: '20.0.0.1' });
  await call(`${S}.json`, { ip: '198.51.100.9' });
  await call(`${S}.json`, { ua: 'MareLiberum-session/1.0', ip: '127.0.0.1' });
  await call(`${S}/under-50-usd`, { accept: 'text/html', method: 'HEAD', ip: '198.51.100.9' });
  const r = (await call('/seen.json')).j.gifts.reads; assert.equal(r.day, '2026-12-03'); assert.equal(r.reads, 3);
  const chat = Object.entries(r.by).find(([k]) => /ChatGPT/.test(k)); assert.ok(chat, JSON.stringify(r.by)); assert.equal(chat[1], 2);
  assert.ok(!JSON.stringify(r).includes('198.51.100') && !JSON.stringify(r).includes('20.0.0.1'), 'never an address');
  const keys = [...(await kv.keys('gifts')), ...(await kv.keys('gift'))].map(String);
  assert.ok(keys.length >= 1 && keys.every((k) => /^gifts:read:\d{4}-\d{2}-\d{2}$/.test(k)), `only the count of the day is kept: ${keys.join(', ')}`);
});
await proof('told: /for/bots (page and Markdown), llms.txt and the skill (both copies) name the shelves until Christmas Eve', async () => {
  const m = await call('/for/bots.md', { accept: 'text/markdown', ip: '198.51.100.21' }); assert.equal(m.status, 200);
  assert.ok(m.text.includes(`## Gift ideas under a budget?\n\n${giftsAskedSentence(BASE)}\n`)); assert.ok(!m.text.includes('/mcp/app'));
  assert.ok((await call('/for/bots', { accept: 'text/html', ip: '198.51.100.21' })).text.includes('<h2>Gift ideas under a budget?</h2>'));
  assert.ok(SITE['/llms.txt'].body.includes(giftsAskedSentence('https://mareliberum.dev')));
  assert.ok(SITE['/llms.txt'].body.includes('\n\nGift ideas under a budget, measured (since 3.115): '));
  const skill = readFileSync(join(ROOT, 'skills/deal-check/SKILL.md'), 'utf8'); assert.equal(skill, SITE['/deal-check.md'].body);
  assert.ok(skill.includes('`GET https://mareliberum.dev/seen/gifts.json?under=50&currency=EUR`'));
  assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:gifts'], 'node tools/gifts-proof.mjs');
});
await proof('end: after Christmas Eve the shelves say they are final and noindex, stand in no sitemap, and /for/bots no longer names them', async () => {
  T0 = D.parse('2026-12-25T10:00:00.000Z');
  const r = await call(`${S}/under-50-usd.json`, { ip: '198.51.100.31' }), j = r.j;
  assert.equal(j.final, true); assert.equal(j.indexable, false); assert.equal(r.h['x-robots-tag'], 'noindex'); assert.ok(j.lead.endsWith(' Final: measured until 24 Dec 2026.'), j.lead);
  assert.ok(!(await sitemapLocs()).some((x) => x.includes('/seen/gifts')));
  const m = await call('/for/bots.md', { accept: 'text/markdown', ip: '198.51.100.32' }); assert.ok(!m.text.includes('Gift ideas under a budget?'));
});
console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['a page older than 72 hours on the shelf', 'node/gifts.mjs', 'if (at < since || at > ref) continue;', 'if (at > ref) continue;'],
    ['another currency on the shelf', 'node/gifts.mjs', "if (String(x.currency || '').toUpperCase() !== cur) continue;", ''],
    ['an Amazon page on the shelf', 'node/gifts.mjs', 'if (AMAZON.test(host)) continue;', ''],
    ['a page out of stock on the shelf', 'node/gifts.mjs', 'if (x.in_stock !== true) continue;', ''],
    ['the stock of the record not read', 'node/lens.mjs', 'in_stock: rec.product.in_stock ?? null', 'in_stock: true'],
    ['a price above the limit on the shelf', 'node/gifts.mjs', 'x.price > 0 && x.price <= cap', 'x.price > 0'],
    ['not ordered by price', 'node/gifts.mjs', '.sort((a, b) => a.price - b.price || ', '.sort((a, b) => 0 || '],
    ['"best" in the first sentence', 'node/gifts.mjs', '; ordered by price, nobody paid for a place.`', '; the best gifts first, nobody paid for a place.`'],
    ['a line without its time of measurement', 'node/gifts.mjs', ', measured_at: x.at }));', ' }));'],
    ['the sentence on taste left out', 'node/gifts.mjs', 'return `${first} ${GIFTS_TASTE}${few}${end}`;', 'return `${first}${few}${end}`;'],
    ['a shelf indexed below 10 lines', 'node/gifts.mjs', ' && lines.length >= GIFTS.min && ', ' && '],
    ['no 302 to the shelf', 'node/core.mjs', 'if (shelf) return new Response(null, { status: 302', 'if (false) return new Response(null, { status: 302'],
    ['no fixed address', 'node/core.mjs', 'if (path === GIFTS_FIXED.path || path === `${GIFTS_FIXED.path}.json`) return new Response(null, { status: 301', 'if (false) return new Response(null, { status: 301'],
    ['the shelves never told to IndexNow or the sitemap', 'node/core.mjs', '.concat(await giftsIndexedOf(sea))', ''],
    ['a HEAD counted as a read', 'node/core.mjs', "if (req.method === 'GET') await giftsReadCount(", 'await giftsReadCount('],
    ['the limit asked for kept', 'node/core.mjs', 'poppyLabel({ kind: who.kind, name: who.name }), now0.slice(0, 10));', 'poppyLabel({ kind: who.kind, name: who.name }), now0.slice(0, 10)); await cfg.kv.set(`gifts:asked:${url.search}`, 1, 86400);'],
    ['the sea\'s own reads counted', 'node/giftscall.mjs', 'if (!kv || !label || !/', 'if (!kv || !/'],
    ['the shelves named after Christmas Eve', 'node/giftscall.mjs', ' && day <= GIFTS_DAYS.until;', ';'],
    ['the end not said', 'node/gifts.mjs', "const end = s.final ? ` Final: measured until ${LONG(GIFTS.until)}.` : '';", "const end = '';"],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-gifts-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/gifts-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000, env: { ...process.env, NODE_PATH: join(ROOT, 'node_modules') } });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
