// Mare Liberum · proof of the ready price check on the buy pages (3.98, "Der Preis-Check je Angebot"): an assistant or a person
// on /buy/<need> finds, for every offer with a store's own product page, the free check of exactly that page, and the page
// opens with the check of its cheapest fitting offer. It proves, without the network:
//   offer    every offer whose link is a store product page carries its own check (GET /deal?url=<that page>) in the page and
//            in the JSON; an offer on Amazon, a cart or a collection page carries none
//   first    the first line names the cheapest offer in stock whose title names the item asked for, in the most common
//            currency; a cheaper item of another kind, an out-of-stock one or one in a rarer currency is never named; with no
//            fitting offer there is no named offer
//   onward   the weekend balance with that page filled in only while adding is open (to the end of 30 Nov 2026), the price
//            history only for a known need, the one-store price always
//   same     the offers keep their order and their links; the free deal check stays right after the heading; llms.txt says it
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/buycheck-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: nothing answers, the proof uses no network
globalThis.fetch = async () => new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the node, with the last offers of two needs kept
const BASE = 'https://mare.test', LLMS = readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), SITE = { '/llms.txt': { body: LLMS, type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { buyNext, cheapestFitting, offersChecked } = await imp('buycheck.mjs'), { checkPrice } = await imp('decidecheck.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-buycheck-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, waitUntil: () => {}, creditSweepMs: 0 };
const offer = (title, price, host, extra = {}) => ({ title, price, currency: 'USD', store: host.split('.')[0], storeHost: host, url: `https://${host}/products/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, inStock: true, ...extra });
const DUVET = [
  offer('Down Duvet Queen', 189, 'alpha-bed.example'),
  offer('Duvet Cover Clips (8 pack)', 9, 'clip-shop.example'),              // cheaper, but not a duvet
  offer('Linen Duvet King', 159, 'beta-linen.example', { checkout: 'https://beta-linen.example/cart/1:1' }),
  offer('Wool Duvet Single', 99, 'gamma-wool.example', { inStock: false }),  // cheapest duvet, out of stock
  offer('Silk Duvet', 79, 'delta-silk.example', { currency: 'EUR' }),       // cheaper, rarer currency
  { title: 'Cotton Duvet Double', price: 120, currency: 'USD', store: 'amazon', storeHost: 'www.amazon.com', url: 'https://www.amazon.com/dp/B0DUVET', inStock: true },
  offer('Feather Duvet', 140, 'eps-feather.example', { url: 'https://eps-feather.example/collections/duvets' }),
];
const ORDER = DUVET.map((p) => p.title);
await kv.set('buy:duvet:any', { products: DUVET, at: '2026-11-29 09:00 UTC' }, 86400);
await kv.set('buy:clip-only:any', { products: [DUVET[1]], at: '2026-11-29 09:00 UTC' }, 86400);
let net = 0; const fresh = () => `198.51.${100 + (net >> 8)}.${++net & 255}`;
const BROWSER = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const call = async (path, accept = 'text/html') => {
  const res = await core.handle(new Request(BASE + path, { headers: { accept, 'user-agent': BROWSER, 'x-forwarded-for': fresh() } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, text, j };
};
const deal = (u) => `${BASE}/deal?url=${encodeURIComponent(u)}&from=buy`;
const html = (u) => deal(u).replace(/&/g, '&amp;');
const LINEN = DUVET[2];

console.log('offer');
const page = await call('/buy/duvet'), json = await call('/buy/duvet.json', 'application/json');
await proof('every offer with a store product page carries its own free check, in the page and in the JSON', async () => {
  assert.equal(page.status, 200); assert.equal(json.status, 200);
  for (const p of DUVET.filter((x) => /\/products\//.test(x.url) && !/amazon/.test(x.url))) {
    assert.ok(page.text.includes(`<a class="check" href="${html(p.url)}" rel="nofollow">check this price free</a>`), `the page checks ${p.title}`);
    assert.equal(json.j.products.find((x) => x.title === p.title).check_price, deal(p.url), `the JSON checks ${p.title}`);
  }
});
await proof('an offer on Amazon or on a collection page carries no check, and nothing is guessed', async () => {
  for (const t of ['Cotton Duvet Double', 'Feather Duvet']) assert.equal(json.j.products.find((x) => x.title === t).check_price, undefined, t);
  assert.ok(!page.text.includes(encodeURIComponent('https://www.amazon.com/dp/B0DUVET')), 'no check of an Amazon page');
  assert.equal((page.text.match(/class="check"/g) || []).length, 5, 'five offers, five checks');
});
await proof('the offers keep their order, their titles and their own links', async () => {
  assert.deepEqual(json.j.products.map((p) => p.title), ORDER);
  assert.deepEqual(json.j.products.map(({ check_price, ...p }) => p), DUVET);
  for (const p of DUVET.filter((x) => /\/products\//.test(x.url))) assert.ok(page.text.includes(`href="${p.url}" rel="nofollow noopener"`), `${p.title} links its store as before`);
});

console.log('first');
await proof('the first line names the cheapest duvet in stock, in dollars, with its ready check', async () => {
  const m = /<p id="buy-check">([\s\S]*?)<\/p>/.exec(page.text); assert.ok(m, 'the first line');
  assert.ok(m[1].startsWith(`The cheapest offer here that names the item and stands under no caution: Linen Duvet King at beta-linen, 159 USD. <a href="${html(LINEN.url)}" rel="nofollow">Check this price free</a>`), m[1]);
  assert.deepEqual(json.j.next.check_price, { call: `GET ${deal(LINEN.url)}`, url: deal(LINEN.url), offer: { title: LINEN.title, store: 'beta-linen', price: 159, currency: 'USD', page: LINEN.url } });
});
await proof('the line stands right after the free deal check, which follows the heading, its sentence and the button to the store', async () => {
  assert.ok(/<h1>Duvet<\/h1><p>[^<]*<\/p>\n<p class="buy-step">(?:(?!<\/p>)[\s\S])*<\/p>(?:<\/div>)*\n<p id="deal-first">[\s\S]*?<\/p>(?:<\/div>)*\n<p id="buy-check">/.test(page.text), 'heading, sentence, button, deal check, buy check (the skin may close its wrappers between)');
});
await proof('a cheaper item of another kind, one out of stock, one in a rarer currency is never the first', async () => {
  const f = cheapestFitting('duvet', DUVET); assert.equal(f.title, 'Linen Duvet King');
  assert.equal(cheapestFitting('duvet', [DUVET[1]]), null, 'clips are not a duvet');
  assert.equal(cheapestFitting('duvet', [DUVET[3]]), null, 'out of stock');
  assert.equal(cheapestFitting('duvet', [DUVET[0], DUVET[4]]).title, 'Down Duvet Queen', 'one dollar and one euro offer: the first currency wins the tie');
  assert.equal(cheapestFitting('duvet', [DUVET[4], DUVET[0], { ...DUVET[4], title: 'Silk Duvet Two', price: 85 }]).title, 'Silk Duvet', 'two euro offers win over one in dollars');
  // (since 3.219) an offer to rent is no offer to buy, unless the need asks for one; a page that names its offer gets that one
  const rent = { ...DUVET[0], price: 3, store: 'Red Finch Rental' };
  assert.equal(cheapestFitting('duvet', [rent, DUVET[0]]).store, DUVET[0].store); assert.equal(cheapestFitting('duvet rental', [{ ...rent, title: 'Duvet Rental' }]).price, 3);
  // (since 3.227) a store that calls itself wholesale sells to shops; the word in a title says nothing about the store
  const trade = { ...DUVET[0], price: 3, store: 'Aromas Wholesale' };
  assert.equal(cheapestFitting('duvet', [trade, DUVET[0]]).store, DUVET[0].store); assert.equal(cheapestFitting('wholesale duvet', [trade, DUVET[0]]).price, 3); for (const p of [{ ...trade, store: 'Aromasb2b' }, { ...trade, store: 'Aromas', url: 'https://aromas-wholesale.example/products/duvet' }]) assert.equal(cheapestFitting('duvet', [p, DUVET[0]]).store, DUVET[0].store); assert.equal(cheapestFitting('duvet', [{ ...trade, store: 'Red Finch', title: `${DUVET[0].title} at wholesale price` }, DUVET[0]]).price, 3);
  const named = buyNext(BASE, { need: 'duvet', products: DUVET, pick: { url: DUVET[0].url } }); assert.equal(named.check_price.offer.title, DUVET[0].title, 'the offer handed in');
  assert.equal(buyNext(BASE, { need: 'duvet', products: DUVET, pick: null }).check_price, null, 'a page that names none');
});
await proof('with no fitting offer the page names no offer, and every check stays', async () => {
  const r = await call('/buy/clip-only'), j = await call('/buy/clip-only.json', 'application/json');
  assert.ok(r.text.includes('<p id="buy-check">Every offer below with a store page carries its own free price check.'), 'the plain line');
  assert.equal(j.j.next.check_price, null); assert.equal(j.j.products[0].check_price, deal(DUVET[1].url));
});

console.log('onward');
await proof('the weekend balance with that page only to the end of 30 Nov 2026, the history only for a known need', async () => {
  const on = buyNext(BASE, { need: 'duvet', slug: 'duvet', products: DUVET, day: '2026-11-30', known: true });
  assert.equal(on.bfcm_add, `${BASE}/seen/bfcm-2026?add=${encodeURIComponent(LINEN.url)}`);
  assert.equal(on.history, `${BASE}/history/duvet`); assert.equal(on.seen_quote, `${BASE}/seen/quote`);
  const off = buyNext(BASE, { need: 'duvet', slug: 'duvet', products: DUVET, day: '2026-12-01', known: false });
  assert.equal(off.bfcm_add, undefined, 'closed on 1 Dec'); assert.equal(off.history, undefined, 'no history for an unknown need');
  assert.equal(buyNext(BASE, { need: 'duvet', slug: 'duvet', products: [DUVET[1]], day: '2026-11-29' }).bfcm_add, undefined, 'no page, nothing to add');
  const day = new Date().toISOString().slice(0, 10);
  assert.equal(Boolean(json.j.next.bfcm_add), day <= '2026-11-30', 'the live page follows the calendar');
  assert.equal(json.j.next.history, `${BASE}/history/duvet`); assert.ok(page.text.includes(`<a href="${BASE}/history/duvet">price history</a>`));
  assert.ok(page.text.includes(`<a href="${BASE}/seen/quote">what asking only one store costs</a>`));
});
await proof('the checks are free calls of the deal check, never a paid door or the app door', async () => {
  const links = [...page.text.matchAll(/class="check" href="([^"]+)"/g)].map((m) => m[1]);
  for (const l of links) assert.ok(l.startsWith(`${BASE}/deal?url=`) && !/x402|\/mcp\/app/.test(l), l);
  assert.equal(checkPrice(BASE, 'https://www.amazon.de/x/products/y'), null);
  assert.deepEqual(offersChecked([{ title: 'x' }], BASE), [{ title: 'x' }]);
});
await proof('llms.txt says the buy pages carry a ready check for each offer', async () => {
  assert.ok(/each offer carries its own free price check[^\n]*since 3\.98/.test(LLMS), 'the sentence');
});
console.log(`\n${passed} of ${passed + failed} proofs passed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['offers without their check in the page', 'node/needs.mjs', '${offerCheckHtml(p, base, esc)}', ''],
    ['the JSON without the checks', 'node/core.mjs', 'products: offersChecked(products, base), stores:', 'products, stores:'],
    ['a cheap item of another kind as the first', 'node/buycheck.mjs', " && matchOf(need, p.title).strength === 'strong'", ''],
    ['an offer to rent as the first', 'node/buycheck.mjs', ' && toBuy(need, p));', ');'],
    ['a wholesale store as the first', 'node/buycheck.mjs', '!tradeStore({ store: p?.store, host: hostAt(p?.url) })', 'true'],
    ['a wholesale address as the first', 'node/buycheck.mjs', 'host: hostAt(p?.url)', "host: ''"],
    ['an out-of-stock offer as the first', 'node/buycheck.mjs', 'p && p.inStock !== false && ', 'p && '],
    ['the first without the most common currency', 'node/buycheck.mjs', 'fit.filter((p) => p.currency === cur).reduce(', 'fit.reduce('],
    ['an Amazon page checked', 'node/buycheck.mjs', "const c = checkHere(base, p?.url); return c ?", "const c = p?.url ? `${trim(base)}/deal?url=${encodeURIComponent(p.url)}` : null; return c ?"],
    ['the weekend balance after 30 Nov', 'node/buycheck.mjs', '...(page && bfcmAddOpen(day) ?', '...(page ?'],
    ['the history for any need', 'node/buycheck.mjs', '...(known && slug ?', '...(slug ?'],
    ['the line moved before the deal check', 'node/needs.mjs', '${dealLine(base)}\n${n ? buyNextHtml(next, esc) : \'\'}', '${n ? buyNextHtml(next, esc) : \'\'}${dealLine(base)}\n'],
    ['the offers sorted by price', 'node/buycheck.mjs', 'export const offersChecked = (products, base) => (Array.isArray(products) ? products : [])', 'export const offersChecked = (products, base) => (Array.isArray(products) ? [...products].sort((a, b) => a.price - b.price) : [])'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-buycheck-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/buycheck-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000, env: { ...process.env, NODE_PATH: join(ROOT, 'node_modules') } });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
