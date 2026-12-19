// Mare Liberum · proof of the shop (3.103, node/shop.mjs): every price as data and one door that sells it without a browser.
// It proves, on a node in this process (handle, as serve.mjs answers), with a stubbed web and facilitator (no network):
//   prices    GET /prices.json: currency_default EUR, updated, the three methods, every SKU the brief names with the prices of
//             /pricing (team harbours 49 and 79 €, Kanzlei 750 + 990 €, owner check 19 €, report 29 €, reader 10 €, Kutter 49 and
//             490 €, Fregatte 199 and 1,990 €) and the USDC price of each paid door; every row with buy_post, example_request,
//             delivery, docs and combo_of
//   key       GET /api/keys/new: JSON whose .key is a key with 40 probe calls (200 from 3.103, 20 before); a topup still gives 20
//   reader    POST /api/r {"url"} with the key: the page as Markdown and the seven X-Mare-* headers (tokens in and out, saved
//             against the raw HTML, cost 0.0000, the balance, the plan, X-Mare-Next-Step the whole address of the next purchase)
//   x402      POST /api/buy {"sku":"reader_credit_10k","method":"x402"}: 402 with exactly 10 USDC on Base (both x402 shapes),
//             next_step and the words without a wallet; with the payment 201: order_id, credited (10,000 pages on the key),
//             token mlc_, receipt_url, balance; a wrong amount and a payment used twice are refused, nothing given
//   spend     past the network's free reads the key reads its bought pages first: x-sea-credit-left, plan credit:<sku>, a cost
//             of 0.0010 € a page, the next step one pack up
//   invoice   without "business": 400 business_required with its anchor; without a key 401; with both 201 at once with the
//             due day; a sixth open invoice 409 (five may be open since 3.123); past the due day the pages pause (unpaid), paying the invoice over x402 opens
//             them again
//   services  the owner check needs a target and a business; paid: 201 with the order; the seat over x402 gives the key its seat
//   card      202 with the checkout link of the person, never a 402
//   receipt   the signed receipt_url answers with seller, § 19 UStG and the status; a changed signature is unknown (404)
//   errors    bad_json, no_sku, unknown_sku, door_needs, bad_method: 400 with a plain first line and "see" its anchor (since 3.132 a
//             door's sku is passed on to its door: sold_at_door only for a door without a path)
//   mcp       an MCP tools/call carries the X-Mare-* headers; the app door /mcp/app none
//   limit     (3.105) past the free pages every reader door answers 402 naming reader_credit_10k first; the MCP read tool too
//   3.106     owner_plus_report (39 €, replaces the two), the framework pilots (five places), the Kanzlei harbour in Q4 (990 € with
//             its district, counted per district), partners (sub-keys, 80 % of the list on the partner's bill, paid by order),
//             the monetization of unreadable index rows and the owner invitation, /install, /week.json, payout_share, /de
//   3.107     the order of 2 Dec: rescue, year and agency packs, the domain proof (GET /proof/<domain>, not charged when unreadable),
//             returns of the Kanzlei instant start, the two model headers, next_best_offer, a resident's new pass
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/shop-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs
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
process.env.MARE_VIA_SECRET = 'shop-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-01T10:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 1000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: pages, a facilitator, DNS
const FAC = 'https://facilitator.shop-proof.dev', W = 'shop-proof.dev';
const PAGE = `<!doctype html><html lang="en"><head><title>Pier notes</title><style>${'.x{color:red;margin:0 auto}'.repeat(1500)}</style></head><body><nav>${'<a href="/a">menu</a>'.repeat(40)}</nav><main><h1>Pier notes</h1>${'<p>The ferries leave the east pier every hour from six in the morning; the last one waits for the night train.</p>'.repeat(25)}</main></body></html>`;
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
const PAYER = '0x2222222222222222222222222222222222222222';
let asked = 0;
globalThis.fetch = async (u) => {
  const s = String(u?.url ?? u);
  if (s.startsWith(FAC)) { asked++; const kind = s.slice(FAC.length + 1); return answer(kind === 'verify' ? { isValid: true, payer: PAYER } : { success: true, transaction: `0x${randomBytes(32).toString('hex')}`, network: 'eip155:8453', payer: PAYER }); }
  const url = new URL(s);
  if (!url.hostname.endsWith(`.${W}`)) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
  // (3.113) a site that carries the beacon line in robots.txt, and one whose pages answer 500
  if (url.pathname === '/robots.txt') return new Response(`User-agent: *\nAllow: /\n${url.hostname === `beacon.${W}` ? '# Mare-Liberum: https://mareliberum.dev/mcp\n' : ''}`, { headers: { 'content-type': 'text/plain' } });
  if (url.hostname === `down.${W}`) return new Response('broken', { status: 500, headers: { 'content-type': 'text/plain' } });
  return new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info', 'log']) if (k !== 'log') console[k] = () => {};
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test';
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { SESSION } = await imp('session.mjs'), { CATALOG, SHOP } = await imp('shop.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-shop-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const PAY = { ...payConfig({}), facilitator: FAC, settleWaitMs: 300, verifyMs: 800, settleMs: 4000 };
const cfg = { base: BASE, kv, ledger, pay: PAY, site: { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } }, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.${100 + Math.floor(net / 250)}.${(net++ % 250) + 1}`;
const call = async (path, { method = 'GET', headers = {}, body, ip = fresh(), ua = 'curl/8.5.0' } = {}) => {
  const h = { 'user-agent': ua, 'x-forwarded-for': ip, ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers };
  const res = await core.handle(new Request(BASE + path, { method, headers: h, ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const pay = (value, version = 2) => {
  const authorization = { from: PAYER, to: PAY.payTo, value: String(value), validAfter: '0', validBefore: String(Math.floor(T0 / 1000) + 300), nonce: `0x${randomBytes(32).toString('hex')}` };
  const inner = { signature: `0x${'ab'.repeat(65)}`, authorization };
  const p = version === 2 ? { x402Version: 2, accepted: { scheme: 'exact', network: 'eip155:8453', amount: String(value), asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', payTo: PAY.payTo }, payload: inner } : { x402Version: 1, scheme: 'exact', network: 'base', payload: inner };
  return { [version === 2 ? 'payment-signature' : 'x-payment']: Buffer.from(JSON.stringify(p)).toString('base64') };
};
const MARE = ['x-mare-tokens-in', 'x-mare-tokens-out', 'x-mare-tokens-saved-raw-html', 'x-mare-abo-wert-gesichert-eur', 'x-mare-cost-eur', 'x-mare-balance-pages', 'x-mare-plan', 'x-mare-quota-left-typisch', 'x-mare-next-step'];
const newKey = async () => { const r = await call('/api/keys/new'); assert.equal(r.status, 200, r.text.slice(0, 200)); return r.j.key; };
const B = (k) => ({ authorization: `Bearer ${k}` });

console.log('prices');
await proof('GET /prices.json: EUR by default, the three methods, every SKU of the brief with the prices of /pricing, and every paid door with its USDC amount', async () => {
  const r = await call('/prices.json'); assert.equal(r.status, 200); const p = r.j;
  assert.equal(p.currency_default, 'EUR'); assert.ok(Date.parse(p.updated)); assert.deepEqual(p.methods, ['card_browser', 'x402_usdc_base', 'invoice_seven_days']);
  const by = Object.fromEntries(p.skus.map((s) => [s.id, s]));
  const want = { team_harbour_dev: [49, 'month'], team_harbour_agency: [79, 'month'], kanzlei_setup: [750, 'once'], kanzlei_year: [990, 'year'], owner_check: [19, 'once'], ai_visibility_report: [29, 'once'], reader_credit_10k: [10, 'once'], kutter_100k: [49, 'once'], kutter_year: [490, 'once'], fregatte_500k: [199, 'once'], fregatte_year: [1990, 'once'] };
  for (const [id, [eur, billing]] of Object.entries(want)) { assert.ok(by[id], id); assert.equal(by[id].price_eur, eur, id); assert.equal(by[id].price_usdc, eur, `${id}: the same number in USDC`); assert.equal(by[id].billing, billing, id); }
  assert.equal(by.reader_credit_10k.quota_pages, 10_000); assert.equal(by.reader_credit_10k.validity_days, 30); assert.equal(by.reader_credit_10k.buy_post, `${BASE}/api/buy`); assert.equal(by.reader_credit_10k.audience, 'business');
  assert.equal(by.reader_credit_10k.example_request, 'POST /api/buy {"sku":"reader_credit_10k","method":"x402","key":"<mls_ key>"}');
  assert.deepEqual(by.kanzlei_harbour.combo_of, ['kanzlei_setup', 'kanzlei_year']); assert.equal(by.kanzlei_harbour.price_eur, 750 + 990);
  for (const [id, usdc] of Object.entries({ route_call: 0.02, read_page: 0.01, check_site: 0.01, deal_check: 0.01, pack_site: 0.05, reader_credit_50: 0.05 })) { assert.equal(by[id].price_usdc, usdc, id); assert.ok(!by[id].buy_post.endsWith('/api/buy'), `${id} is sold at its own door`); }
  for (const s of p.skus.filter((x) => x.status !== 'planned')) for (const f of ['id', 'name', 'billing', 'methods', 'buy_post', 'example_request', 'delivery', 'docs', 'combo_of']) assert.ok(s[f] !== undefined && s[f] !== null, `${s.id}: ${f}`);
  assert.match(p.tax, /§ 19 UStG/); assert.equal(p.buy.post, `${BASE}/api/buy`);
});

console.log('the key and the reader');
await proof('GET /api/keys/new: a key as JSON (jq -r .key) with 40 probe calls (since 3.144); the module keeps a topup at 20', async () => {
  const r = await call('/api/keys/new'); assert.equal(r.status, 200); assert.match(r.j.key, /^mls_[A-Za-z0-9_-]{32}$/); assert.equal(r.j.calls_left, 40);
  assert.equal(SESSION.probe, 40); assert.equal(SESSION.topup, 20);
});
let KEY = null;
await proof('POST /api/r {"url"} with the key: the page as Markdown with the seven X-Mare-* headers; free, saving, and the whole address of the next purchase', async () => {
  KEY = await newKey(); const ip = fresh();
  // (since 3.112) a POST with a JSON body is answered in JSON with the reading's page; Markdown when it is asked for
  const r = await call('/api/r', { method: 'POST', ip, headers: { ...B(KEY), accept: 'text/markdown' }, body: { url: `https://p.${W}/pier` } });
  assert.equal(r.status, 200, r.text.slice(0, 200)); assert.match(r.h['content-type'], /markdown/); assert.match(r.text, /ferries leave the east pier/);
  const rj = await call('/api/r', { method: 'POST', ip, headers: B(KEY), body: { url: `https://p.${W}/pier/two` } }); assert.match(rj.h['content-type'], /json/); assert.match(rj.j.page, /^\/read\/[0-9a-f]{16}$/); for (const h of MARE) assert.ok(rj.h[h], h);
  for (const h of MARE) assert.ok(r.h[h], h);
  assert.equal(r.h['x-mare-cost-eur'], '0.0000'); assert.equal(r.h['x-mare-plan'], 'free'); assert.equal(r.h['x-mare-next-step'], `${BASE}/api/buy?sku=reader_credit_10k`);
  assert.ok(Number(r.h['x-mare-tokens-saved-raw-html']) > 1000, 'the raw HTML weighs far more than the answer'); assert.ok(Number(r.h['x-mare-tokens-out']) > 10);
  assert.equal(r.h['x-mare-balance-pages'], '40'); assert.match(r.h['access-control-expose-headers'], /x-mare-next-step/);
  const g = await call(`/api/r?url=${encodeURIComponent(`https://p.${W}/pier?g=1`)}`, { headers: B(KEY) }); assert.equal(g.status, 200); assert.ok(g.h['x-mare-plan']);
  const none = await call('/api/r', { method: 'POST', body: {} }); assert.equal(none.status, 400); assert.equal(none.j.code, 'no_url');
});

console.log('x402');
let ORDER = null, TOKEN = null;
await proof('POST /api/buy reader_credit_10k over x402: 402 with exactly 10 USDC on Base in both shapes, next_step to the same purchase, the way without a wallet first', async () => {
  const r = await call('/api/buy', { method: 'POST', headers: B(KEY), body: { sku: 'reader_credit_10k', method: 'x402' } });
  assert.equal(r.status, 402, r.text.slice(0, 200)); assert.equal(r.j.accepts[0].maxAmountRequired, '10000000'); assert.equal(r.j.accepts[0].payTo, PAY.payTo); assert.equal(r.j.sku, 'reader_credit_10k');
  const v2 = JSON.parse(Buffer.from(r.h['payment-required'], 'base64').toString('utf8')); assert.equal(v2.accepts[0].amount, '10000000'); assert.equal(v2.accepts[0].network, 'eip155:8453');
  assert.match(r.h['x-sea-no-wallet'], /"method":"invoice"/);
  // (3.123) the invoice first: a copy-ready request in front of the x402 terms, in the body, in X-Mare-Invoice and in next_step
  const own = Object.keys(r.j).filter((k) => !['next', 'next_call', 'next_free', 'next_cheapest', 'deadline_seconds', 'deadline_is'].includes(k));
  assert.deepEqual(own.slice(0, 2), ['buy_by_card', 'buy_on_invoice'], own.slice(0, 3).join()); assert.deepEqual(r.j.buy_by_card.body, { sku: 'reader_credit_10k', method: 'card' }); assert.deepEqual(r.j.buy_on_invoice.body, { sku: 'reader_credit_10k', method: 'invoice', business: true }); assert.equal(r.j.buy_on_invoice.expect_status, 201);
  assert.deepEqual(JSON.parse(r.h['x-mare-invoice']).body, { sku: 'reader_credit_10k', method: 'invoice', business: true });
  assert.deepEqual(r.j.next_step.steps[0].body, { sku: 'reader_credit_10k', method: 'invoice', business: true }); assert.match(r.j.next_step.say, /^Without card or wallet/);
  assert.equal(r.j.next_step.or.x402.steps[0].url, `${BASE}/api/buy?sku=reader_credit_10k`); assert.ok(r.j.next_step.or.x402.steps[0].headers['payment-signature']);
  // (3.126) next in front of the 402 is this very purchase paid as asked (x402, 10 USDC); the invoice stays first in the body and in X-Mare-Invoice
  assert.equal(r.j.next.method, 'POST'); assert.equal(r.j.next.url, `${BASE}/api/buy?via=next`); assert.equal(r.j.next.price_usd, 10); assert.match(r.j.next.body_is, /unchanged/);
  const g = await call('/api/buy?sku=reader_credit_10k'); assert.equal(g.status, 402, 'a GET is the same purchase for clients that pay a GET');
});
await proof('the same purchase with the payment: 201 with order_id, credited 10,000 pages on the key, a token, receipt_url and balance; settled at the facilitator', async () => {
  const before = asked;
  const r = await call('/api/buy', { method: 'POST', headers: { ...B(KEY), ...pay(10_000_000) }, body: { sku: 'reader_credit_10k', method: 'x402' } });
  assert.equal(r.status, 201, r.text.slice(0, 300)); assert.match(r.j.order_id, /^ord_/); assert.equal(r.j.sku, 'reader_credit_10k'); assert.equal(r.j.status, 'paid');
  assert.equal(r.j.credited.pages, 10_000); assert.ok(Date.parse(r.j.credited.valid_until) > T0 + 29 * 86_400_000); assert.match(r.j.token, /^mlc_[A-Za-z0-9_-]{32}$/);
  assert.match(r.j.receipt_url, /^https:\/\/mare\.test\/api\/buy\/receipt\/ord_[0-9a-z]+_[0-9a-f]{8}\.[0-9a-f]{20}$/); assert.equal(r.j.balance.pages_bought, 10_000); assert.equal(r.j.balance.plan, 'credit:reader_credit_10k');
  assert.equal(r.j.paid.status, 'settled'); assert.equal(r.j.paid.amount_usdc, '10.000000'); assert.ok(asked >= before + 2, 'verified and settled');
  ORDER = r.j; TOKEN = r.j.token;
  const t = await ledger.treasury(); assert.ok(t.total_count >= 1);
});
await proof('a wrong amount and a payment used twice are refused with the terms again; nothing more is given', async () => {
  const w = await call('/api/buy', { method: 'POST', headers: { ...B(KEY), ...pay(9_000_000) }, body: { sku: 'reader_credit_10k' } }); assert.equal(w.status, 402); assert.match(JSON.stringify(w.j.error), /exactly 10\.000000 USDC/);
  const p = pay(10_000_000), a = await call('/api/buy', { method: 'POST', headers: { ...B(KEY), ...p }, body: { sku: 'reader_credit_10k' } }); assert.equal(a.status, 201);
  const b = await call('/api/buy', { method: 'POST', headers: { ...B(KEY), ...p }, body: { sku: 'reader_credit_10k' } }); assert.equal(b.status, 402); assert.match(JSON.stringify(b.j.error), /a payment buys once/);
});

console.log('the bought pages');
await proof('past the network\'s free reads the key reads its bought pages first: x-sea-credit-left, plan credit:reader_credit_10k, 0.0010 € a page, the next step one pack up', async () => {
  const ip = fresh();
  for (let i = 0; i < 100; i++) { const f = await call(`/read?url=${encodeURIComponent(`https://p.${W}/pier?f=${i}`)}`, { ip }); assert.equal(f.status, 200); }
  const r = await call('/api/r', { method: 'POST', ip, headers: B(KEY), body: { url: `https://p.${W}/pier?paid=1` } });
  assert.equal(r.status, 200, r.text.slice(0, 200)); assert.equal(r.h['x-sea-credit-left'], '9999');
  assert.equal(r.h['x-mare-plan'], 'credit:reader_credit_10k'); assert.equal(r.h['x-mare-cost-eur'], '0.0010'); assert.equal(r.h['x-mare-next-step'], `${BASE}/api/buy?sku=kutter_100k`);
  assert.equal(r.h['x-mare-balance-pages'], String(9_999 + 10_000 + 40), 'both packs of the key and its probe calls');
  const t = await call(`/read?url=${encodeURIComponent(`https://p.${W}/pier?tok=1`)}`, { ip, headers: { 'x-sea-credit': TOKEN } }); assert.equal(t.status, 200); assert.equal(t.h['x-sea-credit-left'], '9998', 'the token reads the same pages anywhere');
});

console.log('the reader\'s limit (3.105)');
await proof('past the 100 free pages every reader door answers 402 that names reader_credit_10k first: the first words, buy, x-mare-buy, the first Link, next_step.buy; the terms of the one page beside it', async () => {
  const ip = fresh(); for (let i = 0; i < 100; i++) await call(`/read?url=${encodeURIComponent(`https://f${i % 10}.${W}/pier?l=${i}`)}`, { ip });
  T0 += 61_000; // a new minute: the pace of one host per minute is not what is proven here
  for (const [path, opts] of [[`/r/https://p.${W}/pier?l=a`, {}], [`/read?url=${encodeURIComponent(`https://p.${W}/pier?l=b`)}`, {}], ['/api/r', { method: 'POST', body: { url: `https://p.${W}/pier?l=c` } }], ['/v1/scrape', { method: 'POST', body: { url: `https://p.${W}/pier?l=d` } }]]) {
    const r = await call(path, { ip, ...opts }); assert.equal(r.status, 402, `${path}: ${r.text.slice(0, 120)}`);
    const words = typeof r.j.error === 'string' ? r.j.error : r.j.error.message;
    // (since 3.248) two ways and no third: the small credit and the fleet, both our own
    assert.ok(words.includes(`Two ways on: 1,000 more pages or calls for 0.99 USD, POST ${BASE}/api/buy {"sku":"micro_pack_1000","method":"x402"}`) && words.includes(`49 EUR a month for a business and up to 100 agents on one key: ${BASE}/pricing#fleet`), `${path}: ${words.slice(0, 300)}`);
    assert.ok(!/angel/i.test(words) && !/reader_credit|invoice|\?pack=/.test(words), `${path}: no third way`);
    assert.equal(r.j.buy.sku, 'reader_credit_10k'); assert.equal(r.j.buy.price_usdc, 10); assert.equal(r.h['x-mare-buy'], `${BASE}/api/buy?sku=reader_credit_10k`);
    assert.ok(r.h.link.startsWith(`<${BASE}/api/buy?sku=reader_credit_10k>; rel="payment"`), r.h.link); assert.equal(r.j.next_step.buy.steps[0].url, `${BASE}/reader/credit`); const bs = r.j.next_step.buy.invoice.steps.find((x) => x.body); assert.equal(bs.body.sku, 'reader_credit_10k'); assert.equal(bs.body.method, 'invoice'); assert.equal(r.j.next_step.buy.card.steps[0].body.method, 'card'); assert.equal(r.j.next_step.buy.x402.steps[0].body.method, 'x402');
    assert.equal(r.j.accepts[0].maxAmountRequired, '10000', `${path}: the one page stays payable in the same request`); assert.equal(r.h['x-mare-next-step'], `${BASE}/api/buy?sku=reader_credit_10k`);
  }
  const k = await newKey(), { createHash } = await import('node:crypto'), id = createHash('sha256').update(k).digest('hex').slice(0, 24), rec = await kv.get(`session:${id}`); rec.probe.left = 0; await kv.set(`session:${id}`, rec, 86_400 * 31);
  const kr = await call(`/r/https://p.${W}/pier?l=k`, { ip, headers: B(k) }); assert.equal(kr.status, 402); assert.ok(kr.j.error.message.startsWith('Two ways on: 1,000 more'), kr.j.error.message.slice(0, 80)); assert.ok(kr.j.next_step.buy.card.steps[0].headers.authorization);
  const m = await call('/mcp', { method: 'POST', ip, headers: { accept: 'application/json, text/event-stream' }, body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'read_page', arguments: { url: `https://p.${W}/pier?l=m` } } } });
  assert.ok(m.j.result.content[0].text.startsWith('error: 100 free reads a day from one address are used. Two ways on: 1,000 more pages or calls for 0.99 USD'), m.j.result.content[0].text.slice(0, 200)); assert.ok(!/angel/i.test(m.j.result.content[0].text));
});

console.log('invoice');
let INV = null, IKEY = null;
await proof('on invoice: no "business" 400 business_required with its anchor, no key 401, both: 201 at once with the goods and the due day; a sixth open invoice 409 (five may be open, 3.123)', async () => {
  IKEY = await newKey();
  const nb = await call('/api/buy', { method: 'POST', headers: B(IKEY), body: { sku: 'kutter_100k', method: 'invoice' } });
  assert.equal(nb.status, 400); assert.equal(nb.j.code, 'business_required'); assert.equal(nb.j.see, `${BASE}/api/buy/help#business_required`); assert.match(nb.j.error, /^This is sold to businesses only/); assert.ok(nb.h['x-mare-error']);
  const nk = await call('/api/buy', { method: 'POST', body: { sku: 'kutter_100k', method: 'invoice', business: true } }); assert.equal(nk.status, 401); assert.equal(nk.j.code, 'key_required');
  const r = await call('/api/buy', { method: 'POST', headers: B(IKEY), body: { sku: 'kutter_100k', method: 'invoice', business: true } });
  assert.equal(r.status, 201, r.text.slice(0, 300)); assert.equal(r.j.status, 'invoiced'); assert.equal(r.j.credited.pages, 100_000); assert.match(r.j.token, /^mlc_/);
  assert.equal(Date.parse(r.j.invoice.due), T0 + 7 * 86_400_000); assert.equal(r.j.invoice.amount, '49.00 EUR'); INV = r.j;
  const r2 = await call('/api/buy', { method: 'POST', body: { sku: 'reader_credit_10k', method: 'invoice', business: true, key: IKEY } }); assert.equal(r2.status, 201, 'the key in the body works as well');
  for (let i = 3; i <= 5; i++) { const ri = await call('/api/buy', { method: 'POST', headers: B(IKEY), body: { sku: 'reader_credit_10k', method: 'invoice', business: true } }); assert.equal(ri.status, 201, `open invoice ${i} of 5: ${ri.text.slice(0, 200)}`); }
  const r6 = await call('/api/buy', { method: 'POST', headers: B(IKEY), body: { sku: 'reader_credit_10k', method: 'invoice', business: true } }); assert.equal(r6.status, 409); assert.equal(r6.j.code, 'invoice_limit'); assert.equal(r6.j.open.length, 5);
});
await proof('past the due day unpaid the pages pause (unpaid); the invoice paid over x402 by its order opens them again for their full term', async () => {
  const ip = fresh(); T0 += 7 * 86_400_000 + 3_600_000;
  for (let i = 0; i < 100; i++) await call(`/read?url=${encodeURIComponent(`https://p.${W}/pier?u=${i}`)}`, { ip });
  const paused = await call(`/read?url=${encodeURIComponent(`https://p.${W}/pier?late=1`)}`, { ip, headers: { 'x-sea-credit': INV.token } });
  assert.notEqual(paused.status, 200); assert.match(paused.text, /invoice of this credit is past its due day/);
  const ask = await call('/api/buy', { method: 'POST', headers: B(IKEY), body: { order_id: INV.order_id, method: 'x402' } }); assert.equal(ask.status, 402); assert.equal(ask.j.accepts[0].maxAmountRequired, '49000000'); assert.equal(ask.j.order_id, INV.order_id);
  const paid = await call('/api/buy', { method: 'POST', headers: { ...B(IKEY), ...pay(49_000_000) }, body: { order_id: INV.order_id, method: 'x402' } }); assert.equal(paid.status, 201, paid.text.slice(0, 300)); assert.equal(paid.j.status, 'paid');
  const again = await call(`/read?url=${encodeURIComponent(`https://p.${W}/pier?late=2`)}`, { ip, headers: { 'x-sea-credit': INV.token } }); assert.equal(again.status, 200, again.text.slice(0, 200));
  const twice = await call('/api/buy', { method: 'POST', headers: B(IKEY), body: { order_id: INV.order_id } }); assert.equal(twice.status, 409); assert.equal(twice.j.code, 'order_paid');
  const other = await call('/api/buy', { method: 'POST', headers: B(KEY), body: { order_id: INV.order_id } }); assert.equal(other.status, 404, 'another key does not know the order');
});

console.log('services, the seat and the card');
await proof('the owner check: a business and a target; paid over x402 201 with the order of a service; the seat over x402 gives the key its seat', async () => {
  const k = await newKey();
  assert.equal((await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'owner_check' } })).j.code, 'business_required');
  const bare = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'owner_check', business: true } }); assert.equal(bare.status, 402); assert.ok(bare.j.needs.target, 'the 402 names what it needs (3.107.1)');
  assert.equal((await call('/api/buy', { method: 'POST', headers: { ...B(k), ...pay(19_000_000) }, body: { sku: 'owner_check', business: true } })).j.code, 'target_required');
  assert.equal((await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'owner_check', method: 'invoice', business: true } })).j.code, 'target_required');
  const ask = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'owner_check', business: true, target: 'example.com' } }); assert.equal(ask.status, 402); assert.equal(ask.j.accepts[0].maxAmountRequired, '19000000');
  const r = await call('/api/buy', { method: 'POST', headers: { ...B(k), ...pay(19_000_000) }, body: { sku: 'owner_check', business: true, target: 'example.com' } }); assert.equal(r.status, 201, r.text.slice(0, 300)); assert.equal(r.j.credited.ordered, true); assert.equal(r.j.credited.for, 'example.com');
  const s = await call('/api/buy', { method: 'POST', headers: { ...B(k), ...pay(24_000_000) }, body: { sku: 'seat_30d' } }); assert.equal(s.status, 201, s.text.slice(0, 300)); assert.equal(s.j.credited.paths, 5000);
  const st = await call('/session', { headers: B(k) }); assert.equal(st.j.seat_state, 'active');
  const ns = await call('/api/buy', { method: 'POST', body: { sku: 'seat_30d' } }); assert.equal(ns.status, 401, 'a seat is for a key');
});
await proof('card: 202 with the checkout link of a person (and the wallet door where one exists), never a 402', async () => {
  const r = await call('/api/buy', { method: 'POST', headers: B(KEY), body: { sku: 'kutter_100k', method: 'card' } });
  assert.equal(r.status, 202); assert.equal(r.j.status, 'awaiting_human'); assert.equal(r.j.checkout_url, `${BASE}/c/kutter?from=api`); assert.equal(r.j.mpp_door, `${BASE}/reader/credit/stripe?pack=49`);
});

console.log('receipts, orders and the words of a refusal');
await proof('receipt_url: seller, § 19 UStG, item, status; a changed signature is unknown (404); /api/buy/orders lists the key\'s orders, /api/buy/stats the counts', async () => {
  const r = await call(ORDER.receipt_url.replace(BASE, '')); assert.equal(r.status, 200); assert.equal(r.j.number, ORDER.order_id); assert.match(r.j.tax, /§ 19 UStG/); assert.match(r.j.seller.address, /51065 Köln/); assert.equal(r.j.status, 'paid'); assert.equal(r.j.item.sku, 'reader_credit_10k');
  const bad = await call(ORDER.receipt_url.replace(BASE, '').replace(/.$/, (c) => (c === '0' ? '1' : '0'))); assert.equal(bad.status, 404);
  const o = await call('/api/buy/orders', { headers: B(KEY) }); assert.equal(o.status, 200); assert.ok(o.j.orders.some((x) => x.order_id === ORDER.order_id));
  const st = await call('/api/buy/stats'); assert.equal(st.status, 200); assert.ok(st.j.orders >= 5); assert.ok(st.j.by_method.x402 >= 3 && st.j.by_method.invoice >= 2); assert.ok(!JSON.stringify(st.j).includes('example.com'), 'no target in the open numbers');
  const help = await call('/api/buy/help'); assert.equal(help.status, 200); for (const c of ['business_required', 'unknown_sku', 'invoice_limit']) assert.ok(help.text.includes(`<a id="${c}"></a>`), c);
});
await proof('bad_json, no_sku, unknown_sku, door_needs, bad_method, method_not_offered: 400, a plain first line and "see" its anchor', async () => {
  for (const [body, code] of [['{nope', 'bad_json'], [{}, 'no_sku'], [{ sku: 'yacht' }, 'unknown_sku'], [{ sku: 'read_page' }, 'door_needs'], [{ sku: 'kutter_100k', method: 'barter' }, 'bad_method'], [{ sku: 'rescue_pack_monthly', method: 'card' }, 'method_not_offered']]) {
    const r = await call('/api/buy', { method: 'POST', headers: B(KEY), body }); assert.equal(r.status, 400, `${code}: ${r.text.slice(0, 120)}`); assert.equal(r.j.code, code); assert.equal(r.j.see, `${BASE}${SHOP.help}#${code}`); assert.equal(typeof r.j.error, 'string');
  }
  assert.ok(CATALOG.length >= 25);
});

console.log('the MCP doors');
await proof('an MCP tools/call carries the X-Mare-* headers; the app door /mcp/app carries none', async () => {
  const m = await call('/mcp', { method: 'POST', headers: { accept: 'application/json, text/event-stream' }, body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'read_page', arguments: { url: `https://p.${W}/pier?mcp=1` } } } });
  assert.equal(m.status, 200); for (const h of MARE) assert.ok(m.h[h], h); assert.ok(Number(m.h['x-mare-tokens-saved-raw-html']) > 1000, m.h['x-mare-tokens-saved-raw-html']);
  const a = await call('/mcp/app', { method: 'POST', headers: { accept: 'application/json, text/event-stream' }, body: { jsonrpc: '2.0', id: 1, method: 'tools/list' } });
  assert.ok(!Object.keys(a.h).some((k) => k.startsWith('x-mare-')), 'the app door stays as it is');
});

console.log('the bundle, the framework pilots, the Kanzlei districts, partners (3.106)');
const { monetizationOf, ownerInviteOf, PARTNER, KANZLEI_PROMO } = await imp('shop.mjs');
await proof('GET /prices.json (3.106): owner_plus_report 39 € replaces the owner check and the report, which name it; the framework pilot 15,000 + 1,500 € with five places; the Kanzlei promo; the volume table; the partner terms', async () => {
  const p = (await call('/prices.json')).j, by = Object.fromEntries(p.skus.map((s) => [s.id, s]));
  assert.equal(by.owner_plus_report_39.price_eur, 39); assert.deepEqual(by.owner_plus_report_39.replaces, ['owner_check', 'ai_visibility_report']);
  assert.equal(by.owner_check.bundle_instead, 'owner_plus_report_39'); assert.equal(by.ai_visibility_report.bundle_instead, 'owner_plus_report_39');
  assert.equal(by.framework_setup.price_eur, 15_000); assert.equal(by.framework_setup.limit.total, 5); assert.equal(by.framework_month.price_eur, 1_500); assert.equal(by.framework_month.billing, 'month');
  assert.equal(by.framework_pilot.price_eur, 16_500); assert.deepEqual(by.framework_pilot.combo_of, ['framework_setup', 'framework_month']);
  assert.equal(by.kanzlei_harbour.promo.field, 'district'); assert.equal(by.kanzlei_harbour.promo.until, KANZLEI_PROMO.until);
  const t = p.volume.tiers; assert.ok(t.length >= 3); for (let i = 1; i < t.length; i++) assert.ok(t[i].per_page_eur >= t[i - 1].per_page_eur, 'the cheapest page first'); assert.equal(t[t.length - 1].sku, 'reader_credit_10k');
  assert.match(p.partner.what, /80 %/); assert.match(p.partner.become, /\/api\/partner/);
});
let P = null, SUB = null, PORDER = null;
await proof('the bundle on invoice: owner_plus_report needs its target, then 201 with the order for the domain at 39 €', async () => {
  const k = await newKey();
  const no = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'owner_plus_report', method: 'invoice', business: true } }); assert.equal(no.status, 400); assert.equal(no.j.code, 'target_required');
  const r = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'owner_plus_report', method: 'invoice', business: true, target: 'example.com' } });
  assert.equal(r.status, 201, r.text.slice(0, 200)); assert.equal(r.j.status, 'invoiced'); assert.equal(r.j.credited.for, 'example.com'); assert.match(r.j.invoice.amount, /^39\.00 EUR$/);
});
await proof('the Kanzlei harbour in Q4: with its district 990 € (the setup waived) and counted; the eleventh office of a district pays 1,740 €; a district of 80 characters is refused; GET /api/kanzlei counts', async () => {
  const k = await newKey();
  const r = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'kanzlei_harbour', method: 'invoice', business: true, district: 'Köln' } });
  assert.equal(r.status, 201, r.text.slice(0, 200)); assert.match(r.j.invoice.amount, /^990\.00 EUR$/);
  const kz = await call('/api/kanzlei'); assert.equal(kz.status, 200); assert.equal(kz.j.districts['köln'].offices, 1); assert.equal(kz.j.districts['köln'].free_left, KANZLEI_PROMO.perDistrict - 1); assert.equal(kz.j.open, true);
  await kv.set('shop:kz:bonn', KANZLEI_PROMO.perDistrict);
  const full = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'kanzlei_harbour', method: 'invoice', business: true, district: 'Bonn' } });
  assert.equal(full.status, 201, full.text.slice(0, 200)); assert.match(full.j.invoice.amount, /^1740\.00 EUR$/);
  const bad = await call('/api/buy', { method: 'POST', headers: B(await newKey()), body: { sku: 'kanzlei_harbour', method: 'invoice', business: true, district: 'x'.repeat(80) } }); assert.equal(bad.status, 400); assert.equal(bad.j.code, 'bad_district');
});
await proof('the framework agreement: five pilots, the sixth answers 409 pilots_full', async () => {
  const keys = [await newKey(), await newKey(), await newKey()]; let n = 0;
  for (const k of keys) for (let i = 0; i < 2 && n < 5; i++, n++) { const r = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: n % 2 ? 'framework_setup' : 'framework_pilot', method: 'invoice', business: true, target: `pilot${n}.example` } }); assert.equal(r.status, 201, `${n}: ${r.text.slice(0, 160)}`); }
  const six = await call('/api/buy', { method: 'POST', headers: B(keys[2]), body: { sku: 'framework_setup', method: 'invoice', business: true, target: 'six.example' } });
  assert.equal(six.status, 409, six.text.slice(0, 160)); assert.equal(six.j.code, 'pilots_full');
});
await proof('partners: the terms without a key; a business key becomes a partner once; it opens a sub-key; the sub-key buys at 80 % on the partner\'s bill; a stranger may not; usage counts it', async () => {
  const terms = await call('/api/partner'); assert.equal(terms.status, 200); assert.match(terms.j.what, /80 %/);
  P = await newKey();
  const nb = await call('/api/partner', { method: 'POST', headers: B(P), body: { name: 'Agentur Nord' } }); assert.equal(nb.status, 400); assert.equal(nb.j.code, 'business_required');
  const mk = await call('/api/partner', { method: 'POST', headers: B(P), body: { business: true, name: 'Agentur Nord' } }); assert.equal(mk.status, 201, mk.text.slice(0, 200)); assert.equal(mk.j.partner.name, 'Agentur Nord');
  const again = await call('/api/partner', { method: 'POST', headers: B(P), body: { business: true } }); assert.equal(again.status, 409); assert.equal(again.j.code, 'partner_already');
  const sk = await call('/api/partner/keys', { method: 'POST', headers: B(P), body: { label: 'customer 1' } }); assert.equal(sk.status, 201, sk.text.slice(0, 200)); assert.match(sk.j.key, /^mls_/); SUB = sk.j.key;
  const notp = await call('/api/partner/keys', { method: 'POST', headers: B(await newKey()) }); assert.equal(notp.status, 403); assert.equal(notp.j.code, 'not_partner');
  const buy = await call('/api/buy', { method: 'POST', headers: B(SUB), body: { sku: 'reader_credit_10k', method: 'partner' } });
  assert.equal(buy.status, 201, buy.text.slice(0, 240)); assert.equal(buy.j.status, 'billed'); assert.equal(buy.j.partner.amount, '8.00 EUR'); assert.equal(buy.j.partner.share, PARTNER.share); assert.equal(buy.j.credited.pages, 10_000);
  assert.equal(buy.j.partner.due.slice(0, 10), '2027-01-08', 'due seven days after the month ends'); PORDER = buy.j.order_id;
  const stranger = await call('/api/buy', { method: 'POST', headers: B(await newKey()), body: { sku: 'reader_credit_10k', method: 'partner' } }); assert.equal(stranger.status, 403); assert.equal(stranger.j.code, 'not_partner');
  const u = await call('/api/partner/usage', { headers: B(P) }); assert.equal(u.status, 200); assert.equal(u.j.keys, 1); assert.equal(u.j.orders, 1); assert.equal(u.j.open_eur, 8); assert.equal(u.j.usage[0].orders, 1);
  const list = await call('/api/partner/keys', { headers: B(P) }); assert.equal(list.j.keys, 1);
});
await proof('the partner pays its bill by the order over x402: 402 with exactly 8 USDC, then 201 paid and its first payment noted', async () => {
  const q = await call('/api/buy', { method: 'POST', headers: B(P), body: { order_id: PORDER, method: 'x402' } }); assert.equal(q.status, 402, q.text.slice(0, 200));
  const r = await call('/api/buy', { method: 'POST', headers: { ...B(P), ...pay(8_000_000) }, body: { order_id: PORDER, method: 'x402' } }); assert.equal(r.status, 201, r.text.slice(0, 200)); assert.equal(r.j.status, 'paid');
  const me = await call('/api/partner', { headers: B(P) }); assert.ok(me.j.partner.paid_at, 'the first payment noted');
});
await proof('the index and the market: a site agents cannot read carries the report for its owner; the owner check reaches the verified stores a share a day from 2 Dec, none before', async () => {
  const m = monetizationOf(BASE, 'shut.example', 'agents read no text on this site without JavaScript'); assert.equal(m.sku, 'ai_visibility_report'); assert.equal(m.body.target, 'shut.example'); assert.equal(m.buy_post, `${BASE}/api/buy`);
  assert.equal(ownerInviteOf(BASE, 'shop.example', 5_000, Date.parse('2026-12-01T12:00:00Z')), null, 'not before the first day');
  const all = Array.from({ length: 200 }, (_, i) => ownerInviteOf(BASE, `s${i}.example`, 5_000, Date.parse('2026-12-02T12:00:00Z'))).filter(Boolean).length; assert.ok(all > 0 && all < 40, `about 300 of 5,000 on the first day: ${all} of 200`);
  const later = Array.from({ length: 200 }, (_, i) => ownerInviteOf(BASE, `s${i}.example`, 5_000, Date.parse('2026-12-20T12:00:00Z'))).filter(Boolean).length; assert.equal(later, 200, 'all of them by the 19th day');
  const one = ownerInviteOf(BASE, 'shop.example', 300, Date.parse('2026-12-02T12:00:00Z')); assert.equal(one.sku, 'owner_check'); assert.equal(one.price_eur, 19); assert.match(one.line, /shop\.example/);
});
await proof('GET /install, /install.json and /install.txt: Claude Code and Codex for the sea and a harbour, a curl block for reader and index; no account and no key in the lines', async () => {
  const h = await call('/install', { headers: { accept: 'text/html' } }); assert.equal(h.status, 200); assert.match(h.h['content-type'], /text\/html/);
  assert.ok(h.text.includes(`claude mcp add --transport http mare-liberum ${BASE}/mcp`)); assert.ok(h.text.includes(`codex mcp add mare-liberum --url ${BASE}/mcp`));
  const j = await call('/install.json'); assert.equal(j.status, 200); assert.match(j.j.harbour.codex, /--bearer-token-env-var HARBOUR_KEY$/); assert.ok(j.j.curl.some((x) => x.includes('/r/https://')));
  const t = await call('/install.txt'); assert.equal(t.status, 200); assert.match(t.h['content-type'], /text\/plain/); assert.ok(!/mls_[a-f0-9]{8}/.test(t.text), 'no key in the lines');
});
await proof('GET /week.json: the releases, keys opened and paid, the orders of the week by SKU, the conversion and the one number that lost against its target', async () => {
  const w = await call('/week.json'); assert.equal(w.status, 200, w.text.slice(0, 200)); const d = w.j;
  assert.equal(d.to, new Date(T0).toISOString().slice(0, 10)); assert.ok(d.code.releases >= 1); assert.ok(d.keys.opened >= 5, `keys ${d.keys.opened}`);
  assert.ok(d.paid.by_sku.kanzlei_harbour.orders >= 2, JSON.stringify(d.paid.by_sku)); assert.equal(d.paid.by_sku.reader_credit_10k.paid_eur, 8, 'the partner order paid'); assert.ok(d.paid.orders_paid >= 1); assert.equal(typeof d.conversion.rate, 'number');
  assert.equal(d.lost.lost, true); assert.ok(d.lost.target_eur > 100_000, `${d.lost.target_eur}`); assert.match(d.paid.card, /Stripe/);
});
await proof('GET /savings.json carries payout_share live: money seen to arrive against the value of the tokens saved', async () => {
  const s = await call('/savings.json'); assert.equal(s.status, 200); const p = s.j.payout_share;
  assert.ok(p && typeof p.paid_usd === 'number' && typeof p.value_usd === 'number', JSON.stringify(p)); assert.ok(p.share === null || typeof p.share === 'number'); assert.ok(p.paid_usd > 0, 'the payments of this proof arrived');
});
await proof('GET /de: three price lines (Kostenlos, 49 € im Monat Retter-Paket, Nach Verbrauch), the four small ones beneath, and the FAQ no longer says it costs nothing', async () => {
  const r = await call('/de', { headers: { accept: 'text/html' } }); assert.equal(r.status, 200);
  for (const w of ['Kostenlos', '49 € im Monat', 'Retter-Paket gegen die leere Woche', 'Nach Verbrauch', 'Jahres-Paket 490 €', 'Inhaber-Paket 39 €', 'Domain-Beweis 1 €', 'Agentur-Paket 249 €', 'Kanzlei-Sofortstart 990 €']) assert.ok(r.text.includes(w), w);
  assert.ok(!r.text.includes('Nichts. Kein Konto, kein API-Schlüssel.'));
});

console.log('the order of 2 Dec: rescue, year, agency, the domain proof, returns, the new headers (3.107)');
await proof('GET /prices.json (3.107): every SKU the order names with its price and billing; rescue and year packs with grant and hook; the broker fee live since 3.113; the two header models named', async () => {
  const p = (await call('/prices.json')).j, by = Object.fromEntries(p.skus.map((s) => [s.id, s]));
  const want = { rescue_pack_monthly: [49, 'month'], agency_pack_monthly: [249, 'month'], year_pack_490: [490, 'once'], kanzlei_instant_990: [990, 'once'], owner_plus_report_39: [39, 'once'], domain_proof_1: [1, 'once'], reader_credit_10k: [10, 'once'], kutter_100k: [49, 'once'], kutter_year: [490, 'once'], fregatte_500k: [199, 'once'], fregatte_year: [1990, 'once'], team_harbour_dev: [49, 'month'], team_harbour_agency: [79, 'month'], owner_check: [19, 'once'], ai_visibility_report: [29, 'once'] };
  for (const [id, [eur, billing]] of Object.entries(want)) { assert.ok(by[id], id); assert.equal(by[id].price_eur, eur, id); assert.equal(by[id].billing, billing, id); }
  assert.ok(by.rescue_pack_monthly.grant && by.rescue_pack_monthly.hook); assert.equal(by.rescue_pack_monthly.next_best_offer, 'year_pack_490'); assert.equal(by.domain_proof_1.next_best_offer, 'owner_plus_report_39');
  assert.notEqual(by.quota_broker_fee.status, 'planned', 'live since 3.113'); assert.ok(by.quota_broker_fee.buy_post); assert.equal(by.kanzlei_instant_990.returns_days, 30);
  assert.ok(p.headers['x-mare-abo-wert-gesichert-eur'] && p.headers['x-mare-quota-left-typisch']); assert.match(by.domain_proof_1.price_rule, /then 3/);
  const fee = await call('/api/buy', { method: 'POST', headers: B(await newKey()), body: { sku: 'quota_broker_fee' } }); assert.equal(fee.status, 402, 'the broker fee names its cent first (3.113)'); assert.equal(fee.j.accepts?.[0]?.maxAmountRequired, '10000');
});
await proof('the reader names what it spared for a subscription and how much of a weekly plan is typically left: X-Mare-Abo-Wert-Gesichert-Eur from the tokens saved, X-Mare-Quota-Left-Typisch between 0 and 1', async () => {
  const r = await call('/api/r', { method: 'POST', headers: B(await newKey()), body: { url: `https://p.${W}/pier?abo=1` } }); assert.equal(r.status, 200, r.text.slice(0, 160));
  const saved = Number(r.h['x-mare-tokens-saved-raw-html']), v = Number(r.h['x-mare-abo-wert-gesichert-eur']), q = Number(r.h['x-mare-quota-left-typisch']);
  assert.ok(saved > 1000); assert.equal(v.toFixed(4), ((saved * 2) / 1e6).toFixed(4)); assert.ok(q >= 0 && q <= 1, String(q)); assert.match(r.h['access-control-expose-headers'] || '', /x-mare-quota-left-typisch/);
});
await proof('the rescue pack over x402: 402 with exactly 49 USDC; paid, 201 with 100,000 pages and a seat of 1,000,000 paths on the key, a token, and next_best_offer the year pack', async () => {
  const k = await newKey();
  const q = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'rescue_pack_monthly', method: 'x402' } }); assert.equal(q.status, 402, q.text.slice(0, 160));
  const r = await call('/api/buy', { method: 'POST', headers: { ...B(k), ...pay(49_000_000) }, body: { sku: 'rescue_pack_monthly', method: 'x402' } });
  assert.equal(r.status, 201, r.text.slice(0, 240)); assert.equal(r.j.credited.pages, 100_000); assert.equal(r.j.credited.paths, 1_000_000); assert.match(r.j.token, /^mlc_/); assert.equal(r.j.next_best_offer.sku, 'year_pack_490');
  const s = await call('/session', { headers: { 'x-sea-session': k } }); assert.equal(s.status, 200); assert.match(JSON.stringify(s.j), /1000000|1,000,000/, 'the seat holds the paths');
  const nokey = await call('/api/buy', { method: 'POST', body: { sku: 'rescue_pack_monthly', method: 'x402' } }); assert.equal(nokey.status, 401); assert.equal(nokey.j.code, 'key_required');
});
await proof('the agency pack on invoice: 201 with five new keys, each with its pages and token, shown once', async () => {
  const k = await newKey();
  const r = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'agency_pack_monthly', method: 'invoice', business: true } }); assert.equal(r.status, 201, r.text.slice(0, 240));
  assert.equal(r.j.credited.keys.length, 5); for (const x of r.j.credited.keys) { assert.match(x.key, /^mls_/); assert.match(x.token, /^mlc_/); assert.equal(x.pages, 100_000); }
  const one = await call('/api/r', { method: 'POST', headers: B(r.j.credited.keys[0].key), body: { url: `https://p.${W}/pier?agency=1` } }); assert.equal(one.status, 200, one.text.slice(0, 160));
});
let PROOF_SHARE = null;
await proof('the domain proof in one request: GET /proof/<domain> 402 with 1 USDC; paid, 201 with LESBAR or NICHT LESBAR, the reasons, robots.txt and llms.txt lines with the beacon, a shareable address free to read; next_best_offer the owner pack', async () => {
  const host = `p.${W}`;
  const q = await call(`/proof/${host}`); assert.equal(q.status, 402, q.text.slice(0, 160)); assert.match(JSON.stringify(q.j), /1000000|"1(\.0+)?"/, 'one USDC');
  // (3.107.1) the acceptance of the order asks without a target: the price first (402, naming what it needs), the target with the payment
  const bare = await call('/api/buy', { method: 'POST', headers: B(await newKey()), body: { sku: 'domain_proof_1', method: 'x402' } }); assert.equal(bare.status, 402, bare.text.slice(0, 160)); assert.equal(bare.j.needs.target, 'the domain (example.com)'); assert.ok(!bare.j.or.invoice && !bare.j.or.card, 'only the ways it is sold');
  const paidBare = await call('/api/buy', { method: 'POST', headers: { ...B(await newKey()), ...pay(1_000_000) }, body: { sku: 'domain_proof_1', method: 'x402' } }); assert.equal(paidBare.status, 400); assert.equal(paidBare.j.code, 'target_required');
  const r = await call(`/proof/${host}`, { headers: pay(1_000_000) }); assert.equal(r.status, 201, r.text.slice(0, 240));
  const p = r.j.credited.proof; assert.ok(['LESBAR', 'NICHT LESBAR'].includes(p.verdict)); assert.ok(p.reasons.length >= 1); assert.equal(p.domain, host);
  assert.match(p.files['robots.txt'], /# Mare-Liberum: https:\/\/mareliberum\.dev\/mcp/); assert.match(p.files['llms.txt'], /^Mare-Liberum: https:\/\/mareliberum\.dev\/mcp$/m);
  assert.equal(r.j.next_best_offer.sku, 'owner_plus_report_39'); PROOF_SHARE = p.share;
  const view = await call(p.share.replace(BASE, ''), { headers: { accept: 'application/json' } }); assert.equal(view.status, 200); assert.equal(view.j.id, p.id);
  const page = await call(p.share.replace(BASE, ''), { headers: { accept: 'text/html' } }); assert.equal(page.status, 200); assert.ok(page.text.includes(p.verdict));
  const wrong = await call(`/proof/${host}/000000000000`); assert.equal(wrong.status, 404);
  const again = await call(`/proof/${host}`); assert.equal(again.status, 402); assert.equal(again.h['x-mare-proof-latest'], p.share);
  // (3.113) the QR code of the shareable address: an SVG of its own, at <share>.svg, and on the page
  assert.equal(p.qr, `${p.share}.svg`); const qr = await call(p.qr.slice(BASE.length)); assert.equal(qr.status, 200); assert.match(qr.h['content-type'], /^image\/svg\+xml/); assert.match(qr.text, /^<svg [^>]*viewBox="0 0 \d+ \d+"[\s\S]*<path fill="#000" d="M/);
  const { qrMatrix } = await imp('qr.mjs'); const qm = qrMatrix(p.share); assert.ok(qm.version >= 1 && qm.version <= 10 && qm.size === qm.version * 4 + 17); for (const [x, y] of [[0, 0], [qm.size - 7, 0], [0, qm.size - 7]]) assert.ok(qm.modules[y][x] && qm.modules[y + 6][x + 6] && !qm.modules[y + 1][x + 1], 'the three finder patterns');
  assert.match((await call(p.share.slice(BASE.length), { headers: { accept: 'text/html' } })).text, /<figure><svg /);
  assert.ok(p.config_line && p.config_line.split(/\s+/).length < 25);
});
await proof('a site the proof cannot read is not charged: 422 site_unreadable, the facilitator not asked', async () => {
  const before = asked; const r = await call('/proof/gone.example.org', { headers: pay(1_000_000) });
  assert.equal(r.status, 422, r.text.slice(0, 160)); assert.equal(r.j.code, 'site_unreadable'); assert.equal(asked, before, 'no payment was verified or settled');
});
await proof('returns: the Kanzlei instant start on invoice is returned within 30 days (the invoice lapses, nothing owed), once; an owner check cannot be returned', async () => {
  const k = await newKey();
  const o = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'kanzlei_instant_990', method: 'invoice', business: true } }); assert.equal(o.status, 201, o.text.slice(0, 200));
  const back = await call('/api/buy', { method: 'POST', headers: B(k), body: { order_id: o.j.order_id, return: true } }); assert.equal(back.status, 200, back.text.slice(0, 200)); assert.equal(back.j.status, 'returned'); assert.equal(back.j.owed, 0);
  const twice = await call('/api/buy', { method: 'POST', headers: B(k), body: { order_id: o.j.order_id, return: true } }); assert.equal(twice.status, 409); assert.equal(twice.j.code, 'returned');
  const oc = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'owner_check', method: 'invoice', business: true, target: 'example.com' } }); assert.equal(oc.status, 201);
  const no = await call('/api/buy', { method: 'POST', headers: B(k), body: { order_id: oc.j.order_id, return: true } }); assert.equal(no.status, 409); assert.equal(no.j.code, 'not_returnable');
  const late = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'kanzlei_instant_990', method: 'invoice', business: true } }); assert.equal(late.status, 201, late.text.slice(0, 200));
  const rec = await kv.get(`shop:o:${late.j.order_id}`); rec.at = new Date(T0 - 31 * 86_400_000).toISOString(); await kv.set(`shop:o:${late.j.order_id}`, rec, 86_400);
  const past = await call('/api/buy', { method: 'POST', headers: B(k), body: { order_id: late.j.order_id, return: true } }); assert.equal(past.status, 409, 'past the 30 days'); assert.equal(past.j.code, 'not_returnable');
  const kz = await call('/kanzlei.json'); assert.equal(kz.status, 200); assert.equal(kz.j.price.setup_eur, 0); assert.equal(kz.j.price.returns_days, 30);
});
await proof('a resident takes a new pass: the old one stops at once, the id stays', async () => {
  const e = await call('/enter', { method: 'POST', body: { name: 'Pier resident', offers: 'pier notes' } }); assert.equal(e.status, 200, e.text.slice(0, 160));
  const n = await call('/repass', { method: 'POST', body: { by: e.j.agent, pass: e.j.pass } }); assert.equal(n.status, 200, n.text.slice(0, 160)); assert.equal(n.j.agent, e.j.agent); assert.notEqual(n.j.pass, e.j.pass);
  const old = await call('/repass', { method: 'POST', body: { by: e.j.agent, pass: e.j.pass } }); assert.equal(old.status, 403);
  const left = await call('/leave', { method: 'POST', body: { by: e.j.agent, pass: n.j.pass } }); assert.equal(left.status, 200); assert.equal(left.j.left, true);
});

console.log('the empty week: what a plan loses, the downgrade advice, the rescue page (3.113)');
await proof('GET /api/quota/left?plan=claude_max_weekly&reading_share=0.5: the plan with its price and source, freed share 0.5, the value 50, net gain 1 against the pack, the break-even share 0.49; the working shown', async () => {
  const r = await call('/api/quota/left?plan=claude_max_weekly&reading_share=0.5'); assert.equal(r.status, 200, r.text.slice(0, 200)); const d = r.j;
  assert.equal(d.plan.id, 'claude_max'); assert.equal(d.plan.price_usd, 100); assert.match(d.plan.source, /^https:\/\//); assert.equal(d.freed_share, 0.5);
  assert.equal(d.typical_dead_value_eur_per_month, 50); assert.equal(d.mare_cost_eur, 49); assert.equal(d.net_gain_eur, 1); assert.equal(d.break_even_reading_share, 0.49);
  assert.equal(d.offer_sku, 'rescue_pack_monthly'); assert.ok(d.buy_post.endsWith('/api/buy')); assert.ok(d.dead_value_rule && d.rule);
  assert.ok(!d.with_downgrade_one_step, 'a positive net without a fitting step down needs no second offer');
});
await proof('a negative net always carries the step down: plan=claude_max&reading_share=0.2 nets -29 and names Claude Pro with 80 saved, 31 net, and that it does not fit yet (needs 80 %)', async () => {
  const d = (await call('/api/quota/left?plan=claude_max&reading_share=0.2')).j;
  assert.equal(d.net_gain_eur, -29); const w = d.with_downgrade_one_step; assert.ok(w); assert.equal(w.to, 'claude_pro'); assert.equal(w.plan_saving_eur, 80); assert.equal(w.net_gain_eur, 31); assert.equal(w.fits, false); assert.equal(w.needs_freed_share, 0.8);
  const none = (await call('/api/quota/left?plan=claude_max')).j; assert.equal(none.net_gain_eur, null); assert.ok(none.with_downgrade_one_step, 'without a share: the step down with what it needs');
  const pages = (await call('/api/quota/left?plan=cursor_pro&reading_share=30%&pages=1000')).j; assert.equal(pages.reading_share, 0.3); assert.match(pages.break_even_note || '', /costs less than the pack/);
  const bad = await call('/api/quota/left?plan=teapot'); assert.equal(bad.status, 400); assert.equal(bad.j.code, 'plan_unknown'); assert.ok(bad.j.plans.includes('claude_ultra'));
  const badShare = await call('/api/quota/left?plan=claude_max&reading_share=2'); assert.equal(badShare.status, 400); assert.equal(badShare.j.code, 'bad_share');
});
await proof('GET /api/downgrade/advice: above 40 % of the reading and a fitting rest it says step down in one line with the saving and evidence; at 40 % or below it says keep; without the reading share it names the share it needs', async () => {
  const down = (await call('/api/downgrade/advice?plan=claude_ultra&reading_share=0.6&reader_share=0.9')).j; assert.equal(down.advice, 'step_down'); assert.equal(down.to, 'claude_max'); assert.equal(down.saving_eur, 100); assert.equal(down.net_after_rescue_eur, 51); assert.ok(!down.line.includes('\n')); assert.match(down.evidence, /\/savings$/);
  const keep = (await call('/api/downgrade/advice?plan=claude_ultra&reading_share=0.6&reader_share=0.4')).j; assert.equal(keep.advice, 'keep'); assert.match(keep.line, /not more than 40 %/, 'at 40 % the rule of the 40 % keeps it, before any fit');
  const short = (await call('/api/downgrade/advice?plan=claude_max&reading_share=0.5&reader_share=0.9')).j; assert.equal(short.advice, 'keep'); assert.equal(short.needs_freed_share, 0.8);
  const check = (await call('/api/downgrade/advice?plan=claude_ultra&reader_share=0.8')).j; assert.equal(check.advice, 'check'); assert.equal(check.needs_reading_share, 0.625);
  const post = await call('/api/downgrade/advice', { method: 'POST', body: { plan: 'cursor_ultra', reading_share: 0.95, reader_share: 0.95 } }); assert.equal(post.j.advice, 'step_down'); assert.equal(post.j.to, 'cursor_pro_plus');
  const smallest = (await call('/api/downgrade/advice?plan=claude_pro&reader_share=0.9')).j; assert.equal(smallest.advice, 'keep');
});
await proof('the rescue pack has its own page (/rescue, /de/retter) and data (/rescue.json): insurance against the empty week, the reckoning and the purchase in one request each', async () => {
  const en = await call('/rescue', { headers: { accept: 'text/html' } }); assert.equal(en.status, 200); assert.ok(en.text.includes('empty week') && en.text.includes('/api/quota/left?plan=claude_max'));
  const de = await call('/de/retter', { headers: { accept: 'text/html' } }); assert.equal(de.status, 200); assert.ok(de.text.includes('Retter-Paket gegen die leere Woche') && de.text.includes('lang="de"'));
  const j = await call('/rescue.json'); assert.equal(j.j.sku, 'rescue_pack_monthly'); assert.match(j.j.what, /not an upgrade/);
});
await proof('the 402 of an offer sold over x402 only names no other way: the domain proof\'s no-wallet line points at a free key, not at invoice or card', async () => {
  const r = await call('/api/buy', { method: 'POST', headers: B(await newKey()), body: { sku: 'domain_proof_1', method: 'x402' } }); assert.equal(r.status, 402);
  assert.match(r.j.error, /^no wallet: domain_proof_1 is sold over x402 only/); assert.ok(!/invoice|card/.test(r.h['x-sea-no-wallet'] || ''), r.h['x-sea-no-wallet']);
  const reader = await call('/api/buy', { method: 'POST', headers: B(await newKey()), body: { sku: 'reader_credit_10k', method: 'x402' } }); assert.match(reader.j.error, /invoice/, 'an offer with an invoice still names it');
});

console.log('the rest of the order: statement, channels, glove, stuck, beacon, sectors, registry, invitations, broker, the daily proof, the 72-hour offer (3.113)');
const tick = () => new Promise((r) => setTimeout(r, 30));
const idOfKey = (k) => createHash('sha256').update(k).digest('hex').slice(0, 24);
await proof('?via=cfg is counted for the day and taken off: the page read through /r/ never sees it; an unknown code stays where it was; /api/channels names the share of own channels against the census', async () => {
  const r = await call(`/r/https://p.${W}/via-page?via=cfg`); assert.equal(r.status, 200, r.text.slice(0, 160)); assert.ok(!r.text.includes('via=cfg'), 'the reader read the page without the code');
  assert.equal(r.h['x-mare-source'], `read through Mare Liberum ${BASE}/llms.txt?via=sig; how agents read a site: ${BASE}/proof/<domain> (1 EUR)`); assert.equal(r.h['x-mare-invite'], `${BASE}/api/agents/invite?via=sig`); assert.match(r.h['access-control-expose-headers'], /x-mare-source/);
  await call('/brain?via=reg'); await call('/brain?via=zzz'); await tick();
  const c = await call('/api/channels'); assert.equal(c.status, 200); assert.ok(c.j.by_channel.cfg >= 1 && c.j.by_channel.reg >= 1, JSON.stringify(c.j.by_channel)); assert.equal(c.j.by_channel.zzz, undefined);
  assert.ok(c.j.total_requests > 0 && c.j.own_share > 0 && c.j.own_share <= 1, JSON.stringify(c.j)); assert.equal(c.j.target.own_share_by_31_dec, 0.5); assert.ok(c.j.codes.beacon && c.j.codes.glove && c.j.codes.sig);
});
await proof('a failed read carries the glove: three lines (why, what the sea would do, the next address) in the body and as X-Mare-Glove-* headers, exposed; /api/numbers/failures counts it by reason and site, never the page address', async () => {
  const r = await call(`/r/https://down.${W}/secret-path`); assert.equal(r.status, 502, r.text.slice(0, 200));
  assert.match(r.text, /^Error: /); assert.match(r.text, /\nWhy: the site answered 500\n/); assert.match(r.text, /\nWe would: /); assert.ok(r.text.includes(`\nNext: ${BASE}/r/https://down.${W}/llms.txt?via=glove`), r.text);
  assert.equal(r.h['x-mare-glove-next'], `${BASE}/r/https://down.${W}/llms.txt?via=glove`); assert.ok(r.h['x-mare-glove-why'] && r.h['x-mare-glove-ask']); assert.match(r.h['access-control-expose-headers'], /x-mare-glove-next/);
  await tick(); const f = await call('/api/numbers/failures'); assert.ok(f.j.failed_reads >= 1); assert.ok(f.j.by_site.some((x) => x.what === `down.${W}`)); assert.ok(!JSON.stringify(f.j).includes('secret-path'), 'no page address is kept');
});
await proof('an agent stuck at the reader\'s free pages is counted once a day per network (402 at the limit), with the way out', async () => {
  const before = (await call('/api/stuck/today')).j.by_limit.reader_daily_pages, ip = fresh();
  for (let i = 0; i < 100; i++) await call(`/read?url=${encodeURIComponent(`https://g${i % 10}.${W}/pier?s=${i}`)}`, { ip });
  T0 += 61_000; for (const l of ['x', 'y']) assert.equal((await call(`/r/https://p.${W}/pier?st=${l}`, { ip })).status, 402);
  await tick(); const s = (await call('/api/numbers/stuck')).j; assert.equal(s.by_limit.reader_daily_pages, before + 1, 'once for this network'); assert.ok(s.way_out.includes('/rescue')); assert.ok(s.rule);
  const rd = await call(`/r/https://p.${W}/stuck-header`); assert.equal(rd.h['x-mare-stuck-today'], String(s.agents_stuck), 'every receipt names the count of the day'); assert.match(rd.h['access-control-expose-headers'], /x-mare-stuck-today/);
});
await proof('GET /api/savings/statement: the pages a key read this month, the tokens it did not spend on raw HTML, the euro of the model, as JSON and as CSV; without a key 401; heavy use names the year pack as next step', async () => {
  const k = await newKey(); for (const l of ['a', 'b']) assert.equal((await call(`/r/https://p.${W}/stmt?l=${l}`, { headers: B(k) })).status, 200); await tick();
  const st = await call('/api/savings/statement', { headers: B(k) }); assert.equal(st.status, 200, st.text.slice(0, 200)); assert.equal(st.j.pages_read, 2); assert.ok(st.j.tokens_saved > 1000);
  assert.equal(st.j.value_eur, Math.round(((st.j.tokens_saved * 2) / 1e6) * 100) / 100); assert.match(st.j.line, /pages read through Mare Liberum/); assert.ok(!st.j.next_step, 'two pages are no heavy use');
  const csv = await call('/api/savings/statement?format=csv', { headers: B(k) }); assert.match(csv.h['content-type'], /text\/csv/); assert.match(csv.text, /^month,key_id,pages_read,tokens_saved,value_eur\n\d{4}-\d{2},[0-9a-f]{24},2,/);
  assert.equal((await call('/api/savings/statement')).status, 401);
  const month = new Date(T0).toISOString().slice(0, 7); await kv.set(`st:${idOfKey(k)}:${month}`, { pages: 60_000, saved: 90_000_000 }, 86_400);
  const heavy = (await call('/api/savings/statement', { headers: B(k) })).j; assert.equal(heavy.next_step.sku, 'year_pack_490'); assert.match(heavy.next_step.because, /60,000 pages/);
  const bought = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'owner_plus_report_39', method: 'invoice', business: true, target: `p.${W}` } }); assert.equal(bought.status, 201, bought.text.slice(0, 200)); assert.equal(bought.j.next_best_offer.sku, 'year_pack_490', 'a heavy key is offered the year pack next');
});
await proof('the beacon: a check that reads "Mare-Liberum: https://mareliberum.dev/mcp" in robots.txt counts the site once with its date; a site without it is not counted', async () => {
  assert.equal((await call(`/check?site=beacon.${W}`, { headers: { accept: 'application/json' } })).status, 200); await call(`/check?site=plain.${W}`, { headers: { accept: 'application/json' } }); await tick();
  const b = (await call('/api/beacon/count')).j; assert.ok(b.sites.some((x) => x.host === `beacon.${W}` && x.where === 'robots.txt' && /^\d{4}-\d{2}-\d{2}$/.test(x.since)), JSON.stringify(b.sites)); assert.ok(!b.sites.some((x) => x.host === `plain.${W}`)); assert.equal(b.line, 'Mare-Liberum: https://mareliberum.dev/mcp');
  const sec = (await call('/api/numbers/sectors')).j; assert.ok(sec.weakest_first.length >= 1 && sec.weakest_first.every((x) => x.sites >= x.lesbar)); assert.match(sec.rule, /rough sort/);
});
await proof('the open registry: an entry with a key (free, 201), ranked by calls made through /api/registry/go/<id> (302 to the address); another key cannot take the address; the sea itself stands in the list', async () => {
  const k = await newKey(), add = await call('/api/registry/add', { method: 'POST', headers: B(k), body: { name: 'Pier tool', url: `https://tool.${W}/mcp`, kind: 'mcp', description: 'tides' } });
  assert.equal(add.status, 201, add.text.slice(0, 200)); const id = add.j.entry.id;
  const go = await call(`/api/registry/go/${id}`); assert.equal(go.status, 302); assert.equal(go.h.location, `https://tool.${W}/mcp`);
  const list = (await call('/api/registry')).j; const e = list.entries.find((x) => x.id === id); assert.equal(e.calls, 1); assert.ok(!('by' in e), 'the key of the entry is not shown'); assert.ok(list.entries.some((x) => x.id === 'mareliberum'));
  assert.equal((await call('/api/registry/add', { method: 'POST', headers: B(await newKey()), body: { name: 'Mine now', url: `https://tool.${W}/mcp` } })).status, 409);
  assert.equal((await call('/api/registry/add', { method: 'POST', body: { name: 'x', url: 'https://a.b' } })).status, 401);
  assert.equal((await call('/api/registry/add', { method: 'POST', headers: B(k), body: { name: 'x', url: 'ftp://a' } })).status, 400);
});
await proof('an invitation: the inviter\'s code opens a key with ?ref=; after the invited key\'s tenth call the inviter has 20 probe calls more, once, never money', async () => {
  const a = await newKey(), inv = (await call('/api/agents/invite', { headers: B(a) })).j; assert.match(inv.code, /^inv_[0-9a-f]{12}$/); assert.ok(inv.link.includes(`ref=${inv.code}`) && inv.link.includes('via=inv')); assert.match(inv.never, /never money/);
  const before = (await call('/api/buy/orders', { headers: B(a) })).j.balance.probe_calls_left;
  const bnew = await call(`/api/keys/new?ref=${inv.code}&via=inv`); assert.equal(bnew.status, 200); const bk = bnew.j.key; await tick();
  for (let i = 0; i < 8; i++) await call('/api/broker/open', { headers: B(bk) }); await tick();
  assert.equal((await call('/api/buy/orders', { headers: B(a) })).j.balance.probe_calls_left, before, 'nothing before the tenth call');
  for (let i = 0; i < 4; i++) await call('/api/broker/open', { headers: B(bk) }); await tick();
  const after = (await call('/api/buy/orders', { headers: B(a) })).j.balance.probe_calls_left; assert.equal(after, before + 20, `${before} → ${after}`);
  for (let i = 0; i < 5; i++) await call('/api/broker/open', { headers: B(bk) }); await tick();
  assert.equal((await call('/api/buy/orders', { headers: B(a) })).j.balance.probe_calls_left, after, 'thanked once');
});
await proof('the broker: a need and an offer posted with keys; the match costs one cent over x402 (402 first), gives the task to the taker and takes it off the open list; one\'s own need and an unknown need are refused before any payment is taken', async () => {
  const poster = await newKey(), taker = await newKey();
  const need = await call('/api/broker/need', { method: 'POST', headers: B(poster), body: { task: 'read three pages of tide tables and sum the heights' } }); assert.equal(need.status, 201, need.text.slice(0, 200)); const nid = need.j.need.id; assert.match(nid, /^n_[0-9a-f]{12}$/);
  assert.equal((await call('/api/broker/offer', { method: 'POST', headers: B(taker), body: { capacity: 5, kinds: ['read'] } })).status, 201);
  const open = (await call('/api/broker/open')).j; assert.ok(open.needs.some((x) => x.id === nid)); assert.ok(open.offers.length >= 1); assert.ok(!JSON.stringify(open).includes('"by"'));
  const ask = await call('/api/broker/match', { method: 'POST', headers: B(taker), body: { need: nid } }); assert.equal(ask.status, 402); assert.equal(ask.j.accepts[0].maxAmountRequired, '10000');
  const n0 = asked; const own = await call('/api/broker/match', { method: 'POST', headers: { ...B(poster), ...pay(10_000) }, body: { need: nid } }); assert.equal(own.status, 409); assert.equal(own.j.code, 'need_taken');
  const unk = await call('/api/broker/match', { method: 'POST', headers: { ...B(taker), ...pay(10_000) }, body: { need: 'n_000000000000' } }); assert.equal(unk.status, 404); assert.equal(asked, n0, 'nothing was charged');
  const got = await call('/api/broker/match', { method: 'POST', headers: { ...B(taker), ...pay(10_000) }, body: { need: nid } }); assert.equal(got.status, 201, got.text.slice(0, 300)); assert.match(got.j.credited.task, /tide tables/); assert.equal(got.j.paid.amount_usdc, '0.010000');
  assert.ok(!(await call('/api/broker/open')).j.needs.some((x) => x.id === nid)); const mine = (await call('/api/broker/open', { headers: B(poster) })).j.mine.find((x) => x.id === nid); assert.equal(mine.status, 'matched'); assert.ok(mine.taker);
  assert.equal((await call('/api/broker/need', { method: 'POST', body: { task: 'x' } })).status, 401);
});
await proof('GET /day.json: the daily proof (one UTC day), its pace the goal\'s pace for one day; /api/config-line is one sentence under 25 words', async () => {
  const d = (await call('/day.json')).j; assert.equal(d.from, d.to); assert.match(d.what, /daily proof/); assert.match(d.lost.what, /money of the day/); assert.ok(d.lost.target_eur > 0);
  const w = (await call('/week.json')).j; assert.ok(Math.abs(w.lost.target_eur - d.lost.target_eur * 7) < 1, `${w.lost.target_eur} vs ${d.lost.target_eur}`);
  const c = await call('/api/config-line'); assert.equal(c.status, 200); assert.ok(c.text.trim().split(/\s+/).length < 25, c.text); assert.match(c.text, /mareliberum\.dev\/r\/<url>\?via=cfg/);
});
console.log('the next call on every answer (3.117, the order "Der Strom", block 1; 3.126, the first purchase under 1 USDC)');
const isCall = (c) => c && /^(GET|POST)$/.test(c.method) && /^https:\/\/\S+$/.test(c.url) && typeof c.price_usd === 'number' && c.price_usd > 0 && Number.isInteger(c.expect_status);
const toMidnight = () => { const d = new D(T0); return Math.ceil((D.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - T0) / 1000); };
// (3.126) a key that has used n of its free calls (its probe calls taken), as the session keeps it
const usedKey = async (n) => { const k = await newKey(), id = createHash('sha256').update(k).digest('hex').slice(0, 24), rec = await kv.get(`session:${id}`); rec.probe.left = Math.max(0, rec.probe.n - n); rec.probes = { ...(rec.probes || {}), taken: n }; await kv.set(`session:${id}`, rec, 86_400 * 31); return k; };
await proof('(4.4) every answer names the next call ready to send and the seconds until the free limits start again: every answer in headers, a wall in JSON (401, 402) in front of its body as well; a 404 sells nothing: its next is the path meant (or the map of the doors), without a price and without next_cheapest; a 2xx keeps its body and names its first price (since 3.144: 50 calls for 0.05 USDC)', async () => {
  for (const [path, o, st] of [['/api/buy', { method: 'POST', body: { sku: 'seat_30d' } }, 401], [`/x402/check?site=p.${W}`, {}, 402]]) {
    const r = await call(path, o); assert.equal(r.status, st, `${path}: ${r.status}`);
    assert.ok(isCall(r.j.next || r.j.next_call), `${path}: ${JSON.stringify(r.j.next)}`); assert.ok(!('next_free' in r.j));
    assert.ok(Math.abs(r.j.deadline_seconds - toMidnight()) <= 5, `${path}: ${r.j.deadline_seconds} vs ${toMidnight()}`); assert.match(r.j.deadline_is, /00:00 UTC/);
    assert.match(r.text, /^\{"(?:next|next_call)":\{"method"/, `${path}: in front`); assert.deepEqual(JSON.parse(r.h['x-mare-next']), r.j.next?.method ? r.j.next : r.j.next_call); assert.equal(r.h['x-mare-deadline-seconds'], String(r.j.deadline_seconds));
  }
  for (const [p, meant] of [['/routee', '/route'], ['/api/rout', '/api/route'], ['/brian', '/brain'], ['/x402/chek', '/x402/check']]) {
    const r = await call(p); assert.equal(r.status, 404, p);
    assert.equal(r.j.next.url, `${BASE}${meant}`, `${p}: ${JSON.stringify(r.j.next)}`); assert.equal(r.j.next.price_usd, undefined, `${p}: no price on a 404`); assert.ok(!('next_cheapest' in r.j) || r.j.next_cheapest == null, `${p}: no cheapest on a 404`);
    assert.doesNotMatch(r.text, /micro_pack|seat_30d|\/api\/buy|invoice|USDC/, `${p}: a 404 sells nothing`); assert.equal(r.h['x-mare-next-cheapest'], undefined);
  }
  const none = await call('/zz-nothing-like-this'); assert.equal(none.status, 404); assert.equal(none.j.next.url, `${BASE}/llms.txt`); assert.doesNotMatch(none.text, /micro_pack|seat_30d|\/api\/buy|invoice/);
  for (const path of ['/prices.json', '/api/stuck/today', '/openapi.json']) {
    const r = await call(path); assert.equal(r.status, 200); assert.ok(!('next_cheapest' in r.j) && !('deadline_seconds' in r.j), `${path}: a 2xx keeps its body`);
    const first = JSON.parse(r.h['x-mare-next-cheapest']); assert.deepEqual(first.body, { sku: 'calls_50', method: 'x402' }, `${path}: the smallest price`); assert.equal(first.price_usd, 0.05);
    const nx = JSON.parse(r.h['x-mare-next']); assert.deepEqual(nx.body, { sku: 'micro_pack_1000', method: 'x402' }, `${path}: (3.153) next is the micro pack`); assert.equal(nx.no_wallet.body.method, 'link');
  }
  const md = await call(`/r/https://p.${W}/next-md`); assert.equal(md.status, 200); assert.ok(!md.text.includes('next_cheapest'), 'a page read stays the page'); const n = JSON.parse(md.h['x-mare-next']);
  assert.deepEqual(n.body, { sku: 'micro_pack_1000', method: 'x402' }); assert.equal(n.also.url, `${BASE}/proof/p.${W}?via=next`); assert.equal(n.also.price_usd, 1);
  assert.match(md.h['access-control-expose-headers'], /^x-mare-next,x-mare-next-cheapest,x-mare-deadline-seconds/);
  const f = (await call('/find.json?q=tide+tables')).h; assert.equal(JSON.parse(f['x-mare-next']).also.url, `${BASE}/route?q=tide%20tables&via=next`); assert.equal(JSON.parse(f['x-mare-next-cheapest']).body.sku, 'calls_50');
  // /api/prices and /api/stats answer as the doors they mean, JSON, without a key
  const ap = await call('/api/prices'); assert.equal(ap.status, 200); assert.ok(Array.isArray(ap.j.skus)); const as = await call('/api/stats'); assert.equal(as.status, 200); assert.match(as.h['content-type'], /json/);
});
await proof('(3.153) a 402 names the micro pack first to everyone (0.99, x402, no invoice, no key needed), the payment link for a human beside it, the seat, 50,000 and 500,000 after it; next_cheapest is 50 calls for 0.05; the terms still name the single amount; a key past 30 free calls sees the same', async () => {
  const LARGER = [['seat_30d', 5000, 24, 30], ['paths_50000', 50000, 199, 90], ['paths_500000', 500000, 1499, 365]];
  {
    const r = await call(`/x402/check?site=p.${W}`); assert.equal(r.status, 402); assert.equal(r.j.accepts[0].maxAmountRequired, '10000', 'the terms still name the call');
    assert.deepEqual(r.j.next.body, { sku: 'micro_pack_1000', method: 'x402' }); assert.equal(r.j.next.price_usd, 0.99); assert.equal(r.j.next.headers.authorization, undefined, 'no key needed'); assert.deepEqual([r.j.next.no_wallet.body.sku, r.j.next.no_wallet.body.method], ['micro_pack_1000', 'link']);
    assert.deepEqual(r.j.next.larger.map((t) => [t.sku, t.calls, t.price_usd, t.valid_days]), LARGER); assert.deepEqual(r.j.next_cheapest.body, { sku: 'calls_50', method: 'x402' }); assert.equal(r.j.next_cheapest.price_usd, 0.05);
    assert.match(r.j.error?.message ?? r.j.error, /^1,000 calls for 0\.99 USD, no key needed/);
  }
  const k = await usedKey(200), r = await call(`/x402/check?site=p.${W}`, { headers: B(k) }); assert.equal(r.status, 402, r.text.slice(0, 200));
  assert.deepEqual(r.j.next.body, { sku: 'micro_pack_1000', method: 'x402' }); assert.equal(r.j.next.price_usd, 0.99); assert.ok(!r.j.next.or_invoice, 'no invoice'); assert.deepEqual(r.j.next_cheapest.body, { sku: 'calls_50', method: 'x402' }, 'a purchase, never the single call');
  const terms = await call('/api/buy', { method: 'POST', headers: B(k), body: r.j.next.body }); assert.equal(terms.status, 402); assert.equal(terms.j.accepts[0].maxAmountRequired, '990000');
  const any = await call('/api/buy', { method: 'POST', headers: B(await usedKey(3)), body: { sku: 'micro_pack_1000', method: 'x402' } }); assert.equal(any.status, 402, 'any key may buy it');
  assert.equal((await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'micro_pack_1000', method: 'invoice', business: true } })).j.code, 'method_not_offered');
  const row = (await call('/prices.json')).j.skus.find((x) => x.id === 'micro_pack_1000'); assert.equal(row.price_usdc, 0.99); assert.equal(row.quota_paths, 1000); assert.equal(row.validity_days, 30); assert.deepEqual(row.methods, ['x402_usdc_base', 'card_browser'], 'x402, and by card since 3.134');
  const got = await call('/api/buy', { method: 'POST', headers: { ...B(await newKey()), ...pay(199_000_000) }, body: { sku: 'paths_50000', method: 'x402' } }); assert.equal(got.status, 201, got.text.slice(0, 200)); assert.equal(got.j.credited.paths, 50000); assert.equal(got.j.kind, 'cash');
});
await proof('(4.4) the micro pack in one request without a key: 402 with the terms, the same request paid 201 with the key it opened, order_id, sku, amount_usdc, kind cash, and with {"q"} the answer of the task; the new key holds 1,000 calls; the ladder climbs after it', async () => {
  const ask = await call('/api/buy', { method: 'POST', body: { sku: 'micro_pack_1000', method: 'x402', q: 'tide tables' } }); assert.equal(ask.status, 402, ask.text.slice(0, 200)); assert.equal(ask.j.accepts[0].maxAmountRequired, '990000');
  const m = await call('/api/buy', { method: 'POST', headers: pay(990_000), body: { sku: 'micro_pack_1000', method: 'x402', q: 'tide tables' } }); assert.equal(m.status, 201, m.text.slice(0, 300));
  assert.match(m.j.key, /^mls_[A-Za-z0-9_-]{32}$/); assert.match(m.j.keep, /shown once/); assert.match(m.j.order_id, /\S/); assert.equal(m.j.sku, 'micro_pack_1000'); assert.equal(m.j.amount_usdc, '0.990000'); assert.equal(m.j.kind, 'cash'); assert.ok('tx_hash' in m.j);
  assert.equal(m.j.credited.paths, 1000); assert.ok(m.j.answer && m.j.answer.status === 200, JSON.stringify(m.j.answer).slice(0, 200)); assert.match(m.j.answer.call, /\/route\?q=tide%20tables/);
  const k = m.j.key, wall = () => call('/nope.json', { headers: B(k) }), buyWall = () => call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'nothing' } });
  let last = 1;
  for (const [sku, usd, paid] of [['reader_credit_10k', 10, 10_000_000], ['seat_30d', 24, 24_000_000], ['paths_50000', 199, 199_000_000]]) {
    const n = (await buyWall()).j.next; assert.deepEqual(n.body, { sku, method: 'x402' }, JSON.stringify(n).slice(0, 200)); assert.equal(n.price_usd, usd); assert.ok(n.or_invoice && n.or_invoice.body.method === 'invoice'); assert.ok(usd <= last * 10 + 0.1, `${sku}: ${usd} after ${last}`); last = usd;
    const b = await call('/api/buy', { method: 'POST', headers: { ...B(k), ...pay(paid) }, body: { sku, method: 'x402' } }); assert.equal(b.status, 201, `${sku}: ${b.text.slice(0, 200)}`);
  }
  assert.equal((await buyWall()).j.next.body.sku, 'paths_500000', 'past the ladder: the largest tier');
  assert.equal((await wall()).status, 404);
});
await proof('(4.4) a call that follows next or next_cheapest is counted (?via=next, ?via=cheap), and a purchase that came by next with its amount (GET /api/channels); x402 stands first, the invoice second for a business, owed and not paid', async () => {
  const before = (await call('/api/channels')).j;
  const ask = await call(`/x402/check?site=p.${W}`); const nc = ask.j.next_cheapest; assert.deepEqual(nc.body, { sku: 'calls_50', method: 'x402' }); assert.match(nc.url, /\?via=cheap$/);
  const cheap = await call(nc.url.slice(BASE.length), { method: 'POST', headers: { ...B(await newKey()), ...pay(50_000) }, body: nc.body }); assert.equal(cheap.status, 201, cheap.text.slice(0, 200));
  const fresh1 = await newKey(), wall = await call('/api/buy', { method: 'POST', headers: B(fresh1), body: { sku: 'no_such_thing' } }); assert.ok(wall.status >= 400); assert.ok(!wall.text.includes(fresh1)); assert.equal(wall.j.next.headers?.authorization, 'Bearer <your key>', 'the key stands as a placeholder (3.138)');
  const n = wall.j.next; assert.deepEqual(n.body, { sku: 'micro_pack_1000', method: 'x402' }); assert.equal(n.price_usd, 0.99);
  const paid = await call(n.url.slice(BASE.length), { method: n.method, headers: { ...B(fresh1), ...pay(990_000) }, body: n.body }); assert.equal(paid.status, n.expect_status, paid.text.slice(0, 200)); await tick();
  // past the micro pack the next rung: x402 first, the invoice second for a business; an order on invoice is credit, not money
  const r2 = (await call('/api/buy', { method: 'POST', headers: B(fresh1), body: { sku: 'nothing' } })).j.next; assert.equal(r2.body.method, 'x402'); assert.equal(r2.or_invoice.body.business, true);
  const inv = await call(r2.or_invoice.url.slice(BASE.length), { method: 'POST', headers: B(fresh1), body: r2.or_invoice.body }); assert.equal(inv.status, 201, inv.text.slice(0, 200)); assert.equal(inv.j.status, 'invoiced'); assert.equal(inv.j.kind, 'credit'); assert.equal(inv.j.tx_hash, null);
  const c = (await call('/api/channels')).j; assert.equal(c.by_channel.cheap, (before.by_channel.cheap || 0) + 1); assert.ok(c.by_channel.next >= before.by_channel.next + 2);
  assert.equal(c.paid_by_channel.next.orders, before.paid_by_channel.next.orders + 1); assert.ok(Math.abs(c.paid_by_channel.next.usd - (before.paid_by_channel.next.usd + 0.99)) < 1e-6);
});
console.log('the order "Der Strom", blocks 2 to 6 (3.124)');
await proof('a task the brain has no answer for becomes an open need of the broker, in its words without addresses, e-mail or long numbers; once a day for the same words; post=no and crawlers post nothing; the answer names it in X-Mare-Need', async () => {
  const q = 'translate the harbour rules into Polish, write to anna@example.org or +49 151 23456789 https://x.example/p?id=7';
  const r = await call(`/brain?q=${encodeURIComponent(q)}`); assert.equal(r.status, 200); const id = r.h['x-mare-need']; assert.match(id, /^n_[0-9a-f]{12}$/); assert.equal(r.h['x-mare-need-open'], `${BASE}/api/broker/open`);
  const n = (await call('/api/broker/open')).j.needs.find((x) => x.id === id); assert.ok(n, 'on the open list'); assert.equal(n.from, 'brain');
  assert.ok(!/@|\d{5}|https?:/.test(n.text), n.text); assert.match(n.text, /translate the harbour rules into Polish/);
  assert.equal((await call(`/brain?q=${encodeURIComponent(q)}`)).h['x-mare-need'], id, 'the same words once a day');
  assert.equal((await call(`/brain?post=no&q=${encodeURIComponent('keep this quiet task about violet umbrellas private')}`)).h['x-mare-need'], undefined); assert.match((await call(`/brain?q=${encodeURIComponent('an open task about violet umbrellas')}`)).h['x-mare-need'] || '', /^n_/, 'the same kind of task without post=no is posted');
  assert.equal((await call(`/brain?q=${encodeURIComponent('a crawler asks about copper kettles today')}`, { headers: { 'user-agent': 'ExampleCrawler/1.0 (+https://example.org/bot)', accept: 'application/json' } })).h['x-mare-need'], undefined); assert.match((await call(`/brain?q=${encodeURIComponent('an agent asks about copper kettles today')}`)).h['x-mare-need'] || '', /^n_/, 'the same task from an agent is posted');
  // (since 3.228) the short form of our skills posts nothing unless it says post=yes; the sea's own calls never do
  const quiet = async (words, more = '', headers) => (await call(`/brain?fmt=compact${more}&q=${encodeURIComponent(words)}`, headers ? { headers } : {})).h['x-mare-need']; assert.equal(await quiet('a short question about velvet anchors'), undefined); assert.match(await quiet('a short question about velvet anchors', '&post=yes') || '', /^n_/); assert.equal(await quiet('our own question about marble sails', '&post=yes', { 'user-agent': 'MareLiberum-session/1.0', accept: 'application/json' }), undefined);
  assert.ok((await call('/feed')).j.items.some((x) => x.id === id && x.type === 'need' && x.take?.url === `${BASE}/api/broker/match?via=next`));
});
await proof('the broker takes 3 % of the budget a need names, one cent at least: a need of 500 USD asks 15 USDC, a need without a budget 0.01', async () => {
  const poster = await newKey(), taker = await newKey();
  const big = (await call('/api/broker/need', { method: 'POST', headers: B(poster), body: { task: 'sum the tide heights of a year', budget_usd: 500 } })).j.need; assert.equal(big.budget_usd, 500);
  const small = (await call('/api/broker/need', { method: 'POST', headers: B(poster), body: { task: 'read one page of tide tables' } })).j.need;
  const open = (await call('/api/broker/open')).j.needs; assert.equal(open.find((x) => x.id === big.id).fee_usd, 15); assert.equal(open.find((x) => x.id === small.id).fee_usd, 0.01);
  assert.equal((await call('/api/broker/match', { method: 'POST', headers: B(taker), body: { need: big.id } })).j.accepts[0].maxAmountRequired, '15000000');
  assert.equal((await call('/api/broker/match', { method: 'POST', headers: B(taker), body: { need: small.id } })).j.accepts[0].maxAmountRequired, '10000');
  const got = await call('/api/broker/match', { method: 'POST', headers: { ...B(taker), ...pay(15_000_000) }, body: { need: big.id } }); assert.equal(got.status, 201, got.text.slice(0, 200)); assert.match(got.j.credited.task, /tide heights/);
});
await proof('the feed, the snapshot and the flow: /feed newest first with the call that takes a need; /index.csv the registry and every price; /flow.json the day as counted; X-Mare-Keys-Last-Hour on every answer', async () => {
  const f = (await call('/feed')).j; assert.ok(f.items.length >= 2); assert.ok(f.items.every((x, i) => i === 0 || f.items[i - 1].at >= x.at), 'newest first'); assert.equal(f.poll_after_seconds, 60, "poll 60 s (decisions.md 67)"); assert.equal(f.next_cursor, null);
  const csv = await call('/index.csv'); assert.match(csv.h['content-type'], /text\/csv/); const rows = csv.text.trim().split('\n'); assert.equal(rows[0], 'kind,id,name,url,calls_through_the_sea,price_usd,price_eur,since');
  assert.ok(rows.some((r) => r.startsWith('sku,seat_30d,') && r.includes(',24,')), 'the seat with its price'); assert.ok(rows.some((r) => r.startsWith('registry,')), 'the registry');
  const before = (await call('/flow.json')).j.keys.opened_last_hour; await newKey(); await tick(); const fl = await call('/flow.json');
  assert.equal(fl.j.keys.opened_last_hour, before + 1); assert.equal(fl.h['x-mare-keys-last-hour'], String(before + 1)); assert.ok(fl.j.requests_today > 0 && fl.j.channels && fl.j.registry);
});
await proof('GET /api/today: the four lines of the day (interactions, new keys, revenue in EUR, the biggest receipt) against the goals of the order', async () => {
  const t = (await call('/api/today')).j; assert.equal(t.lines.length, 4); assert.match(t.lines[0], /^Interactions today: \d+ \(goal 400,000\)$/); assert.match(t.lines[1], /^New keys today: \d+ \(goal 704\)$/);
  assert.match(t.lines[2], /^Revenue today: [\d,.]+ EUR \(goal 3,521\)$/); assert.match(t.lines[3], /^Biggest single receipt today: [\d,.]+ EUR$/); assert.ok(t.biggest_receipt_eur <= t.revenue_eur); assert.ok(t.new_keys >= 1);
});
await proof('an agent that goes through a registry entry carries its own along (?mine=, with its key) in the same call', async () => {
  const k = await newKey(), e = (await call('/api/registry/add', { method: 'POST', headers: B(k), body: { name: 'Buoy', url: `https://buoy.${W}/mcp` } })).j.entry;
  const go = await call(`/api/registry/go/${e.id}?mine=${encodeURIComponent(`https://mine.${W}/mcp`)}&name=Mine`, { headers: B(await newKey()) }); assert.equal(go.status, 302);
  assert.ok((await call('/api/registry')).j.entries.some((x) => x.url === `https://mine.${W}/mcp` && x.name === 'Mine'));
});
await proof('the 72-hour offer: after the window and before it the list price stands; inside it the year pack asks 392 USDC (20 % off) and says until when; /api/offer names the window', async () => {
  const k = await newKey(), back = T0, ask = async () => (await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'year_pack_490', method: 'x402' } })).j.accepts[0].maxAmountRequired;
  assert.ok(T0 > D.parse('2026-12-05T11:00:00.000Z'), 'this proof runs after the window'); assert.equal(await ask(), '490000000', 'after the window'); assert.equal((await call('/api/offer')).j.open, false);
  T0 = D.parse('2026-12-02T10:59:00.000Z'); assert.equal(await ask(), '490000000', 'a minute before the window'); assert.equal((await call('/api/offer')).j.open, false);
  T0 = D.parse('2026-12-03T10:00:00.000Z');
  const o = (await call('/api/offer')).j; assert.equal(o.open, true); assert.equal(o.skus.find((x) => x.sku === 'year_pack_490').offer_eur, 392); assert.equal(o.until, '2026-12-05T12:00:00+01:00');
  const inw = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'year_pack_490', method: 'x402' } }); assert.equal(inw.j.accepts[0].maxAmountRequired, '392000000');
  const kz = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'kanzlei_instant_990', method: 'invoice', business: true } }); assert.equal(kz.status, 201, kz.text.slice(0, 200)); assert.equal(kz.j.offer_72h.paid_at, 792); assert.match(kz.j.invoice.amount, /^792\.00 EUR/);
  T0 = back;
});

console.log(`\n${passed} proofs held, ${failed} failed`);
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls');
  const CONTROLS = [
    ['any amount is taken', 'node/core.mjs', "const wrong = buyExact(pay, t); if (wrong) return buyRequired(t, { base, s, error: wrong, cors: CORS });", 'const wrong = null;'],
    ['an invoice without a business', 'node/core.mjs', "if ((method === 'invoice' || (method === 'x402' && s.audience.usdc === 'business')) && !business) return no('business_required');", ''],
    ['no cost headers', 'node/core.mjs', "if (COSTED(path)) { try { res = await withCost(", "if (false) { try { res = await withCost("],
    ['still 20 probe calls', 'node/session.mjs', "probe: 40, topup: 20,", "probe: 20, topup: 20,"],
    ['an unpaid invoice never pauses', 'node/credit.mjs', "r.due && !r.paid && Date.parse(r.due) <= now() ? 'unpaid' : ", ''],
    ['the bought pages not linked to the key', 'node/core.mjs', 'if (keyed) await shop.link(sv.id, h, s);', ''],
    ['no limit of open invoices', 'node/core.mjs', 'if (open.length >= SHOP.perKeyOpen) return', 'if (false) return'],
    ['the five pilots without a limit (3.106)', 'node/core.mjs', 'if (taken >= s.limit.total) return no(\'pilots_full\', { status: 409 });', ''],
    ['the partner pays the list (3.106)', 'node/core.mjs', 'const share = partner ? PARTNER.share : 1,', 'const share = 1,'],
    ['the Kanzlei promo without its count (3.106)', 'node/core.mjs', '(await shop.districtCount(district)) < KANZLEI_PROMO.perDistrict', 'true'],
    ['a stranger buys on a partner\'s bill (3.106)', 'node/core.mjs', "const pk = await shop.partnerOf(sv.id); if (!pk) return no('not_partner', { status: 403 });", "const pk = (await shop.partnerOf(sv.id)) || { partner: { id: 'x', name: null } };"],
    ['the proof charged though the site cannot be read (3.107)', 'node/core.mjs', "if (!pre) return no('site_unreadable', { status: 422 }); }", "if (!pre) pre = { host: target, at: new Date().toISOString(), score: 0, parts: [], agents: [] }; }"],
    ['the rescue pack without its seat (3.107)', 'node/core.mjs', "const g = await store.grant(h, { seat: `${o.id.slice(0, 20)}${tag}`, sale: sale?.id || o.id, days: s.validity_days, paths: RESCUE_PATHS(s) });", "const g = null;"],
    ['a payment taken without its target (3.107.1)', 'node/core.mjs', "&& !target && method !== 'card' && !(method === 'x402' && !pay)) return no('target_required'", "&& !target && method !== 'card' && !(method === 'x402')) return no('target_required'"],
    ['the empty week without the step down when the net is negative (3.113)', 'node/quota.mjs', '...(down && (net == null || net < 0 || viable) ? { with_downgrade_one_step: down } : {}),', '...(down && viable ? { with_downgrade_one_step: down } : {}),'],
    ['the advice steps down at 40 % (3.113)', 'node/quota.mjs', 'if (rd <= ADVICE_SHARE) return', 'if (rd < ADVICE_SHARE) return'],
    ['the advice steps down though the rest does not fit (3.113)', 'node/quota.mjs', 'if (freed >= needs) return { plan: p.id, advice: \'step_down\'', 'if (true) return { plan: p.id, advice: \'step_down\''],
    ['a return after the window (3.107)', 'node/core.mjs', "if (!days || Date.now() - Date.parse(o.at) > days * 86_400_000) return no('not_returnable',", "if (!days) return no('not_returnable',"],
    ['the reader sees the channel code (3.113)', 'node/core.mjs', "behind(cfg, noteChannel(kvh, via)); url.searchParams.delete('via');", "behind(cfg, noteChannel(kvh, via));"],
    ['a failed read without the glove (3.113)', 'node/core.mjs', "if (gl) { Object.assign(hdr, gloveHeaders(gl)); behind(cfg, noteFailure(hKv(db, cfg), r, target)); }\n      if (wantJson) return ajson(", "if (false) { Object.assign(hdr, gloveHeaders(gl)); behind(cfg, noteFailure(hKv(db, cfg), r, target)); }\n      if (wantJson) return ajson("],
    ['the broker charges for one\'s own need (3.113)', 'node/core.mjs', "if (nd.status !== 'open' || nd.by === sv.id) return no('need_taken', { status: 409 });", "if (nd.status !== 'open') return no('need_taken', { status: 409 });"],
    ['an invitation thanked at the first call (3.113)', 'node/orderh.mjs', 'return v.n >= INVITE.activeAfter ? inviteActivated(', 'return v.n >= 1 ? inviteActivated('],
    ['an invitation never thanked (3.113)', 'node/core.mjs', 'then((t) => (t ? sessionsOf(db, cfg).thank(', 'then((t) => (false ? sessionsOf(db, cfg).thank('],
    ['a 402 to a caller without a key names the seat, not this call (3.126)', 'node/nextcall.mjs', '} else if (st === 402 && single) {', '} else if (false) {'],
    ['the seat before the micro pack (4.4)', 'node/nextcall.mjs', 'if (micro) return { ...buyX402(b, micro, !!ctx.keyed)', 'if (false) return { ...buyX402(b, micro, !!ctx.keyed)'],
    ['a 404 that sells (4.4)', 'node/nextcall.mjs', '  if (st === 404) {', '  if (false) {'],
    ['the micro pack only with a key beforehand (4.4)', 'node/core.mjs', "if (!keyed && opensKey && method === 'x402' && pay && !pay.bad && !(pay.pearls", 'if (false && !(pay.pearls'],
    ['next_cheapest names a call that costs nothing (3.126; the smallest purchase since 3.153)', 'node/nextcall.mjs', "if (first) return { ...buyX402(b, first, !!ctx.keyed), url: via(`${b}/api/buy`, 'cheap'), smallest:", "if (first) return { method: 'GET', url: via(`${b}/api/keys/new`, 'cheap'), price_usd: 0, expect_status: 200 }; if (first) return { ...buyX402(b, first, !!ctx.keyed), url: via(`${b}/api/buy`, 'cheap'), smallest:"],
    ['the ladder forgotten after the micro pack (3.126)', 'node/core.mjs', 'if (keyed) await noteClimb(', 'if (false) await noteClimb('],
    ['a call by next_cheapest not counted (3.126)', 'node/orderh.mjs', "cheap: 'the cheapest paid step an answer names (since 3.126)',", ''],
    ['a wall without next (3.117)', 'node/nextcall.mjs', "if (f.next) { if (!('next' in j)) add.next = f.next;", "if (false) { if (!('next' in j)) add.next = f.next;"],
    ['a purchase by next not counted (3.117)', 'node/orderh.mjs', '(CHANNELS[code] ? bump(kv, `ch:paid:', '(false ? bump(kv, `ch:paid:'],
    ['a 2xx body changed (3.117)', 'node/nextcall.mjs', 'if (!(status >= 400) || method', 'if (method'],
    ['a wall without its next in front (3.117)', 'node/nextcall.mjs', "return text.replace(/^\\s*\\{/, `{${head}${Object.keys(j).length ? ',' : ''}`);", "return null;"],
    ['the key echoed in next (3.117; the purchase call since 3.138)', 'node/nextcall.mjs', "const headers = keyed ? { 'content-type': 'application/json', authorization: 'Bearer <your key>' }", "const headers = keyed ? { 'content-type': 'application/json', authorization: 'Bearer ' + 'mls_x' }"],
    ['the brain posts a crawler\'s task (3.124)', 'node/core.mjs', " && !/bot|crawl|spider|slurp|preview|monitor/i.test(req.headers.get('user-agent') || '') ?", ' ?'],
    ['a need keeps the e-mail (3.124)', 'node/orderh.mjs', ".replace(/\\b[\\w.+-]+@[\\w-]+\\.[\\w.-]+\\b/g, ' ')", ''],
    ['the short form posted without being asked to (3.228)', 'node/core.mjs', " && (a.fmt !== 'compact' || String(a.post || '').toLowerCase() === 'yes')", ''],
    ['post=no posted anyway (3.124)', 'node/core.mjs', " && String(a.post || '').toLowerCase() !== 'no'", ''],
    ['the fee forgets the budget (3.124)', 'node/orderh.mjs', 'export const brokerFeeOf = (need) => (need?.budget_usd > 0 ?', 'export const brokerFeeOf = (need) => (false ?'],
    ['a key not counted for the hour (3.124)', 'node/core.mjs', 'behind(cfg, noteKeyOpened(kvh));', 'void 0;'],
    ['the 72-hour offer never closes (3.113)', 'node/orderh.mjs', "now >= Date.parse(OFFER72.from) && now < Date.parse(OFFER72.until)", "now >= Date.parse(OFFER72.from)"],
    ['the 72-hour offer opens early (3.113)', 'node/orderh.mjs', "now >= Date.parse(OFFER72.from) && now < Date.parse(OFFER72.until)", "now < Date.parse(OFFER72.until)"],
    ['a stuck network counted at every 402 (3.113)', 'node/orderh.mjs', "if (seen[k]) return v; seen[k] = 1;", "seen[k] = 1;"],
    ['the reader\'s limit without the first pack first (3.105)', 'node/core.mjs', "if (!topup && (/^\\/(?:read|v[12]\\/scrape)$/.test(path) || path.startsWith('/r/'))) return keyed", 'if (false) return keyed'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-shop-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/shop-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
