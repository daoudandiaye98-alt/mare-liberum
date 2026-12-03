// Mare Liberum · proof of the button for two readers and of who opens the price check (3.130, Bauliste 49 + 50). The price check
// a person opens in a browser (GET /deal?url=… as a page) is often opened by an agent in a real browser that looks like Chrome. The
// page now names the button's step as schema.org data in its head, gives the button a name and the JSON a link, and says one
// sentence to whoever shops for someone; and the sea counts openly how many openings and store clicks carry the marks of an
// agent's browser. It proves, with shops, a catalog and DNS of its own (no network):
//   ld       one JSON-LD script in the head: a Product whose Offer is the button's (price, currency, store, link byte for byte), an
//            AggregateOffer around it when more offers in that currency were checked, never an offer under a caution, another
//            currency or a checkout link, an availability only where the answer states it, valid one day; no-comparison: the page
//            checked alone, no AggregateOffer; no text of a store can close the script
//   names    the button carries a name (aria-label), the head names the JSON (rel=alternate), one sentence under the button
//   agents   the JSON for an agent is the same as before: nothing of the page's head in it
//   shape    each opening a person's browser makes counts by its marks: signed (Signature-Agent, named from a fixed list), no
//            client hints, no referrer, a series of three or more from one network within ten minutes, the UTC hour; each store
//            click the beacon counts too; shown in GET /deal today.people.shape and /funnel.json deal_shape; an agent's JSON call
//            and a driven browser count nowhere
//   same     a signed agent and a person get the same page, byte for byte
//   kept     the day kept holds counts only: never the address, the client string, the signer's address or the product page
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/dealshape-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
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
process.env.MARE_VIA_SECRET = 'dealshape-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-03T06:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 60_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: a cap shop, the catalog, DNS
const CATALOG = 'https://catalog.shopify.com/api/ucp/mcp', SHOP = 'cap.dealshape-proof.dev';
const productHtml = (name, price, cur = 'USD') => `<!doctype html><html lang="en"><head><title>${name} · Cap Shop</title>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name, brand: { '@type': 'Brand', name: 'Cap Shop' }, offers: { '@type': 'Offer', price, priceCurrency: cur, availability: 'https://schema.org/InStock' } })}</script></head>
<body><main><h1>${name}</h1><p>A cap of washed cotton with a curved brim and a strap at the back, made to be worn every day for years.</p><p>Price: ${price} ${cur}</p></main></body></html>`;
const PAGES = {
  [`${SHOP}/products/jimmy`]: () => productHtml('JIMMY BASEBALL CAP', '25.00'),
  [`${SHOP}/products/classic`]: () => productHtml('Classic Baseball Cap', '40.00'),
  [`${SHOP}/products/field`]: () => productHtml('Field Cap Olive', '50.00'),
  [`${SHOP}/products/harbour`]: () => productHtml('Harbour Cap Navy', '20.00'),
};
const offer = (title, cents, cur, host, name) => ({ title, price_range: { min: { amount: cents, currency: cur } }, variants: [{ price: { amount: cents, currency: cur }, availability: { available: true }, seller: { url: `https://${host}`, name }, url: `https://${host}/products/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, checkout_url: `https://${host}/cart/c/1` }] });
const CATALOGS = [
  [/classic baseball cap/i, [offer('Classic Baseball Cap', 3500, 'USD', 'second.dealshape-proof.dev', 'Second Shop'), offer('Classic Baseball Cap', 3000, 'USD', 'first.dealshape-proof.dev', 'First Shop')]],
  // a cheaper offer far below the others (a caution), two plain ones
  [/field cap olive/i, [offer('Field Cap Olive', 4800, 'USD', 'beta.dealshape-proof.dev', 'Beta Caps'), offer('Field Cap Olive', 1000, 'USD', 'cheap.dealshape-proof.dev', 'Cheap Caps'), offer('Field Cap Olive', 4500, 'USD', 'alpha.dealshape-proof.dev', 'Alpha Caps')]],
  // only dearer stores: the page itself is the cheapest
  [/harbour cap navy/i, [offer('Harbour Cap Navy', 2600, 'USD', 'dear.dealshape-proof.dev', 'Dear Caps')]],
];
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s === CATALOG) {
    const q = String(JSON.parse(o.body)?.params?.arguments?.catalog?.query || '');
    return answer({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products: CATALOGS.find(([re]) => re.test(q))?.[1] || [] } } });
  }
  const url = new URL(s);
  if (!url.hostname.endsWith('.dealshape-proof.dev')) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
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
const { buyPick, buyOffers, dealLd, ldScript } = await imp('dealpage.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-dealshape-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net % 250 + 1}`;
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const nav = (extra = {}) => ({ accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'user-agent': CHROME, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-origin', 'upgrade-insecure-requests': '1', referer: `${BASE}/buy/baseball-cap`, ...extra });
const agent = (accept = 'application/json') => ({ accept, 'user-agent': 'dealshape-proof-agent/1.0' });
const call = async (path, { headers = {}, method = 'GET', ip = fresh(), body } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { 'x-forwarded-for': ip, ...headers }, ...(body != null ? { body } : {}) }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const q = (p) => `/deal?url=${encodeURIComponent(`https://${SHOP}/products/${p}`)}`;
const JIMMY = q('jimmy'), CLASSIC = q('classic'), FIELD = q('field'), HARBOUR = q('harbour');
const button = (html) => /<p class="buy-step"><a class="buy" href="([^"]*)" rel="nofollow noopener"([^>]*)>([^<]*)<\/a>/.exec(html);
const unesc = (s) => String(s).replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
// the beacon a click on the page sends (navigator.sendBeacon with a text body: same-origin, no-cors, no document)
const beaconHeaders = (extra = {}) => ({ 'user-agent': CHROME, 'content-type': 'text/plain;charset=UTF-8', 'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'no-cors', 'sec-fetch-dest': 'empty', origin: BASE, referer: `${BASE}${CLASSIC}`, ...extra });
const beacon = (o, { headers = {}, ip = fresh() } = {}) => call('/out', { method: 'POST', headers: beaconHeaders(headers), body: typeof o === 'string' ? o : JSON.stringify(o), ip });
const toStore = async () => (await call('/deal', { ip: '127.0.0.1', headers: agent() })).j?.today?.people?.to_store ?? null;
const clicks = async () => (await toStore())?.clicks ?? 0;

const ldOf = (html) => { const all = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]; return { n: all.length, j: all.length ? JSON.parse(all[0][1]) : null }; };
const headOf = (html) => /<head>[\s\S]*?<\/head>/.exec(html)?.[0] || '';
const offerOf = (ld) => (ld?.offers?.['@type'] === 'AggregateOffer' ? ld.offers.offers[0] : ld?.offers);
const shape = async () => (await call('/deal', { ip: '127.0.0.1', headers: agent() })).j?.today?.people?.shape ?? null;
const opened = async () => (await call('/deal', { ip: '127.0.0.1', headers: agent() })).j?.today?.people?.opened_by_people ?? 0;
const HINTS = { 'sec-ch-ua': '"Chromium";v="131", "Google Chrome";v="131"', 'sec-ch-ua-mobile': '?0', 'sec-ch-ua-platform': '"macOS"' };
const nextDay = (t) => new D(D.parse(new D(t).toISOString().slice(0, 10)) + 86400e3).toISOString().slice(0, 10);

console.log('ld');
let classicJson = null;
await proof('the head names the button\'s step: one Product, the Offer of the button byte for byte, an AggregateOffer around it', async () => {
  classicJson = (await call(CLASSIC, { headers: agent() })).j; assert.equal(classicJson?.verdict?.word, 'cheaper-elsewhere');
  const r = await call(CLASSIC, { headers: nav(HINTS) }), b = button(r.text); assert.ok(b, 'a button');
  const { n, j } = ldOf(r.text); assert.equal(n, 1, 'one JSON-LD script'); assert.ok(headOf(r.text).includes('application/ld+json'), 'in the head');
  assert.equal(j['@type'], 'Product'); assert.equal(j.name, classicJson.product.name);
  assert.equal(j.offers['@type'], 'AggregateOffer'); assert.equal(j.offers.offerCount, buyOffers(classicJson).length); assert.ok(j.offers.offerCount >= 2);
  assert.equal(j.offers.lowPrice, 30); assert.equal(j.offers.highPrice, 40); assert.equal(j.offers.priceCurrency, 'USD');
  const o = offerOf(j); assert.equal(o.url, unesc(b[1]), 'the link of the button, byte for byte'); assert.equal(o.price, 30); assert.equal(`Open at ${o.seller.name} – ${o.price} ${o.priceCurrency}`, b[3], 'the price and store of the button');
  assert.equal(o.priceValidUntil, nextDay(T0)); assert.ok(!JSON.stringify(j).includes('/cart/'), 'no checkout link');
});
await proof('the cheapest offer is under a caution: the JSON-LD never names it', async () => {
  const r = await call(FIELD, { headers: nav(HINTS) }), { j } = ldOf(r.text);
  assert.ok(!JSON.stringify(j).includes('cheap.dealshape-proof.dev'), 'never the caution'); assert.equal(offerOf(j).seller.name, 'Alpha Caps'); assert.equal(offerOf(j).price, 45);
  assert.ok(j.offers.lowPrice >= 45, 'the caution is not the low price either');
});
await proof('nothing is cheaper than the page: the Offer is the page checked, in stock as the answer says', async () => {
  const a = (await call(HARBOUR, { headers: agent() })).j, r = await call(HARBOUR, { headers: nav(HINTS) }), o = offerOf(ldOf(r.text).j);
  assert.equal(o.url, `https://${SHOP}/products/harbour`); assert.equal(o.price, 20);
  assert.equal(o.availability === 'https://schema.org/InStock', a.product.in_stock === true, 'availability only as the answer states it');
});
await proof('nothing matched (no-comparison): the Offer of the page checked alone, no AggregateOffer', async () => {
  const r = await call(JIMMY, { headers: nav(HINTS) }), { n, j } = ldOf(r.text); assert.equal(n, 1);
  assert.equal(j.offers['@type'], 'Offer'); assert.equal(j.offers.url, `https://${SHOP}/products/jimmy`);
});
await proof('at the module: another currency never, a checkout never, no availability unless stated, no store text closes the script', async () => {
  const r = { found: true, product: { name: 'Cap </script><b>x</b>', price: 40, currency: 'USD', url: 'https://own.dealshape-proof.dev/products/cap' }, page: { host: 'own.dealshape-proof.dev' }, elsewhere: [
    { store: 'Euro', price: 10, currency: 'EUR', url: 'https://euro.dealshape-proof.dev/products/cap' },
    { store: 'Cart', price: 12, currency: 'USD', checkout: 'https://cart.dealshape-proof.dev/cart/c/1' },
    { store: 'Plain', price: 35, currency: 'USD', url: 'https://plain.dealshape-proof.dev/products/cap' },
  ] };
  const ld = dealLd(r, '2026-12-03T06:00:00.000Z'), s = JSON.stringify(ld);
  assert.equal(offerOf(ld).url, 'https://plain.dealshape-proof.dev/products/cap'); assert.equal(ld.offers.offerCount, 2);
  for (const w of ['euro.', 'cart.', 'EUR']) assert.ok(!s.includes(w), w);
  assert.ok(!('availability' in offerOf(ld)), 'no availability the answer does not state'); assert.equal(offerOf(ld).priceValidUntil, '2026-12-04');
  const tag = ldScript(ld); assert.ok(!tag.slice(0, -9).includes('</script>') && !tag.includes('<b>'), tag); assert.equal(JSON.parse(tag.replace(/^<script[^>]*>|<\/script>$/g, '')).name, r.product.name);
  assert.equal(dealLd({ ...r, found: false }), null, 'no button, no JSON-LD');
});

console.log('names');
await proof('the button has a name, the head names the JSON, one sentence for whoever shops for someone', async () => {
  const r = await call(CLASSIC, { headers: nav(HINTS) }), b = button(r.text);
  assert.ok(b[2].includes('aria-label="Open at First Shop: 30 USD, the cheapest checked offer"'), b[2]);
  const alt = /<link rel="alternate" type="application\/json" href="([^"]*)">/.exec(headOf(r.text)); assert.ok(alt, 'rel=alternate in the head');
  assert.equal(unesc(alt[1]), `${BASE}/deal?url=${encodeURIComponent(`https://${SHOP}/products/classic`)}&format=json`);
  assert.ok(/<p class="buy-step">[\s\S]*?Shopping for someone\? This button opens the cheapest checked offer on the store&#39;s own page\. Check out there, and ask your person before you pay\.[\s\S]*?<\/p>/.test(r.text), 'the sentence under the button');
});

console.log('agents');
await proof('the JSON for an agent is as before: nothing of the page\'s head', async () => {
  const a = await call(CLASSIC, { headers: agent() }); assert.match(a.h['content-type'], /^application\/json/);
  for (const w of ['ld+json', 'aria-label', 'Shopping for someone', 'rel="alternate"', 'application/ld']) assert.ok(!a.text.includes(w), w);
  assert.deepEqual(a.j.elsewhere, classicJson.elsewhere); assert.deepEqual(Object.keys(a.j), Object.keys(classicJson));
});

console.log('shape');
await proof('each opening by a person\'s browser counts by its marks, beside opened_by_people, in GET /deal and /funnel.json', async () => {
  const s0 = await shape(), o0 = await opened(); assert.ok(s0, 'today.people.shape'); const h = new D(T0).getUTCHours();
  await call(CLASSIC, { headers: nav(HINTS) });
  await call(CLASSIC, { headers: nav() });
  await call(CLASSIC, { headers: nav({ ...HINTS, 'signature-agent': '"https://chatgpt.com"' }) });
  await call(CLASSIC, { headers: nav({ ...HINTS, 'signature-agent': '"https://agent.other.example"' }) });
  const noRef = nav(HINTS); delete noRef.referer; await call(CLASSIC, { headers: noRef });
  const s = await shape(); assert.equal(s.openings - s0.openings, 5); assert.equal((await opened()) - o0, 5, 'the same openings as opened_by_people');
  assert.equal(s.no_client_hints - s0.no_client_hints, 1); assert.equal(s.no_referer - s0.no_referer, 1);
  assert.equal((s.signed.by_name['chatgpt-agent'] || 0) - (s0.signed.by_name['chatgpt-agent'] || 0), 1); assert.equal((s.signed.by_name.other || 0) - (s0.signed.by_name.other || 0), 1);
  assert.deepEqual(Object.keys(s.signed.by_name).filter((k) => !['chatgpt-agent', 'other'].includes(k)), [], 'names from the fixed list only');
  assert.equal(s.hours_utc[h] - s0.hours_utc[h], 5); assert.equal(s.hours_utc.length, 24);
  const f = (await call('/funnel.json', { ip: '127.0.0.1', headers: agent() })).j; assert.equal(f?.deal_shape?.today?.openings, s.openings);
  assert.ok(/^Of \d+ openings of the price check page today: \d+ signed agents, \d+ without client hints, \d+ in series of 3 or more from one network, \d+ with no referrer\./.test(f.deal_shape.line), f.deal_shape.line);
  assert.ok(/fixed list/.test(f.deal_shape.rule));
});
await proof('an agent\'s JSON call and a driven browser count nowhere', async () => {
  const s0 = await shape(); await call(CLASSIC, { headers: agent() }); await call(CLASSIC, { headers: nav({ ...HINTS, 'user-agent': `${CHROME} HeadlessChrome/131` }) });
  assert.equal((await shape()).openings, s0.openings);
});
await proof('a series: three or more openings from one network within ten minutes, each counted once; two are none, a late third is none', async () => {
  const s0 = await shape(), A = '192.0.2.10', B = '192.0.2.20', C = '192.0.2.30';
  for (let i = 0; i < 3; i++) await call(CLASSIC, { headers: nav(HINTS), ip: A });
  assert.equal((await shape()).series - s0.series, 3, 'three in a series');
  await call(HARBOUR, { headers: nav(HINTS), ip: A }); assert.equal((await shape()).series - s0.series, 4, 'a fourth joins it');
  for (let i = 0; i < 2; i++) await call(CLASSIC, { headers: nav(HINTS), ip: B });
  await call(CLASSIC, { headers: nav(HINTS), ip: C }); await call(CLASSIC, { headers: nav(HINTS), ip: C });
  T0 += 11 * 60_000; await call(CLASSIC, { headers: nav(HINTS), ip: C });
  assert.equal((await shape()).series - s0.series, 4, 'two are no series, nor a third eleven minutes later');
});
await proof('a signed agent and a person get the same page, byte for byte', async () => {
  const p1 = (await call(HARBOUR, { headers: nav(HINTS), ip: '192.0.2.41' })).text, p2 = (await call(HARBOUR, { headers: nav({ 'signature-agent': '"https://chatgpt.com"', 'signature-input': 'sig1=("@authority");created=1', signature: 'sig1=:AAAA:' }), ip: '192.0.2.42' })).text;
  // the price memory counts each check, so the second page says one check more; that number aside, nothing may differ
  const plain = (t) => t.replace(/\/seen\/[A-Za-z0-9_-]+/g, '/seen/<id>').replace(/\(\d+ checks? since /g, '(n checks since ');
  assert.equal(plain(p2), plain(p1));
});
await proof('store clicks count by their marks too: signed, without client hints; a beacon that is not counted adds nothing', async () => {
  const s0 = (await shape()).clicks, ok = { door: 'deal', host: 'first.dealshape-proof.dev', rank: 1, top: true };
  await beacon(ok); await beacon(ok, { headers: { ...HINTS, 'signature-agent': '"https://chatgpt.com"' } }); await beacon(ok, { headers: { referer: `${BASE}/buy/baseball-cap` } });
  const s = (await shape()).clicks; assert.equal(s.total - s0.total, 2); assert.equal(s.signed - s0.signed, 1); assert.equal(s.no_client_hints - s0.no_client_hints, 1);
});
await proof('the day kept holds counts only: never the address, the client string, the signer or the product page', async () => {
  await call(CLASSIC, { headers: nav({ 'signature-agent': '"https://chatgpt.com"' }), ip: '203.0.113.77' });
  const keys = await kv.keys('shape:'); assert.ok(keys.length >= 1, 'a day is kept'); assert.ok(keys.every((k) => /^shape:day:\d{4}-\d{2}-\d{2}$/.test(k)), keys.join(','));
  const s = JSON.stringify(await kv.get(keys[0]));
  for (const w of ['203.0.113', '192.0.2', 'Chrome', 'chatgpt.com', 'products/', SHOP, 'mare.test', 'baseball']) assert.ok(!s.includes(w), `${w} kept: ${s}`);
});
console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['an offer under a caution in the JSON-LD', 'node/dealpage.mjs', '.filter(({ o }) => o && !o.caution && ', '.filter(({ o }) => o && '],
    ['the JSON-LD in any currency', 'node/dealpage.mjs', ".filter(({ o }) => String(o.currency || '').toUpperCase() === cur)\n", ''],
    ['a price in the JSON-LD that is not the button\'s', 'node/dealpage.mjs', "{ '@type': 'Offer', price: pick.price, ", "{ '@type': 'Offer', price: pick.price + 1, "],
    ['a link in the JSON-LD that is not the button\'s', 'node/dealpage.mjs', 'priceCurrency: pick.currency, url: pick.url, ', 'priceCurrency: pick.currency, url: x.page?.url || pick.url, '],
    ['an AggregateOffer for one offer', 'node/dealpage.mjs', 'offers: offers.length > 1 ? ', 'offers: offers.length > 0 ? '],
    ['an availability the answer does not state', 'node/dealpage.mjs', '...(src?.in_stock === true ? { availability', '...(true ? { availability'],
    ['store text that closes the script', 'node/dealpage.mjs', ".replace(/</g, '\\\\u003c')", ''],
    ['no JSON-LD in the head', 'node/dealpage.mjs', '${alt}${ldScript(dealLd(x))}', '${alt}'],
    ['the button without a name', 'node/dealpage.mjs', ' aria-label="${esc(buyLabel(pick))}"', ''],
    ['no sentence for whoever shops for someone', 'node/dealpage.mjs', '<br><small>${esc(BUY_WORDS.agent)}</small>', ''],
    ['every opening a series', 'node/dealshape.mjs', 'if (seen.length >= DEAL_SHAPE.seriesOf) ', 'if (seen.length >= 1) '],
    ['a series window that never closes', 'node/dealshape.mjs', 'while (seen.length && t - seen[0].t > DEAL_SHAPE.seriesMs) seen.shift();', ''],
    ['any signer named by its host', 'node/dealshape.mjs', 'return DEAL_SHAPE.signers[host] || DEAL_SHAPE.other;', 'return DEAL_SHAPE.signers[host] || null;'],
    ['client hints not looked at', 'node/dealshape.mjs', "noHints: chrome && !String(h('sec-ch-ua') || '').trim()", 'noHints: chrome'],
    ['the route forgetting the openings', 'node/core.mjs', 'if (went && opens) dealShapeOf(', 'if (false) dealShapeOf('],
    ['the route forgetting the clicks', 'node/core.mjs', 'if (clicked) dealShapeOf(', 'if (false) dealShapeOf('],
    ['the shape left out of GET /deal', 'node/core.mjs', 'if (shape) people.shape = shape;', ''],
    ['the shape left out of /funnel.json', 'node/core.mjs', 'deal_shape: await dealShapeOf(cfg.kv || db.kv)?.stats().catch(() => null) ?? null, ', ''],
    ['a page that changes for a signed agent', 'node/core.mjs', '        return new Response(dealPageHtml(shown, base, similar,', "        if (req.headers.get('signature-agent')) return new Response('<!doctype html><p>agents elsewhere</p>', { headers: { 'content-type': 'text/html; charset=utf-8' } });\n        return new Response(dealPageHtml(shown, base, similar,"],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-dealshape-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/dealshape-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
