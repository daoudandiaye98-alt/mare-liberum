// Mare Liberum · proof of the price check a person can read (3.119, "Der Preis-Check, den ein Mensch lesen kann"). A person who
// clicks "check this price free" opens GET /deal?url=<product page> in a browser; the answer is the same as for an agent, dressed
// as a page, and when nothing matched it names similar items of the buy page. It proves, with shops, a catalog and DNS of its own
// (no network):
//   page     a browser's navigation (Accept text/html, sec-fetch-mode navigate, sec-fetch-dest document) gets 200 text/html:
//            the product, its store and its price in the heading, the verdict's lines in the first paragraph, noindex in the
//            page and in the headers, no-store, the next-call headers of 3.117.0, and the body begins with the page itself
//   similar  when no other store had the item (no-comparison), the page names exactly the three cheapest offers of the buy page
//            of its need in its own currency, cheapest first, none of the store checked, each with its own free check, under
//            "Similar items, not the same product"; a check that found the item elsewhere names none
//   order    a check that found the item elsewhere lists the stores in the order of the JSON answer
//   agents   the same check without the navigation marks (Accept text/html,*/* as many agents send it), with format=json, as
//            HEAD or POST, or at the paid door /x402/deal, answers JSON as before, with the same product, verdict and offers
//   none     a page without a product gets a page with the same sentences and a field to check another page, without similar items
//   count    a person's check opened as a page counts once in deal_checks_by_people_today of /funnel.json, as before
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/dealpage-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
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
process.env.MARE_VIA_SECRET = 'dealpage-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-02T18:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 60_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: a cap shop, the catalog, DNS
const CATALOG = 'https://catalog.shopify.com/api/ucp/mcp', SHOP = 'cap.dealpage-proof.dev';
const productHtml = (name, price, cur = 'USD') => `<!doctype html><html lang="en"><head><title>${name} · Cap Shop</title>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name, brand: { '@type': 'Brand', name: 'Cap Shop' }, offers: { '@type': 'Offer', price, priceCurrency: cur, availability: 'https://schema.org/InStock' } })}</script></head>
<body><main><h1>${name}</h1><p>A cap of washed cotton with a curved brim and a strap at the back, made to be worn every day for years.</p><p>Price: ${price} ${cur}</p></main></body></html>`;
const PAGES = {
  [`${SHOP}/products/jimmy`]: () => productHtml('JIMMY BASEBALL CAP', '25.00'),
  [`${SHOP}/products/classic`]: () => productHtml('Classic Baseball Cap', '40.00'),
  [`${SHOP}/about`]: () => '<!doctype html><html><head><title>About us</title></head><body><main><h1>About us</h1><p>We make caps by hand in a small workshop by the sea and answer every mail ourselves, since many years.</p></main></body></html>',
};
const offer = (title, cents, cur, host, name) => ({ title, price_range: { min: { amount: cents, currency: cur } }, variants: [{ price: { amount: cents, currency: cur }, availability: { available: true }, seller: { url: `https://${host}`, name }, url: `https://${host}/products/classic-cap`, checkout_url: `https://${host}/cart/c/1` }] });
const CLASSIC = [offer('Classic Baseball Cap', 3500, 'USD', 'second.dealpage-proof.dev', 'Second Shop'), offer('Classic Baseball Cap', 3000, 'USD', 'first.dealpage-proof.dev', 'First Shop')];
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s === CATALOG) {
    const q = String(JSON.parse(o.body)?.params?.arguments?.catalog?.query || '');
    return answer({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products: /classic baseball cap/i.test(q) ? CLASSIC : [] } } });
  }
  const url = new URL(s);
  if (!url.hostname.endsWith('.dealpage-proof.dev')) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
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
const dir = mkdtempSync(join(tmpdir(), 'mare-dealpage-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net % 250 + 1}`;
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
// a person's navigation in a browser from a buy page of the sea (the marks Chrome sends when a link on the page is followed)
const nav = (extra = {}) => ({ accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'user-agent': CHROME, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-origin', 'upgrade-insecure-requests': '1', referer: `${BASE}/buy/baseball-cap`, ...extra });
const agent = (accept = 'application/json') => ({ accept, 'user-agent': 'dealpage-proof-agent/1.0' });
const call = async (path, { headers = {}, method = 'GET', ip = fresh() } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { 'x-forwarded-for': ip, ...headers } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
// the buy page of baseball caps as the node keeps it: three offers in USD, one in EUR, one of the store checked, one without a product page
const kept = (title, price, currency, host, store) => ({ title, price, currency, inStock: true, store, storeHost: host, url: `https://${host}/products/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, checkout: `https://${host}/cart/c/9` });
await kv.set('buy:baseball-cap:any', { at: '2026-12-02 17:00 UTC', products: [
  kept('Trucker Baseball Cap', 30, 'USD', 'north.dealpage-proof.dev', 'North Caps'),
  kept('Dad Baseball Cap', 19, 'USD', 'south.dealpage-proof.dev', 'South Caps'),
  kept('Wool Baseball Cap', 15, 'EUR', 'euro.dealpage-proof.dev', 'Euro Caps'),
  kept('Own Baseball Cap', 12, 'USD', SHOP, 'Cap Shop'),
  kept('Snapback Baseball Cap', 22, 'USD', 'west.dealpage-proof.dev', 'West Caps'),
  { title: 'Market Baseball Cap', price: 9, currency: 'USD', inStock: true, store: 'Market', url: 'https://market.dealpage-proof.dev/item/77' },
] }, 86400);
const JIMMY = `/deal?url=${encodeURIComponent(`https://${SHOP}/products/jimmy`)}`, CLASSIC_Q = `/deal?url=${encodeURIComponent(`https://${SHOP}/products/classic`)}`;
const section = (text, id) => { const m = new RegExp(`<(section|ol) id="${id}">([\\s\\S]*?)</\\1>`).exec(text); return m ? m[2] : null; };
const stores = (html) => [...String(html || '').matchAll(/<li><b>([^<]*)<\/b>/g)].map((m) => m[1]);
const people = async () => (await call('/funnel.json', { ip: '127.0.0.1', headers: agent() })).j?.onward?.deal_checks_by_people_today ?? 0;

console.log('page');
let before = 0;
await proof('a person\'s browser gets the check as a page: product, store and price in the heading, the verdict first, noindex, no-store, the next-call headers', async () => {
  before = await people();
  const r = await call(JIMMY, { headers: nav() });
  assert.equal(r.status, 200); assert.match(r.h['content-type'], /^text\/html/);
  assert.ok(r.text.startsWith('<!doctype html>'), 'the body begins with the page, nothing in front of it');
  const h1 = /<h1>([^<]*)<\/h1>/.exec(r.text)?.[1] || ''; assert.ok(h1.includes('JIMMY BASEBALL CAP') && h1.includes(SHOP) && h1.includes('25 USD'), h1);
  const lead = /<\/h1>\s*<p class="lead">([^<]*)<\/p>/.exec(r.text)?.[1] || ''; assert.ok(lead.startsWith('On this page: 25 USD, in stock.'), lead);
  assert.ok(lead.includes('No matching offer in stock at another Shopify store was found'), 'the verdict line');
  assert.ok(r.text.includes('<meta name="robots" content="noindex,nofollow">'), 'noindex in the page'); assert.match(r.h['x-robots-tag'] || '', /noindex/);
  assert.equal(r.h['cache-control'], 'no-store'); assert.ok(r.h['x-mare-next'], 'X-Mare-Next of 3.117.0');
  assert.ok(r.text.includes('&amp;format=json'), 'the same answer as JSON is linked');
});
await proof('no other store had it: the three cheapest offers of the buy page in USD, cheapest first, none of the store checked, marked as not the same product', async () => {
  const r = await call(JIMMY, { headers: nav() }), s = section(r.text, 'similar');
  assert.ok(s, 'a section of similar items'); assert.ok(s.includes('Similar items, not the same product'), 'its words');
  assert.deepEqual(stores(s), ['South Caps', 'West Caps', 'North Caps']);
  assert.ok(!s.includes(SHOP) && !s.includes('Euro Caps') && !s.includes('market.dealpage-proof.dev'), 'not the store checked, not another currency, only product pages');
  assert.ok(s.includes(`${BASE}/deal?url=${encodeURIComponent('https://south.dealpage-proof.dev/products/dad-baseball-cap')}`.replace(/&/g, '&amp;')), 'each with its own free check');
  assert.ok(s.includes(`${BASE}/buy/baseball-cap`), 'the buy page'); assert.ok(!s.includes('class="cm"') && s.includes('carry no commission'), 'no commission on similar items, and it says so');
});
await proof('a person\'s check opened as a page counts once in deal_checks_by_people_today, as before', async () => {
  const now = await people(); assert.equal(now, before + 2, `${before} → ${now}`);
});

console.log('order');
await proof('a check that found the item elsewhere names no similar items and lists the stores in the order of the JSON', async () => {
  const j = (await call(CLASSIC_Q, { headers: agent() })).j; assert.equal(j?.verdict?.word, 'cheaper-elsewhere');
  const order = j.elsewhere.map((o) => o.store); assert.deepEqual(order, ['First Shop', 'Second Shop']);
  const r = await call(CLASSIC_Q, { headers: nav() }); assert.match(r.h['content-type'], /^text\/html/);
  assert.equal(section(r.text, 'similar'), null, 'no similar items'); assert.deepEqual(stores(section(r.text, 'elsewhere')), order);
});

console.log('agents');
await proof('an agent that accepts text/html without navigating, format=json, HEAD and POST get JSON with the same product, verdict and offers', async () => {
  const a = await call(JIMMY, { headers: agent() }); assert.match(a.h['content-type'], /^application\/json/);
  for (const [what, r] of [
    ['Accept text/html,*/*', await call(JIMMY, { headers: agent('text/html,*/*') })],
    ['format=json', await call(`${JIMMY}&format=json`, { headers: nav() })],
    ['POST', await call(JIMMY, { headers: nav(), method: 'POST' })],
  ]) {
    assert.match(r.h['content-type'], /^application\/json/, what);
    assert.deepEqual(Object.keys(r.j).filter((k) => k !== 'upgrade'), Object.keys(a.j).filter((k) => k !== 'upgrade'), what);
    assert.deepEqual([r.j.product, r.j.verdict.word, r.j.elsewhere], [a.j.product, a.j.verdict.word, a.j.elsewhere], what);
  }
  const h = await call(JIMMY, { headers: nav(), method: 'HEAD' }); assert.doesNotMatch(h.h['content-type'] || '', /text\/html/, 'HEAD');
});
await proof('the paid door /x402/deal never answers with the page', async () => {
  const r = await call(`/x402${JIMMY}`, { headers: nav() }); assert.equal(r.status, 402); assert.doesNotMatch(r.h['content-type'] || '', /text\/html/);
});

console.log('none');
await proof('a page without a product: the same sentences as a page, a field to check another page, no similar items', async () => {
  const q = `/deal?url=${encodeURIComponent(`https://${SHOP}/about`)}`, j = (await call(q, { headers: agent() })).j, r = await call(q, { headers: nav() });
  assert.equal(j.found, false); assert.match(r.h['content-type'], /^text\/html/);
  const lead = /<\/h1>\s*<p class="lead">([^<]*)<\/p>/.exec(r.text)?.[1] || ''; assert.equal(lead, j.verdict.lines.join(' ').replace(/'/g, '&#39;'));
  assert.ok(/<form method="get" action="[^"]*\/deal">/.test(r.text) && r.text.includes('name="url"'), 'the field'); assert.equal(section(r.text, 'similar'), null);
});
console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['the page for every Accept text/html, navigating or not', 'node/dealpage.mjs', " && (h('sec-fetch-mode') === 'navigate' || h('sec-fetch-dest') === 'document');", ';'],
    ['format=json forgotten', 'node/dealpage.mjs', "  if (String(params?.get?.('format') || '').toLowerCase() === 'json') return false;\n", ''],
    ['similar items in any currency', 'node/dealpage.mjs', "    .filter((p) => String(p.currency || '').toUpperCase() === cur)\n", ''],
    ['similar items of the store checked', 'node/dealpage.mjs', "    .filter((p) => !ex || (hostOf(p) !== ex && String(p.storeHost || '').toLowerCase().replace(/^www\\./, '') !== ex))\n", ''],
    ['similar items not marked as another product', 'node/dealpage.mjs', "  label: 'Similar items, not the same product',", "  label: 'Similar items',"],
    ['similar items also when the item was found elsewhere', 'node/dealpage.mjs', "none: Object.freeze(['no-comparison', 'nothing-to-compare']),", "none: Object.freeze(['no-comparison', 'nothing-to-compare', 'cheaper-elsewhere']),"],
    ['similar items dearest first', 'node/dealpage.mjs', '.sort((a, b) => Number(a.price) - Number(b.price))', '.sort((a, b) => Number(b.price) - Number(a.price))'],
    ['the stores elsewhere in another order', 'node/dealpage.mjs', 'x.elsewhere.map((o) => offerLi(o, mark))', '[...x.elsewhere].reverse().map((o) => offerLi(o, mark))'],
    ['the page open to search engines', 'node/dealpage.mjs', "const robots = '<meta name=\"robots\" content=\"noindex,nofollow\">';", "const robots = '';"],
    ['the page for POST and HEAD too', 'node/core.mjs', "if (path === DEAL.free && req.method === 'GET' && dealWantsPage(", 'if (path === DEAL.free && dealWantsPage('],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-dealpage-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/dealpage-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
