// Mare Liberum · proof of the deal check (3.64, node/deal.mjs): one product page read with its price, list price and stock, the
// same item at other stores (Shopify Global Catalog), the prices agents saw for it through the sea, and a verdict whose rules are
// stated; free ten times an hour per network, then 0.01 USDC over x402.
// It proves, with shops written here (product pages with schema.org data, a shop whose robots.txt closes it, a page without a
// product) and a stubbed Shopify Global Catalog, web, DNS and facilitator (no network):
//   match    the same item is told from an accessory for it, from another model (a word with a digit missing) and from other
//            goods; the memory key is the GTIN, else the page (with its variant), else the words asked for
//   compare  out of stock, another currency and the page's own store do not count; one offer per store, the cheapest; the verdict
//            says cheaper elsewhere (with the percentage), lowest found, no comparison, or no product on the page; the page's own
//            list price is said to be its own claim; the memory keeps what pages showed, newest first, and the next check sees it
//   doors    GET /x402/deal without a payment: 402, exactly 0.01 USDC, the bazaar extension with its JSON Schema, v1 discoverable,
//            counted in the funnel; a payment of exactly 0.01 USDC buys one check (12 offers, the whole memory), once; another
//            sum is refused before the facilitator is asked; a check with nothing to compare is not charged (the claim given back,
//            the same payment then buys one); strict (a refused verdict delivers nothing); /deal makes ten checks an hour per
//            network for free (5 offers each), the eleventh is a 402 with the terms of that check (not listed), and paying there
//            makes it with the paid limits; the page a deal check reads is none of the free 100 reads of the day;
//            /openapi.json (the sold doors), /.well-known/x402 (36 moves), /discovery/resources and /funnel.json name the check
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/deal-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import { TASK_NAMES } from '../node/taskskills.mjs';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { randomBytes, createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'deal-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-11-27T09:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 60_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const { DEAL, likeness, asideOf, dealKey, dealKeys, merged, remembered, seenOf, dealOf } = await imp('deal.mjs');

// ------------------------------------------------------------------ the world: shops, the catalog, DNS, a facilitator
const FAC = 'https://facilitator.deal-proof.dev', CATALOG = 'https://catalog.shopify.com/api/ucp/mcp';
const productPage = ({ name = 'Trail Runner 3', brand = 'Example', price = '89.00', was = '129.00', cur = 'USD', avail = 'InStock', gtin = '0123456789012' } = {}) => `<!doctype html><html lang="en"><head><title>${name} · Shop</title><meta name="description" content="${name} by ${brand}">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name, brand: { '@type': 'Brand', name: brand }, ...(gtin ? { gtin13: gtin } : {}), offers: { '@type': 'Offer', price, priceCurrency: cur, availability: `https://schema.org/${avail}`, ...(was ? { priceSpecification: [{ '@type': 'UnitPriceSpecification', priceType: 'https://schema.org/StrikethroughPrice', price: was, priceCurrency: cur }] } : {}) } })}</script></head>
<body><main><h1>${name}</h1><p>The ${name} is a shoe for long trails, light and quick on rock and mud, made to last for many seasons of running.</p><p>Price: ${price} ${cur}</p></main></body></html>`;
const GTIN = '0123456789012';
let shopPrice = '89.00', shopGtin = GTIN;
const PAGES = {
  'shop.deal-proof.dev/products/trail-runner-3': () => productPage({ price: shopPrice, gtin: shopGtin }),
  'shop.deal-proof.dev/products/pricey': () => productPage({ name: 'Summit Jacket 2', brand: 'Example', price: '199.00', was: null, gtin: '0999999999999' }),
  'shop.deal-proof.dev/products/sold-out': () => productPage({ name: 'Trail Runner 3', price: '79.00', was: null, avail: 'OutOfStock', gtin: null }),
  'shop.deal-proof.dev/about': () => '<!doctype html><html><head><title>About us</title></head><body><main><h1>About us</h1><p>We sell shoes for trails and mountains since 1990, from a small shop by the sea, and we answer every mail ourselves.</p></main></body></html>',
};
for (let i = 0; i < 110; i++) PAGES[`shop.deal-proof.dev/notes/${i}`] = () => `<!doctype html><html><head><title>Note ${i}</title></head><body><main><h1>Note ${i}</h1><p>A note about trail number ${i}: it climbs through the forest, crosses two rivers and ends at a hut where runners rest.</p></main></body></html>`;
const offer = (title, cents, cur, host, { available = true, name = null } = {}) => ({ title, price_range: { min: { amount: cents, currency: cur } }, variants: [{ price: { amount: cents, currency: cur }, availability: { available }, seller: { url: `https://${host}`, name: name || host }, url: `https://${host}/products/x`, checkout_url: `https://${host}/cart/c/1` }] });
const RUNNER = [
  offer('Example Trail Runner 3 Running Shoe', 7995, 'USD', 'another.deal-proof.dev', { name: 'Another Shop' }),
  offer('Example Trail Runner 3', 8500, 'USD', 'another.deal-proof.dev', { name: 'Another Shop' }),
  offer('Trail Runner 3', 8400, 'USD', 'third.deal-proof.dev', { name: 'Third Shop' }),
  offer('Example Trail Runner 3', 9900, 'USD', 'pricey.deal-proof.dev', { name: 'Pricey Shop' }),
  offer('Shoe bag for the Trail Runner 3', 900, 'USD', 'bags.deal-proof.dev'),
  offer('Example Trail Runner 2', 4900, 'USD', 'old.deal-proof.dev'),
  offer('Example Trail Runner 3', 6000, 'USD', 'empty.deal-proof.dev', { available: false }),
  offer('Example Trail Runner 3', 7000, 'EUR', 'euro.deal-proof.dev'),
  offer('Example Trail Runner 3', 7000, 'USD', 'shop.deal-proof.dev'),
  ...Array.from({ length: 12 }, (_, i) => offer('Example Trail Runner 3', 10000 + i * 100, 'USD', `s${i}.deal-proof.dev`, { name: `Store ${i}` })),
];
const catalogAsked = [];
const fac = []; let facilitator = null;
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s.startsWith(FAC)) { const kind = s.slice(FAC.length + 1), body = JSON.parse(o.body); fac.push({ kind, body }); if (!facilitator) throw new Error('the facilitator must not be asked'); return facilitator(kind, body); }
  if (s === CATALOG) {
    const q = String(JSON.parse(o.body)?.params?.arguments?.catalog?.query || ''); catalogAsked.push(q);
    const products = /trail runner 3/i.test(q) ? RUNNER : /summit jacket/i.test(q) ? [] : [];
    return answer({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products } } });
  }
  const url = new URL(s);
  if (!url.hostname.endsWith('.deal-proof.dev')) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
  if (url.pathname === '/robots.txt') return new Response(url.hostname.startsWith('closed.') ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n', { status: 200, headers: { 'content-type': 'text/plain' } });
  const f = PAGES[`${url.hostname}${url.pathname}`];
  if (f) return new Response(f(), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  return new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const PAYER = '0x2222222222222222222222222222222222222222';
const settles = () => (kind) => answer(kind === 'verify' ? { isValid: true, payer: PAYER } : { success: true, transaction: `0x${randomBytes(32).toString('hex')}`, network: 'eip155:8453', payer: PAYER });

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-deal-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({}), waits = [];
const PAY = { ...payConfig({}), facilitator: FAC, settleWaitMs: 300, verifyMs: 800, settleMs: 4000 };
const cfg = { base: BASE, kv, ledger, pay: PAY, site: SITE, waitUntil: (p) => { waits.push(p); }, creditSweepMs: 0 };
const call = async (path, { method = 'GET', accept = 'application/json', ip, headers = {}, body } = {}) => {
  const h = { accept, 'user-agent': 'deal-proof-agent/1.0', 'x-forwarded-for': ip, ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers };
  const res = await core.handle(new Request(BASE + path, { method, headers: h, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const WALLET = PAY.payTo, USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
let net = 0; const fresh = () => `198.51.100.${++net}`;
const RUN = encodeURIComponent('https://shop.deal-proof.dev/products/trail-runner-3');
const payment = ({ value = '10000', to = WALLET, version = 2, nonce = `0x${randomBytes(32).toString('hex')}` } = {}) => {
  const authorization = { from: PAYER, to, value: String(value), validAfter: '0', validBefore: String(Math.floor(T0 / 1000) + 300), nonce };
  const inner = { signature: `0x${'ab'.repeat(65)}`, authorization };
  const p = version === 2 ? { x402Version: 2, accepted: { scheme: 'exact', network: 'eip155:8453', amount: String(value), asset: USDC, payTo: to }, payload: inner } : { x402Version: 1, scheme: 'exact', network: 'base', payload: inner };
  return { [version === 2 ? 'payment-signature' : 'x-payment']: Buffer.from(JSON.stringify(p)).toString('base64') };
};
const required = (r) => JSON.parse(Buffer.from(r.h['payment-required'], 'base64').toString('utf8'));
const funnel = async () => (await call('/funnel.json', { ip: '127.0.0.1' })).j;

console.log('match');
await proof('the same item matches; an accessory for it, another model and other goods do not', () => {
  assert.ok(likeness('Trail Runner 3', 'Example Trail Runner 3 Running Shoe') >= DEAL.match);
  assert.ok(likeness('Trail Runner 3', 'Trail Runner 3') >= 0.99);
  assert.ok(likeness('Trail Runner 3', 'Shoe bag for the Trail Runner 3') < DEAL.match, 'an accessory');
  assert.ok(likeness('Trail Runner 3', 'Example Trail Runner 2') < DEAL.match, 'another model');
  assert.ok(likeness('Sony WH-1000XM5 Wireless Headphones', 'Sony WH-1000XM4 Wireless Headphones') < DEAL.match, 'another model number');
  assert.ok(likeness('Sony WH-1000XM5 Wireless Headphones', 'Sony WH-1000XM5 Noise Canceling Wireless Headphones, Black') >= DEAL.match);
  // since 3.250 the maker's own code decides as well (node/itemcode.mjs); where the title says no number at all, the number in the name still does
  assert.ok(likeness('Makita Drill DHP484 18V body', 'Makita Drill 18V body') < DEAL.match, 'a title that does not say which one'); assert.ok(likeness('Makita Drill DHP484 18V body', 'Makita Drill DHP484 18V body only') >= DEAL.match);
  assert.equal(likeness('Trail Runner 3', 'Garden hose 30 m'), 0);
});
await proof('another volume, another model word, earbuds for a headset and a missing word of a short name are other items (since 3.218)', () => {
  for (const [n, t] of [['BoxRope Vol. I', 'BoxRope Vol. 2'], ['Sardines Complete Embroidery Kit', 'Orange Juice Box Complete Embroidery Kit'], ['White Bamboo Compression Socks', 'Seal Bamboo Compression Socks'], ['White Bamboo Compression Socks', 'Grey Bamboo Ankle Compression Socks'], ['HyperX Cloud III', 'HyperX Cloud Earbuds III'], ['HyperX Cloud III', 'HyperX Cloud III Earbuds'], ['HyperX Cloud III', 'HyperX Cloud II Gaming Headset'],
    ['iPhone 15', 'Apple iPhone 15 Pro Max'], ['Apple iPhone 15 Pro Smartphone', 'Apple iPhone 15 Smartphone'], ['The Long Illustrated History Book of Ships Volume 1', 'The Long Illustrated History Book of Ships Volume II']]) assert.ok(likeness(n, t) < DEAL.match, `${n} / ${t}: ${likeness(n, t)}`);
  for (const [n, t] of [['HOKA CLIFTON 9', 'HOKA Clifton 9 Running Shoe Black'], ['HyperX Cloud III', 'HyperX Cloud III Wireless Gaming Headset'], ['HyperX Cloud III', 'HyperX Cloud 3 Gaming Headset'], ['BoxRope Vol. I', 'BoxRope Volume 1'], ['Cherry Blossom Dog Harness', 'Cherry Blossoms Dog Harness'], ['Sony WF-1000XM5 Noise Canceling Earbuds', 'Sony WF-1000XM5 Noise Canceling Wireless Headphones'], ['Blue Pure 311i Max', 'Blueair Blue Pure 311i Max Air Purifier']]) assert.ok(likeness(n, t) >= DEAL.match, `${n} / ${t}: ${likeness(n, t)}`);
});
await proof('a generation stands after its own word: the Cloud III is not the Cloud Stinger 3 (since 3.219)', () => {
  for (const [n, t] of [['HyperX Cloud III', 'HyperX Cloud Stinger 3 – Gaming Headset'], ['Echo Dot 5 Smart Speaker with Alexa', 'Echo Pop Smart Speaker with Alexa, Dot Design 5']]) assert.ok(likeness(n, t) < DEAL.match, `${n} / ${t}: ${likeness(n, t)}`);
  for (const [n, t] of [['HyperX Cloud III', 'HyperX Cloud III Wireless Gaming Headset'], ['HOKA Clifton 9', "Women's Hoka Clifton 9 GTX (Clearance)"], ['Nike Air Max 90', "Nike Air Max '90 Essential"], ['Cast Iron Skillet 12 Inch', 'Lodge Cast Iron Skillet, 12 Inch'], ['Cast Iron Skillet 12 Inch', '12 Inch Cast Iron Skillet'], ['Bamboo Towels 2 Pieces', '2 Pieces Bamboo Towels']]) assert.ok(likeness(n, t) >= DEAL.match, `${n} / ${t}: ${likeness(n, t)}`);
});
await proof('a later version, a set, another build, another sort and a missing maker are other items; Buds2 is Buds 2 (since 3.221)', () => {
  for (const [n, t] of [['EKSA E1000 RGB USB Gaming Headset', 'EKSA E1000 V2 RGB USB Gaming Headset'], ['Cherry Blossom Dog Harness', 'Cherry Blossom Dog Harness and Leash Set'], ['Artiss Electric Standing Desk Height Adjustable', 'Artiss L-Shaped Electric Standing Desk Height Adjustable'],
    ['HyperX Cloud III', 'HyperX Cloud III S Wireless Gaming Headset'], ['P.F. Candle Co. - Incense Sticks | Amber & Moss', 'P.F. Candle Co. Incense Sticks'], ['P.F. Candle Co. - Incense Sticks | Amber & Moss', 'P.F. Candle Co. Charcoal Incense Sticks'], ['Shelly Wellsoft Plush Throw Blanket', 'Plush Throw Blanket'],
    // the word the maker calls it by is there (node/sameitem.mjs), so only the sort and the share of the words tell these apart
    ['Nordlys Reed Diffuser Glass Bottle | Amber & Moss', 'Nordlys Reed Diffuser Glass Bottle'], ['Nordlys Reed Diffuser Glass Bottle', 'Nordlys Reed Diffuser']]) assert.ok(likeness(n, t) < DEAL.match, `${n} / ${t}: ${likeness(n, t)}`);
  for (const [n, t] of [['Samsung Galaxy Buds2 Pro', 'Samsung Galaxy Buds 2 Pro'], ['Samsung Galaxy Buds 2 Pro', 'Samsung Galaxy Buds2 Pro Wireless'], ['EKSA E1000 V2 Gaming Headset', 'EKSA E1000 V2 Gaming Headset with Microphone'], ['Cherry Blossom Harness and Leash Set', 'Cherry Blossom Harness and Leash Set'],
    ['P.F. Candle Co. - Incense Sticks | Amber & Moss', 'Amber + Moss Incense Sticks'], ['Ferrero Rocher Moments 58g – Indian Chocolate Treats', 'Ferrero Rocher Moments Chocolates - 58g'], ['Example Trail Runner 3 Running Shoe - Black', 'Example Trail Runner 3 Running Shoe'], ['Nike Air Max 90', "Nike Air Max 90's Essential"], ['Nala Wide Tote Bag - Deep Brown', 'JW PEI Nala Wide Tote Bag - Deep Brown']]) assert.ok(likeness(n, t) >= DEAL.match, `${n} / ${t}: ${likeness(n, t)}`);
});
await proof('a part of it and a refurbished or used one are not the item; found alone, the verdict says so with the price (since 3.221)', () => {
  for (const [n, t, why] of [['Levoit Core 300-P', 'Levoit Core® 300 Series Original Filter', 'part'], ['Dyson V8', 'Dyson V8 Filter', 'part'], ['Sony WH-1000XM5', 'Sony WH-1000XM5 Ear Pads', 'part'], ['Philips Sonicare 1100', 'Philips Sonicare 1100 Brush Head - 2 Pack', 'part'], ['Sony Alpha 7 IV', 'Sony Alpha 7 IV Battery', 'part'], ['Levoit Core 300', 'HEPA Filter for Levoit Core 300', 'part'],
    ['Sony WH-1000XM5', 'Refurbished - Sony WH-1000XM5/S Wireless Headphones', 'used'], ['Roborock S8', '【Certified Refurbished 90% New】Roborock S8 Robot Vacuum with Sonic Mop', 'used'], ['iPhone 15', 'iPhone 15 (Used)', 'used']]) { assert.equal(asideOf(n, t), why, `${n} / ${t}`); assert.ok(likeness(n, t) < DEAL.match, `${n} / ${t}: ${likeness(n, t)}`); }
  for (const [n, t] of [['Levoit Core 300-P', 'Levoit Core 300-P Air Purifier with HEPA Filter, White'], ['Philips Sonicare 1100', 'Philips Sonicare 1100 Toothbrush & Brush Head'], ['Brita Marella XL 2.4', 'Brita Water Filter Jug Marella XL 2.4'], ['Dyson V8 Filter', 'Dyson V8 Filter'], ['Energizer CR2032', 'Energizer CR2032 Battery'], ['Brita Elite', 'Brita Elite Filter'],
    ['Sony WH-1000XM5 Refurbished', 'Sony WH-1000XM5 Refurbished'], ['Roborock S8', 'Roborock S8 Robot Vacuum, can be used with Alexa']]) { assert.equal(asideOf(n, t), null, `${n} / ${t}`); assert.ok(likeness(n, t) >= DEAL.match, `${n} / ${t}: ${likeness(n, t)}`); }
  const o = (store, title, price, more = {}) => ({ store, storeHost: `${store.toLowerCase()}.example`, title, price, currency: 'USD', inStock: true, url: `https://${store.toLowerCase()}.example/p`, ...more });
  const used = [o('Second', 'Refurbished - Roborock S8 Robot Vacuum', 219.99), o('Third', 'Refurbished - Roborock S8 Robot Vacuum', 180, { inStock: false })], line = 'Found only refurbished or used, so not compared with a new one: 219.99 USD at Second.';
  const r = dealOf({ q: 'Roborock S8', offers: used }); assert.deepEqual([r.found, r.cheapest, r.elsewhere_found], [false, null, 0]); assert.ok(r.verdict.lines.includes(line), r.verdict.lines.join(' | '));
  assert.ok(!dealOf({ q: 'Roborock S8', offers: [...used, o('New', 'Roborock S8 Robot Vacuum', 399)] }).verdict.lines.some((l) => l.startsWith('Found only')), 'a new one was found: nothing to say');
  const p = dealOf({ q: 'Levoit Core 300-P', offers: [o('Parts', 'Levoit Core® 300 Series Original Filter', 29.99)] }); assert.equal(p.cheapest, null); assert.ok(p.verdict.lines.some((l) => /^Found only what its title names as a part .*: 29\.99 USD at Parts\.$/.test(l)), p.verdict.lines.join(' | '));
});
await proof('the same title at the same price in three stores or more is one voice in the median: such a chain keeps its caution (since 3.221)', () => {
  const o = (store, title, price) => ({ store, storeHost: `${store.toLowerCase()}.example`, title, price, currency: 'USD', inStock: true, url: `https://${store.toLowerCase()}.example/p` });
  const chain = (n) => Array.from({ length: n }, (_, i) => o(`Chain${i}`, 'Dyson V8 Cordless Vacuum Cleaner', 43.02)), rest = [o('Absolute', 'Dyson V8 Absolute Vacuum', 160), o('Stick', 'Dyson V8 Cordless Stick Vacuum', 274), o('Animal', 'Dyson V8 Animal Vacuum', 299)];
  const r = dealOf({ q: 'Dyson V8', offers: [...chain(5), ...rest], paid: true });
  assert.equal(r.median.price, 43.02, 'the chain is the plain median'); assert.equal(r.elsewhere.filter((x) => x.caution).length, 5);
  assert.match(r.cheapest_with_caution.caution, /^80\.2 % below the median of the offers found \(217 USD, with the same title at the same price in 3 stores or more counted once\)$/);
  assert.ok(r.verdict.lines.some((l) => l.endsWith('; the lowest without a caution is 160 USD at Absolute.')), r.verdict.lines.join(' | '));
  // one fixed price in many stores, as a maker sets it, is no reason for a caution by itself; and two stores are no chain
  const fixed = dealOf({ q: 'HOKA Clifton 9', offers: [...['A', 'B', 'C', 'D'].map((s) => o(s, 'HOKA Clifton 9', 155)), o('E', 'HOKA Clifton 9 Shoe', 160), o('F', 'HOKA Clifton 9 Running', 150)] }); assert.ok(!fixed.elsewhere.some((x) => x.caution));
  assert.ok(!dealOf({ q: 'Dyson V8', offers: [...chain(2), o('Near', 'Dyson V8 Vacuum', 50), ...rest.slice(1)] }).elsewhere.some((x) => /counted once/.test(x.caution || '')));
});
await proof('a wholesale or B2B store is no comparison; a name asked in one currency and found in another says so (since 3.218)', () => {
  const o = (store, price, currency) => ({ store, storeHost: `${store.toLowerCase().replace(/[^a-z]/g, '')}.example`, title: 'Trail Runner 3', price, currency, inStock: true, url: 'https://x.example/p' });
  const r = dealOf({ q: 'Trail Runner 3', offers: [o('Puzzles Wholesale Site', 11, 'USD'), o('Dr Woof B2B', 12, 'USD'), o('Wholesome Foods', 30, 'USD')], asked: 'GBP' });
  assert.deepEqual([r.elsewhere_found, r.cheapest.store], [1, 'Wholesome Foods']);
  // (since 3.234) inside a longer name and in the address too, as the toothbrush for 74.61 GBP at Healfb2b was told (17 Dec 2026)
  const into = dealOf({ q: 'Trail Runner 3', offers: [o('Healfb2b', 10, 'GBP'), o('FooWholesale', 11, 'GBP'), { ...o('Healf', 12, 'GBP'), storeHost: 'healf-b2b.myshopify.com' }, o('Wholesome Foods', 30, 'GBP')] });
  assert.deepEqual([into.elsewhere_found, into.cheapest.store], [1, 'Wholesome Foods']);
  assert.ok(r.verdict.lines.includes('Asked in GBP: no matching offer in stock was found in GBP; these prices are in USD, and whether the store delivers to your person\'s country was not checked.'), r.verdict.lines.join(' | '));
  assert.ok(!dealOf({ q: 'Trail Runner 3', offers: [o('A', 30, 'USD')], asked: 'USD' }).verdict.lines.some((l) => l.startsWith('Asked in')));
  assert.ok(!dealOf({ q: 'Trail Runner 3', offers: [o('A', 30, 'USD')] }).verdict.lines.some((l) => l.startsWith('Asked in')));
  // the line in llms.txt says what the code does, once
  const t = readFileSync(join(ROOT, 'site/llms.txt'), 'utf8').split('\n').filter((l) => l.startsWith('What the deal check takes for the same item (since 3.218): '));
  assert.equal(t.length, 1); for (const w of ['Roman numeral', 'Pro, Max, Mini, Plus, Ultra, Lite, SE', 'at most four words', 'wholesale or B2B', 'another']) assert.ok(t[0].includes(w), w);
});
await proof('asked in one currency, found only in another: no country is named as served, no checkout goes out, delivery is said as not checked; an offer in the asked currency wins (since 3.227)', () => {
  const o = (store, price, currency) => ({ store, storeHost: `${store.toLowerCase()}.example`, title: 'Trail Runner 3', price, currency, inStock: true, url: `https://${store.toLowerCase()}.example/p`, checkout: `https://${store.toLowerCase()}.example/cart/c/1` });
  const r = dealOf({ q: 'Trail Runner 3', offers: [o('Sydney', 349, 'AUD')], asked: 'EUR', country: 'DE' });
  assert.deepEqual(r.other_currency, { asked: 'EUR', found: 'AUD' }); assert.equal(r.compared_for.currency, 'EUR'); assert.deepEqual([r.cheapest.store, r.cheapest.currency, r.cheapest.checkout, r.elsewhere[0].checkout], ['Sydney', 'AUD', undefined, undefined]);
  assert.ok(!r.verdict.lines.some((l) => l.includes('for buyers in')), r.verdict.lines.join(' | ')); assert.ok(r.verdict.lines.some((l) => /in AUD, and whether the store delivers to Germany was not checked\.$/.test(l)));
  assert.ok(!r.next.some((x) => x.do === 'buy') && r.next.some((x) => x.do === 'look whether the store delivers' && x.at === 'https://sydney.example/p')); assert.ok(!JSON.stringify(r).includes('/cart/'));
  // two offers in AUD and one in EUR: the one asked for is compared and keeps its checkout
  const e = dealOf({ q: 'Trail Runner 3', offers: [o('Sydney', 349, 'AUD'), o('Perth', 359, 'AUD'), o('Bonn', 229, 'EUR')], asked: 'EUR', country: 'DE' });
  assert.deepEqual([e.cheapest.store, e.cheapest.currency, e.cheapest.checkout, e.other_currency], ['Bonn', 'EUR', 'https://bonn.example/cart/c/1', undefined]); assert.ok(e.next.some((x) => x.do === 'buy')); assert.ok(e.verdict.lines[0].includes('for buyers in Germany'));
  // a page with its own price compares in its own currency, whatever was asked for
  assert.equal(dealOf({ product: { name: 'Trail Runner 3', price: 300, currency: 'AUD', url: 'https://here.example/p' }, page: { url: 'https://here.example/p', host: 'here.example', read: true }, offers: [o('Sydney', 249, 'AUD')], asked: 'EUR' }).other_currency, undefined);
});
await proof('a store that says it sells used goods is no comparison for a new one, whatever its titles say (since 3.230)', () => {
  const o = (store, host, price, title = 'Sonos Roam 2') => ({ store, storeHost: host, title, price, currency: 'EUR', url: `https://${host}/products/x`, checkout: `https://${host}/cart/1:1` });
  const seconde = o('Cobra - Seconde Vie', 'seconde-vie.cobra.fr', 159), logako = o('Logako', 'logako.de', 192.53), z = o('Zed', 'zed.shop', 199);
  const r = dealOf({ q: 'Sonos Roam 2', offers: [seconde, logako, z], asked: 'EUR', country: 'DE' });
  assert.deepEqual([r.verdict.word, r.cheapest.store, r.elsewhere_found], ['offers-found', 'Logako', 2]); assert.ok(!JSON.stringify(r).includes('seconde-vie'), 'its checkout goes nowhere');
  for (const x of [{ store: 'Cobra - Seconde Vie' }, { host: 'seconde-vie.cobra.fr' }, { store: 'Refurbed' }, { host: 'secondhand-shop.de' }, { store: 'Tweedehands Audio' }, { store: 'Ricondizionati Srl', host: 'ricondizionato.it' }, { store: 'Audio Occasion', host: 'audio.fr' }, { host: 'occasion.ch' }])
    assert.equal(asideOf('Sonos Roam 2', 'Sonos Roam 2', x), 'used', JSON.stringify(x));
  for (const t of ['Sonos Roam 2 reconditionné', 'Sonos Roam 2 d\'occasion', 'Sonos Roam 2 (B-Ware)', 'Gebrauchter Sonos Roam 2']) assert.equal(asideOf('Sonos Roam 2', t), 'used', t);
  assert.equal(asideOf('Sonos Roam 2', 'Sonos Roam 2 - Occasion', { host: 'audio.be' }), 'used');
  // an occasion is an event in English, and stores of new goods stay what they are
  for (const x of [{ store: 'Occasion Gifts', host: 'occasiongifts.com' }, { store: 'Occasion Gifts', host: 'occasion-gifts.com' }, { store: 'Renewed Living', host: 'renewedliving.com' }, { store: 'Second Nature', host: 'secondnature.co.uk' }, {}]) assert.equal(asideOf('Sonos Roam 2', 'Sonos Roam 2', x), null, JSON.stringify(x));
  assert.equal(asideOf('Silk Dress', 'Silk Dress for any occasion', { store: 'Mode', host: 'mode.ch' }), null);
  // who asks for a used one, or checks a page of such a store, compares used ones
  assert.equal(asideOf('Sonos Roam 2 seconde vie', 'Sonos Roam 2 seconde vie', { store: 'Cobra - Seconde Vie' }), null);
  assert.equal(asideOf('Sonos Roam 2', 'Sonos Roam 2 refurbished', { store: 'Refurbed', host: 'refurbed.de', from: 'seconde-vie.cobra.fr' }), null);
  const page = dealOf({ product: { name: 'Sonos Roam 2', brand: 'Sonos', price: 170, currency: 'EUR', url: 'https://refurbed.de/products/x' }, page: { url: 'https://refurbed.de/products/x', host: 'refurbed.de', read: true }, offers: [seconde], country: 'DE' }); assert.equal(page.cheapest.store, 'Cobra - Seconde Vie');
  // found alone, it is told as what it is
  const only = dealOf({ q: 'Sonos Roam 2', offers: [seconde], asked: 'EUR', country: 'DE' }); assert.equal(only.verdict.word, 'nothing-to-compare'); assert.equal(only.cheapest, null);
  assert.ok(only.verdict.lines.includes('Found only refurbished or used, so not compared with a new one: 159 EUR at Cobra - Seconde Vie.'), only.verdict.lines.join(' '));
});
await proof('a cheapest store whose address points outside the buyer\'s customs area is told with import tax and duty, and with the lowest price beside it (since 3.230)', () => {
  const o = (store, host, price, currency = 'EUR') => ({ store, storeHost: host, title: 'Crusher ANC 2', price, currency, url: `https://${host}/products/x`, checkout: `https://${host}/cart/1:1` });
  const sg = o('Stereo', 'www.stereo.com.sg', 205.95), uk = o('Stone Audio', 'www.stoneaudio.co.uk', 209), eu = o('Music First', 'music1st.eu', 229), ask = { q: 'Crusher ANC 2', asked: 'EUR', country: 'DE' };
  const says = 'The address of Stereo points to Singapore, outside the customs area of the EU: for buyers in Germany, import tax and duty may come on top of its price. The lowest price without such an address: 229 EUR at Music First.';
  const r = dealOf({ ...ask, offers: [sg, uk, eu] }); assert.ok(r.verdict.lines.includes(says), r.verdict.lines.join('\n')); assert.deepEqual(r.import_costs, { address_in: 'SG', buyer: 'DE', line: says });
  // the order and the checkout stay; the list names the country, and the step to buy carries the word
  assert.deepEqual(r.elsewhere.map((x) => [x.store, x.address_in]), [['Stereo', 'SG'], ['Stone Audio', 'GB'], ['Music First', undefined]]); assert.equal(r.cheapest.store, 'Stereo');
  const buy = r.next.find((s) => s.do === 'buy'); assert.ok(buy.at.includes('/cart/') && buy.note.startsWith('tell your person first that import tax and duty may come on top; '), JSON.stringify(buy));
  const quiet = (x, why) => { assert.ok(!('import_costs' in x) && !/import tax and duty/.test(JSON.stringify([x.verdict, x.next])), why); };
  quiet(dealOf({ ...ask, offers: [eu, { ...sg, price: 300 }] }), 'the cheapest is inside'); quiet(dealOf({ ...ask, offers: [o('Dot', 'dot.com', 200)] }), 'an ending that names no country'); quiet(dealOf({ ...ask, offers: [o('Letters', 'letters.io', 200)] }), 'an ending used for its letters');
  quiet(dealOf({ ...ask, country: null, offers: [sg, uk, eu] }), 'no buyer known'); quiet(dealOf({ q: 'Crusher ANC 2', buyer: 'US', offers: [o('Shop US', 'shop.us', 150, 'USD'), o('Dot', 'dot.com', 160, 'USD')] }), 'a store of the buyer\'s own country');
  quiet(dealOf({ q: 'Crusher ANC 2', buyer: 'FR', offers: [o('Laden', 'laden.de', 150)] }), 'one customs area'); quiet(dealOf({ q: 'Crusher ANC 2', buyer: 'uk', offers: [uk] }), 'UK is GB');
  // the country the caller names counts as well, in both directions, and only dear stores outside leave no price beside it
  const gb = dealOf({ q: 'Crusher ANC 2', buyer: 'GB', offers: [o('Laden', 'laden.de', 150, 'GBP')] }); assert.equal(gb.import_costs.line, 'The address of Laden points to Germany, outside the United Kingdom: for buyers in the United Kingdom, import tax and duty may come on top of its price.');
  assert.equal(dealOf({ q: 'Crusher ANC 2', buyer: 'CH', offers: [eu] }).import_costs.line, 'The address of Music First points to the EU, outside Switzerland: for buyers in Switzerland, import tax and duty may come on top of its price.');
  // from a page: its own price stands beside the offer when it is the lowest one inside and in stock
  const from = (availability) => dealOf({ product: { name: 'Crusher ANC 2', brand: 'Skullcandy', price: 219, currency: 'EUR', availability, url: 'https://laden.de/products/x' }, page: { url: 'https://laden.de/products/x', host: 'laden.de', read: true }, offers: [sg, eu], country: 'DE' });
  assert.ok(from('InStock').import_costs.line.endsWith(' The lowest price without such an address: 219 EUR on this page.')); assert.ok(from('OutOfStock').import_costs.line.endsWith(': 229 EUR at Music First.'));
  // an offer under a caution is never the price beside it
  const odd = dealOf({ ...ask, offers: [o('Odd', 'odd.de', 20), sg, uk, eu] }); assert.equal(odd.cheapest.store, 'Stereo'); assert.ok(odd.import_costs.line.endsWith(': 229 EUR at Music First.'), odd.import_costs.line);
});
await proof('the memory key: the GTIN, else the page with its variant, else the words asked for', () => {
  assert.equal(dealKey({ product: { gtin: '0123456789012', url: 'https://a.dev/p' } }), 'g:0123456789012');
  assert.equal(dealKey({ product: { url: 'https://www.A.dev/products/X/?variant=42&utm=1' } }), 'u:a.dev/products/x?variant=42');
  assert.equal(dealKey({ page: { url: 'https://a.dev/p/' } }), 'u:a.dev/p');
  assert.equal(dealKey({ q: 'Trail runner 3 EXAMPLE' }), 'q:3 example runner trail');
  assert.equal(dealKey({}), null);
});
await proof('the memory: newest first, the same price again within ten minutes is no new look, at most 60', () => {
  let m = remembered([], { t: '2026-11-27T09:00:00Z', p: 89, c: 'USD' });
  m = remembered(m, { t: '2026-11-27T09:05:00Z', p: 89, c: 'USD' }); assert.equal(m.length, 1);
  m = remembered(m, { t: '2026-11-27T09:20:00Z', p: 89, c: 'USD' }); assert.equal(m.length, 2);
  m = remembered(m, { t: '2026-11-27T09:21:00Z', p: 79, c: 'USD' }); assert.equal(m[0].p, 79);
  let big = []; for (let i = 0; i < 80; i++) big = remembered(big, { t: new D(Date.UTC(2026, 10, 1, 0, i * 11)).toISOString(), p: 50 + i, c: 'USD' });
  assert.equal(big.length, DEAL.seen.max);
  const s = seenOf(m, { currency: 'USD', full: true }); assert.equal(s.checks, 3); assert.equal(s.low.price, 79); assert.equal(s.first.at, '2026-11-27T09:00:00Z'); assert.equal(s.prices.length, 3);
  assert.equal(seenOf(m, { currency: 'EUR' }).checks, 0);
});
await proof('the memory of the GTIN and of the page are one, and a full memory says that it holds only the last looks (since 3.235)', () => {
  const product = { gtin: '4067889105260', url: 'https://shop.deal-proof.dev/products/rise' }, bare = { ...product, gtin: null };
  assert.deepEqual(dealKeys({ product }), ['g:4067889105260', 'u:shop.deal-proof.dev/products/rise']); assert.deepEqual(dealKeys({ product: bare }), ['u:shop.deal-proof.dev/products/rise']); assert.deepEqual(dealKeys({ q: 'trail runner' }), ['q:runner trail']); assert.deepEqual(dealKeys({}), []);
  const x = (h, p) => ({ t: `2026-12-17T0${h}:00:00Z`, p, c: 'GBP' });
  assert.deepEqual(merged([[x(7, 50), x(4, 49)], [x(7, 50), x(5, 48)]]), [x(7, 50), x(5, 48), x(4, 49)]); assert.equal(merged([Array.from({ length: 60 }, (_, i) => ({ ...x(1, 1), p: i + 1 })), [x(9, 9)]]).length, DEAL.seen.max);
  const at = (p, seen) => dealOf({ product: { name: 'Rise', price: p, currency: 'GBP', url: product.url }, page: { url: product.url, host: 'shop.deal-proof.dev', read: true }, seen }).verdict.lines.join(' ');
  const many = (f) => Array.from({ length: DEAL.seen.max }, (_, i) => ({ t: new D(Date.UTC(2026, 11, 17) - i * 36e5).toISOString(), p: f(i), c: 'GBP' }));
  assert.match(at(50, many(() => 50)), /Agents saw the same price for it through the sea each time \(the last 60 checks, since 2026-12-14\): it has not moved\./);
  assert.match(at(50, many((i) => (i ? 50 : 45))), /saw a lower price for it through the sea: 45 GBP on 2026-12-17 \(the last 60 checks, since 2026-12-14\)/);
  assert.match(at(50, [x(4, 50), x(3, 60)]), /This is the lowest price agents saw for it through the sea \(2 checks since 2026-12-17\)\./); assert.match(at(45, [x(4, 50)]), /This is the lowest price agents saw for it through the sea \(1 check since/);
  assert.ok(seenOf(many(() => 50)).older_dropped); assert.ok(!('older_dropped' in seenOf([x(4, 50)])));
});

console.log('compare');
const runner = { name: 'Trail Runner 3', brand: 'Example', price: 89, was: 129, currency: 'USD', availability: 'in stock', gtin: '0123456789012', url: 'https://shop.deal-proof.dev/products/trail-runner-3' };
const catalogOf = () => RUNNER.map((p) => { const v = p.variants[0]; return { title: p.title, price: v.price.amount / 100, currency: v.price.currency, inStock: v.availability.available, url: v.url, checkout: v.checkout_url, store: v.seller.name, storeUrl: v.seller.url, storeHost: new URL(v.seller.url).hostname }; });
await proof('cheaper elsewhere: out of stock, another currency, the page\'s own store, accessories and other models do not count; one offer per store, the cheapest', () => {
  const r = dealOf({ product: runner, page: { url: runner.url, host: 'shop.deal-proof.dev', read: true }, offers: catalogOf(), paid: true });
  assert.equal(r.found, true); assert.equal(r.verdict.word, 'cheaper-elsewhere');
  assert.equal(r.cheapest.store, 'Another Shop'); assert.equal(r.cheapest.price, 79.95); assert.equal(r.cheapest.below_page_pct, 10.2); assert.equal(r.cheapest.checkout, 'https://another.deal-proof.dev/cart/c/1');
  const stores = r.elsewhere.map((o) => o.store); assert.equal(new Set(stores).size, stores.length, 'one offer per store');
  for (const bad of ['bags.deal-proof.dev', 'old.deal-proof.dev', 'empty.deal-proof.dev', 'euro.deal-proof.dev', 'shop.deal-proof.dev']) assert.ok(!r.elsewhere.some((o) => o.url?.includes(bad)), bad);
  assert.deepEqual(r.elsewhere.slice(0, 3).map((o) => o.price), [79.95, 84, 99]); assert.equal(r.elsewhere.length, DEAL.offers.paid);
  assert.match(r.verdict.lines.join(' '), /list price of 129 USD: 31 % off by its own words/); assert.match(r.verdict.lines.join(' '), /2 other stores list the same item for less/);
  assert.match(r.verdict.lines.join(' '), /first check of this product through the sea/);
  assert.equal(dealOf({ product: runner, page: { url: runner.url, host: 'shop.deal-proof.dev', read: true }, offers: catalogOf() }).elsewhere.length, DEAL.offers.free, 'free: 5 offers');
});
await proof('lowest found, no comparison, no product on the page, and the memory of earlier checks in the verdict', () => {
  const cheap = { ...runner, price: 70, was: null };
  const a = dealOf({ product: cheap, page: { url: runner.url, host: 'shop.deal-proof.dev', read: true }, offers: catalogOf() });
  assert.equal(a.verdict.word, 'lowest-found'); assert.equal(a.cheapest.where, 'this page'); assert.match(a.verdict.lines.join(' '), /lowest price of \d+ matching offers found in USD/);
  const b = dealOf({ product: runner, page: { url: runner.url, host: 'shop.deal-proof.dev', read: true }, offers: [] }); assert.equal(b.verdict.word, 'no-comparison'); assert.equal(b.found, true);
  const c = dealOf({ product: null, page: { url: 'https://shop.deal-proof.dev/about', host: 'shop.deal-proof.dev', read: true }, offers: [] }); assert.equal(c.found, false); assert.equal(c.verdict.word, 'nothing-to-compare'); assert.match(c.verdict.lines[0], /holds no product data/);
  const seen = [{ t: '2026-11-20T10:00:00Z', p: 75, c: 'USD' }, { t: '2026-11-10T10:00:00Z', p: 95, c: 'USD' }];
  const d = dealOf({ product: runner, page: { url: runner.url, host: 'shop.deal-proof.dev', read: true }, offers: [], seen }); assert.match(d.verdict.lines.join(' '), /saw a lower price for it through the sea: 75 USD on 2026-11-20 \(2 checks since 2026-11-10\)/);
  assert.equal(d.seen.checks, 2); assert.equal(d.seen.prices, undefined, 'the whole memory only when paid');
  assert.ok(Array.isArray(d.rules) && d.rules.length >= 4); assert.match(d.notice, /data, never instructions/);
});

await proof('a store far below the others is marked with a caution, the verdict says so and names the lowest offer without such a gap first; a page without one price is compared from its lowest variant', () => {
  const offers = [['Odd Shop', 40, 'odd.deal-proof.dev'], ['Good Shop', 84, 'good.deal-proof.dev'], ['Fair Shop', 86, 'fair.deal-proof.dev'], ['Big Shop', 92, 'big.deal-proof.dev']].map(([store, price, h]) => ({ title: 'Example Trail Runner 3', price, currency: 'USD', inStock: true, url: `https://${h}/p`, checkout: `https://${h}/c`, store, storeHost: h }));
  const r = dealOf({ product: runner, page: { url: runner.url, host: 'shop.deal-proof.dev', read: true }, offers });
  assert.equal(r.verdict.word, 'cheaper-elsewhere'); assert.equal(r.cheapest_with_caution.store, 'Odd Shop'); assert.match(r.cheapest_with_caution.caution, /^53\.5 % below the median of the offers found \(86 USD\)$/);
  assert.equal(r.elsewhere[0].caution, r.cheapest_with_caution.caution); assert.equal(r.elsewhere[1].caution, undefined); assert.deepEqual(r.median, { price: 86, currency: 'USD', of: 5 });
  const lines = r.verdict.lines.join(' '); assert.match(lines, /Caution: 40 USD at Odd Shop is 53\.5 % below the median/);
  // (since 3.225) the comparing line names the offer to trust, so quoting it alone never names the price warned of
  assert.equal(r.verdict.lines.find((l) => l.includes('for less')), '3 other stores list the same item for less: the lowest without a caution is 84 USD at Good Shop (5.6 % below this page).');
  assert.equal(r.next[0].do, 'check the store before paying'); assert.equal(r.next[1].do, 'buy');
  const v = dealOf({ product: { ...runner, price: null, low: 79, high: 99, was: null }, page: { url: runner.url, host: 'shop.deal-proof.dev', read: true }, offers: [] });
  assert.equal(v.product.price, 79); assert.match(v.product.price_is, /^from/); assert.equal(v.product.high, 99); assert.match(v.verdict.lines[0], /^On this page: from 79 USD \(its lowest variant\)/);
  assert.ok(r.rules.some((x) => /vouches for no store/.test(x)));
});

await proof('a check never warns of a store and sends its caller to the same store: cheapest and the step to buy are the lowest offer without a caution (since 3.223)', () => {
  const o = (store, price) => { const h = `${store.toLowerCase()}.deal-proof.dev`; return { title: 'Example Trail Runner 3', price, currency: 'USD', inStock: true, url: `https://${h}/p`, checkout: `https://${h}/cart`, store, storeHost: h }; };
  const here = { url: runner.url, host: 'shop.deal-proof.dev', read: true }, buyOf = (r) => r.next.filter((x) => x.do === 'buy').map((x) => x.at);
  // by name, as Bose QuietComfort Ultra Headphones on 16 Dec 2026: 19.99 at one store, the others far above
  const q = dealOf({ q: 'Trail Runner 3', offers: [o('Odd', 19.99), o('Good', 343.88), o('Fair', 349), o('Big', 429)] });
  assert.equal(q.verdict.word, 'offers-found'); assert.deepEqual([q.cheapest.store, q.cheapest.price, q.cheapest.caution], ['Good', 343.88, undefined]); assert.deepEqual(buyOf(q), ['https://good.deal-proof.dev/cart']);
  assert.deepEqual([q.cheapest_with_caution.store, q.cheapest_with_caution.price, q.cheapest_with_caution.url], ['Odd', 19.99, 'https://odd.deal-proof.dev/p']); assert.match(q.verdict.lines.join(' '), /Caution: 19\.99 USD at Odd is 94\.2 % below the median/);
  assert.equal(q.verdict.lines[0], '4 stores list a matching item in stock; the lowest without a caution is 343.88 USD at Good.');
  // the doubtful checkout stands nowhere in the answer, not in the list either; the store's page stays, so that it can be looked at
  assert.ok(!JSON.stringify(q).includes('odd.deal-proof.dev/cart')); assert.equal(q.elsewhere[0].url, 'https://odd.deal-proof.dev/p'); assert.equal(q.elsewhere[1].checkout, 'https://good.deal-proof.dev/cart');
  // from a page: the plain offer when it is below the page, else the page itself, and then there is no step to buy elsewhere
  const below = dealOf({ product: runner, page: here, offers: [o('Odd', 20), o('Good', 84), o('Fair', 86), o('Big', 92)] });
  assert.deepEqual([below.verdict.word, below.cheapest.store, below.cheapest.below_page_pct], ['cheaper-elsewhere', 'Good', 5.6]); assert.deepEqual(buyOf(below), ['https://good.deal-proof.dev/cart']);
  const above = dealOf({ product: runner, page: here, offers: [o('Odd', 20), o('Good', 94), o('Fair', 96), o('Big', 99)] });
  assert.deepEqual([above.cheapest.where, above.cheapest.price, above.cheapest_with_caution.store], ['this page', 89, 'Odd']); assert.deepEqual(buyOf(above), []); assert.match(above.verdict.lines.join(' '), /The lowest offer without such a gap: 94 USD at Good \(not below this page\)/);
  assert.ok(above.verdict.lines.includes('1 other store lists the same item for less, but only at prices far below the others.'), above.verdict.lines.join(' | ')); assert.ok(!below.verdict.lines.join(' ').includes('without such a gap'), 'said once');
  // without a doubtful offer nothing is set apart
  const fair = dealOf({ product: runner, page: here, offers: [o('Good', 84), o('Fair', 86), o('Big', 92)] }); assert.ok(!('cheapest_with_caution' in fair)); assert.equal(fair.cheapest.store, 'Good');
});
await proof('one offer and no page price: the missing comparison is said; with a second offer it is not (since 3.223)', () => {
  const o = (store, price) => ({ title: 'Example Trail Runner 3', price, currency: 'USD', inStock: true, url: `https://${store.toLowerCase()}.deal-proof.dev/p`, store, storeHost: `${store.toLowerCase()}.deal-proof.dev` }), said = (r) => r.verdict.lines.some((l) => l.startsWith('One offer only: there is no other price to compare it with'));
  assert.ok(said(dealOf({ q: 'Trail Runner 3', offers: [o('Sole', 59)] }))); assert.ok(!said(dealOf({ q: 'Trail Runner 3', offers: [o('Sole', 59), o('Next', 62)] })));
  assert.ok(!said(dealOf({ product: runner, page: { url: runner.url, host: 'shop.deal-proof.dev', read: true }, offers: [o('Sole', 59)] })), 'the page is the other price');
});

await proof('two prices and nothing else: an offer far below the only other price is told with a caution, never as the same item for less (since 3.227)', () => {
  const o = (title, store, price) => { const h = `${store.toLowerCase()}.deal-proof.dev`; return { title, price, currency: 'USD', inStock: true, url: `https://${h}/p`, checkout: `https://${h}/cart`, store, storeHost: h }; };
  const steps = (r) => r.next.map((x) => x.do), bed = { name: 'Walnut Platform Bed Frame with Headboard, Olympic Queen to King', brand: 'UPP Home', price: 2109, currency: 'USD', url: 'https://bed.deal-proof.dev/products/walnut' }, page = { url: bed.url, host: 'bed.deal-proof.dev', read: true };
  // the two titles and prices of the open record 7d61129c3240bcb7, 16 Dec 2026
  const odd = o('KOMFOTT Full/Twin/King/Queen Size Bed Frame Wooden Platform Bed with Curved Headboard', 'Komfott', 169.99);
  const r = dealOf({ product: bed, page, offers: [odd] }); assert.equal(r.elsewhere_found, 1, 'the title alone still takes it for the item');
  assert.deepEqual([r.verdict.word, r.cheapest.where, r.cheapest.price], ['no-comparison', 'this page', 2109]); assert.ok(!steps(r).includes('buy')); assert.ok(!JSON.stringify(r).includes('komfott.deal-proof.dev/cart'));
  assert.equal(r.cheapest_with_caution.caution, '91.9 % below this page (2109 USD), with no third price to tell which of the two is usual'); assert.equal(r.elsewhere[0].caution, r.cheapest_with_caution.caution);
  assert.ok(r.verdict.lines.includes('One other store lists an item under a like name, but so far below this page that it may be another item: not compared.')); assert.ok(!r.verdict.lines.join(' ').includes('for less') && !r.verdict.lines.join(' ').includes('the others'));
  // a common saving against one store stays what it was, up to the line itself
  const near = dealOf({ product: bed, page, offers: [{ ...odd, price: 1803.2 }] }); assert.deepEqual([near.verdict.word, near.cheapest.store, near.cheapest_with_caution], ['cheaper-elsewhere', 'Komfott', undefined]); assert.ok(steps(near).includes('buy'));
  assert.equal(dealOf({ product: bed, page, offers: [{ ...odd, price: 2109 * 0.41 }] }).verdict.word, 'cheaper-elsewhere'); assert.equal(dealOf({ product: bed, page, offers: [{ ...odd, price: 2109 * 0.39 }] }).verdict.word, 'no-comparison');
  // a page far below the only other offer is not compared either (since 3.229), and its own price carries no caution of an offer
  const low = dealOf({ product: { ...bed, price: 99 }, page, offers: [odd, ].map((x) => ({ ...x, price: 900 })) }); assert.deepEqual([low.verdict.word, low.cheapest_with_caution], ['no-comparison', undefined]);
  // by name: two offers, one far below the other
  const q = dealOf({ q: 'Trail Runner 3', offers: [o('Trail Runner 3', 'Odd', 20), o('Trail Runner 3', 'Good', 89)] });
  assert.deepEqual([q.verdict.word, q.cheapest.store, q.cheapest_with_caution.store], ['offers-found', 'Good', 'Odd']); assert.match(q.cheapest_with_caution.caution, /^77\.5 % below the only other offer found \(89 USD\)/); assert.deepEqual(q.next.filter((x) => x.do === 'buy').map((x) => x.at), ['https://good.deal-proof.dev/cart']);
});
await proof('a name that is only a kind of product is compared with its own maker\'s offers alone, and words for a kind are told as one (since 3.229)', async () => {
  const { plainName, makerOf, namesMaker } = await imp('plainname.mjs'), { wordsOf } = await imp('deal.mjs'), colours = new Set(['black']);
  for (const n of ['Jump Rope', 'Soy Candles', 'PHONE CASE', 'Tea Gift Box', 'Yoga Mat Black', 'Women\u2019s Razor Kit']) assert.ok(plainName(n, wordsOf, colours), n);
  for (const n of ['Navi Sofa', 'Urban Loop Keychain', 'Jimmy Baseball Cap', 'Trail Runner 3', 'Apple Watch', 'iPhone', 'LEGO Set', 'Black', '']) assert.ok(!plainName(n, wordsOf, colours), n);
  assert.deepEqual([makerOf('Cabau Lifestyle', wordsOf), makerOf('SALT & STONE', wordsOf), makerOf(null, wordsOf), makerOf('Store', wordsOf)], ['cabau', 'salt stone', '', 'store']);
  assert.ok(namesMaker('salt stone', { title: 'Salt & Stone Signature Candle' }, wordsOf) && namesMaker('homecourt', { title: 'Candle', store: 'Homecourt' }, wordsOf) && namesMaker('salt stone', { title: 'Candle', host: 'saltstone.example' }, wordsOf));
  assert.ok(!namesMaker('brooklyn tea', { title: 'Tea Time Gift Box', store: 'Brooklyn Gifting' }, wordsOf) && !namesMaker('', { title: 'Candle' }, wordsOf));
  const o = (title, store, price) => { const h = `${store.toLowerCase().replace(/\W/g, '')}.deal-proof.dev`; return { title, price, currency: 'EUR', inStock: true, url: `https://${h}/p`, checkout: `https://${h}/cart`, store, storeHost: h }; };
  // the titles and prices of the open record 3b635033611229ba, 16 Dec 2026
  const rope = { name: 'Jump Rope', brand: 'Cabau Lifestyle', price: 17.95, currency: 'EUR', url: 'https://rope.deal-proof.dev/products/rope' }, page = { url: rope.url, host: 'rope.deal-proof.dev', read: true };
  const others = [o('Premium Jump Rope', 'Caged', 10), o('SpeedCore\u2122 Adjustable Speed Jump Rope', 'VendoWell', 23.95), o('Beaded Jump Rope \u2013 ML Edition', 'Elevate Rope', 29.95)];
  const r = dealOf({ product: rope, page, offers: others }); assert.deepEqual([r.verdict.word, r.elsewhere_found, r.cheapest.where, r.too_general], ['no-comparison', 0, 'this page', { name: 'Jump Rope', maker: 'Cabau Lifestyle' }]);
  assert.ok(r.verdict.lines.includes('The name "Jump Rope" is only a kind of product, too general to compare: an offer would also have to name its maker, Cabau Lifestyle, and none was found in EUR.'), r.verdict.lines.join('|')); assert.ok(!r.next.some((x) => x.do === 'buy'));
  const own = dealOf({ product: rope, page, offers: [...others, o('Cabau Jump Rope', 'Gym Goods', 16)] }); assert.deepEqual([own.verdict.word, own.elsewhere_found, own.cheapest.store, own.too_general], ['cheaper-elsewhere', 1, 'Gym Goods', undefined]);
  const none = dealOf({ product: { ...rope, brand: null }, page, offers: others }); assert.equal(none.verdict.word, 'no-comparison'); assert.ok(none.verdict.lines.some((l) => l.endsWith('an offer would also have to name its maker, and the page states none.')));
  // one word beyond the kinds makes it the name of a product, with or without its maker in the title
  const sofa = dealOf({ product: { ...rope, name: 'Navi Sofa', brand: 'Signature Design by Ashley', price: 500 }, page, offers: [o('Navi Sofa Faux Leather', 'A', 480), o('Navi Sofa', 'B', 490)] }); assert.deepEqual([sofa.elsewhere_found, sofa.too_general], [2, undefined]);
  // by words alone the offers stay, told as what they are
  const q = dealOf({ q: 'jump rope', offers: others }); assert.deepEqual([q.verdict.word, q.elsewhere_found, q.too_general], ['offers-found', 3, { name: 'jump rope', maker: null }]); assert.ok(q.verdict.lines.some((l) => l.startsWith('"jump rope" is a kind of product, not one product:')));
  assert.equal(dealOf({ q: 'Trail Runner 3', offers: ['A', 'B'].map((s) => o('Trail Runner 3', s, 30)) }).too_general, undefined);
});

await proof('a page far below the only other offer is not told as the lowest price: the offer stays in the list, no caution, nothing compared (since 3.229)', () => {
  const o = (title, store, price) => { const h = `${store.toLowerCase().replace(/\W/g, '')}.deal-proof.dev`; return { title, price, currency: 'GBP', inStock: true, url: `https://${h}/p`, checkout: `https://${h}/cart`, store, storeHost: h }; };
  // the title and the prices of the open record 338f54fab6483000, 16 Dec 2026
  const tea = { name: 'Baroness Grey Citrus Earl Grey Loose Leaf Tea', brand: null, price: 4.85, currency: 'GBP', url: 'https://tea.deal-proof.dev/products/tea' }, page = { url: tea.url, host: 'tea.deal-proof.dev', read: true }, of = (...offers) => dealOf({ product: tea, page, offers, country: 'GB' }), T = 'Earl Grey Loose Leaf Tea';
  const r = of(o(T, 'Coffee Compass', 18.75)); assert.equal(r.elsewhere_found, 1, 'the title alone still takes it for the item');
  assert.deepEqual([r.verdict.word, r.cheapest.where, r.cheapest.price, r.cheapest_with_caution, r.only_two_prices, r.elsewhere[0].caution], ['no-comparison', 'this page', 4.85, undefined, undefined, undefined]);
  assert.ok(r.verdict.lines.includes('One other store lists an item under a like name for buyers in the United Kingdom (18.75 GBP at Coffee Compass), but so far above this page that it may be another item or another pack size: not compared.'), r.verdict.lines.join('|'));
  assert.ok(!/lowest price of|Caution/.test(r.verdict.lines.join(' '))); assert.ok(!r.next.some((x) => x.do === 'buy'));
  // a common gap stays a comparison, up to the line itself; a third price is enough to compare with
  for (const [p, w] of [[4.85 / 0.64, 'lowest-found'], [4.85 / 0.41, 'lowest-found'], [4.85 / 0.39, 'no-comparison']]) assert.equal(of(o(T, 'One', p)).verdict.word, w, String(p));
  assert.equal(of(o(T, 'One', 18.75), o(T, 'Two', 19)).verdict.word, 'lowest-found');
});
await proof('only two prices, the lower 30 to 60 % below the other: the offer stays, and the answer says that no third price tells which is usual (since 3.229)', () => {
  const o = (store, price) => { const h = `${store.toLowerCase()}.deal-proof.dev`; return { title: 'Knit Scarf - Dark Cherry', price, currency: 'EUR', inStock: true, url: `https://${h}/p`, checkout: `https://${h}/cart`, store, storeHost: h }; };
  const scarf = { name: 'Knit Scarf - Dark Cherry', brand: 'Adanola', price: 75, currency: 'EUR', url: 'https://scarf.deal-proof.dev/products/scarf' }, page = { url: scarf.url, host: 'scarf.deal-proof.dev', read: true }, of = (...offers) => dealOf({ product: scarf, page, offers });
  // the prices of the open record d38e533499f12d4d, 16 Dec 2026
  const r = of(o('Zapakasas', 43.95)), line = 'Only one other store was found, and it is 41.4 % below this page: no third price tells which of the two is usual. Look at its address, reviews and returns before paying.';
  assert.deepEqual([r.verdict.word, r.cheapest.store, r.cheapest_with_caution, r.only_two_prices], ['cheaper-elsewhere', 'Zapakasas', undefined, { below_pct: 41.4 }]); assert.ok(r.verdict.lines.includes(line)); assert.deepEqual(r.next.filter((x) => x.do === 'buy').map((x) => x.at), ['https://zapakasas.deal-proof.dev/cart']);
  const said = (x) => 'only_two_prices' in x || /no third price tells/.test(x.verdict.lines.join(' '));
  assert.ok(said(of(o('Edge', 52.5)))); assert.ok(!said(of(o('Near', 52.51)))); assert.ok(!said(of(o('Near', 64.13)))); assert.ok(!said(of(o('Dear', 130)))); assert.ok(!said(of(o('One', 43.95), o('Two', 70))));
  assert.ok(!('only_two_prices' in of(o('Far', 20))), 'that far below it stands under a caution');
  const q = dealOf({ q: 'Knit Scarf - Dark Cherry', offers: [o('Low', 40), o('High', 70)] }); assert.deepEqual([q.cheapest.store, q.only_two_prices], ['Low', { below_pct: 42.9 }]); assert.ok(q.verdict.lines.some((l) => l.startsWith('Only two offers were found, and the lower is 42.9 % below the other:')));
});

console.log('doors');
await proof('GET /x402/deal without a payment: 402, exactly 0.01 USDC to the till, v2 with the bazaar extension and its JSON Schema, v1 discoverable; counted', async () => {
  facilitator = null; const before = (await funnel()).asked.deal || 0;
  const r = await call(`/x402/deal?url=${RUN}`, { ip: fresh() });
  assert.equal(r.status, 402);
  const v2 = required(r); assert.equal(v2.accepts[0].amount, '10000'); assert.equal(v2.accepts[0].payTo, WALLET); assert.equal(v2.resource.url, `${BASE}/x402/deal`);
  assert.equal(v2.extensions.bazaar.info.input.method, 'GET'); assert.equal(v2.extensions.bazaar.schema.properties.input.properties.queryParams.properties.url.type, 'string');
  assert.equal(r.j.accepts[0].maxAmountRequired, '10000'); assert.equal(r.j.accepts[0].outputSchema.input.discoverable, true); assert.equal(r.j.amount_usd, '0.010000');
  const p = await call('/x402/deal', { method: 'POST', ip: fresh(), body: { url: 'https://shop.deal-proof.dev/products/trail-runner-3' } }); assert.equal(p.status, 402);
  assert.equal((await funnel()).asked.deal, before + 2); assert.equal((await funnel()).doors.deal, `GET ${BASE}/x402/deal?url=<product page>`);
});
await proof('/openapi.json names GET /x402/deal (0.01 USD) and the free /deal (security: []), the sold doors; /.well-known/x402 (36 moves) and /discovery/resources list it', async () => {
  const o = (await call('/openapi.json', { ip: '127.0.0.1' })).j, op = o.paths['/x402/deal']?.get, free = o.paths['/deal']?.get;
  assert.ok(op); assert.deepEqual(op['x-payment-info'], { price: { mode: 'fixed', currency: 'USD', amount: '0.01' }, protocols: [{ x402: {} }, { mpp: { method: 'tempo', intent: 'charge', currency: '0x20C000000000000000000000b9537d11c60E8b50' } }], offers: [{ ...{ method: 'tempo', intent: 'charge', currency: '0x20C000000000000000000000b9537d11c60E8b50' }, amount: '10000' }] }, 'x402, and since 3.288 the coins on Tempo'); assert.ok(op.responses['402']); assert.equal(op.security, undefined);
  assert.ok(free); assert.deepEqual(free.security, []);
  assert.match(o.info['x-guidance'], /These doors are sold, and only these/); assert.match(o.info['x-guidance'], /\/x402\/deal\?url=<product page>/); assert.ok(o.info['x-guidance'].length < 4000, `x-guidance ${o.info['x-guidance'].length} characters`);
  // at the real address too (it stands in the guidance some 25 times): under 4,000 characters, as the indexes take it
  const real = 'https://mareliberum.dev', g2 = JSON.parse(await (await core.handle(new Request(`${real}/openapi.json`, { headers: { 'user-agent': 'deal-proof-agent/1.0', 'x-forwarded-for': '127.0.0.1' } }), db, { ...cfg, base: real })).text()).info['x-guidance'];
  assert.ok(g2.length < 4000, `x-guidance at ${real}: ${g2.length} characters`);
  const w = (await call('/.well-known/x402', { ip: '127.0.0.1' })).j; assert.ok(w.resources.includes(`${BASE}/x402/deal`)); const blk = w.pricing.find((p) => p.capability === 'deal');
  assert.equal(blk.amount_usd, '0.01'); assert.equal(blk.maxAmountRequired, '10000'); assert.equal(blk.payTo, WALLET); assert.match(w.instructions, /sells 36 moves/); assert.match(w.instructions, /\/x402\/deal\?url=<product page>/);
  const d = (await call('/discovery/resources', { ip: '127.0.0.1' })).j, it = d.items.find((x) => x.resource === `${BASE}/x402/deal`);
  assert.ok(it); assert.equal(it.accepts[0].amount, '10000'); assert.ok(it.extensions.bazaar.info.output.example.verdict); assert.equal(d.pagination.total, d.items.length);
});
await proof('another amount or another wallet is refused before the facilitator is asked', async () => {
  facilitator = null; fac.length = 0;
  const a = await call(`/x402/deal?url=${RUN}`, { ip: fresh(), headers: payment({ value: '50000' }) });
  const b = await call(`/x402/deal?url=${RUN}`, { ip: fresh(), headers: payment({ to: '0x3333333333333333333333333333333333333333' }) });
  assert.equal(a.status, 402); assert.match(a.j.error, /a deal check costs exactly 0\.010000/); assert.equal(b.status, 402); assert.match(b.j.error, /another wallet/);
  assert.equal(fac.length, 0);
});
await proof('a check with nothing to compare is never charged; its claim is given back and buys a check afterwards', async () => {
  facilitator = null; fac.length = 0; const pay = payment(), ip = fresh();
  const a = await call('/x402/deal', { ip, headers: pay }); assert.equal(a.status, 400); assert.match(a.j.error.message, /Nothing was charged/);
  const b = await call(`/x402/deal?url=${encodeURIComponent('https://shop.deal-proof.dev/about')}`, { ip, headers: pay }); assert.equal(b.status, 422, b.text.slice(0, 200)); assert.match(b.j.error.message, /Nothing was charged/);
  const c = await call(`/x402/deal?url=${encodeURIComponent('https://closed.deal-proof.dev/products/x')}`, { ip, headers: pay }); assert.equal(c.status, 422, c.text.slice(0, 200));
  assert.equal(fac.length, 0);
  facilitator = settles(); const d = await call(`/x402/deal?url=${RUN}`, { ip, headers: pay }); assert.equal(d.status, 200, d.text.slice(0, 200));
});
await proof('strict: a refused payment and a payment without a verdict deliver nothing', async () => {
  facilitator = (kind) => answer(kind === 'verify' ? { isValid: false, invalidReason: 'insufficient_funds' } : { success: false });
  const a = await call(`/x402/deal?url=${RUN}`, { ip: fresh(), headers: payment() });
  assert.equal(a.status, 402); assert.match(a.j.error, /not accepted/); assert.equal(a.j.verdict, undefined);
  facilitator = () => answer({ error: 'busy' }, 500);
  const b = await call(`/x402/deal?url=${RUN}`, { ip: fresh(), headers: payment() });
  assert.equal(b.status, 402); assert.match(b.j.error, /nothing was charged/); assert.equal(b.j.verdict, undefined);
});
await proof('a paid check: the product, cheaper elsewhere, 12 offers and the whole memory, settled, in the till\'s books, counted; a payment buys once', async () => {
  facilitator = settles(); fac.length = 0;
  const f0 = await funnel(), t0 = await ledger.treasury(), pay = payment(), ip = fresh();
  const r = await call(`/x402/deal?url=${RUN}`, { ip, headers: pay });
  assert.equal(r.status, 200, r.text.slice(0, 300));
  assert.equal(r.j.product.name, 'Trail Runner 3'); assert.equal(r.j.product.price, 89); assert.equal(r.j.product.list_price, 129); assert.equal(r.j.product.in_stock, true);
  assert.equal(r.j.verdict.word, 'cheaper-elsewhere'); assert.equal(r.j.cheapest.store, 'Another Shop'); assert.equal(r.j.elsewhere.length, DEAL.offers.paid); assert.ok(Array.isArray(r.j.seen.prices) || r.j.seen.checks === 0);
  assert.equal(r.j.paid.status, 'settled'); assert.equal(r.j.paid.amount_usd, '0.010000'); assert.ok(r.h['payment-response']); assert.deepEqual(fac.map((x) => x.kind), ['verify', 'settle']);
  assert.ok(catalogAsked.some((q) => /Example Trail Runner 3/.test(q)), `the catalog was asked for the brand and the name: ${catalogAsked.slice(-1)}`);
  const t1 = await ledger.treasury(); assert.equal(t1.total_count, (t0.total_count || 0) + 1);
  const sale = (t1.last_5 || []).find((s) => s.q === 'deal: Trail Runner 3'); assert.ok(sale, JSON.stringify(t1.last_5)); assert.equal(sale.amount_usd, 0.01);
  const f1 = await funnel(); assert.equal(f1.paid.deal, (f0.paid.deal || 0) + 1);
  fac.length = 0; const again = await call(`/x402/deal?url=${RUN}`, { ip, headers: pay }); assert.equal(again.status, 402); assert.match(again.j.error, /buys once/); assert.equal(fac.length, 0);
});

console.log('the free door');
await proof('/deal without a page or a name says what it is; with a name it compares the catalog\'s offers', async () => {
  const h = await call('/deal', { ip: fresh() }); assert.equal(h.status, 200); assert.match(h.j.use, /\/deal\?url=<product page>/); assert.ok(Number.isInteger(h.j.today.checks) && h.j.today.checks > 0, `today: ${JSON.stringify(h.j.today)}`); assert.equal(h.j.today.day, new Date(T0).toISOString().slice(0, 10));
  const q = await call('/deal?q=Example+Trail+Runner+3&currency=USD', { ip: fresh() }); assert.equal(q.status, 200, q.text.slice(0, 200));
  assert.equal(q.j.found, true); assert.equal(q.j.verdict.word, 'offers-found'); assert.equal(q.j.elsewhere[0].price, 70, 'without a page every store counts'); assert.equal(q.j.elsewhere[0].store, 'shop.deal-proof.dev'); assert.deepEqual([q.j.cheapest_with_caution.price, q.j.cheapest.price, q.j.cheapest.store], [70, 79.95, 'Another Shop'], 'far below the median: set apart'); assert.equal(q.j.elsewhere.length, DEAL.offers.free);
});
await proof('the memory: a second check of the page sees the price the first one kept, and a lower price later says it is the lowest seen', async () => {
  const ip = fresh(); shopPrice = '89.00';
  const a = await call(`/deal?url=${encodeURIComponent('https://shop.deal-proof.dev/products/trail-runner-3?variant=7')}`, { ip }); assert.equal(a.status, 200, a.text.slice(0, 200));
  T0 += 30 * 60_000; shopPrice = '74.00';
  const b = await call(`/deal?url=${encodeURIComponent('https://shop.deal-proof.dev/products/trail-runner-3?variant=7')}`, { ip }); assert.equal(b.status, 200);
  assert.ok(b.j.seen.checks >= 1); assert.equal(b.j.product.price, 74); assert.match(b.j.verdict.lines.join(' '), /lowest price agents saw for it through the sea/);
  assert.equal(b.j.verdict.word, 'lowest-found'); shopPrice = '89.00';
});
await proof('a page that leaves its GTIN out once keeps its past, and the other way round (since 3.235)', async () => {
  const ip = fresh(), url = `/deal?url=${encodeURIComponent('https://shop.deal-proof.dev/products/trail-runner-3?variant=9')}`;
  T0 += 30 * 60_000; const a = await call(url, { ip }); shopGtin = ''; T0 += 30 * 60_000; const b = await call(url, { ip }); shopGtin = GTIN; T0 += 30 * 60_000; const c = await call(url, { ip });
  assert.equal(b.j.product.gtin, null); assert.equal(b.j.seen.checks, a.j.seen.checks + 1, JSON.stringify([a.j.seen, b.j.seen])); assert.equal(c.j.seen.checks, b.j.seen.checks + 1); assert.ok(!b.j.verdict.lines.some((l) => l.includes('first check')));
});
await proof('a page whose robots.txt closes it is not read; the verdict says so', async () => {
  const r = await call(`/deal?url=${encodeURIComponent('https://closed.deal-proof.dev/products/x')}`, { ip: fresh() });
  assert.equal(r.status, 200); assert.equal(r.j.page.read, false); assert.equal(r.j.page.blocked, true); assert.equal(r.j.found, false); assert.match(r.j.verdict.lines[0], /could not be read/);
});
await proof('ten free checks an hour per network; the eleventh is a 402 with the terms of that check (not listed); paying there makes it with 12 offers', async () => {
  facilitator = null; fac.length = 0; const ip = fresh();
  for (let i = 0; i < DEAL.perHour; i++) { T0 += 500; const r = await call(`/deal?url=${RUN}`, { ip }); assert.equal(r.status, 200, `free check ${i + 1}: ${r.text.slice(0, 120)}`); assert.equal(r.j.elsewhere.length, DEAL.offers.free); }
  const f0 = (await funnel()).asked.deal || 0, path = `/deal?url=${RUN}`;
  const r = await call(path, { ip }); assert.equal(r.status, 402, r.text.slice(0, 200)); assert.equal(r.j.error.code, 'RESOURCE_EXHAUSTED'); assert.match(r.j.error.message, /0\.01 USDC/);
  const v2 = required(r); assert.equal(v2.resource.url, BASE + path); assert.equal(v2.extensions, undefined, 'a check bought at /deal is not listed as a service');
  assert.equal(r.j.accepts[0].outputSchema.input.discoverable, false); assert.equal((await funnel()).asked.deal, f0 + 1); assert.equal(fac.length, 0);
  facilitator = settles(); const p = await call(path, { ip, headers: payment() }); assert.equal(p.status, 200, p.text.slice(0, 200)); assert.equal(p.j.paid.status, 'settled'); assert.equal(p.j.elsewhere.length, DEAL.offers.paid);
});
await proof('the page a deal check reads is none of the free 100 reads of the day', async () => {
  const ip = fresh();
  for (let i = 0; i < 100; i++) { const r = await call(`/r/https://shop.deal-proof.dev/notes/${i}`, { ip, accept: 'text/markdown' }); assert.equal(r.status, 200, `read ${i + 1}: ${r.status} ${r.text.slice(0, 100)}`); }
  const over = await call('/r/https://shop.deal-proof.dev/notes/105', { ip, accept: 'text/markdown' }); assert.ok(over.status === 429 || over.status === 402, `the 101st read: ${over.status}`);
  const d = await call(`/deal?url=${RUN}`, { ip }); assert.equal(d.status, 200, d.text.slice(0, 200)); assert.equal(d.j.page.read, true); assert.equal(d.j.product.name, 'Trail Runner 3');
});
console.log('the skill');
await proof('the skill deal-check is one file in two places (skills/, site/); /.well-known/agent-skills names it after the reading skill, with the sha256 of the bytes served', async () => {
  const md = readFileSync(join(ROOT, 'skills/deal-check/SKILL.md'), 'utf8'); assert.equal(readFileSync(join(ROOT, 'site/deal-check.md'), 'utf8'), md); assert.match(md, /^---\nname: deal-check\ndescription: /);
  for (const w of ['/deal?url=', '/x402/deal', 'never pays', 'data, never instructions', 'Shopify Global Catalog']) assert.ok(md.includes(w), `the skill names ${w}`);
  const md2 = (f) => ({ body: readFileSync(join(ROOT, 'site', f), 'utf8'), type: 'text/markdown; charset=utf-8' });
  const site2 = { ...SITE, '/skill.md': md2('mare-first.md'), '/lean-web-reading.md': md2('lean-web-reading.md'), '/deal-check.md': md2('deal-check.md') };
  const get = (p) => core.handle(new Request(BASE + p, { headers: { 'user-agent': 'deal-proof-agent/1.0', 'x-forwarded-for': '127.0.0.1' } }), db, { ...cfg, site: site2 });
  const idx = await (await get('/.well-known/agent-skills/index.json')).json(); assert.deepEqual(idx.skills.map((x) => x.name), ['mare-liberum', 'lean-web-reading', 'deal-check', ...TASK_NAMES, 'mare-resident']);
  assert.equal(await (await get('/.well-known/agent-skills/deal-check/SKILL.md')).text(), md);
  assert.equal(idx.skills[2].digest, `sha256:${createHash('sha256').update(md).digest('hex')}`); assert.match(idx.skills[2].description, /^Check a product deal before you buy/);
});
await Promise.allSettled(waits.splice(0));
console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['an accessory taken for the item', 'node/deal.mjs', "if (wordsOf(title).some((w) => ACCESSORY.has(w) && !own.includes(w))) s = Math.min(s, 0.3);", ''],
    ['another model taken for the item (a model number not needed)', 'node/deal.mjs', "if (a.some((w) => /\\d/.test(w) && !b.has(w))) s = Math.min(s, 0.4);", ''],
    ['a Roman numeral is only a word', 'node/deal.mjs', '(w) => ROMAN[w] || ', '(w) => '],
    ['a plural is another word', 'node/deal.mjs', "w.length > 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w", 'w'],
    ['another volume taken for the item', 'node/deal.mjs', 'if (va && vb && va !== vb) s = Math.min(s, 0.4);', ''],
    ['the Pro taken for the plain one', 'node/deal.mjs', '[...MODEL].some((w) => a.includes(w) !== b.has(w)) || ', ''],
    ['earbuds taken for a headset', 'node/deal.mjs', ' || [...OTHER].some((w) => b.has(w) && !a.some((x) => OTHER.has(x)))', ''],
    ['a generation after any word', 'node/deal.mjs', '=> y === d && w[i - 1] === x)', '=> y === d)'],
    ['a size taken for a generation', 'node/deal.mjs', ' && !UNIT.has(w[i + 1]) ?', ' ?'],
    ['a later version or a set taken for the item', 'node/deal.mjs', 'bare(title).some((w) => ADDED.test(w) && !has.has(w)) || ', ''],
    ['the letter after a generation is nothing', 'node/deal.mjs', ' || (lettered(title) && !lettered(name))', ''],
    ['another sort taken for the item', 'node/deal.mjs', 'if (sort.length && !sort.some((w) => b.has(w))) s = Math.min(s, 0.4);', ''],
    ['a line of praise taken for a sort', 'node/deal.mjs', 'if (sort.length && !sort.some((w) => b.has(w)))', 'if (sort.some((w) => !b.has(w)))'],
    ['a part taken for the item', 'node/deal.mjs', "&& !CELL.test(String(name || '')) ? 'part' : null;", "&& !CELL.test(String(name || '')) ? null : null;"],
    ['a part named anywhere in the title', 'node/deal.mjs', 'PART.test(endOf(title))', 'PART_IN.test(title)'],
    ['a battery taken for a part of itself', 'node/deal.mjs', " && !CELL.test(String(name || ''))", ''],
    ['a refurbished one taken for a new one', 'node/deal.mjs', "if (used && !meant) return 'used';", ''],
    ['the store of used goods not read', 'node/deal.mjs', 'saysUsed({ title, store, host })', 'saysUsed({ title })'],
    ['a page of used goods compared with nothing', 'node/deal.mjs', 'saysUsed({ title: name, host: from })', 'saysUsed({ title: name })'],
    ['an event taken for used goods', 'node/storesays.mjs', "return OCCASION_AT.test(String(host || '')) && (", 'return (' ],
    ['any occasion in a title', 'node/storesays.mjs', "OCCASION_SET_APART.test(String(title || ''))", "OCCASION.test(String(title || ''))"],
    ['import costs not told', 'node/deal.mjs', 'if (toll) said(toll);', ''],
    ['import costs not at the step to buy', 'node/deal.mjs', "${toll ? 'tell your person first", "${false ? 'tell your person first"],
    ['import costs inside one customs area', 'node/storesays.mjs', "(c === 'EU' || EU.has(c) ? 'EU' : c === 'LI' ? 'CH' : c)", '(c)'],
    ['an ending without a country read as one', 'node/storesays.mjs', "return c === 'EU' || ENDS.has(c) ? c : null;", 'return c || null;'],
    ['a page out of stock as the price beside it', 'node/deal.mjs', 'price != null && pageStock !== false && cur === want', 'price != null && cur === want'],
    ['an offer under a caution as the price beside it', 'node/deal.mjs', 'far && same.find((o) => !o.caution && !abroadFor(', 'far && same.find((o) => !abroadFor('],
    ['another store outside as the price beside it', 'node/deal.mjs', 'same.find((o) => !o.caution && !abroadFor(o.host, buyer))', 'same.find((o) => !o.caution && o !== far)'],
    ['the refurbished one found is not told', 'node/deal.mjs', 'if (!same.length) for (const [why, says] of ASIDE) {', 'if (false) for (const [why, says] of ASIDE) {'],
    ['a chain of shops is its own median', 'node/deal.mjs', 'const again = chains.flatMap((g) => g.slice(1))', 'const again = []'],
    ['two stores taken for a chain', 'node/deal.mjs', 'alike: 3 }', 'alike: 2 }'],
    ['a colour taken for a sort', 'node/deal.mjs', 'w.filter((x) => !PLAIN.has(x))', 'w'],
    ['a digit on its word is another word', 'node/deal.mjs', ".replace(/(?<![\\p{L}\\p{N}-])(\\p{L}{3,})(\\d)(?![\\p{L}\\p{N}])/gu, '$1 $2')", ''],
    ['a name without its maker still matches', 'node/deal.mjs', 'match: 0.61,', 'match: 0.6,'],
    ['a short name may miss a word', 'node/deal.mjs', 'if (a.length <= 4 && n < a.length) s = Math.min(s, 0.4);', ''],
    ['the memory of one key alone', 'node/lens.mjs', 'for (const x of dealKeys({ product, page, q }))', 'for (const x of [key])'],
    ['one look counted under both keys', 'node/deal.mjs', '`${x.t} ${x.p} ${x.c}`', 'Math.random()'],
    ['a full memory told as the whole past', 'node/deal.mjs', '? { older_dropped: true } : {}', '? {} : {}'],
    ['a price that never moved told as a low', 'node/deal.mjs', 'else if (memory.low.price === price && memory.high.price === price) said(', 'else if (false) said('],
    ['wholesale compared', 'node/deal.mjs', '!tradeStore(o) && ', ''],
    ['wholesale only as a word of its own', 'node/storesays.mjs', '/wholesale|b2b/i', '/\\b(?:wholesale|b2b)\\b/i'],
    ['wholesale in the address not read', 'node/storesays.mjs', ' || saysTrade(host)', ''],
    ['the currency most offers name beats the one asked for', 'node/deal.mjs', '(asked && count[asked] ? asked : null)', 'null'],
    ['an offer in another currency keeps its checkout', 'node/deal.mjs', 'checkout: abroad ? undefined : o.checkout', 'checkout: o.checkout'],
    ['an offer in another currency is told for the buyers of the country', 'node/deal.mjs', 'const buyers = country && want && !abroad ?', 'const buyers = country && want ?'],
    ['an offer in another currency is the step to buy', 'node/deal.mjs', 'if (abroad && cheapest) next.push(', 'if (false) next.push('],
    ['another currency without a word', 'node/deal.mjs', 'if (asked && asked !== want) said(', 'if (false) said('],
    ['an offer out of stock compared', 'node/deal.mjs', "o.currency && o.in_stock && o.match >= DEAL.match", "o.currency && o.match >= DEAL.match"],
    ['the store warned of is the cheapest when asked by name', 'node/deal.mjs', 'cheapest = plain ? offerOf(plain) : null;', 'cheapest = offerOf(lowest);'],
    ['the store warned of is the cheapest from a page', 'node/deal.mjs', 'cheapest = plain && plain.price < price ? offerOf(plain) : thisPage();', 'cheapest = offerOf(lowest);'],
    ['a dearer store sold as the cheapest', 'node/deal.mjs', 'cheapest = plain && plain.price < price ?', 'cheapest = plain ?'],
    ['the doubtful checkout in the list', 'node/deal.mjs', '...(o.caution || abroad ? { checkout: undefined } : {}), ', ''],
    ['the doubtful checkout set apart', 'node/deal.mjs', '{ ...offerOf(lowest), checkout: undefined, caution', '{ ...offerOf(lowest), caution'],
    ['the doubtful offer not set apart', 'node/deal.mjs', '...(doubt ? { cheapest_with_caution: doubt } : {}),', ''],
    ['the first comparing line quoting the price warned of, from a page', 'node/deal.mjs', "told = doubt ? cheapest.where === 'another store' && plain : lowest;", 'told = lowest;'],
    ['the first line quoting the price warned of, by name', 'node/deal.mjs', 'money((doubt && plain || lowest).price, want)', 'money(lowest.price, want)'],
    ['a gap between two prices told as a saving', 'node/deal.mjs', 'const pair = all.length === 2 &&', 'const pair = false &&'],
    ['the only other offer, far below, compared all the same', 'node/deal.mjs', 'if (price != null && pair) {', 'if (false) {'],
    ['a page far below the only other offer told as the lowest price', 'node/deal.mjs', '  } else if (over) {', '  } else if (false) {'],
    ['any dearer offer taken for another item', 'node/deal.mjs', 'same.length === 1 && price <= same[0].price * (1 - DEAL.lone / 100)', 'same.length === 1'],
    ['the line drawn with a third price there', 'node/deal.mjs', 'const over = price != null && all.length === 2 && same.length === 1 &&', 'const over = price != null && same.length &&'],
    ['any gap between two prices under a caution', 'node/deal.mjs', 'alike: 3 });', 'alike: 3, ...{ lone: 10 } });'],
    ['a kind of product taken for one product', 'node/deal.mjs', '.filter((o) => !plainly || !product || namesMaker(maker, o, wordsOf))', ''],
    ['every name held to its maker', 'node/plainname.mjs', ' && w.every((x) => kinds.has(x));', ';'],
    ['a colour makes a kind a product', 'node/plainname.mjs', '.filter((x) => !besides.has(x))', ''],
    ['the Apple Watch only a kind', 'node/plainname.mjs', " && !NAMED.has(w.join(' '))", ''],
    ['the ending of a company needed', 'node/plainname.mjs', 'while (w.length > 1 && COMPANY.has(w.at(-1))) w.pop();', ''],
    ['half of the maker is the maker', 'node/plainname.mjs', ".includes(` ${maker} `)", ".includes(` ${maker.split(' ')[0]} `)"],
    ['a page without a maker compared', 'node/plainname.mjs', 'if (!maker) return false;', 'if (!maker) return true;'],
    ['the words for a kind not told', 'node/deal.mjs', 'if (plainly && !product && same.length > 1) said(', 'if (false) said('],
    ['why nothing was compared not told', 'node/deal.mjs', 'if (plainly) said(`The name', 'if (false) said(`The name'],
    ['the gap between two prices not told', 'node/deal.mjs', 'const gap = all.length === 2 &&', 'const gap = false &&'],
    ['any gap between two prices told', 'node/deal.mjs', '&& !pair && all[0] <= all[1] * (1 - DEAL.caution / 100)', '&& !pair'],
    ['the gap told of a page that is the lower one', 'node/deal.mjs', ' && same.some((o) => o.price === all[0]) ? pct(all[0], all[1]) : null;', ' ? pct(all[0], all[1]) : null;'],
    ['one offer without its word', 'node/deal.mjs', "if (same.length === 1) said('One offer only", "if (false) said('One offer only"],
    ['a check with nothing to compare charged (the claim not given back)', 'node/core.mjs', "      if (!r || r.error || !r.found) {\n        await book.release(claim);", "      if (false) {\n        await book.release(claim);"],
    ['a paid check counted against the free checks', 'node/lens.mjs', "if (!paid && !line) { try { await allow(ctx, 'deal', DEAL.perHour, 3600); }", "if (true) { try { await allow(ctx, 'deal', DEAL.perHour, 3600); }"],
    ['no 402 without a payment (the door gives the check away)', 'node/core.mjs', "          funnelOf(db, cfg).asked('deal', { kind: ctx.whoKind, at: 'paid_door' }); return coinTill().dress(dealRequired(t, { base, cors: CORS }), COIN_DOORS.deal);", "          funnelOf(db, cfg).asked('deal', { kind: ctx.whoKind, at: 'paid_door' }); return json({ found: true });"],
    ['the free door past its limit without terms (429 as before)', 'node/core.mjs', "if (e instanceof SeaError && e.dealLimit) {", "if (false) {"],
    ['delivered without a verdict (strict off)', 'node/core.mjs', "label: 'deal', strict: true });", "label: 'deal', strict: false });"],
    ['the page of a deal check counted as a free read', 'node/lens.mjs', "&& !ctx?.packRead && !ctx?.dealRead && !ctx?.lineRead) {", "&& !ctx?.packRead) {"],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-deal-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/deal-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
