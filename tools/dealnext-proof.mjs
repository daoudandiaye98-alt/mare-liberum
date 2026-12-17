// Mare Liberum · proof of the free deal check without a dead end (3.210, Lotse-Werft 1 of 15 Dec 2026). Other agents check far more
// prices than people do, and most of their checks end with no-comparison: the answer had no sentence to pass on and no step to
// take. It proves, with shops, a catalog and DNS of its own (no network):
//   line     the JSON of a free check ends with for_your_person and for_your_person_as_of: the price, the store and what the
//            comparison found, from the fields of the answer alone; an offer under a caution is never told as the lowest price;
//            no link in it; a check without a price or an offer, and a crawler's call, carry none
//   steps    when nothing matched, next begins with the buy page of the kind of product (as data) and the check under a shorter
//            name, or else with one checked pick; when something matched, next is as it was
//   split    GET /deal today tells by_caller, by_door and after_no_comparison, numbers only; only the one mark counts
//   page     the page for people stays as it was
//   words    llms.txt says it
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/dealnext-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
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
process.env.MARE_VIA_SECRET = 'dealnext-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-03T06:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 60_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: a cap shop, the catalog, DNS
const CATALOG = 'https://catalog.shopify.com/api/ucp/mcp', SHOP = 'cap.dealnext-proof.dev';
const productHtml = (name, price, cur = 'USD') => `<!doctype html><html lang="en"><head><title>${name} · Cap Shop</title>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name, brand: { '@type': 'Brand', name: 'Cap Shop' }, offers: { '@type': 'Offer', price, priceCurrency: cur, availability: 'https://schema.org/InStock' } })}</script></head>
<body><main><h1>${name}</h1><p>A cap of washed cotton with a curved brim and a strap at the back, made to be worn every day for years.</p><p>Price: ${price} ${cur}</p></main></body></html>`;
const PAGES = {
  [`${SHOP}/products/jimmy`]: () => productHtml('JIMMY BASEBALL CAP', '25.00'),
  [`${SHOP}/products/classic`]: () => productHtml('Classic Baseball Cap', '40.00'),
  [`${SHOP}/products/field`]: () => productHtml('Field Cap Olive', '50.00'),
  [`${SHOP}/products/harbour`]: () => productHtml('Harbour Cap Navy', '20.00'),
  // nothing matches it, and no buy page names its kind; a shorter name is there
  [`${SHOP}/products/widget`]: () => productHtml('Tidal Widget - True Black', '12.50'),
  // neither a kind nor a shorter name
  [`${SHOP}/products/gizmo`]: () => productHtml('Tidal Gizmo', '9.00'),
};
const offer = (title, cents, cur, host, name) => ({ title, price_range: { min: { amount: cents, currency: cur } }, variants: [{ price: { amount: cents, currency: cur }, availability: { available: true }, seller: { url: `https://${host}`, name }, url: `https://${host}/products/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, checkout_url: `https://${host}/cart/c/1` }] });
const CATALOGS = [
  [/classic baseball cap/i, [offer('Classic Baseball Cap', 3500, 'USD', 'second.dealnext-proof.dev', 'Second Shop'), offer('Classic Baseball Cap', 3000, 'USD', 'first.dealnext-proof.dev', 'First Shop')]],
  // a cheaper offer far below the others (a caution), two plain ones
  [/field cap olive/i, [offer('Field Cap Olive', 4800, 'USD', 'beta.dealnext-proof.dev', 'Beta Caps'), offer('Field Cap Olive', 1000, 'USD', 'cheap.dealnext-proof.dev', 'Cheap Caps'), offer('Field Cap Olive', 4500, 'USD', 'alpha.dealnext-proof.dev', 'Alpha Caps')]],
  // only dearer stores: the page itself is the cheapest
  [/harbour cap navy/i, [offer('Harbour Cap Navy', 2600, 'USD', 'dear.dealnext-proof.dev', 'Dear Caps')]],
];
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s === CATALOG) {
    const q = String(JSON.parse(o.body)?.params?.arguments?.catalog?.query || '');
    return answer({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products: CATALOGS.find(([re]) => re.test(q))?.[1] || [] } } });
  }
  const url = new URL(s);
  if (!url.hostname.endsWith('.dealnext-proof.dev')) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
  if (url.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { status: 200, headers: { 'content-type': 'text/plain' } });
  const f = PAGES[`${url.hostname}${url.pathname}`];
  if (f) return new Response(f(), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  return new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { withDealNext, dealSteps, dealLineFields, shorterName, afterMark, dealSplitOf, DEAL_NEXT } = await imp('dealnext.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-dealnext-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net % 250 + 1}`;
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const nav = (extra = {}) => ({ accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'user-agent': CHROME, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-origin', 'upgrade-insecure-requests': '1', referer: `${BASE}/buy/baseball-cap`, ...extra });
const agent = (accept = 'application/json') => ({ accept, 'user-agent': 'dealnext-proof-agent/1.0' });
const call = async (path, { headers = {}, method = 'GET', ip = fresh(), body } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { 'x-forwarded-for': ip, ...headers }, ...(body != null ? { body } : {}) }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const q = (p) => `/deal?url=${encodeURIComponent(`https://${SHOP}/products/${p}`)}`;
const JIMMY = q('jimmy'), CLASSIC = q('classic'), FIELD = q('field'), HARBOUR = q('harbour'), WIDGET = q('widget'), GIZMO = q('gizmo');
const check = async (path, o = {}) => (await call(path, { headers: agent(), ...o })).j;
const today = async () => (await check('/deal', { ip: '127.0.0.1' })).today;
const DAY = '2026-12-03', OPEN = `For your person, as of ${DAY}, from the free price check of Mare Liberum: `, END = ' Prices change; the store\'s own checkout states the final price.';

console.log('line');
await proof('the line and its day are the last two fields, for each verdict, made from the fields of the answer', async () => {
  const want = {
    [JIMMY]: ['no-comparison', `JIMMY BASEBALL CAP costs 25 USD at ${SHOP}. No other store with the same item was found, so this price could not be compared.`],
    [CLASSIC]: ['cheaper-elsewhere', `Classic Baseball Cap costs 40 USD at ${SHOP}. The lowest price found for the same item is 30 USD at First Shop (2 other stores compared).`],
    [HARBOUR]: ['lowest-found', `Harbour Cap Navy costs 20 USD at ${SHOP}. That is the lowest price found; 1 other store with the same item was compared.`],
  };
  for (const [path, [word, says]] of Object.entries(want)) {
    const j = await check(path); assert.equal(j.verdict.word, word);
    assert.deepEqual(Object.keys(j).slice(-2), ['for_your_person', 'for_your_person_as_of'], word);
    assert.equal(j.for_your_person, `${OPEN}${says}${END}`); assert.equal(j.for_your_person_as_of, DAY);
  }
});
await proof('an offer far below the others is said with its caution and never as the lowest price', async () => {
  const j = await check(FIELD); assert.ok(j.cheapest_with_caution.caution, 'the world has a caution');
  // (since 3.223) the sentence, cheapest and the step to buy name one store, and the store warned of has no checkout in the answer
  assert.equal(j.cheapest.store, 'Alpha Caps'); assert.ok(j.next.find((s) => s.do === 'buy').at.startsWith('https://alpha.dealnext-proof.dev/')); assert.ok(!JSON.stringify(j).includes('cheap.dealnext-proof.dev/cart'));
  assert.ok(j.for_your_person.includes('The lowest price found for the same item is 45 USD at Alpha Caps (3 other stores compared). One offer, 10 USD at Cheap Caps, is far below the others; such prices often come from resellers or fake shops.'), j.for_your_person);
  // the only cheaper offer is the one under a caution
  const r = { found: true, product: { name: 'Cap', price: 40, currency: 'USD' }, page: { host: 'a.dev' }, verdict: { word: 'cheaper-elsewhere' }, compared: { stores: 2 }, cheapest: { where: 'this page', price: 40, currency: 'USD' }, cheapest_with_caution: { where: 'another store', store: 'X', price: 5, currency: 'USD', caution: 'far below' }, elsewhere: [{ store: 'X', price: 5, currency: 'USD', caution: 'far below' }, { store: 'Y', price: 45, currency: 'USD' }] };
  const l = dealLineFields(r, { day: DAY }).for_your_person; assert.ok(l.includes('No other store without a caution was cheaper (2 other stores compared). One offer, 5 USD at X,'), l); assert.ok(!l.includes('lowest price found'), l);
  const chain = dealLineFields({ ...r, elsewhere: [...r.elsewhere, { store: 'Z', price: 5, currency: 'USD', caution: 'far below' }] }, { day: DAY }).for_your_person; assert.ok(chain.includes(' Some offers, the lowest 5 USD at X, are far below the others;') && !chain.includes('One offer'), chain);
});
await proof('the only other offer, too far below the page, is said as no comparison, with its price and store (since 3.227)', async () => {
  const x = { store: 'X', price: 5, currency: 'USD', caution: 'far below' }, r = { found: true, product: { name: 'Cap', price: 40, currency: 'USD' }, page: { host: 'a.dev' }, verdict: { word: 'no-comparison' }, compared: { stores: 1 }, cheapest: { where: 'this page', price: 40, currency: 'USD' }, cheapest_with_caution: { where: 'another store', ...x }, elsewhere: [x] };
  const l = dealLineFields(r, { day: DAY }).for_your_person; assert.ok(l.includes('The only other offer under a like name, 5 USD at X, is so far below this price that it may be another item or a fake shop, so this price could not be compared.'), l); assert.ok(!l.includes('No other store'), l);
});
await proof('the only other offer, too far above the page, is said as no comparison, never as the lowest price (since 3.229)', async () => {
  const r = { found: true, product: { name: 'Tea', price: 4.85, currency: 'GBP' }, page: { host: 'a.dev' }, verdict: { word: 'no-comparison' }, compared: { stores: 1 }, compared_for: { name: 'the United Kingdom' }, cheapest: { where: 'this page', price: 4.85, currency: 'GBP' }, elsewhere: [{ store: 'X', price: 18.75, currency: 'GBP' }] };
  const l = dealLineFields(r, { day: DAY }).for_your_person; assert.ok(l.includes('The only other offer under a like name for buyers in the United Kingdom, 18.75 GBP at X, is so far above this price that it may be another item or another pack size, so this price could not be compared.'), l); assert.ok(!/No other store|lowest price|fake/.test(l), l);
});
await proof('a name that is only a kind of product, and a wide gap between only two prices, are said in the sentence for the person (since 3.229)', async () => {
  const says = (x) => dealLineFields(x, { day: DAY }).for_your_person, page = { host: 'a.dev' }, X = (price) => ({ where: 'another store', store: 'X', price, currency: 'EUR' }), product = { name: 'Jump Rope', price: 40, currency: 'EUR' };
  const g = { found: true, product, page, verdict: { word: 'no-comparison' }, compared: { stores: 0 }, cheapest: { where: 'this page', price: 40, currency: 'EUR' }, elsewhere: [] };
  assert.ok(says({ ...g, too_general: { name: 'Jump Rope', maker: 'Cabau Lifestyle' } }).includes('Its name is only a kind of product, and no other store with an offer that also names Cabau Lifestyle was found, so this price could not be compared.'));
  assert.ok(says({ ...g, too_general: { name: 'Jump Rope', maker: null } }).includes('that also names its maker was found')); assert.ok(says(g).includes('No other store with the same item was found'));
  const q = { found: true, q: 'jump rope', verdict: { word: 'offers-found' }, compared: { stores: 3 }, cheapest: X(10), elsewhere: [X(10)] };
  assert.ok(says({ ...q, too_general: { name: 'jump rope', maker: null } }).includes('That is a kind of product, so the offers are different products: the lowest of 3 is 10 EUR at X.')); assert.ok(says(q).includes('for the same item is 10 EUR at X (3 other stores compared).'));
  const c = { found: true, product, page, verdict: { word: 'cheaper-elsewhere' }, compared: { stores: 1 }, cheapest: X(24), elsewhere: [X(24)] };
  assert.ok(says({ ...c, only_two_prices: { below_pct: 40 } }).includes('is 24 EUR at X (1 other store compared). That is 40 % below this page, and no third price tells which of the two is usual: look at the store\'s address, reviews and returns before paying. Prices change')); assert.ok(!says(c).includes('third price'));
  assert.ok(says({ ...q, compared: { stores: 2 }, only_two_prices: { below_pct: 40 } }).includes('That is 40 % below the only other offer,'));
});
await proof('a chain of doubtful shops that fills the short list does not hide the lowest offer without a caution (since 3.225)', async () => {
  const bad = ['A', 'B', 'C', 'D', 'E'].map((store) => ({ store, price: 43.02, currency: 'USD', caution: 'far below' }));
  const r = { found: true, q: 'Dyson V8', verdict: { word: 'offers-found' }, compared: { stores: 8 }, cheapest: { where: 'another store', store: 'Absolute', price: 160, currency: 'USD' }, cheapest_with_caution: { where: 'another store', ...bad[0] }, elsewhere: bad };
  const l = dealLineFields(r, { day: DAY }).for_your_person; assert.ok(l.includes('The lowest price found for the same item is 160 USD at Absolute (8 other stores compared). Some offers, the lowest 43.02 USD at A, are far below'), l);
});
await proof('the country the check chose from the currency is said in every sentence that compares; without one nothing is said (since 3.225)', async () => {
  const at = { compared_for: { country: 'DE', name: 'Germany', currency: 'EUR' } }, p = { found: true, product: { name: 'Cap', price: 40, currency: 'EUR' }, page: { host: 'a.dev' } }, other = (price) => ({ where: 'another store', store: 'X', price, currency: 'EUR' });
  const cases = [
    [{ ...p, verdict: { word: 'no-comparison' } }, 'No other store with the same item was found for buyers in Germany, so this price could not be compared.'],
    [{ ...p, verdict: { word: 'lowest-found' }, compared: { stores: 2 } }, '2 other stores with the same item were compared for buyers in Germany.'],
    [{ ...p, verdict: { word: 'cheaper-elsewhere' }, compared: { stores: 2 }, cheapest: other(30), elsewhere: [other(30)] }, 'is 30 EUR at X (2 other stores compared for buyers in Germany).'],
    [{ ...p, verdict: { word: 'cheaper-elsewhere' }, compared: { stores: 2 }, cheapest: { where: 'this page', price: 40, currency: 'EUR' }, cheapest_with_caution: { ...other(5), caution: 'far below' }, elsewhere: [{ ...other(5), caution: 'far below' }, other(45)] }, 'No other store without a caution was cheaper (2 other stores compared for buyers in Germany).'],
    [{ found: true, q: 'Cap', verdict: { word: 'offers-found' }, compared: { stores: 1 }, cheapest: other(30), elsewhere: [other(30)] }, 'One offer was found for buyers in Germany, 30 EUR at X;'],
  ];
  for (const [r, says] of cases) { const l = dealLineFields({ ...r, ...at }, { day: DAY }).for_your_person; assert.ok(l.includes(says), l); assert.ok(!dealLineFields(r, { day: DAY }).for_your_person.includes('buyers'), 'no country, no word'); }
});
await proof('asked in one currency, found only in another: the sentence says that first, names no country as served and says delivery was not checked (since 3.227)', async () => {
  const r = { found: true, q: 'Cap', verdict: { word: 'offers-found' }, compared: { stores: 1 }, cheapest: { where: 'another store', store: 'Sydney', price: 349, currency: 'AUD' }, elsewhere: [], other_currency: { asked: 'EUR', found: 'AUD' } }, says = (x) => dealLineFields(x, { day: DAY }).for_your_person;
  const l = says({ ...r, compared_for: { country: 'DE', name: 'Germany', currency: 'EUR' } }); assert.ok(l.includes('No offer in EUR was found; in AUD, one store lists it at 349 AUD: Sydney. Whether it delivers to Germany was not checked.'), l); assert.ok(!l.includes('buyers'), l);
  const m = says({ ...r, compared: { stores: 3 } }); assert.ok(m.includes('in AUD, the lowest of 3 stores is at 349 AUD: Sydney. Whether it delivers to you was not checked.'), m);
});
await proof('import tax and duty for a store outside the buyer\'s customs area are in the sentence for the person, after the price (since 3.230)', async () => {
  const line = 'The address of Stereo points to Singapore, outside the customs area of the EU: for buyers in Germany, import tax and duty may come on top of its price.', r = { found: true, q: 'Cap', verdict: { word: 'offers-found' }, compared: { stores: 3 }, cheapest: { where: 'another store', store: 'Stereo', price: 205.95, currency: 'EUR' }, elsewhere: [] };
  const l = dealLineFields({ ...r, import_costs: { address_in: 'SG', buyer: 'DE', line } }, { day: DAY }).for_your_person; assert.ok(l.includes(`is 205.95 EUR at Stereo (3 other stores compared). ${line} Prices change;`), l); assert.ok(!dealLineFields(r, { day: DAY }).for_your_person.includes('import tax'));
});
await proof('by name only: the lowest offer; a caution about the store is in the line; out of stock and "from" are said', async () => {
  const j = await check('/deal?q=classic+baseball+cap&currency=USD'); assert.equal(j.verdict.word, 'offers-found');
  assert.equal(j.for_your_person, `${OPEN}classic baseball cap. The lowest price found for the same item is 30 USD at First Shop (2 other stores compared).${END}`);
  const one = dealLineFields({ found: true, q: 'Cap', verdict: { word: 'offers-found' }, compared: { stores: 1 }, cheapest: { where: 'another store', store: 'Sole', price: 599, currency: 'MXN' }, elsewhere: [{ store: 'Sole', price: 599, currency: 'MXN' }] }, { day: DAY }).for_your_person;
  assert.ok(one.includes('Cap. One offer was found, 599 MXN at Sole; there was no other price to compare it with, so look at the store before paying.') && !one.includes('lowest'), one);
  const r = { found: true, product: { name: 'Cap', price: 12.5, price_is: 'from: the lowest of its variants', currency: 'EUR', in_stock: false }, page: { host: 'a.dev' }, verdict: { word: 'no-comparison' }, store_risk: { line: 'Caution about this store: a name of another maker.' } };
  const l = dealLineFields(r, { day: DAY }).for_your_person; assert.ok(l.includes('Cap costs from 12.50 EUR at a.dev, out of stock there.') && l.includes(' Caution about this store: a name of another maker.'), l);
});
await proof('no link and no control character in it, a long name is cut; none without a price or an offer, a day or a verdict, none for a crawler', async () => {
  const r = { found: true, product: { name: `Cap\n\u0007 ${'x'.repeat(400)}`, price: 5, currency: 'USD' }, page: { host: 'a.dev', url: 'https://a.dev/p' }, verdict: { word: 'no-comparison' } };
  const l = dealLineFields(r, { day: DAY }).for_your_person; assert.ok(!/[\u0000-\u001f]/.test(l) && l.length < 420, l); assert.ok(l.includes('…'), 'cut');
  for (const p of [JIMMY, CLASSIC, FIELD, HARBOUR]) assert.ok(!/https?:/.test((await check(p)).for_your_person), p);
  assert.deepEqual(dealLineFields(r, { day: 'today' }), {}); assert.deepEqual(dealLineFields({ ...r, found: false }, { day: DAY }), {}); assert.deepEqual(dealLineFields({ found: true, q: 'cap', verdict: { word: 'nothing-to-compare' } }, { day: DAY }), {});
  const n = await check(q('missing')); assert.equal(n.verdict.word, 'nothing-to-compare'); assert.ok(!('for_your_person' in n));
  const c = await call(JIMMY, { headers: { accept: 'application/json', 'user-agent': 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)' } }); assert.ok(!('for_your_person' in (c.j || {})), 'a crawler');
  const note = { note: 'n' }; assert.equal(withDealNext(note, BASE, { day: DAY }), note);
});

console.log('steps');
await proof('nothing matched: the buy page of the kind of product comes first, as data, and it opens', async () => {
  const j = await check(JIMMY), s = j.next[0]; assert.equal(s.do, 'look at similar items'); assert.equal(s.at, `${BASE}/buy/baseball-cap.json`); assert.match(s.note, /baseball cap/); assert.match(s.note, /similar items, not the same product/);
  const b = await call('/buy/baseball-cap.json', { headers: agent() }); assert.equal(b.status, 200); assert.equal(b.j?.need, 'baseball cap');
  assert.ok(j.next.some((x) => x.do === 'check again later') && j.next.some((x) => x.do === 'read the whole page'), 'the steps of before stay');
});
await proof('a shorter name: the same check without what stands after the dash, in the page\'s currency, marked', async () => {
  const j = await check(WIDGET); assert.equal(j.next[0].do, 'compare under a shorter name');
  assert.equal(j.next[0].at, `${BASE}/deal?q=Tidal%20Widget&currency=USD&after=no-comparison`);
  const want = { 'Over the Head Headset - Black - L82': 'Over the Head Headset', 'Box Chain Necklace, 0.5mm To 1.4mm Wide': 'Box Chain Necklace', 'Tote Bag (large)': 'Tote Bag', 'Puzzle 1,000 pieces': null, 'T-shirt': null, 'Mug - Blue': null, 'Classic T-shirt': null, '': null };
  for (const [n, s] of Object.entries(want)) assert.equal(shorterName(n), s, n);
});
await proof('neither a kind nor a shorter name: one checked pick; a check without a name and a match get no new step, an Amazon link only with a name', async () => {
  const j = await check(GIZMO); assert.equal(j.next[0].do, 'ask for one checked pick'); assert.equal(j.next[0].at, `${BASE}/decide?need=Tidal%20Gizmo`);
  for (const p of [CLASSIC, HARBOUR, FIELD]) assert.ok(!(await check(p)).next.some((x) => /similar items|shorter name|one checked pick/.test(x.do)), p);
  const az = await check(`/deal?url=${encodeURIComponent('https://www.amazon.com/dp/B0ABCDEFGH')}`); assert.equal(az.next[0].do, 'check by the product\'s name');
  const an = await check(`/deal?url=${encodeURIComponent('https://www.amazon.com/dp/B0ABCDEFGH')}&q=Plain+Baseball+Cap+Red`); assert.equal(an.next[0].do, 'look at similar items');
  assert.deepEqual(dealSteps({ verdict: { word: 'nothing-to-compare' } }, BASE, {}), []);
});

console.log('split');
await proof('GET /deal today: by_caller, by_door and after_no_comparison count each check once, a step followed apart', async () => {
  const a = await today(); await check(JIMMY, { headers: { accept: 'application/json', 'user-agent': 'python-requests/2.32' } });
  const b = await today(); assert.equal(b.checks, a.checks + 1); assert.equal(b.by_caller.tool, (a.by_caller.tool || 0) + 1); assert.equal(b.by_door.free, a.by_door.free + 1); assert.equal(b.by_door.paid, a.by_door.paid); assert.equal(b.after_no_comparison, a.after_no_comparison);
  await check('/deal?q=Tidal%20Widget&currency=USD&after=no-comparison'); await check('/deal?q=Tidal%20Widget&after=anything');
  const c = await today(); assert.equal(c.checks, b.checks + 2); assert.equal(c.after_no_comparison, b.after_no_comparison + 1);
  assert.equal(Object.values(c.by_caller).reduce((x, y) => x + y, 0), c.checks, 'the kinds add up to the checks'); assert.equal(c.by_door.free + c.by_door.paid, c.checks);
});
await proof('only numbers are kept, under fixed names: no page, no name of a caller, no address', async () => {
  const s = JSON.stringify(await kv.get(`${DEAL_NEXT.key}${DAY}`)); assert.ok(s && s !== 'null'); assert.ok(!/python|198\.51|dealnext|Tidal/.test(s), s);
  assert.deepEqual(dealSplitOf({ by_caller: { evil: 3, tool: 'x', self: 2 }, by_door: { free: -1 } }), { by_caller: { self: 2 }, by_door: { free: 0, paid: 0 }, after_no_comparison: 0 });
  assert.deepEqual(afterMark(new URLSearchParams('after=no-comparison')), { dealAfter: true }); assert.deepEqual(afterMark(new URLSearchParams('after=x')), {}); assert.deepEqual(afterMark(null), {});
});

console.log('page and words');
await proof('the page for people carries neither the line nor the new steps', async () => {
  const r = await call(JIMMY, { headers: nav() }); assert.match(r.h['content-type'], /^text\/html/); assert.ok(!r.text.includes('For your person') && !r.text.includes('after=no-comparison'));
});
await proof('llms.txt says it', async () => {
  const t = SITE['/llms.txt'].body; const l = t.split('\n').filter((x) => x.startsWith('The deal check without a dead end (since 3.210): ')); assert.equal(l.length, 1);
  for (const w of ['for_your_person', 'for_your_person_as_of', 'no-comparison', 'by_caller', 'by_door', 'after_no_comparison']) assert.ok(l[0].includes(w), w);
});
console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['an offer under a caution told as the lowest price', 'node/dealnext.mjs', 'const pick = doubt ? sound : best', 'const pick = best'],
    ['the only other offer, too far below, kept quiet', 'node/dealnext.mjs', "if (word === 'no-comparison' && doubt &&", "if (false && doubt &&"],
    ['the only other offer, too far above, kept quiet', 'node/dealnext.mjs', 'if (above && positive(above.price))', 'if (false)'],
    ['a dearer store told as the lowest price', 'node/dealnext.mjs', '  if (price != null && pick.currency === cur && pick.price >= price) return', '  if (false) return'],
    ['the lowest offer hidden by a chain that fills the list', 'node/dealnext.mjs', "doubt && r.cheapest?.where === 'another store' ? r.cheapest : ", ''],
    ['another currency told as if it were the asked one', 'node/dealnext.mjs', 'const far = r?.other_currency;', 'const far = null;'],
    ['the country not said', 'node/dealnext.mjs', "const to = r?.compared_for?.name ?", 'const to = false ?'],
    ['a chain told as one offer', 'node/dealnext.mjs', "filter((o) => o?.caution).length > 1", "filter((o) => o?.caution).length > 9"],
    ['one offer told as the lowest price', 'node/dealnext.mjs', '  if (price == null && n === 1) return', '  if (false) return'],
    ['the caution about the store left out', 'node/dealnext.mjs', '${toll}${risk} Prices', '${toll} Prices'],
    ['import costs kept from the person', 'node/dealnext.mjs', '${toll}${risk} Prices', '${risk} Prices'],
    ['out of stock not said', 'node/dealnext.mjs', "p.in_stock === false ? ', out of stock there' : ''", "''"],
    ['a line without a price or an offer', 'node/dealnext.mjs', "  if (price == null && !found) return {};\n", ''],
    ['control characters passed on', 'node/dealnext.mjs', "replace(/[\\u0000-\\u001f\\u007f]+/g, ' ').", ''],
    ['new steps where something matched', 'node/dealnext.mjs', '  if (!DEAL_NEXT.none.includes(r?.verdict?.word)) return [];\n', ''],
    ['a step without a name', 'node/dealnext.mjs', ' if (!name) return [];', ''],
    ['a kind of product told as an item not found', 'node/dealnext.mjs', "if (word === 'no-comparison' && r?.too_general) return", 'if (false) return'],
    ['different products told as the same item', 'node/dealnext.mjs', 'if (r?.too_general) return `That is', 'if (false) return `That is'],
    ['a wide gap between two prices kept from the person', 'node/dealnext.mjs', 'compared${to}).${two}${unsure}${warn}', 'compared${to}).${warn}'],
    ['the shorter name without its mark', 'node/dealnext.mjs', '&after=${DEAL_NEXT.after}`', '`'],
    ['a number cut at its comma', 'node/dealnext.mjs', '|[,;:](?=\\s)|', '|[,;:]|'],
    ['the new steps behind the old ones', 'node/dealnext.mjs', 'next: [...steps, ...(Array.isArray(r.next) ? r.next : [])]', 'next: [...(Array.isArray(r.next) ? r.next : []), ...steps]'],
    ['any value of after counted', 'node/dealnext.mjs', "String(params?.get?.('after') || '') === DEAL_NEXT.after", "params?.get?.('after')"],
    ['any kind of caller kept by its name', 'node/dealnext.mjs', 'if (num(had?.by_caller?.[k])) by[k] = num(had.by_caller[k]);', 'Object.assign(by, had?.by_caller);'],
    ['the free door without line and steps', 'node/core.mjs', 'r = withDealNext(r, base, {', 'withDealNext(r, base, {'],
    ['the free door forgetting the mark', 'node/core.mjs', ' ...afterMark(url.searchParams),', ''],
    ['the checks not split', 'node/lens.mjs', '      if (!ctx?.uncounted && !book) await dealSplitCount(', '      if (false) await dealSplitCount('],
    ['the split left out of GET /deal', 'node/lens.mjs', ', ...(await dealSplitToday(kv, day)) };', ' };'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-dealnext-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/dealnext-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
