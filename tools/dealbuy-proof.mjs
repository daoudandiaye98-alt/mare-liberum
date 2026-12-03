// Mare Liberum · proof of the step to the store (3.128, Bauliste 44). The price check a person opens in a browser (GET /deal?url=…
// as a page, since 3.119) shows one button right under the verdict to the cheapest store checked, and a click on any store link
// of the page is counted by a beacon (POST /out) by the store's host only. It proves, with shops, a catalog and DNS of its own
// (no network):
//   button   the button opens the cheapest store in the page's currency: another store's link exactly as the JSON gives it when
//            that store is cheaper, the page's own link when nothing is cheaper or nothing matched; never an offer under a
//            caution, never another currency (directly at the module too), and the words beside a link that pays
//   keep     a link to check the same page again stands under the button
//   plan     the dive plan stands after the page, so the heading, the verdict and the button come first
//   agents   the JSON for an agent carries nothing of the page: no button, no marks, and the link the button opens is the
//            link the JSON names
//   beacon   a click's beacon from the page in a person's browser counts once per network, store and UTC day, shown in GET /deal
//            today.people.to_store and /funnel.json to_store; a beacon from another page, another site, a driven browser, a
//            program, with a host that is no host or a place out of range counts nowhere; GET /out is no door to read
//   kept     the day kept holds counts and store hosts only: never the address, the client string or the product page
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/dealbuy-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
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
process.env.MARE_VIA_SECRET = 'dealbuy-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-03T06:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 60_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: a cap shop, the catalog, DNS
const CATALOG = 'https://catalog.shopify.com/api/ucp/mcp', SHOP = 'cap.dealbuy-proof.dev';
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
  [/classic baseball cap/i, [offer('Classic Baseball Cap', 3500, 'USD', 'second.dealbuy-proof.dev', 'Second Shop'), offer('Classic Baseball Cap', 3000, 'USD', 'first.dealbuy-proof.dev', 'First Shop')]],
  // a cheaper offer far below the others (a caution), two plain ones
  [/field cap olive/i, [offer('Field Cap Olive', 4800, 'USD', 'beta.dealbuy-proof.dev', 'Beta Caps'), offer('Field Cap Olive', 1000, 'USD', 'cheap.dealbuy-proof.dev', 'Cheap Caps'), offer('Field Cap Olive', 4500, 'USD', 'alpha.dealbuy-proof.dev', 'Alpha Caps')]],
  // only dearer stores: the page itself is the cheapest
  [/harbour cap navy/i, [offer('Harbour Cap Navy', 2600, 'USD', 'dear.dealbuy-proof.dev', 'Dear Caps')]],
];
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s === CATALOG) {
    const q = String(JSON.parse(o.body)?.params?.arguments?.catalog?.query || '');
    return answer({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products: CATALOGS.find(([re]) => re.test(q))?.[1] || [] } } });
  }
  const url = new URL(s);
  if (!url.hostname.endsWith('.dealbuy-proof.dev')) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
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
const { buyPick, buyHtml } = await imp('dealpage.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-dealbuy-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net % 250 + 1}`;
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const nav = (extra = {}) => ({ accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'user-agent': CHROME, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-origin', 'upgrade-insecure-requests': '1', referer: `${BASE}/buy/baseball-cap`, ...extra });
const agent = (accept = 'application/json') => ({ accept, 'user-agent': 'dealbuy-proof-agent/1.0' });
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

console.log('button');
let classicJson = null;
await proof('another store is cheaper: the button opens it, with its link exactly as the JSON names it, right under the verdict', async () => {
  classicJson = (await call(CLASSIC, { headers: agent() })).j; assert.equal(classicJson?.verdict?.word, 'cheaper-elsewhere');
  const r = await call(CLASSIC, { headers: nav() }), b = button(r.text); assert.ok(b, 'a button');
  const first = classicJson.elsewhere.find((o) => o.store === 'First Shop'); assert.ok(first?.url, 'the JSON names the first shop\'s page');
  assert.equal(unesc(b[1]), first.url, 'the link exactly as the JSON gives it');
  assert.equal(b[3], 'Open at First Shop – 30 USD');
  assert.ok(b[2].includes('data-out="first.dealbuy-proof.dev"') && b[2].includes('data-rank="1"') && b[2].includes('data-top="1"'), b[2]);
  assert.ok(/<p class="lead">[^<]*<\/p>\s*<p class="buy-step">/.test(r.text), 'the button right under the verdict');
  assert.ok(r.text.includes('nobody paid for this place'), 'the words under the button');
});
await proof('a check to keep: the link to check the same page again stands under the button', async () => {
  const r = await call(CLASSIC, { headers: nav() }), again = `${BASE}/deal?url=${encodeURIComponent(`https://${SHOP}/products/classic`)}`;
  const m = /<p class="buy-step">((?:(?!<h2)[\s\S])*?)<p><small>Keep this check: [^<]*<a href="([^"]*)"/.exec(r.text); assert.ok(m, 'the line under the button, before the list'); assert.equal(unesc(m[2]), again);
});
await proof('the cheapest offer is under a caution: the button opens the cheapest plain one, never the caution', async () => {
  const j = (await call(FIELD, { headers: agent() })).j; assert.ok(j.elsewhere.some((o) => o.store === 'Cheap Caps' && o.caution), 'the JSON marks the caution');
  const b = button((await call(FIELD, { headers: nav() })).text); assert.ok(b, 'a button'); assert.equal(b[3], 'Open at Alpha Caps – 45 USD');
  assert.ok(!b[1].includes('cheap.dealbuy-proof.dev'), 'never the caution');
});
await proof('nothing is cheaper than the page: the button is the page\'s own link and says so', async () => {
  const r = await call(HARBOUR, { headers: nav() }), b = button(r.text); assert.ok(b, 'a button');
  assert.equal(unesc(b[1]), `https://${SHOP}/products/harbour`); assert.equal(b[3], `Open at ${SHOP} – 20 USD`); assert.ok(b[2].includes('data-rank="0"'), b[2]);
  assert.ok(r.text.includes('This is the page you checked: no other store found has it for less.'), 'its words');
});
await proof('nothing matched (no-comparison): the button is the page\'s own link, and the similar items stay as in 3.119', async () => {
  await kv.set('buy:baseball-cap:any', { at: '2026-12-03 05:00 UTC', products: [{ title: 'Dad Baseball Cap', price: 19, currency: 'USD', inStock: true, store: 'South Caps', storeHost: 'south.dealbuy-proof.dev', url: 'https://south.dealbuy-proof.dev/products/dad-baseball-cap' }] }, 86400);
  const r = await call(JIMMY, { headers: nav() }), b = button(r.text); assert.ok(b, 'a button');
  assert.equal(unesc(b[1]), `https://${SHOP}/products/jimmy`); assert.ok(/<section id="similar">/.test(r.text), 'the similar items');
  assert.ok(/<section id="similar">[\s\S]*data-out="south.dealbuy-proof.dev"/.test(r.text), 'a similar item\'s store link is marked for the beacon too');
});
await proof('at the module: another currency never, a store\'s checkout never, out of stock never; the words of a link that pays beside it', async () => {
  const r = { found: true, product: { name: 'Cap', price: 40, currency: 'USD', in_stock: true, url: 'https://own.dealbuy-proof.dev/products/cap' }, page: { host: 'own.dealbuy-proof.dev' }, elsewhere: [
    { store: 'Euro', price: 10, currency: 'EUR', url: 'https://euro.dealbuy-proof.dev/products/cap' },
    { store: 'Cart', price: 12, currency: 'USD', checkout: 'https://cart.dealbuy-proof.dev/cart/c/1' },
    { store: 'Gone', price: 13, currency: 'USD', in_stock: false, url: 'https://gone.dealbuy-proof.dev/products/cap' },
    { store: 'Paid', price: 35, currency: 'USD', url: 'https://paid.dealbuy-proof.dev/products/cap?aff=1', commission: true, commission_disclosure: 'We may earn a commission on this link.' },
  ] };
  const p = buyPick(r); assert.equal(p.store, 'Paid'); assert.equal(p.rank, 4); assert.equal(p.url, 'https://paid.dealbuy-proof.dev/products/cap?aff=1');
  const h = buyHtml(p, null, 'commission'); assert.ok(h.includes('<small class="cm">We may earn a commission on this link.</small>'), 'the words beside the link that pays');
  assert.equal(buyPick({ ...r, product: { ...r.product, in_stock: false }, elsewhere: [r.elsewhere[2]] }), null, 'no button when nothing is in stock');
});

console.log('plan');
await proof('the dive plan stands after the page: heading, verdict and button come first', async () => {
  const r = await call(CLASSIC, { headers: nav() }); const at = r.text.indexOf('class="buy-step"'), plan = r.text.indexOf('<div class="plan" id="plan"');
  assert.ok(at > 0 && plan > 0, `button ${at}, plan ${plan}`); assert.ok(plan > r.text.indexOf('</main>') && plan > at, 'the plan after the page');
});

console.log('agents');
await proof('the JSON for an agent carries nothing of the page: no button, no marks, no beacon', async () => {
  const a = await call(CLASSIC, { headers: agent() }); assert.match(a.h['content-type'], /^application\/json/);
  for (const w of ['data-out', 'buy-step', 'Keep this check', '/out', 'nobody paid for this place']) assert.ok(!a.text.includes(w), w);
  assert.deepEqual(a.j.elsewhere, classicJson.elsewhere);
});

console.log('beacon');
await proof('a click\'s beacon from the page in a person\'s browser counts once per network, store and day, in GET /deal and /funnel.json', async () => {
  const before = await clicks(), ip = fresh();
  const r = await beacon({ door: 'deal', host: 'first.dealbuy-proof.dev', rank: 1, top: true }, { ip }); assert.equal(r.status, 204);
  await beacon({ door: 'deal', host: 'first.dealbuy-proof.dev', rank: 1, top: true }, { ip });
  await beacon({ door: 'deal', host: 'second.dealbuy-proof.dev', rank: 2, top: false }, { ip });
  const t = await toStore(); assert.equal(t.clicks, before + 2, JSON.stringify(t)); assert.equal(t.first_offer, 1); assert.equal(t.other, 1);
  assert.deepEqual(t.stores.map((x) => x.host).sort(), ['first.dealbuy-proof.dev', 'second.dealbuy-proof.dev']);
  const f = (await call('/funnel.json', { ip: '127.0.0.1', headers: agent() })).j; assert.equal(f?.to_store?.today?.clicks, before + 2); assert.ok(/People who opened a store/.test(f.to_store.line));
});
await proof('a beacon from another page, another site, a driven browser, a program, with no host or a place out of range counts nowhere', async () => {
  const before = await clicks(), ok = { door: 'deal', host: 'first.dealbuy-proof.dev', rank: 1, top: true };
  for (const [what, r] of [
    ['from another page of the sea', await beacon(ok, { headers: { referer: `${BASE}/buy/baseball-cap` } })],
    ['from another site', await beacon(ok, { headers: { 'sec-fetch-site': 'cross-site', origin: 'https://evil.example', referer: 'https://evil.example/deal' } })],
    ['a driven browser', await beacon(ok, { headers: { 'user-agent': `${CHROME} HeadlessChrome/131` } })],
    ['a program', await beacon(ok, { headers: { 'user-agent': 'curl/8.4', 'sec-fetch-site': '', 'sec-fetch-mode': '', 'sec-fetch-dest': '' } })],
    ['a host that is no host', await beacon({ ...ok, host: '<script>alert(1)</script>' })],
    ['a place out of range', await beacon({ ...ok, rank: 99 })],
    ['another door', await beacon({ ...ok, door: 'buy' })],
    ['no JSON', await beacon('host=first.dealbuy-proof.dev')],
  ]) assert.equal(r.status, 204, what);
  assert.equal(await clicks(), before, 'nothing counted');
  const g = await call('/out', { headers: nav() }); assert.equal(g.status, 405);
});
await proof('the day kept holds counts and store hosts only: never the address, the client string or the product page', async () => {
  const ip = '203.0.113.77'; await beacon({ door: 'deal', host: 'alpha.dealbuy-proof.dev', rank: 2, top: false }, { ip });
  const keys = await kv.keys('out:'); assert.ok(keys.length >= 1, 'a day is kept'); assert.ok(keys.every((k) => /^out:day:\d{4}-\d{2}-\d{2}$/.test(k)), keys.join(','));
  const s = JSON.stringify(await kv.get(keys[0]));
  for (const w of [ip, '203.0.113', 'Chrome', 'products/', SHOP, 'mare.test']) assert.ok(!s.includes(w), `${w} kept: ${s}`);
  assert.ok(s.includes('alpha.dealbuy-proof.dev'), 'the store host');
});
console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['an offer under a caution in the button', 'node/dealpage.mjs', '.filter(({ o }) => o && !o.caution && ', '.filter(({ o }) => o && '],
    ['the button in any currency', 'node/dealpage.mjs', ".filter(({ o }) => String(o.currency || '').toUpperCase() === cur)\n", ''],
    ['the dearest store in the button', 'node/dealpage.mjs', 'return all.reduce((best, c) => (c.price < best.price ? c : best));', 'return all.reduce((best, c) => (c.price > best.price ? c : best));'],
    ['the button through a door of the sea', 'node/dealpage.mjs', '<a class="buy" href="${esc(pick.url)}"', '<a class="buy" href="/via/${esc(pick.url)}"'],
    ['the words of a link that pays left out', 'node/dealpage.mjs', "${pick.commission === true ? ` <small class=\"cm\">${esc(pick.commission_disclosure || mark)}</small>` : ''}", ''],
    ['no check to keep', 'node/dealpage.mjs', "${again ? `<p><small>${esc(BUY_WORDS.keep)}", "${'' ? `<p><small>${esc(BUY_WORDS.keep)}"],
    ['a beacon from any page', 'node/dealout.mjs', ' && /^\\/deal\\/?$/.test(ref.pathname);', ';'],
    ['a beacon from a driven browser', 'node/dealout.mjs', "if (!m || m.own || m.readOnly || m.kind !== 'browser' || m.driven) return false;", "if (!m || m.own || m.readOnly || m.kind !== 'browser') return false;"],
    ['every click counted, not once per network', 'node/dealout.mjs', 'if (held.has(h) || held.size >= limit) return false;', 'if (held.size >= limit) return false;'],
    ['any place accepted', 'node/dealout.mjs', ' || rank < 0 || rank > DEAL_OUT.maxRank) return null;', ') return null;'],
    ['the route forgetting to count', 'node/core.mjs', 'dealOutOf(cfg.kv || db.kv)?.count(', 'void ('],
    ['the stores people opened left out of GET /deal', 'node/core.mjs', 'if (toStore) people.to_store = toStore;', ''],
    ['the dive plan back before the page', 'node/skin.mjs', 'const PLAN_LATE = /^\\/(?:seen|buy|deal)(?:\\/|$)/;', 'const PLAN_LATE = /^\\/(?:seen|buy)(?:\\/|$)/;'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-dealbuy-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/dealbuy-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
