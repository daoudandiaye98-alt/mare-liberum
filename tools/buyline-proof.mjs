// Mare Liberum · proof of the buy answer an assistant can link (3.155, Bauliste 65). A buy page (/buy/<need>) opens with one
// dated sentence an answering assistant can quote as it stands, and carries the same time machine-readable. It proves, with a
// catalog and DNS of its own (no network):
//   line     the first paragraph, the meta and og descriptions, the title and the ItemList start with the same sentence: the
//            cheapest offer in stock among those that name the item, in the currency of the page, and the time of reading in UTC
//   pick     never an offer out of stock, never another currency, never one under a caution of the catalog, never a store under
//            the store caution (node/storerisk.mjs, far below the median here), always the cheapest that is left
//   time     the WebPage of the JSON-LD carries dateModified = the time of reading; nothing says how long a price holds (no
//            priceValidUntil, no validThrough); no time of reading, no sentence
//   json     /buy/<need>.json opens with for_your_person (the same sentence) and checked_at
//   same     (since 3.223) the page and its .json are made from one reading of the catalog within five minutes, then from a new one
//   rest     the page with the sentence is the page without it plus the sentence, nothing else changed
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/buyline-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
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
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID', 'MARE_COMMISSION']) delete process.env[k];
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-04T06:05:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: the catalog for two needs, DNS
const CATALOG = 'https://catalog.shopify.com/api/ucp/mcp';
const offer = (title, cents, cur, host, name, { available = true } = {}) => ({ title, price_range: { min: { amount: cents, currency: cur } }, variants: [{ price: { amount: cents, currency: cur }, availability: { available }, seller: { url: `https://${host}`, name }, url: `https://${host}/products/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, checkout_url: `https://${host}/cart/c/1` }] });
// in the catalog's order: one offer in euros, a cheap item of another kind, a cheap offer sold out, a price far below the others
// (the store caution: 9 USD against a median of 34), then three in dollars that name the item; the cheapest left is Beta Pans
const SKILLET = [
  offer('Cast Iron Skillet Euro', 2000, 'EUR', 'euro.buyline-proof.dev', 'Euro Pans'),
  offer('Pan Scraper', 500, 'USD', 'scraper.buyline-proof.dev', 'Scraper Shop'),
  offer('Cast Iron Skillet Sold Out', 1000, 'USD', 'gone.buyline-proof.dev', 'Gone Pans', { available: false }),
  offer('Cast Iron Skillet Steal', 900, 'USD', 'steal.buyline-proof.dev', 'Steal Pans'),
  offer('Cast Iron Skillet 12 Inch', 4500, 'USD', 'alpha.buyline-proof.dev', 'Alpha Pans'),
  offer('Cast Iron Skillet Classic', 3000, 'USD', 'beta.buyline-proof.dev', 'Beta Pans'),
  offer('Cast Iron Skillet Deep', 3800, 'USD', 'delta.buyline-proof.dev', 'Delta Pans'),
];
// a need whose only fitting offer is sold out
const LAMP = [offer('Moon Light', 4000, 'USD', 'moon.buyline-proof.dev', 'Moon House'), offer('Star Light', 5000, 'USD', 'star.buyline-proof.dev', 'Star House')];
const DUTCH = [offer('Dutch Oven Enamel', 9900, 'USD', 'oven.buyline-proof.dev', 'Oven House', { available: false }), offer('Kitchen Timer', 900, 'USD', 'timer.buyline-proof.dev', 'Timer Shop')];
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s === CATALOG) {
    const q = String(JSON.parse(o.body)?.params?.arguments?.catalog?.query || '');
    return answer({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products: /cast iron skillet/i.test(q) ? SKILLET : /dutch oven/i.test(q) ? DUTCH : /lava lamp/i.test(q) ? LAMP : [] } } });
  }
  const url = new URL(s);
  if (!url.hostname.endsWith('.buyline-proof.dev')) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
  return new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { buyLineOf, atIso } = await imp('buyline.mjs'), { buyPage } = await imp('needs.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-buyline-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net % 250 + 1}`;
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const nav = () => ({ accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'user-agent': CHROME, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', 'sec-fetch-site': 'none', 'upgrade-insecure-requests': '1' });
const agent = () => ({ accept: 'application/json', 'user-agent': 'buyline-proof-agent/1.0' });
const call = async (path, { headers = {} } = {}) => {
  const res = await core.handle(new Request(BASE + path, { headers: { 'x-forwarded-for': fresh(), ...headers } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats', { headers: {} });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const unesc = (s) => String(s).replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const lds = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const WANT = 'Checked 2026-12-04 06:05 UTC: the lowest price in stock without a caution for cast iron skillet is $30 for Cast Iron Skillet Classic at Beta Pans, among 3 offers in USD that name the item. A lower price, $9 for Cast Iron Skillet Steal at Steal Pans, stands far below the others; it may be a simpler item, so look at the offer and its store before paying.';

console.log('line');
const page = await call('/buy/cast-iron-skillet', { headers: nav() }), json = await call('/buy/cast-iron-skillet.json', { headers: agent() });
await proof('the first paragraph after the heading opens with the dated sentence: the cheapest fitting offer in stock, in the page\'s currency', async () => {
  assert.equal(page.status, 200); assert.match(page.h['content-type'], /^text\/html/);
  const first = /<h1>[^<]*<\/h1><p>([^<]*)<\/p>/.exec(page.text)?.[1]; assert.ok(first, 'a first paragraph');
  assert.ok(unesc(first).startsWith(`${WANT} Cast Iron Skillet: `), unesc(first));
});
await proof('the meta and og descriptions, the title and the ItemList say the same sentence', async () => {
  const meta = /<meta name="description" content="([^"]*)">/.exec(page.text)?.[1], og = /<meta property="og:description" content="([^"]*)">/.exec(page.text)?.[1];
  assert.ok(unesc(meta).startsWith(WANT), meta); assert.equal(unesc(og), WANT);
  assert.equal(unesc(/<title>([^<]*)<\/title>/.exec(page.text)?.[1]), 'Cast Iron Skillet: $30 at Beta Pans, the lowest without a caution (2026-12-04) | Mare Liberum');
  const list = lds(page.text).find((x) => x['@type'] === 'ItemList'); assert.equal(list.description, WANT);
});
await proof('the WebPage of the JSON-LD carries the time of reading; nothing says how long a price holds', async () => {
  const w = lds(page.text).find((x) => x['@type'] === 'WebPage'); assert.ok(w, 'a WebPage');
  assert.deepEqual(w, { '@context': 'https://schema.org', '@type': 'WebPage', url: `${BASE}/buy/cast-iron-skillet`, dateModified: '2026-12-04T06:05:00Z', description: WANT });
  for (const word of ['priceValidUntil', 'validThrough']) assert.ok(!page.text.includes(word) && !json.text.includes(word), word);
});
await proof('a need with no fitting offer in stock says so, with its time, and keeps its old title', async () => {
  const p = await call('/buy/dutch-oven', { headers: nav() }), j = await call('/buy/dutch-oven.json', { headers: agent() });
  assert.equal(j.j.for_your_person, 'Checked 2026-12-04 06:05 UTC: no offer in stock names dutch oven.');
  assert.ok(unesc(/<title>([^<]*)<\/title>/.exec(p.text)[1]).startsWith('Dutch Oven: 2 live offers'), 'the old title');
  assert.ok(unesc(/<h1>[^<]*<\/h1><p>([^<]*)<\/p>/.exec(p.text)[1]).startsWith('Checked 2026-12-04 06:05 UTC: no offer in stock names dutch oven. '));
});

await proof('no title names the item (since 3.219): the sentence says among how many offers, and no offer is named', async () => {
  const j = await call('/buy/lava-lamp.json', { headers: agent() });
  assert.match(j.j.for_your_person, /: none of the 2 offers found names lava lamp in its title; read a title before you take its price\.$/); assert.equal(j.j.next.check_price, null);
});
await proof('one lowest price on the page (since 3.219): the sentence, the free check and the button name the same offer', async () => {
  const BETA = 'https://beta.buyline-proof.dev/products/cast-iron-skillet-classic', o = json.j.next.check_price.offer;
  assert.deepEqual([o.store, o.price, o.page], ['Beta Pans', 30, BETA]);
  assert.match(/<p id="buy-check">([\s\S]*?)<\/p>/.exec(page.text)[1], /stands under no caution: Cast Iron Skillet Classic at Beta Pans, 30 USD/);
  assert.match(/<p class="buy-step">([\s\S]*?)<\/p>/.exec(page.text)[1], /href="https:\/\/beta\.buyline-proof\.dev\/products\/cast-iron-skillet-classic"[^>]*>Open at Beta Pans/);
  const t = SITE['/llms.txt'].body.split('\n').filter((l) => l.startsWith('One lowest price on a buy page (since 3.219): ')); assert.equal(t.length, 1);
});

await proof('"from" is a price in the currency of the sentence, never the first offer\'s own (since 3.223)', async () => {
  const first = unesc(/<h1>[^<]*<\/h1><p>([^<]*)<\/p>/.exec(page.text)[1]); assert.match(first, /7 live offers from 7 independent stores, from \$5\./);
  const t = SITE['/llms.txt'].body.split('\n').filter((l) => l.startsWith('The words of a buy page (since 3.223): ')); assert.equal(t.length, 1);
});
await proof('the page and its .json name the same price: one reading of the catalog within five minutes, then a new one (since 3.223)', async () => {
  const sentence = async () => (await call('/buy/cast-iron-skillet.json', { headers: agent() })).j.for_your_person, was = T0, beta = SKILLET[5]; SKILLET[5] = offer('Cast Iron Skillet Classic', 2900, 'USD', 'beta.buyline-proof.dev', 'Beta Pans');
  try {
    T0 = was + 4 * 60_000; assert.equal(await sentence(), WANT, 'the same reading, with its own time');
    T0 = was + 5 * 60_000; assert.match(await sentence(), /^Checked 2026-12-04 06:10 UTC: .* is \$29 for Cast Iron Skillet Classic at Beta Pans/, 'a new reading');
  } finally { T0 = was; SKILLET[5] = beta; }
});

console.log('json');
await proof('the JSON opens with for_your_person, the same sentence, and checked_at', async () => {
  assert.equal(json.status, 200); const keys = Object.keys(json.j);
  assert.deepEqual(keys.slice(0, 2), ['for_your_person', 'checked_at']); assert.equal(json.j.for_your_person, WANT); assert.equal(json.j.checked_at, '2026-12-04T06:05:00Z');
  assert.equal(json.j.at, '2026-12-04 06:05 UTC', 'the old field stays');
});

console.log('pick');
const row = (title, price, store, extra = {}) => ({ title, price, currency: 'USD', in_stock: true, store, url: `https://${store}/products/x`, ...extra });
await proof('at the module: never out of stock, never another currency, never a catalog caution, never a risky store, the cheapest left', async () => {
  const at = '2026-12-04 06:05 UTC', need = 'cast iron skillet';
  const offers = [row('Skillet A', 5, 'a.dev', { in_stock: false }), row('Skillet B', 6, 'b.dev', { caution: 'too cheap' }), row('Skillet C', 7, 'c.dev', { currency: 'EUR' }), row('Skillet D', 20, 'd.dev'), row('Skillet E', 12, 'e.dev'), row('Skillet F', 25, 'f.dev')];
  const all = buyLineOf({ need, offers, at }); assert.equal(all.pick.store, 'e.dev'); assert.equal(all.n, 3);
  const risky = (o) => o.store === 'e.dev'; const r = buyLineOf({ need, offers, at, risky }); assert.equal(r.pick.store, 'd.dev', 'past the risky store'); assert.equal(r.n, 2);
  assert.equal(buyLineOf({ need, offers: [row('Skillet A', 5, 'a.dev', { in_stock: false })], at }).pick, null);
  assert.equal(buyLineOf({ need, offers: [], at }).line, 'Checked 2026-12-04 06:05 UTC: no offer in stock names cast iron skillet.');
  // (since 3.219) the lower price left out is said, but never a store whose own name is the reason (risky without a median)
  assert.ok(!r.cheaper && !r.line.includes('e.dev'), r.line);
  const far = buyLineOf({ need, offers, at, risky: (o, mid) => mid != null && o.store === 'e.dev' }); assert.deepEqual([far.pick.store, far.cheaper.store, far.cheaper.price], ['d.dev', 'e.dev', 12]); assert.ok(far.line.includes(' A lower price, $12 for Skillet E at e.dev, stands far below the others;'), far.line);
  assert.ok(!all.cheaper && !all.line.includes('A lower price'));
  // (since 3.223) with a lower price left out neither the sentence nor the title calls the pick plainly the lowest
  assert.ok(far.line.includes('the lowest price in stock without a caution for cast iron skillet is $20'), far.line); assert.equal(far.title, 'Cast Iron Skillet: $20 at d.dev, the lowest without a caution (2026-12-04) | Mare Liberum');
  assert.ok(all.line.includes('the lowest price in stock for cast iron skillet is $12'), all.line); assert.equal(all.title, 'Cast Iron Skillet: lowest checked price $12 at e.dev (2026-12-04) | Mare Liberum');
  assert.equal(buyLineOf({ need, offers: [], at, listed: 10 }).line, 'Checked 2026-12-04 06:05 UTC: none of the 10 offers found names cast iron skillet in its title; read a title before you take its price.');
});
await proof('far below is a store that stands alone there (since 3.227): never a price with company, never a chain vouching for itself', async () => {
  const at = '2026-12-16 15:13 UTC', need = 'coffee maker', of = (...rows) => buyLineOf({ need, offers: rows.map(([price, store]) => row(`Coffee Maker ${price}`, price, store)), at });
  // the coffee makers of 16 Dec 2026: the median stood at 359 and left out three of eight
  const day = of([15.99, 'rebel.dev'], [59.95, 'moma.dev'], [369, 'mocca.dev'], [495, 'caraway.dev'], [400, 'aarke.dev'], [359, 'brew.dev'], [399.95, 'fellow.dev'], [9.99, 'rebel.dev']);
  assert.deepEqual([day.pick.store, day.pick.price, day.n, day.cheaper.price, day.cheaper.store], ['moma.dev', 59.95, 6, 9.99, 'rebel.dev']);
  const two = of([8.44, 'dallas.dev'], [9.79, 'joe.dev'], [40, 'a.dev'], [60, 'b.dev'], [70, 'c.dev']); assert.deepEqual([two.pick.price, two.n, two.cheaper], [8.44, 5, undefined]); assert.ok(!two.line.includes('caution'), two.line);
  const chain = of([39.6, 'nine.dev'], [39.6, 'fasa.dev'], [39.6, 'kake.dev'], [149, 'a.dev'], [189, 'b.dev']); assert.deepEqual([chain.pick.price, chain.n, chain.cheaper.price], [149, 2, 39.6]);
  const near = of([28.99, 'edifier.dev'], [30, 'clip.dev'], [80, 'a.dev'], [99, 'b.dev'], [120, 'c.dev']); assert.deepEqual([near.pick.price, near.cheaper], [28.99, undefined]);
  assert.equal(of([40, 'a.dev'], [100, 'b.dev'], [110, 'c.dev']).pick.price, 100, 'exactly 60 per cent is far'); assert.equal(of([40.01, 'a.dev'], [100, 'b.dev'], [110, 'c.dev']).pick.price, 40.01);
  assert.equal(of([21.99, 'a.dev'], [79.99, 'b.dev'], [85, 'b.dev']).pick.price, 21.99, 'one other store is no measure');
  assert.equal(of([10, 'a.dev'], [90, 'a.dev']).pick.price, 10, 'one store alone has nobody to be measured by');
});
await proof('the page keeps the caution on a copied maker\'s item, and reads no median for any other (since 3.227)', async () => {
  const was = SKILLET[3], T = T0; SKILLET[3] = offer('Dyson Cast Iron Skillet', 1800, 'USD', 'steal.buyline-proof.dev', 'Steal Pans'); for (const i of [4, 6]) SKILLET[i] = offer(`Cast Iron Skillet No ${i}`, 7000 + i, 'USD', 'alpha.buyline-proof.dev', 'Alpha Pans');
  try { T0 = T + 3_600_000; const j = await call('/buy/cast-iron-skillet.json', { headers: agent() }); assert.match(j.j.for_your_person, /is \$30 for Cast Iron Skillet Classic at Beta Pans, among 3 offers in USD that name the item\. A lower price, \$18 for Dyson Cast Iron Skillet at Steal Pans/);
    SKILLET[3] = offer('Cast Iron Skillet Steal', 1800, 'USD', 'steal.buyline-proof.dev', 'Steal Pans'); T0 += 3_600_000; const k = await call('/buy/cast-iron-skillet.json', { headers: agent() }); assert.match(k.j.for_your_person, /: the lowest price in stock for cast iron skillet is \$18 for Cast Iron Skillet Steal at Steal Pans, among 4 offers in USD that name the item\.$/); }
  finally { T0 = T; SKILLET[3] = was; SKILLET[4] = offer('Cast Iron Skillet 12 Inch', 4500, 'USD', 'alpha.buyline-proof.dev', 'Alpha Pans'); SKILLET[6] = offer('Cast Iron Skillet Deep', 3800, 'USD', 'delta.buyline-proof.dev', 'Delta Pans'); }
});
await proof('no time of reading, no sentence; the time is read as UTC and never invented', async () => {
  assert.equal(buyLineOf({ need: 'x', offers: [row('X', 1, 'x.dev')], at: 'now' }), null);
  assert.equal(buyLineOf({ need: 'x', offers: [row('X', 1, 'x.dev')], at: undefined }), null);
  assert.equal(atIso('2026-12-04 06:05 UTC'), '2026-12-04T06:05:00Z'); assert.equal(atIso('2026-12-04T06:05:07.123Z'), '2026-12-04T06:05:07Z'); assert.equal(atIso('yesterday'), null);
});
await proof('a long product title is cut at a word', async () => {
  const long = 'Cast Iron Skillet '.repeat(10).trim(), l = buyLineOf({ need: 'skillet', offers: [row(long, 30, 'a.dev')], at: '2026-12-04 06:05 UTC' });
  assert.ok(l.line.includes('for Cast Iron Skillet Cast Iron') && l.line.includes('… at a.dev') && l.line.length < 260, l.line);
});

console.log('rest');
await proof('the page with the sentence is the page without it plus the sentence, nothing else changed', async () => {
  const products = SKILLET.slice(1).map((o) => ({ title: o.title, price: o.variants[0].price.amount / 100, currency: o.variants[0].price.currency, inStock: o.variants[0].availability.available, store: o.variants[0].seller.name, storeHost: new URL(o.variants[0].seller.url).hostname, url: o.variants[0].url, checkout: o.variants[0].checkout_url }));
  const args = { need: 'cast iron skillet', slug: 'cast-iron-skillet', products, stores: [], country: '', base: BASE, at: '2026-12-04 06:05 UTC' };
  const line = buyLineOf({ need: 'cast iron skillet', offers: products.map((p) => ({ ...p, in_stock: p.inStock })).filter((p) => /skillet/i.test(p.title) && p.currency === 'USD'), at: args.at });
  const without = buyPage(args), withIt = buyPage({ ...args, line });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ldOf = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
  const back = withIt.replace(`<title>${esc(line.title)}</title>`, `<title>${esc(/<title>([^<]*)<\/title>/.exec(without)[1] ? unesc(/<title>([^<]*)<\/title>/.exec(without)[1]) : '')}</title>`)
    .split(`${esc(line.line)} `).join('').replace(`<meta property="og:description" content="${esc(line.line)}">`, '')
    .replace(`"description":${JSON.stringify(line.line).replace(/</g, '\\u003c')},`, '').replace(ldOf({ '@context': 'https://schema.org', '@type': 'WebPage', url: `${BASE}/buy/cast-iron-skillet`, dateModified: line.at, description: line.line }), '');
  assert.equal(back, without);
});

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['an offer out of stock as the pick', 'node/buyline.mjs', "(o) => o && o.in_stock !== false && !o.caution\n", "(o) => o && !o.caution\n"],
    ['an offer under a catalog caution as the pick', 'node/buyline.mjs', "(o) => o && o.in_stock !== false && !o.caution\n", "(o) => o && o.in_stock !== false\n"],
    ['the pick in any currency', 'node/buyline.mjs', 'const same = list.filter((o) => String(o.currency).toUpperCase() === cur);', 'const same = list;'],
    ['a store under the caution as the pick', 'node/buyline.mjs', 'const sound = same.filter((o) => !(typeof risky === \'function\' && risky(o, mid))),', 'const sound = same,'],
    ['no store set apart for standing alone', 'node/buyline.mjs', 'return Number(low.price) <= limit ? limit : 0;', 'return 0;'],
    ['a store measured by its own offers', 'node/buyline.mjs', 'T(o.store) !== T(low.store) && ', ''],
    ['one other store taken as the others', 'node/buyline.mjs', '.size < 2) return 0;', '.size < 1) return 0;'],
    ['a chain with one price vouching for itself', 'node/buyline.mjs', ' && Number(o.price) !== Number(low.price));', ');'],
    ['the median of different items read again', 'node/core.mjs', 'median: makerOf(o.title) ? median : null', 'median'],
    ['a copied maker not measured by the median', 'node/core.mjs', 'median: makerOf(o.title) ? median : null', 'median: null'],
    ['the store caution not handed in', 'node/core.mjs', 'at, risky: (o, median) => Boolean(storeRisk(', 'at, unused: (o, median) => Boolean(storeRisk('],
    ['the lower price left out not said', 'node/buyline.mjs', '${low ? ` A lower price,', '${false ? ` A lower price,'],
    ['the pick called plainly the lowest beside a lower price', 'node/buyline.mjs', "${low ? 'without a caution ' : ''}", ''],
    ['the title calls the pick plainly the lowest', 'node/buyline.mjs', '${low ? `${price} at ${store}, the lowest without a caution` : `lowest checked price ${price} at ${store}`}', 'lowest checked price ${price} at ${store}'],
    ['"from" in the currency of the first offer', 'node/needs.mjs', 'String(line?.pick?.currency || products[0]?.currency', 'String(products[0]?.currency'],
    ['every form of the page reads the catalog anew', 'node/core.mjs', 'let products = young ? held.products : [];', 'let products = [];'],
    ['a reading kept for good', 'node/core.mjs', '< 300_000;\n      let products', '< 300_000_000;\n      let products'],
    ['a store under a caution of its own named', 'node/buyline.mjs', " && !(typeof risky === 'function' && risky(o, null)))", ')'],
    ['the button to another offer', 'node/core.mjs', 'buyStepOf(need, products, base, line ? line.pick : undefined)', 'buyStepOf(need, products, base)'],
    ['the free check of another offer', 'node/core.mjs', ', pick: line ? line.pick : undefined }', ' }'],
    ['an item only sold out said to be named by no title', 'node/core.mjs', 'listed: unnamedOf(need, products) }', 'listed: products.length }'],
    ['no word when no title names the item', 'node/buyline.mjs', 'listed > 0 && ', 'false && '],
    ['the dearest offer as the pick', 'node/buyline.mjs', '(Number(o.price) < Number(best.price) ? o : best)', '(Number(o.price) > Number(best.price) ? o : best)'],
    ['a sentence without a time of reading', 'node/buyline.mjs', "if (!when || !T(need)) return null;", "if (!T(need)) return null;"],
    ['a time a price holds in the JSON-LD', 'node/buyline.mjs', "dateModified: line.at, description: line.line };", "dateModified: line.at, priceValidUntil: line.at, description: line.line };"],
    ['the JSON without the sentence', 'node/core.mjs', '...(line ? { for_your_person: line.line, checked_at: line.at } : {}), ', ''],
    ['the page without the sentence', 'node/core.mjs', 'beacon: BUY_OUT_LINE, line, ', 'beacon: BUY_OUT_LINE, '],
    ['the title without the price', 'node/needs.mjs', 'head(line?.title || `', 'head(`'],
    ['no og description', 'node/needs.mjs', '${line?.line ? `<meta property="og:description" content="${esc(line.line)}">` : \'\'}', ''],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-buyline-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/buyline-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
