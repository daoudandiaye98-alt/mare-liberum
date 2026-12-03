// Mare Liberum · proof of the till without a wallet (3.144, the order "Kasse ohne Wallet" of 3 Dec 2026, blocks 1 to 3).
// On a node in this process (handle, as serve.mjs answers), no network:
//   first     a 402 of a door that sells calls begins with 50 calls for 0.05 USDC (calls_50 over x402, no key), the payment link
//             for a human right after it (micro_pack_1000, "method":"link"), the way on credit last; next is calls_50 at 0.05 with
//             no_wallet (the link, its resume the call of the 402) and the micro pack before the seat in larger; never 24 first
//   pack      calls_50 is sold at /api/buy for exactly 50,000 µUSDC, asked without a key; it is x402 only, its 402 names the link
//   link      "method":"link" with resume answers 201 with the order, the Stripe page and resume; the receipt names resume;
//             a resume to another host is not kept
//   reader    a reader wall begins with 50 pages for 0.05 USDC and names the checkout link before the invoice
//   probes    a new key: 40 calls, price_usd 0.05 when opened; no price before its 30th used call; from it X-Mare-Price and buy_next
//             name calls_50 first and the link second; no buy_on_credit, never the seat in the header
//   licence   a publisher's offer and its proof wall name the licence (POST /pool, 25 keys, nothing owed) and no key
//   counted   GET /api/kasse counts walls and probe answers with a price, the link order, the publishers named
// Negative controls at the end: each rule broken in a copy, and this proof must fail there.
// Runs without the network: node tools/kasse-proof.mjs   (--no-controls: only the proofs)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'kasse-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-03T15:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 61_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
globalThis.fetch = async (u) => { throw new Error(`no network in this proof: ${String(u?.url ?? u)}`); };

const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { SESSION } = await imp('session.mjs'), { FIRST, MICRO } = await imp('nextcall.mjs'), { offerOf, proofWall } = await imp('publishers.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-kasse-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({}), waits = [];
const cfg = { base: BASE, kv, ledger, pay: { ...payConfig({}), facilitator: 'https://facilitator.kasse-proof.dev' }, site: SITE, waitUntil: (p) => { waits.push(p); }, creditSweepMs: 0 };
let n = 0; const ip = () => `198.51.100.${(n++ % 250) + 1}`;
const call = async (path, { method = 'GET', headers = {}, body, from } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { accept: 'application/json', 'user-agent': 'till-without-wallet-agent/1.0', 'x-forwarded-for': from || ip(), ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg);
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), j, text };
};
const settle = async () => { while (waits.length) await Promise.allSettled(waits.splice(0)); };
const pr = (h) => { try { return JSON.parse(Buffer.from(h['payment-required'] || '', 'base64').toString('utf8')); } catch { return null; } };
await call('/stats', { from: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });

await proof('first: (3.153) a 402 of a door that sells calls names the micro pack first (0.99, x402, no key), the link beside it, 0.05 as the smallest, credit last; never 24 first', async () => {
  for (const [path, method] of [['/route?q=weather+api', 'POST'], ['/x402/check?site=example.com', 'GET']]) {
    const r = await call(path, { method }); assert.equal(r.status, 402, path);
    const w = r.h['x-sea-no-wallet'] || '';
    assert.ok(w.startsWith(`${MICRO.calls.toLocaleString('en-US')} calls for ${MICRO.usd} USD, no key needed: POST ${BASE}/api/buy {"sku":"${MICRO.sku}","method":"x402"}`), `${path}: ${w.slice(0, 120)}`);
    const iLink = w.indexOf('"method":"link"'), iFirst = w.indexOf(`{"sku":"${FIRST.sku}","method":"x402"}`), iCredit = w.indexOf('on credit'), iSeat = w.indexOf('24 USD');
    assert.ok(iLink > 0 && iFirst > iLink && iCredit > iFirst && (iSeat < 0 || iSeat > iLink), `${path}: link, then the smallest, then credit and seat`);
    assert.ok(String(pr(r.h)?.error || '').startsWith(`${MICRO.calls.toLocaleString('en-US')} calls for ${MICRO.usd} USD`), `${path}: PAYMENT-REQUIRED error`);
    assert.deepEqual([r.j.next.body, r.j.next.price_usd], [{ sku: MICRO.sku, method: 'x402' }, MICRO.usd], path);
    assert.equal(r.j.next.headers.authorization, undefined, 'no key needed');
    assert.deepEqual(r.j.next.no_wallet.body.sku, MICRO.sku); assert.equal(r.j.next.no_wallet.body.method, 'link'); assert.equal(r.j.next.no_wallet.price_usd, MICRO.usd);
    assert.equal(r.j.next.no_wallet.body.resume.url, `${BASE}${path}`); assert.equal(r.j.next.no_wallet.body.resume.method, method);
    assert.deepEqual(r.j.next.larger[0].sku, 'seat_30d'); assert.deepEqual([r.j.next_cheapest.body, r.j.next_cheapest.price_usd], [{ sku: FIRST.sku, method: 'x402' }, FIRST.usd]);
  }
});
await proof('pack: calls_50 costs exactly 50,000 µUSDC over x402, asked without a key; x402 only, its 402 names the link', async () => {
  const r = await call('/api/buy', { method: 'POST', body: { sku: FIRST.sku, method: 'x402' } }); assert.equal(r.status, 402);
  const a = pr(r.h)?.accepts?.[0]; assert.equal(String(a?.amount ?? a?.maxAmountRequired), '50000');
  assert.ok((r.h['x-sea-no-wallet'] || '').startsWith(`no wallet: POST ${BASE}/api/buy {"sku":"${MICRO.sku}","method":"link"}`), r.h['x-sea-no-wallet']);
  const c = await call('/api/buy', { method: 'POST', body: { sku: FIRST.sku, method: 'card' } }); assert.equal(c.status, 400);
  const p = (await call('/prices.json')).j.skus.find((x) => x.id === FIRST.sku); assert.deepEqual([p.price_usdc, p.quota_paths, p.validity_days], [0.05, 50, 30]);
});
let receipt = null;
await proof('link: "method":"link" with resume answers 201 with the order, the Stripe page and resume; the receipt names it; another host is not kept', async () => {
  const r = await call('/api/buy', { method: 'POST', body: { sku: MICRO.sku, method: 'link', resume: { method: 'POST', url: `${BASE}/route?q=weather+api&via=next` } } });
  assert.equal(r.status, 201); assert.equal(r.j.status, 'awaiting_payment'); assert.match(r.j.url, /^https:\/\/buy\.stripe\.com\//);
  assert.deepEqual(r.j.resume, { method: 'POST', url: `${BASE}/route?q=weather+api`, body_is: 'the body you sent first, unchanged' }); assert.match(r.j.then, /send resume again/);
  receipt = r.j.receipt_url; const rc = await call(receipt.replace(BASE, '')); assert.equal(rc.status, 200); assert.deepEqual(rc.j.resume, r.j.resume); assert.match(rc.j.then, /^not paid yet/);
  const x = await call('/api/buy', { method: 'POST', body: { sku: MICRO.sku, method: 'link', resume: { method: 'GET', url: 'https://elsewhere.test/steal' } } });
  assert.equal(x.status, 201); assert.equal(x.j.resume, undefined);
});
await proof('reader: a reader wall names 50 pages for 0.05 USDC first and the checkout link before the invoice', async () => {
  const w = core.noWalletOf(BASE, '/r/https://example.com/', false, false, null);
  assert.ok(w.startsWith(`50 pages for 0.05 USDC in one request, no key needed: POST ${BASE}/reader/credit`), w.slice(0, 100));
  assert.ok(w.indexOf('"method":"card"') > 0 && w.indexOf('"method":"card"') < w.indexOf('"method":"invoice"'));
  const k = core.noWalletOf(BASE, '/read', false, true, null); assert.ok(k.startsWith('50 pages for 0.05 USDC') && k.indexOf('"method":"card"') < k.indexOf('"method":"invoice"'));
});
await proof('probes: a key has 40 calls and price_usd 0.05; no price before its 30th used call, from it X-Mare-Price and buy_next name 0.05 first, the link second', async () => {
  assert.equal(SESSION.probe, 40);
  const o = await call('/session?as=key'); assert.equal(o.status, 200); assert.deepEqual([o.j.calls_left, o.j.price_usd], [40, FIRST.usd]); assert.match(o.j.buy_line, /calls_50/);
  const key = o.j.key, from = '203.0.113.9'; let first = null;
  for (let i = 1; i <= 31; i++) {
    if (i % 25 === 0) T0 += 61_000;
    const r = await call('/route?q=weather+api', { method: 'POST', headers: { 'x-sea-session': key }, from }); assert.equal(r.status, 200, `call ${i}`);
    assert.ok(!('buy_on_credit' in (r.j || {})), 'no seat on credit from the first call');
    if (i < 30) { assert.equal(r.h['x-mare-price'], undefined, `no price at call ${i}`); assert.ok(!('buy_next' in (r.j || {}))); }
    else if (!first) first = r;
  }
  const h = first.h['x-mare-price']; assert.ok(h && h.startsWith(`${FIRST.sku} ${FIRST.usd} USD`), h); assert.ok(h.indexOf(`"sku":"${MICRO.sku}","method":"link"`) > 0); assert.ok(!/seat_30d|invoice/.test(h));
  assert.deepEqual(first.j.buy_next.first.body, { sku: FIRST.sku, method: 'x402' }); assert.equal(first.j.buy_next.no_wallet.body.method, 'link'); assert.equal(first.j.calls_left, 10);
});
await proof('licence: a publisher\'s offer and proof wall name the licence (POST /pool, 25 keys, nothing owed) and no key', async () => {
  const t = { day: '2026-12-03', domains_today: 3 }, row = { domain: 'example.com', walks_today: 7, walks_7d: 9, rank_today: 1, share_pct_today: 50, share_pct_7d: 40 };
  for (const x of [offerOf(BASE, row, t), proofWall(BASE, 'example.com', row, t)]) {
    const l = x.licence, post = l.steps.find((s) => s.method === 'POST');
    assert.equal(post.url, `${BASE}/pool`); assert.deepEqual([post.body.agents, post.body.business, post.body.name, post.price_usd], [25, true, 'example.com', 0]);
    assert.match(l.what, /nothing owed until an agent buys/); assert.ok(!/mls_[A-Za-z0-9_-]{8}/.test(JSON.stringify(x)), 'no key in a public answer');
  }
  assert.ok((await call('/api/publisher/offers')).j.offers.every((x) => x.licence));
});
await proof('counted: GET /api/kasse counts walls and probe answers with a price, the link orders and the publishers named', async () => {
  await settle(); await call('/api/publisher/proof/example.com'); await settle();
  const k = (await call('/api/kasse')).j;
  assert.ok(k.block_1.by_kind.wall >= 3, JSON.stringify(k.block_1.by_kind)); assert.ok(k.block_1.by_kind.probe >= 2); assert.equal(k.block_1.link_orders_today, 2); assert.equal(k.block_1.link_orders_booked_today, 0);
  assert.equal(k.block_2.free_calls_per_key, 40); assert.equal(k.block_2.price_after_used, 30); assert.ok(k.block_3.publishers_named_today >= 1); assert.equal(k.block_3.licences_taken, 0);
  assert.equal(k.block_1.paid_usd_today, 0, 'an order awaiting payment is no money');
  assert.ok('link' in (await call('/api/channels')).j.by_channel);
});

console.log(`\n${passed} proofs held, ${failed} failed`);

let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['0.05 first again', 'node/nextcall.mjs', 'const micro = climb < 0 ? ladder.find((x) => x.sku === MICRO.sku) || null : null', 'const micro = climb < 0 ? ladder.find((x) => x.sku === FIRST.sku) || null : null'],
    ['no link for a caller without a wallet', 'node/core.mjs', 'No wallet: the same body with "method":"link"${keyed', 'No: the same body with "method":"x402"${keyed'],
    ['the price from the first call', 'node/core.mjs', 'export const PRICE_FROM = Math.max(0, SESSION.probe - KASSE.priceAfterUsed);', 'export const PRICE_FROM = SESSION.probe;'],
    ['200 probes again', 'node/session.mjs', "probe: 40,", "probe: 200,"],
    ['resume to any host', 'node/core.mjs', 'if (x.origin !== new URL(base).origin) return null;', ''],
    ['no licence for a publisher', 'node/publishers.mjs', 'buy: PUB.tiers.map((x) => buyCall(b, x, row.domain)), licence: licenceOf(b, row.domain) };', 'buy: PUB.tiers.map((x) => buyCall(b, x, row.domain)) };'],
    ['walls not counted', 'node/core.mjs', "behind(cfg, notePrice(hKv(db, cfg), 'wall'));", ''],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-kasse-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/kasse-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `\n${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
