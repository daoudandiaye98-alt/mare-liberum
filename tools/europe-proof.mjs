// Mare Liberum · proof of the European shelf (3.138, node/book.mjs EUROPE, node/lens.mjs, Späher-Bauliste 40 "Das europäische
// Regal"): from 3 to 24 Dec 2026 the record book also measures product pages of stores that sell in EUR or GBP, so the gift
// shelves in those currencies have lines.
// It proves, with shops, a catalog and DNS of its own (no network):
//   pages     a candidate is an offer of the catalog in the currency of its country (EUR for Germany, GBP for Britain), in stock,
//             with the store's own product page: never a checkout link, never Amazon, never an offer in another currency, at
//             most 2 pages of a store; the stores with a European address go first
//   catalog   one need of the twelve per step, each once a day, in the catalog of Germany and of Britain; a buy page's catalog of
//             the last 24 hours is used instead of a new request
//   order     a page of the shelf is visited after the pages to measure again and before the start list; once a day, a store at
//             most once an hour; also when the day's 40 visits of the book are made
//   caps      at most 40 visits of the shelf a day, only with more than 800 MB free, only from 3 to 24 Dec 2026
//   counted   a visit of the shelf is none of the book's 40 visits, changes neither the watch nor the dry pages, is no deal check
//             of the day and no opening by a person; its record says by: "sea"
//   currency  the record comes from the visit only: a page whose store then states another currency (a US store the catalog
//             showed in EUR) leaves the list and is counted as a mismatch; the shelf in EUR shows the measured EUR pages only
//   says      /seen.json names book.europe (visits, records, mismatches, pages); llms.txt says it in one sentence
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/europe-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'europe-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-05T09:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 60_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const { BOOK, EUROPE, nextVisit, europeOn, europeOpen, europeSlug, europeNeed, europeOf, europeAfter, europeLeft } = await imp('book.mjs');
const { NEEDS, slugOf } = await imp('needs.mjs');

// ------------------------------------------------------------------ the world: shops, the catalog, DNS
const CATALOG = 'https://catalog.shopify.com/api/ucp/mcp';
const page = ({ name, price, cur, stock = true }) => `<!doctype html><html lang="en"><head><title>${name} · Shop</title><meta name="description" content="${name} by Example">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name, brand: { '@type': 'Brand', name: 'Example' }, offers: { '@type': 'Offer', price, priceCurrency: cur, availability: `https://schema.org/${stock ? 'InStock' : 'OutOfStock'}` } })}</script></head>
<body><main><h1>${name}</h1><p>The ${name} is made by hand in a small workshop, from good materials, and is packed without plastic for the journey.</p><p>Price: ${price} ${cur}</p></main></body></html>`;
const KERZE = 'https://kerze.eu-proof.de/products/beeswax-candle', PILLAR = 'https://kerze.eu-proof.de/products/pillar-candle', TAPER = 'https://kerze.eu-proof.de/products/taper-candle';
const SOY = 'https://us-candles.eu-proof.dev/products/soy-candle', TIN = 'https://wick.eu-proof.uk/products/tin-candle', TEE = 'https://tee.eu-proof.de/products/earl-grey';
const PAGES = {
  [KERZE]: () => page({ name: 'Beeswax Candle', price: '18.90', cur: 'EUR' }),
  [PILLAR]: () => page({ name: 'Pillar Candle', price: '24.90', cur: 'EUR' }),
  [TAPER]: () => page({ name: 'Taper Candle', price: '9.90', cur: 'EUR' }),
  [SOY]: () => page({ name: 'Soy Candle', price: '24.00', cur: 'USD' }),
  [TIN]: () => page({ name: 'Tin Candle', price: '15.00', cur: 'GBP' }),
  [TEE]: () => page({ name: 'Earl Grey', price: '8.50', cur: 'EUR' }),
};
const offer = (title, cents, cur, url, { stock = true, checkout = null } = {}) => { const host = new URL(url || checkout).hostname; return { title, price_range: { min: { amount: cents, currency: cur } }, variants: [{ price: { amount: cents, currency: cur }, availability: { available: stock }, seller: { url: `https://${host}`, name: host }, ...(url ? { url } : {}), checkout_url: checkout || `https://${host}/cart/c/1` }] }; };
// the catalog of Germany for "candle": a US store first (shown in EUR), two pages and a third of one German store, Amazon, a
// checkout link only, an offer in USD and one out of stock; the catalog of Britain: one store in GBP
const CANDLE_DE = [offer('Soy Candle', 2200, 'EUR', SOY), offer('Beeswax Candle', 1890, 'EUR', KERZE), offer('Pillar Candle', 2490, 'EUR', PILLAR), offer('Taper Candle', 990, 'EUR', TAPER),
  offer('Candle', 1500, 'EUR', 'https://www.amazon.de/products/candle'), offer('Gift Candle', 1200, 'EUR', null, { checkout: 'https://gift.eu-proof.de/checkouts/cn/1' }),
  offer('Big Candle', 3000, 'USD', 'https://big.eu-proof.dev/products/big-candle'), offer('Rare Candle', 2000, 'EUR', 'https://rare.eu-proof.de/products/rare-candle', { stock: false })];
const CANDLE_GB = [offer('Tin Candle', 1500, 'GBP', TIN)];
const asked = []; // every catalog request for a need of the shelf: need and country
const read = []; // every page of a shop that was read
const answer = (j) => new Response(JSON.stringify(j), { status: 200, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s === CATALOG) {
    const c = JSON.parse(o.body)?.params?.arguments?.catalog || {}, q = String(c.query || ''), country = c.context?.address_country || null;
    if (EUROPE.needs.includes(q)) asked.push(`${q}:${country}`);
    const products = q === 'candle' && country === 'DE' ? CANDLE_DE : q === 'candle' && country === 'GB' ? CANDLE_GB : [];
    return answer({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products } } });
  }
  const url = new URL(s);
  if (!/\.eu-proof\.(de|uk|dev)$/.test(url.hostname)) { read.push(url.hostname); throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`); }
  if (url.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { status: 200, headers: { 'content-type': 'text/plain' } });
  read.push(`${url.hostname}${url.pathname}`);
  const f = PAGES[`https://${url.hostname}${url.pathname}`];
  if (f) return new Response(f(), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  return new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
{ const say = console.log; console.log = (...a) => { if (!/^mare_/.test(String(a[0] ?? ''))) say(...a); }; }
const pagesRead = (u) => read.filter((x) => `https://${x}` === u).length;

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-europe-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-12-01T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({}), waits = [];
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, waitUntil: (p) => { waits.push(p); }, creditSweepMs: 0 };
const call = async (path, { method = 'GET', accept = 'application/json', ip = '198.51.100.7', ua = 'europe-proof-agent/1.0' } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { accept, 'user-agent': ua, 'x-forwarded-for': ip } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, text, j };
};
const settle = async () => { while (waits.length) await Promise.allSettled(waits.splice(0)); };
await call('/stats', { ip: '127.0.0.1' }); await settle();
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const sea = core.seaOf(db, cfg, BASE);
const day = () => new Date().toISOString().slice(0, 10);
const step = async (freeMB = 2000) => { const r = await sea.bookStep(BASE, [], { freeMB }); await settle(); return r; };

console.log('pages');
await proof('a candidate is an offer in the currency of its country, in stock, with the store\'s own product page: never a checkout, Amazon, another currency, nor a third page of a store; European stores first', async () => {
  // the catalog's offers as node/core.mjs (shopGlobal) reads them: url, currency, inStock
  const flat = (xs) => xs.map((p) => ({ title: p.title, url: p.variants[0].url, checkout: p.variants[0].checkout_url, currency: p.variants[0].price.currency, inStock: p.variants[0].availability.available }));
  assert.deepEqual(europeOf(flat(CANDLE_DE), 'DE'), [{ u: KERZE, cur: 'EUR' }, { u: PILLAR, cur: 'EUR' }, { u: SOY, cur: 'EUR' }], 'the German store first, at most 2 of its pages, then the US store the catalog showed in EUR');
  assert.deepEqual(europeOf(flat(CANDLE_GB), 'GB'), [{ u: TIN, cur: 'GBP' }]);
  assert.deepEqual(europeOf(flat(CANDLE_DE), 'GB'), [], 'EUR offers are no candidates for Britain');
  assert.deepEqual(europeOf(flat(CANDLE_DE), 'US'), [], 'no shelf for another country');
});
await proof('the kept list: each page once, at most 2 of a store, at most 120, old entries leave after 30 days; the pages left are those not visited today', async () => {
  const a = europeAfter([], [{ u: KERZE, cur: 'EUR' }, { u: KERZE, cur: 'EUR' }, { u: PILLAR, cur: 'EUR' }, { u: TAPER, cur: 'EUR' }, { u: TIN, cur: 'GBP' }, { u: 'https://x.eu-proof.de/cart/c/1', cur: 'EUR' }, { u: 'https://y.eu-proof.de/products/a', cur: 'USD' }], '2026-12-05');
  assert.deepEqual(a.map((x) => x.u), [KERZE, PILLAR, TIN]);
  assert.deepEqual(europeAfter([{ u: TEE, cur: 'EUR', d: '2026-11-01' }, { u: TIN, cur: 'GBP', d: '2026-11-20' }], [], '2026-12-05').map((x) => x.u), [TIN]);
  const many = Array.from({ length: 200 }, (_, i) => ({ u: `https://s${i}.eu-proof.de/products/p`, cur: 'EUR' }));
  assert.equal(europeAfter([], many, '2026-12-05').length, EUROPE.max);
  assert.deepEqual(europeLeft(a, [KERZE]), [PILLAR, TIN]);
});
await proof('twelve needs of /buy, one a step from the cursor on, each once a day; their slugs are the slugs of /buy', async () => {
  assert.equal(EUROPE.needs.length, 12);
  for (const n of EUROPE.needs) { assert.ok(NEEDS.includes(n), `${n} is a need of /buy`); assert.equal(europeSlug(n), slugOf(n)); }
  assert.deepEqual(europeNeed(0, []), { need: 'candle', next: 1 });
  assert.deepEqual(europeNeed(11, ['mug']), { need: 'candle', next: 1 });
  assert.deepEqual(europeNeed(3, ['scarf', 'socks']), { need: 'beanie', next: 6 });
  assert.equal(europeNeed(0, [...EUROPE.needs]), null);
});
await proof('days and room: 3 to 24 Dec 2026, fewer than 40 visits, more than 800 MB free', async () => {
  for (const [d, on] of [['2026-12-02', false], ['2026-12-03', true], ['2026-12-24', true], ['2026-12-25', false]]) assert.equal(europeOn(d), on, d);
  assert.equal(europeOpen('2026-12-05', 39, 801), true);
  assert.equal(europeOpen('2026-12-05', 40, 2000), false, 'the 41st visit');
  assert.equal(europeOpen('2026-12-05', 0, 800), false, '800 MB is too little');
  assert.equal(europeOpen('2026-12-05', 0, undefined), false, 'an unknown amount is too little');
  assert.equal(europeOpen('2026-12-25', 0, 2000), false);
});

console.log('order');
await proof('after the pages to measure again, before the start list; also past the book\'s 40; once a day, a store once an hour', async () => {
  const A = 'https://a.eu-proof.dev/products/a', S = 'https://s.eu-proof.dev/products/s';
  assert.deepEqual(nextVisit({ again: [A], europe: [KERZE], seed: [S] }), { url: A, kind: 'again' });
  assert.deepEqual(nextVisit({ again: [A], europe: [KERZE], seed: [S], done: [A] }), { url: KERZE, kind: 'europe' });
  assert.deepEqual(nextVisit({ tried: BOOK.perDay, europe: [KERZE], seed: [S] }), { url: KERZE, kind: 'europe' }, 'outside the 40');
  assert.deepEqual(nextVisit({ europe: [KERZE, TIN], seed: [S], busy: (h) => h === 'kerze.eu-proof.de' }), { url: TIN, kind: 'europe' });
  assert.deepEqual(nextVisit({ europe: [KERZE], seed: [S], done: [KERZE] }), { url: S, kind: 'seed' });
  assert.equal(nextVisit({ tried: BOOK.perDay, seed: [S] }), null, 'without the shelf 40 stays the cap');
});

console.log('visits');
let checks0 = null, people0 = null;
await proof('the first step looks up one need in Germany and Britain and visits the German store\'s page first; the book\'s visits, watch and dry pages stay as they were', async () => {
  const g = await call('/deal'); checks0 = g.j?.today?.checks; people0 = JSON.stringify(g.j?.today?.people ?? null);
  assert.ok(Number.isFinite(checks0), 'GET /deal says the checks of the day');
  await kv.set('book:watch', []); await kv.set('book:dry', {});
  const r = await step();
  assert.equal(r.kind, 'europe'); assert.equal(r.url, KERZE); assert.ok(r.record, 'a record of the visit'); assert.equal(r.mismatch, false);
  assert.deepEqual(asked, ['candle:DE', 'candle:GB']);
  assert.deepEqual(await kv.get(`book:europe:asked:${day()}`), ['candle'], 'the need is looked up once today');
  assert.deepEqual((await kv.get('book:europe')).map((x) => x.u), [KERZE, PILLAR, SOY, TIN]);
  assert.equal(Number(await kv.get(`book:tried:${day()}`)) || 0, 0, 'none of the book\'s 40 visits');
  assert.equal(Number(await kv.get(`book:europe:n:${day()}`)), 1);
  assert.deepEqual(await kv.get('book:watch'), []); assert.deepEqual(await kv.get('book:dry'), {});
  const rec = await call(`/seen/${r.record}.json`);
  assert.equal(rec.j?.by, 'sea'); assert.equal(rec.j?.product?.currency, 'EUR'); assert.equal(rec.j?.product?.price, 18.9);
});
await proof('the US store the catalog showed in EUR states USD on its own page: it leaves the list and counts as a mismatch', async () => {
  const r = await step();
  assert.equal(r.kind, 'europe'); assert.equal(r.url, SOY); assert.equal(r.mismatch, true);
  assert.deepEqual((await kv.get('book:europe')).map((x) => x.u), [KERZE, PILLAR, TIN]);
  assert.equal(Number(await kv.get(`book:europe:mismatch:${day()}`)), 1);
  assert.deepEqual(asked.slice(2), ['chocolate:DE', 'chocolate:GB'], 'one need a step');
});
await proof('the British store next; the second page of the German store waits for the hour', async () => {
  const r = await step();
  assert.equal(r.kind, 'europe'); assert.equal(r.url, TIN); assert.ok(r.record);
  const r2 = await step();
  assert.notEqual(r2.kind, 'europe', 'no store twice within the hour');
  assert.equal(pagesRead(KERZE), 1); assert.equal(pagesRead(PILLAR), 0);
  T0 += 61 * 60_000;
  const r3 = await step();
  assert.equal(r3.kind, 'europe'); assert.equal(r3.url, PILLAR);
  const r4 = await step();
  assert.notEqual(r4.kind, 'europe', 'each page once a day');
  assert.equal(pagesRead(KERZE), 1);
});
await proof('never a checkout, never Amazon, never an offer in another currency or out of stock: none of them read', async () => {
  for (const x of ['gift.eu-proof.de', 'big.eu-proof.dev', 'rare.eu-proof.de', 'kerze.eu-proof.de/products/taper-candle']) assert.ok(!read.some((y) => y.startsWith(x)), x);
  assert.ok(!read.some((y) => /amazon/.test(y)), 'Amazon');
});
await proof('no deal check of the day and no opening by a person; /seen.json names book.europe', async () => {
  const g = await call('/deal');
  assert.equal(g.j?.today?.checks, checks0, 'the checks of the day'); assert.equal(JSON.stringify(g.j?.today?.people ?? null), people0, 'what people opened');
  const s = await call('/seen.json');
  const e = s.j?.book?.europe;
  assert.ok(e, 'book.europe'); assert.equal(e.visits, 4); assert.equal(e.records, 4, 'the US page\'s record in USD is a record too, for no EUR shelf'); assert.equal(e.mismatch, 1); assert.equal(e.pages, 3); assert.equal(e.pending, 0); assert.equal(e.per_day, EUROPE.perDay); assert.equal(e.until, EUROPE.to);
  assert.equal(s.j?.book?.visits, 0, 'the book\'s own visits');
});
await proof('the gift shelves in EUR and GBP show the measured pages at the price of the store\'s own page, never the US store', async () => {
  const eur = await call('/seen/gifts-2026/under-25-eur.json'), gbp = await call('/seen/gifts-2026/under-25-gbp.json');
  assert.equal(eur.status, 200); assert.equal(gbp.status, 200);
  const urls = (j) => JSON.stringify(j);
  assert.ok(urls(eur.j).includes('beeswax-candle') && urls(eur.j).includes('pillar-candle'), 'both German pages');
  assert.ok(!urls(eur.j).includes('soy-candle'), 'not the US store');
  assert.ok(urls(gbp.j).includes('tin-candle'), 'the British page');
});

console.log('caps');
await proof('40 visits a day, more than 800 MB, only on its days', async () => {
  T0 += 3 * 3600_000; const n0 = asked.length;
  await kv.set(`book:europe:n:${day()}`, EUROPE.perDay);
  await kv.set('book:europe', [{ u: TEE, cur: 'EUR', d: day() }]);
  assert.notEqual((await step()).kind, 'europe', 'the 41st visit');
  await kv.set(`book:europe:n:${day()}`, 3);
  assert.notEqual((await step(500)).kind, 'europe', '500 MB');
  assert.equal(asked.length, n0, 'no catalog asked without room');
  await kv.set(`book:tried:${day()}`, 100);
  const r = await step();
  assert.equal(r.kind, 'europe', 'the book\'s visits of the day are made, the shelf has its own room'); assert.equal(r.url, TEE);
  assert.equal(Number(await kv.get(`book:tried:${day()}`)), 100);
  const t = T0; T0 = D.parse('2026-12-25T09:00:00.000Z');
  assert.notEqual((await step()).kind, 'europe', 'Christmas Day');
  assert.equal((await call('/seen.json')).j?.book?.europe, undefined, 'nothing said after its days');
  T0 = t;
});
await proof('a buy page\'s catalog of the last 24 hours is used: no new request for that country', async () => {
  T0 = D.parse('2026-12-06T08:00:00.000Z');
  const at = new Date(T0 - 3600_000).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  await kv.set('buy:tea:DE', { products: [{ title: 'Earl Grey', price: 8.5, currency: 'EUR', inStock: true, url: TEE, checkout: 'https://tee.eu-proof.de/cart/c/1', storeHost: 'tee.eu-proof.de' }], at });
  await kv.set('book:europe:cursor', EUROPE.needs.indexOf('tea')); await kv.set('book:europe', []);
  const n0 = asked.length, r = await step();
  assert.deepEqual(asked.slice(n0), ['tea:GB'], 'Germany from the buy page, Britain asked');
  assert.equal(r.kind, 'europe'); assert.equal(r.url, TEE);
});
await proof('llms.txt says it in one sentence', async () => {
  const t = (await call('/llms.txt', { accept: 'text/plain', ip: '203.0.113.9' })).text;
  assert.match(t, /Since 3\.138 the record book also measures up to 40 product pages a day of stores that sell in EUR or GBP[^\n]*`\/seen\.json` `book\.europe`/);
});

console.log(`\n${passed} proven, ${failed} failed`);
if (failed) process.exitCode = 1;

if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['Amazon and checkout links as candidates', 'node/book.mjs', '    const u = bookUrl(p.url), h = u && bookHost(u);\n    if (!u || xs.some', '    const u = p.url || p.checkout, h = u && bookHost(u);\n    if (!u || xs.some'],
    ['an offer in another currency as a candidate', 'node/book.mjs', "if (!p || String(p.currency || '').toUpperCase() !== cur || p.inStock === false) continue;", 'if (!p) continue;'],
    ['a third page of a store', 'node/book.mjs', '    if (!u || xs.some((x) => x.u === u) || (per[h] || 0) >= EUROPE.perStore) continue;', '    if (!u || xs.some((x) => x.u === u)) continue;'],
    ['the stores far away first', 'node/book.mjs', 'return [...xs.filter((x) => near(x.u)), ...xs.filter((x) => !near(x.u))];', 'return xs;'],
    ['800 MB ignored', 'node/book.mjs', '< EUROPE.perDay && Number.isFinite(freeMB) && freeMB > EUROPE.freeMB;', '< EUROPE.perDay;'],
    ['the 41st visit', 'node/book.mjs', '(Number(n) || 0) < EUROPE.perDay &&', 'true &&'],
    ['after Christmas Eve', 'node/book.mjs', '&& day >= EUROPE.from && day <= EUROPE.to;', '&& day >= EUROPE.from;'],
    ['the shelf never visited', 'node/book.mjs', "  for (const url of list(europe)) if (free(url)) return { url, kind: 'europe' };\n", ''],
    ['the shelf inside the book\'s 40', 'node/lens.mjs', '      if (!(tried < max) && !euOpen) return { calm: true, day, tried };', '      if (!(tried < max)) return { calm: true, day, tried };'],
    ['a store twice within the hour', 'node/lens.mjs', 'const hosts = [...new Set([...again, ...europe, ...seeds,', 'const hosts = [...new Set([...again, ...seeds,'],
    ['a visit of the shelf as a visit of the book', 'node/lens.mjs', "      if (visit.kind === 'europe') return lens.europeVisit(visit, day, base, { n: euN, done: arr(done) });\n", ''],
    ['a visit counted as a deal check of the day', 'node/lens.mjs', "{ ip: 'sea-europe', who: 'the sea', whoKind: 'sea', book: true }", "{ ip: 'sea-europe', who: 'the sea', whoKind: 'sea' }"],
    ['a mismatch kept', 'node/lens.mjs', 'mismatch = !!entry && !!got && got !== entry.cur;', 'mismatch = false;'],
    ['the buy page\'s catalog not used', 'node/lens.mjs', 'const products = kept ? c.products : shopAll', 'const products = false ? c.products : shopAll'],
    ['every need every step', 'node/lens.mjs', "await kv.set(`book:europe:asked:${day}`, [...arr(asked), pick.need], 3 * DAY);", ''],
    ['the shelf paced by the book\'s visits', 'node/lens.mjs', 'euDue = paced(euN, at, EUROPE.perDay)', 'euDue = paced(tried, at, EUROPE.perDay)'],
    ['/seen.json without europe', 'node/lens.mjs', 'dry: resting, europe: await lens.europeToday().catch(() => null), again:', 'dry: resting, again:'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-europe-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { failed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools', 'europe-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000 });
      if (r.status === 0) { failed++; console.log(`  FAIL control "${name}": the proof still passes with the rule broken`); }
      else console.log(`  ok   control "${name}": caught`);
    } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`\n${passed} proven, ${failed} failed (with controls)`);
  if (failed) process.exitCode = 1;
}
