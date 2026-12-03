// Mare Liberum · proof of the store caution (3.151, Lotse 3 of 3 Dec 2026, "Fake-Shop-Warnung auf der Preisprüfung"). On 3 Dec a
// Sony headphone was checked for 15.93 GBP on adidasfan.shop, a page that named the brand Adidas, and the check said nothing about
// it. It proves, with shops, a catalog and DNS of its own (no network):
//   signals  a Sony item under an address named after Adidas and under the brand Adidas gets store_risk with other_brand and
//            brand_mismatch; a Nike item on nikeoutlet.shop gets named_after_brand; a Sony item 81 % below the median of the
//            offers found gets far_below
//   clean    the maker's own address (sony.co.uk), a store with its own name (a cap shop, a tea shop), an accessory naming the
//            item it fits (a case for an iPhone), an address that merely ends in a maker's word (pineapplecases.com) and a name
//            that points to two makers get no store_risk and keep their verdict as before
//   verdict  the caution is the verdict's line right under the page's price, with its rule; the JSON carries store_risk
//   page     the page for people names the caution and shows no button and no schema.org Offer leading to such a store; a clean
//            page keeps its button
//   record   the open record of such a check keeps store_risk and the line; a record kept before 3.151 is read back as risky
//   gifts    the gift shelves leave a record under a caution out and keep a clean one
//   count    GET /deal today.store_risk_flagged counts the checks with a caution, once each
//   words    llms.txt says it
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/storerisk-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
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
process.env.MARE_VIA_SECRET = 'storerisk-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-03T18:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 60_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: stores, the catalog, DNS
const CATALOG = 'https://catalog.shopify.com/api/ucp/mcp';
const productHtml = (name, brand, price, cur) => `<!doctype html><html lang="en"><head><title>${name}</title>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name, brand: { '@type': 'Brand', name: brand }, offers: { '@type': 'Offer', price, priceCurrency: cur, availability: 'https://schema.org/InStock' } })}</script></head>
<body><main><h1>${name}</h1><p>A product page with enough words on it to be read as a page of a store and not as an empty shell.</p><p>Price: ${price} ${cur}</p></main></body></html>`;
const PAGES = {
  'www.adidasfan.shop/products/wh-ch720n-b': () => productHtml('WH-CH720N Wireless Noise Canceling Headphone', 'Adidas', '15.93', 'GBP'),
  'nikeoutlet.shop/products/air-max-90': () => productHtml('Nike Air Max 90', 'Nike', '39.00', 'USD'),
  'soundhouse.co.uk/products/wh-1000xm5': () => productHtml('Sony WH-1000XM5 Wireless Headphones', 'Sony', '59.00', 'GBP'),
  'www.sony.co.uk/products/wh-ch720n': () => productHtml('WH-CH720N Wireless Noise Canceling Headphone', 'Sony', '99.00', 'GBP'),
  'capshop.com/products/classic': () => productHtml('Classic Baseball Cap', 'Cap Shop', '25.00', 'USD'),
  'teashop.co.uk/products/earl-grey': () => productHtml('Earl Grey Loose Leaf Tea', 'Tea Shop', '12.50', 'GBP'),
  'pineapplecases.com/products/clear': () => productHtml('Clear Case for iPhone 15', 'Pineapple Cases', '19.00', 'USD'),
};
const HOSTS = new Set(Object.keys(PAGES).map((k) => k.split('/')[0]));
const offer = (title, cents, cur, host, name) => ({ title, price_range: { min: { amount: cents, currency: cur } }, variants: [{ price: { amount: cents, currency: cur }, availability: { available: true }, seller: { url: `https://${host}`, name }, url: `https://${host}/products/x`, checkout_url: `https://${host}/cart/1:1` }] });
const CATALOGS = [
  [/wh-1000xm5/i, [offer('Sony WH-1000XM5 Wireless Headphones', 29900, 'GBP', 'a.retail.example', 'A Retail'), offer('Sony WH-1000XM5 Wireless Headphones', 31000, 'GBP', 'b.retail.example', 'B Retail'), offer('Sony WH-1000XM5 Wireless Headphones', 32000, 'GBP', 'c.retail.example', 'C Retail')]],
];
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s === CATALOG) {
    const q = String(JSON.parse(o.body)?.params?.arguments?.catalog?.query || '');
    return answer({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products: CATALOGS.find(([re]) => re.test(q))?.[1] || [] } } });
  }
  const url = new URL(s);
  if (!HOSTS.has(url.hostname)) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
  if (url.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { status: 200, headers: { 'content-type': 'text/plain' } });
  const f = PAGES[`${url.hostname}${url.pathname}`];
  if (f) return new Response(f(), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  return new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', LLMS = readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), SITE = { '/llms.txt': { body: LLMS, type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { STORE_RISK, storeRisk, storeRiskOfRecord, makerOf, labelOf, brandOfAddress } = await imp('storerisk.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-storerisk-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net % 250 + 1}`;
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const nav = () => ({ accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'user-agent': CHROME, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-origin', 'upgrade-insecure-requests': '1', referer: `${BASE}/buy` });
const agent = () => ({ accept: 'application/json', 'user-agent': 'storerisk-proof-agent/1.0' });
const call = async (path, { headers = {}, method = 'GET', ip = fresh() } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { 'x-forwarded-for': ip, ...headers } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const q = (hostPath) => `/deal?url=${encodeURIComponent(`https://${hostPath}`)}`;
const FAN = q('www.adidasfan.shop/products/wh-ch720n-b'), OUTLET = q('nikeoutlet.shop/products/air-max-90'), LOW = q('soundhouse.co.uk/products/wh-1000xm5');
const SONY = q('www.sony.co.uk/products/wh-ch720n'), CAP = q('capshop.com/products/classic'), TEA = q('teashop.co.uk/products/earl-grey'), CASE = q('pineapplecases.com/products/clear');
const flagged = async () => (await call('/deal', { ip: '127.0.0.1', headers: agent() })).j?.today?.store_risk_flagged;
const codes = (j) => (j?.store_risk?.signals || []).map((s) => s.code).sort();
const J = {};

console.log('signals');
await proof('a Sony item under an address named after Adidas and the brand Adidas: other_brand and brand_mismatch', async () => {
  J.fan = (await call(FAN, { headers: agent() })).j;
  assert.equal(J.fan?.verdict?.word, 'no-comparison');
  assert.deepEqual(codes(J.fan), ['brand_mismatch', 'other_brand']);
  assert.equal(J.fan.store_risk.level, 'caution'); assert.equal(J.fan.store_risk.rule, STORE_RISK.rule);
  assert.match(J.fan.store_risk.line, /a Sony item, sold under an address named after Adidas \(adidasfan\.shop\)/);
  assert.match(J.fan.store_risk.line, /the page names the brand Adidas for a Sony item/);
});
await proof('a Nike item on nikeoutlet.shop: named_after_brand, not Nike\'s own address', async () => {
  J.outlet = (await call(OUTLET, { headers: agent() })).j;
  assert.deepEqual(codes(J.outlet), ['named_after_brand']);
  assert.match(J.outlet.store_risk.line, /the address nikeoutlet\.shop carries the name Nike but is not Nike's own address/);
});
await proof('a Sony headphone 81 % below the median of the offers found: far_below', async () => {
  J.low = (await call(LOW, { headers: agent() })).j;
  assert.equal(J.low?.verdict?.word, 'lowest-found'); assert.ok(J.low.median?.price > 290, JSON.stringify(J.low.median));
  assert.deepEqual(codes(J.low), ['far_below']);
  assert.match(J.low.store_risk.line, /its price of 59\.00 GBP stands 81 % below the median of the matching offers found \(304\.50 GBP\)/);
});

console.log('clean');
await proof('the maker\'s own address, stores with their own names and an accessory get no store_risk', async () => {
  for (const [what, path] of [['sony.co.uk', SONY], ['the cap shop', CAP], ['the tea shop', TEA], ['a case for an iPhone at pineapplecases.com', CASE]]) {
    const j = (await call(path, { headers: agent() })).j; J[what] = j;
    assert.equal(j?.found, true, what); assert.equal('store_risk' in j, false, `${what}: ${JSON.stringify(j?.store_risk)}`);
    assert.ok(!j.verdict.lines.some((l) => l.startsWith(STORE_RISK.line)), what);
  }
});
await proof('the parts: a name of two makers has none; labels of country domains; the maker\'s own address', async () => {
  assert.equal(makerOf('Apple Watch band for Garmin Forerunner 265'), null);
  assert.equal(makerOf('WH-CH720N Wireless Noise Canceling Headphone')?.name, 'Sony');
  assert.equal(labelOf('www.nike-outlet.co.uk'), 'nike-outlet'); assert.equal(labelOf('www.adidasfan.shop'), 'adidasfan'); assert.equal(labelOf('localhost'), null);
  assert.equal(brandOfAddress('nike.com')?.own, true); assert.equal(brandOfAddress('cheap-nike-sale.top')?.own, false);
  assert.equal(brandOfAddress('pineapple-candles.com'), null);
  assert.equal(storeRisk({ product: { name: 'Apple Watch band for Garmin Forerunner 265', brand: 'Adidas', price: 5, currency: 'USD' }, host: 'adidasfan.shop' }), null);
});

console.log('verdict');
await proof('the caution is the verdict\'s line right under the page\'s price', async () => {
  const lines = J.fan.verdict.lines;
  assert.match(lines[0], /^On this page: 15\.93 GBP/); assert.equal(lines[1], J.fan.store_risk.line);
  assert.ok(lines[1].startsWith(`${STORE_RISK.line}: `) && lines[1].endsWith(STORE_RISK.after), lines[1]);
  assert.ok(Object.keys(J.fan).indexOf('store_risk') === Object.keys(J.fan).indexOf('verdict') + 1, 'store_risk right after the verdict');
});

console.log('page');
await proof('the page for people: the caution, no button and no Offer leading to the store', async () => {
  const r = await call(FAN, { headers: nav() }); assert.equal(r.status, 200); assert.match(r.h['content-type'], /^text\/html/);
  assert.ok(r.text.includes(STORE_RISK.noButton), 'the words why there is no button');
  assert.ok(r.text.includes('Caution, this store may not be what it seems'), 'the caution in the lead');
  assert.ok(!r.text.includes('class="buy"'), 'no button'); assert.ok(!/"@type":"Offer"/.test(r.text), 'no schema.org Offer');
  assert.ok(!/<a [^>]*href="https:\/\/www\.adidasfan\.shop[^"]*"[^>]*data-out/.test(r.text), 'no store link marked as a step');
});
await proof('a clean page keeps its button to the store', async () => {
  const r = await call(CAP, { headers: nav() }); assert.ok(r.text.includes('class="buy"'), 'the button'); assert.ok(!r.text.includes(STORE_RISK.noButton));
  const s = await call(SONY, { headers: nav() }); assert.ok(s.text.includes('class="buy" href="https://www.sony.co.uk/products/wh-ch720n"'), 'the button to sony.co.uk');
});

console.log('record');
await proof('the open record keeps store_risk and the line', async () => {
  assert.ok(J.fan.record?.url, 'a record'); const id = J.fan.record.url.split('/').pop();
  const r = (await call(`/seen/${id}.json`, { headers: agent() })).j;
  assert.deepEqual(r?.store_risk, J.fan.store_risk); assert.equal(r.verdict.lines[1], J.fan.store_risk.line);
});
await proof('a record kept before 3.151 (the one of 3 Dec, without the field) is read back as risky', async () => {
  const old = { record: 'price record', id: '1f13a1a589e466b8', product: { name: 'WH-CH720N Wireless Noise Canceling Headphone', brand: 'Adidas', gtin: null, price: 15.93, list_price: null, currency: 'GBP', in_stock: true, url: 'https://www.adidasfan.shop/products/wh-ch720n-b' }, store: 'adidasfan.shop', verdict: { word: 'no-comparison', lines: [] }, median: null };
  assert.deepEqual(storeRiskOfRecord(old)?.signals.map((s) => s.code).sort(), ['brand_mismatch', 'other_brand']);
  assert.equal(storeRiskOfRecord({ ...old, product: { ...old.product, brand: 'Sony' }, store: 'sony.co.uk' }), null);
});

console.log('gifts');
await proof('the gift shelf under 25 GBP leaves the record under a caution out and keeps the clean one', async () => {
  const r = await call('/seen/gifts-2026/under-25-gbp.json', { headers: agent() }); assert.equal(r.status, 200);
  assert.ok(r.text.includes('teashop.co.uk'), 'the tea is a gift'); assert.ok(!r.text.includes('adidasfan'), 'the headphone of adidasfan.shop is none');
});

console.log('count');
await proof('GET /deal today.store_risk_flagged counts the checks with a caution, once each', async () => {
  // three checks as JSON and the one opened as a page so far
  const n0 = await flagged(); assert.equal(n0, 4, `four checks with a caution so far, ${n0}`);
  await call(CAP, { headers: agent() }); assert.equal(await flagged(), n0, 'a clean check counts nothing');
  await call(OUTLET, { headers: agent() }); assert.equal(await flagged(), n0 + 1, 'one more');
});

console.log('words');
await proof('llms.txt says it', async () => {
  assert.ok(LLMS.includes('store_risk'), 'llms.txt names store_risk'); assert.match(LLMS, /A caution about the store \(since 3\.149\)/);
});
console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['no line in the verdict', 'node/deal.mjs', '  if (risk) said(risk.line);\n', ''],
    ['no field in the answer', 'node/deal.mjs', '    ...(risk ? { store_risk: risk } : {}),\n', ''],
    ['the button leads to the store under a caution', 'node/dealpage.mjs', 'const own = !x.store_risk && p', 'const own = p'],
    ['the maker\'s own address counted as named after it', 'node/storerisk.mjs', 'if (joined === w) return { maker: m, own: true };', 'if (joined === w) return { maker: m, own: false };'],
    ['a name of two makers taken as the first', 'node/storerisk.mjs', 'return hit.length === 1 ? hit[0] : null;', 'return hit[0] || null;'],
    ['a maker\'s word anywhere in every address', 'node/storerisk.mjs', '(m.anywhere && joined.includes(w))', 'joined.includes(w)'],
    ['far below never said', 'node/storerisk.mjs', 'price <= mid * (1 - STORE_RISK.below / 100)', 'price < 0'],
    ['the record without the caution', 'node/seen.mjs', '    ...(ans.store_risk ? { store_risk: ans.store_risk } : {}),\n', ''],
    ['the gift shelves keep records under a caution', 'node/lens.mjs', '        if (storeRiskOfRecord(rec)) continue;\n', ''],
    ['the checks with a caution not counted', 'node/lens.mjs', 'if (ans.store_risk && !ctx?.uncounted)', 'if (false)'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-storerisk-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/storerisk-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
