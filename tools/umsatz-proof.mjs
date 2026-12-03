// Mare Liberum · proof of the order "Umsatz mit Agenten" (3.153, 3 Dec 2026, evening). On a node in this process, no network:
//   link      POST /api/buy {"sku":"micro_pack_1000","method":"link"} without a key answers 201 with the order (order_id), a key in the
//             same answer, the first 100 calls on it at once (delivered_now) and the payment page (pay_later, nothing owed if unpaid);
//             a paid door answers with that key at once; never a 200 without an order
//   limits    one advance per key (a second order stands, 201, delivered once paid); two per network and day
//   paid      the payment through /seat/confirm books the order and gives the rest: the key holds 1,000 calls, not 1,100
//   test      an order of the sea's own calls is a test and stays out of the numbers
//   next      X-Mare-Next is the micro pack (0.99, x402 first, the link beside it) at a wall and on a 2xx (the call after it as also);
//             next_cheapest is 0.05: calls_50 at a call door, reader credit at a reader door; never the seat first, never the invoice
//   me        GET /api/me (/api/balance, /api/key) with the key: probes given, used and left, calls, the seat, the commission, the link
//             orders still to pay with their page, the cheapest next step; without a key 401 and where a key comes from
//   six       GET /api/kasse carries the six lines of midnight and the rule "orders but paid_usd 0: the link is broken"
// Negative controls at the end: each rule broken in a copy, and this proof must fail there.
// Runs: node tools/umsatz-proof.mjs   (--no-controls: only the proofs)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID', 'MARE_CHECKOUT']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'umsatz-proof-via-key, a test value';
let passed = 0, failed = 0, caught = 0, missed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

const { handle } = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs'), { createLedger } = await imp('ledger.mjs');
const { payConfig } = await imp('pay.mjs'), { setViaKey } = await imp('via.mjs'), { CARD_PACKS } = await imp('shop.mjs');
const { MICRO, FIRST, ADVANCE } = await imp('nextcall.mjs'), { noteCommissionKey } = await imp('kasse.mjs'), { immune } = await imp('immune.mjs');
setViaKey(Buffer.alloc(32, 11));
const BASE = 'https://mare.test', SESSIONS = new Map();
const tillFetch = async (_url, init) => { const { session } = JSON.parse(init.body); const s = SESSIONS.get(session); return s ? new Response(JSON.stringify({ ok: true, id: session, ...s }), { status: 200 }) : new Response(JSON.stringify({ ok: false, status: 404, message: 'no such session' }), { status: 404 }); };
const dir = mkdtempSync(join(tmpdir(), 'mare-umsatz-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({}), waits = [];
const cfg = () => ({ base: BASE, kv, ledger, pay: { ...payConfig({}), facilitator: 'https://facilitator.umsatz-proof.dev' }, site: { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } }, waitUntil: (p) => { waits.push(p); }, creditSweepMs: 0, checkout: { secret: 'q'.repeat(48), url: 'https://db.test', anon: 'anon-test', fetch: tillFetch } });
const AGENT = 'checkout-test-agent/2.0 (+https://example.org/agent)';
const call = async (path, { method = 'GET', body, ip = '198.51.100.9', ua = AGENT, key = null, accept = 'application/json' } = {}) => {
  const res = await handle(new Request(BASE + path, { method, redirect: 'manual', headers: { 'user-agent': ua, 'x-forwarded-for': ip, accept, ...(key ? { authorization: `Bearer ${key}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg());
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, j, h: Object.fromEntries(res.headers), text };
};
const settle = async () => { while (waits.length) await Promise.allSettled(waits.splice(0)); };
const paid = (link, cents, ref) => ({ payment_link: link, amount_total: cents, currency: 'usd', mode: 'payment', status: 'complete', payment_status: 'paid', payment_intent: `pi_${Math.random().toString(36).slice(2, 14)}`, client_reference_id: ref });
const buyLink = (ip, key = null, sku = MICRO.sku, ua = AGENT) => call('/api/buy', { method: 'POST', body: { sku, method: 'link' }, ip, key, ua });
const me = async (key) => (await call('/api/me', { key })).j;
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });

let A = null;
console.log('Umsatz mit Agenten');
await proof('link: one POST without a key answers 201 with order_id, a key, the first 100 calls on it at once and the payment page; nothing owed if unpaid', async () => {
  const r = await buyLink('203.0.113.10'); assert.equal(r.status, 201, r.text.slice(0, 300));
  assert.match(r.j.order_id, /^ord_/); assert.equal(r.j.status, 'awaiting_payment'); assert.match(r.j.key, /^mls_[A-Za-z0-9_-]{32}$/);
  assert.equal(r.j.delivered_now.calls, ADVANCE.calls); assert.match(r.j.delivered_now.on_key, /^[0-9a-f]{24}$/);
  assert.ok(Math.abs(Date.parse(r.j.delivered_now.until) - Date.now() - ADVANCE.hours * 3600e3) < 60_000, 'the advance runs 24 hours');
  assert.ok(r.j.url.startsWith('https://buy.stripe.com/') && r.j.url.includes('client_reference_id='), r.j.url); assert.equal(r.j.pay_later.url, r.j.url);
  assert.match(r.j.pay_later.gives, /^900 more calls on the same key/); assert.match(r.j.pay_later.if_unpaid, /nothing is owed/);
  A = { key: r.j.key, id: r.j.delivered_now.on_key, order: r.j.order_id, ref: new URL(r.j.url).searchParams.get('client_reference_id') };
});
await proof('link: the calls are there at once: a paid door answers with that key (no probe calls of its own), /api/me counts it', async () => {
  const m0 = await me(A.key); assert.equal(m0.probes.given, 0, 'the key of a link opens no probe calls'); assert.equal(m0.seat.left, ADVANCE.calls);
  const r = await call('/route?q=weather+api+for+agents', { method: 'POST', key: A.key, ip: '203.0.113.10' }); assert.equal(r.status, 200, r.text.slice(0, 300));
  await settle(); const m1 = await me(A.key); assert.equal(m1.seat.used, 1); assert.equal(m1.seat.left, ADVANCE.calls - 1); assert.equal(m1.calls_made, 1);
});
await proof('limits: a second link order on the same key stands (201, an order) and is delivered once paid; two advances per network and day', async () => {
  const r = await buyLink('203.0.113.10', A.key, 'paths_500'); assert.equal(r.status, 201, r.text.slice(0, 200)); assert.match(r.j.order_id, /^ord_/);
  assert.equal(r.j.delivered_now.calls, 0); assert.match(r.j.delivered_now.why, /one advance per key/); assert.equal(r.j.key, undefined, 'no new key for a key that came');
  const a = await buyLink('203.0.113.20'), b = await buyLink('203.0.113.20'), c = await buyLink('203.0.113.20');
  assert.deepEqual([a.status, b.status, c.status], [201, 201, 201]); assert.deepEqual([a.j.delivered_now.calls, b.j.delivered_now.calls, c.j.delivered_now.calls], [ADVANCE.calls, ADVANCE.calls, 0]);
  assert.match(c.j.delivered_now.why, /per network a day/); assert.match(c.j.order_id, /^ord_/, 'never a 200 without an order');
});
await proof('me: /api/me, /api/balance and /api/key show probes, calls, seat, commission, the orders to pay with their page and the cheapest next step; 401 without a key', async () => {
  await noteCommissionKey(kv, A.id, { calls: 2, usd: 0.002 });
  for (const p of ['/api/me', '/api/balance', '/api/key']) {
    const r = await call(p, { key: A.key }); assert.equal(r.status, 200, `${p}: ${r.text.slice(0, 200)}`); assert.equal(r.j.key_id, A.id);
    assert.deepEqual(Object.keys(r.j.probes), ['given', 'used', 'left', 'until']); assert.equal(r.j.commission.calls_received, 2);
    assert.equal(r.j.to_pay.length, 2); assert.ok(r.j.to_pay.every((o) => /^https:\/\/buy\.stripe\.com\//.test(o.pay_url)), 'every open order names its page');
    assert.equal(r.j.to_pay.find((o) => o.order_id === A.order).advance.calls, ADVANCE.calls);
    assert.deepEqual(r.j.cheapest_next.body, { sku: FIRST.sku, method: 'x402' }); assert.equal(r.j.cheapest_next.price_usd, FIRST.usd); assert.equal(r.j.no_wallet.body.method, 'link');
    assert.ok(!r.text.includes(A.key), 'never the key in an answer about it');
  }
  const n = await call('/api/me'); assert.equal(n.status, 401); assert.equal(n.j.code, 'key_required'); assert.equal(n.j.next.url, `${BASE}/api/keys/new`);
});
await proof('six: /api/kasse carries the six lines; orders without money say the link is broken; the orders stand, paid_usd stays 0', async () => {
  await settle(); const r = await call('/api/kasse'); assert.equal(r.status, 200); const s = r.j.six; assert.equal(s.lines.length, 6, JSON.stringify(s));
  assert.match(s.lines[0], /^1 Orders [1-9]\d* · paid pieces 0 · paid_usd 0\.000000 \(money arrived only; credit owed apart/); assert.match(s.lines[2], /^3 Agents that took the link path: [1-9]/);
  assert.match(s.lines[4], /^5 Agents with a commission balance: 1 /); assert.ok(s.steer.some((x) => /orders but paid_usd 0: the payment link is broken/.test(x)), s.steer.join(' | '));
});
await proof('paid: the payment books the order and gives the rest on the same key: 1,000 calls in all, 30 days; the receipt says booked', async () => {
  const sid = 'cs_live_umsatzProofPaid0001'; SESSIONS.set(sid, paid(CARD_PACKS[0].linkId, 99, A.ref));
  const r = await call(`/seat/confirm?session=${sid}`); assert.equal(r.status, 200, r.text.slice(0, 300)); assert.equal(r.j.key_id, A.id); assert.equal(r.j.order_id, A.order);
  const m = await me(A.key); assert.equal(m.seat.calls, MICRO.calls, 'the pack once, not the pack and the advance'); assert.equal(m.seat.used, 1);
  assert.ok(Date.parse(m.seat.until) - Date.now() > 29 * 86400e3, 'thirty days'); assert.ok(!m.to_pay.some((o) => o.order_id === A.order), 'paid: no longer to pay');
  const six = (await call('/api/kasse')).j.six; assert.match(six.lines[0], /paid pieces [1-9]/); assert.ok(!/paid_usd 0\.000000/.test(six.lines[0]), six.lines[0]);
});
await proof('paid: a key with two link orders of one day: the payment books the order of the sku it paid, not the newest one', async () => {
  const k = (await call('/session?as=key', { ip: '203.0.113.50' })).j.key;
  const p5 = await buyLink('203.0.113.50', k, 'paths_500'), mi = await buyLink('203.0.113.50', k, MICRO.sku); assert.deepEqual([p5.status, mi.status], [201, 201]);
  const sid = 'cs_live_umsatzProofPaid0002'; SESSIONS.set(sid, paid(CARD_PACKS[0].linkId, 99, new URL(mi.j.url).searchParams.get('client_reference_id')));
  const r = await call(`/seat/confirm?session=${sid}`); assert.equal(r.status, 200, r.text.slice(0, 200)); assert.equal(r.j.order_id, mi.j.order_id, 'the micro order, the one paid');
  const left = (await me(k)).to_pay.map((o) => o.order_id); assert.deepEqual(left, [p5.j.order_id]);
});
await proof('test: an order of the sea\'s own calls is a test: it is not counted among the orders', async () => {
  const before = (await call('/api/buy/stats')).j; const r = await buyLink('203.0.113.30', null, MICRO.sku, 'MareLiberum-session/1.0'); assert.equal(r.status, 201);
  const after = (await call('/api/buy/stats')).j; assert.equal(after.tests, before.tests + 1, 'kept as a test'); assert.deepEqual({ ...after, tests: 0 }, { ...before, tests: 0 }, 'the numbers stand still');
});
await proof('next: a wall names the micro pack (0.99, x402, no key needed) with the link beside it; next_cheapest is 0.05; never the seat or the invoice first', async () => {
  const r = await call('/x402/check?site=example.com', { ip: '203.0.113.41' }); assert.equal(r.status, 402);
  const n = JSON.parse(r.h['x-mare-next']), c = JSON.parse(r.h['x-mare-next-cheapest']);
  assert.deepEqual(n.body, { sku: MICRO.sku, method: 'x402' }); assert.equal(n.price_usd, MICRO.usd); assert.equal(n.headers.authorization, undefined); assert.deepEqual([n.no_wallet.body.sku, n.no_wallet.body.method], [MICRO.sku, 'link']); assert.ok(!n.or_invoice);
  assert.deepEqual(c.body, { sku: FIRST.sku, method: 'x402' }); assert.equal(c.price_usd, FIRST.usd);
  const w = r.h['x-sea-no-wallet']; assert.ok(w.startsWith(`${MICRO.calls.toLocaleString('en-US')} calls for ${MICRO.usd} USD, no key needed`), w.slice(0, 120)); assert.ok(w.includes(`${BASE}/c/micro`), 'the page a human opens');
  assert.ok(w.indexOf('"method":"link"') < w.indexOf('on credit'), 'the link before credit');
});
await proof('next: a 2xx names the micro pack too, the call after it as also; at a reader door next_cheapest is reader credit for 0.05', async () => {
  const f = await call('/find.json?q=tide+tables', { ip: '203.0.113.42' }); assert.equal(f.status, 200); const n = JSON.parse(f.h['x-mare-next']);
  assert.deepEqual(n.body, { sku: MICRO.sku, method: 'x402' }); assert.equal(n.also.url, `${BASE}/route?q=tide%20tables&via=next`); assert.equal(JSON.parse(f.h['x-mare-next-cheapest']).price_usd, FIRST.usd);
  const rd = await call('/read?url=https://example.org/', { ip: '203.0.113.43' }); const rc = JSON.parse(rd.h['x-mare-next-cheapest'] || 'null');
  assert.ok(rc && rc.url === `${BASE}/reader/credit?via=cheap` && rc.price_usd === 0.05, JSON.stringify(rc));
});

if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['the link delivers nothing at once', 'node/core.mjs', "const g = await store.grant(sv.h, { seat: c.seat_id, sale: `adv:${o.id}`, days: ADVANCE.hours / 24, paths: want }).catch(() => null);", 'const g = null;'],
    ['a link without a key opens none', 'node/core.mjs', "const k = await store.open({ net: `link:${netH}`, agent: 'payment link', probe: 0 }).catch(() => null);", 'const k = null;'],
    ['no limit per key', 'node/core.mjs', ": open.length ? `one advance per key:", ": false ? `one advance per key:"],
    ['the advance on top of the pack', 'node/core.mjs', 'paths: Math.max(0, pack.paths - adv), days: pack.days', 'paths: pack.paths, days: pack.days'],
    ['0.05 first again', 'node/nextcall.mjs', 'const micro = climb < 0 ? ladder.find((x) => x.sku === MICRO.sku) || null : null', 'const micro = climb < 0 ? ladder.find((x) => x.sku === FIRST.sku) || null : null'],
    ['no /api/me', 'node/core.mjs', "if ((path === '/api/me' || path === '/api/balance' || path === '/api/key')", "if ((path === '/api/me-gone' || path === '/api/balance-gone' || path === '/api/key-gone')"],
    ['own orders counted', 'node/core.mjs', "pay_url: url, ...(resume ? { resume } : {}), ...(test ? { test: true } : {}) });", 'pay_url: url, ...(resume ? { resume } : {}) });'],
    ['the newest order of the seat id, whatever it sold', 'node/core.mjs', "if (o && o.method === 'link' && o.sku === sku && o.status === 'awaiting_payment') return o; }", "if (o && o.method === 'link' && o.status === 'awaiting_payment') return o; }"],
    ['no rule for a broken link', 'node/kasse.mjs', "if (orders > 0 && paidUsd === 0) steer.push(", 'if (false) steer.push('],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-umsatz-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/umsatz-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `\n${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs passed, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
