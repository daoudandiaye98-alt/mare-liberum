// Mare Liberum · proof of the card packs (3.134, the order of 3 Dec: every purchase goes through today): the micro pack and the
// four path packs are sold by card too. POST /api/buy {"sku","method":"card"} answers 202 with checkout_url (the order door
// /c/<cta>, which leads to the pack's own Stripe payment link; with a key, the link carries the signed reference naming it);
// the 402 of such a pack names that call first (buy_by_card); /seat/confirm credits exactly the pack a session paid for, on the
// key the link named or on a key made for the payment; a session for another amount is refused (409); the seat by card is
// unchanged; the x402 prices are unchanged. Runs: node tools/card-packs-proof.mjs
import assert from 'node:assert/strict';
import { handle } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';
import { memoryKv } from '../node/flow.mjs';
import { createLedger } from '../node/ledger.mjs';
import { payConfig } from '../node/pay.mjs';
import { setViaKey } from '../node/via.mjs';
import { CARD_PACKS, skuOf } from '../node/shop.mjs';
import { OFFER } from '../node/seo.mjs';
import { SEAT } from '../node/pricing.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
setViaKey(Buffer.alloc(32, 9));
const BASE = 'https://mare.test';
const SESSIONS = new Map();
const tillFetch = async (_url, init) => { const { session } = JSON.parse(init.body); const s = SESSIONS.get(session); return s ? new Response(JSON.stringify({ ok: true, id: session, ...s }), { status: 200 }) : new Response(JSON.stringify({ ok: false, status: 404, message: `No such checkout.session: ${session}` }), { status: 404 }); };
const db = createMem({ file: 'data/none.tsv', base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = () => ({ base: BASE, kv, ledger, pay: payConfig({}), waitUntil: () => {}, creditSweepMs: 0, checkout: { secret: 'q'.repeat(48), url: 'https://db.test', anon: 'anon-test', fetch: tillFetch } });
const call = async (path, { method = 'GET', body, ip = '198.51.100.9', ua = 'Mozilla/5.0 (compatible; ChatGPT-User/1.0; +https://openai.com/bot)', key = null, accept = 'application/json' } = {}) => {
  const res = await handle(new Request(BASE + path, { method, redirect: 'manual', headers: { 'user-agent': ua, 'x-forwarded-for': ip, accept, ...(key ? { 'x-sea-session': key } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg());
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch {} return { status: res.status, j, h: Object.fromEntries(res.headers), text };
};
const paid = (link, cents, ref = null) => ({ payment_link: link, amount_total: cents, currency: 'usd', mode: 'payment', status: 'complete', payment_status: 'paid', payment_intent: `pi_${Math.random().toString(36).slice(2, 14)}`, client_reference_id: ref });
const newKey = async (ip) => { const r = await call('/session?as=key', { ip }); assert.equal(r.status, 200, r.text.slice(0, 200)); return r.j.key; };
const keyState = async (key) => (await call('/session', { key })).j;

console.log('the card packs');
await proof('every card pack: POST /api/buy method card answers 202 with checkout_url; its order door leads to its own Stripe link', async () => {
  assert.equal(CARD_PACKS.length, 5);
  for (const p of CARD_PACKS) {
    const r = await call('/api/buy', { method: 'POST', body: { sku: p.sku, method: 'card' } }); assert.equal(r.status, 202, `${p.sku}: ${r.text.slice(0, 160)}`);
    assert.equal(r.j.checkout_url, `${BASE}/c/${p.cta}?from=api`); assert.equal(r.j.status, 'awaiting_human');
    const d = await call(`/c/${p.cta}?from=api`, { accept: 'text/html' }); assert.equal(d.status, 302, p.cta); assert.equal(d.h.location, OFFER[p.cta]); assert.match(d.h.location, /^https:\/\/buy\.stripe\.com\//);
  }
});
await proof('the x402 prices stay: micro 990000, 500 paths 3000000, 2,000 paths 9000000; the 402 names the payment link first (buy_by_link, since 3.135), before the invoice; its PAYMENT-REQUIRED header names the link first too', async () => {
  for (const [sku, atomic] of [['micro_pack_1000', '990000'], ['paths_500', '3000000'], ['paths_2000', '9000000']]) {
    const key = sku === 'micro_pack_1000' ? null : await newKey(`203.0.113.${sku.length}`);
    const r = await call('/api/buy', { method: 'POST', body: { sku, method: 'x402' }, key }); assert.equal(r.status, 402, `${sku}: ${r.text.slice(0, 160)}`);
    assert.equal(r.j.accepts[0].maxAmountRequired, atomic); const ks = Object.keys(r.j); assert.ok(ks.indexOf('buy_by_link') >= 0 && ks.indexOf('buy_by_link') < ks.indexOf('x402Version'), ks.join(',')); assert.deepEqual(r.j.buy_by_link.body, { sku, method: 'link' }); assert.equal(r.j.buy_by_link.expect_status, 201);
    if (ks.includes('buy_on_invoice')) assert.ok(ks.indexOf('buy_by_link') < ks.indexOf('buy_on_invoice'), 'the link before the invoice');
    const v2 = JSON.parse(Buffer.from(r.h['payment-required'], 'base64').toString('utf8')); assert.match(v2.error, /^no wallet: the same request with "method":"link"/, v2.error);
    if (sku !== 'micro_pack_1000') assert.ok(v2.error.indexOf('"method":"link"') < v2.error.indexOf('"method":"invoice"'), 'the invoice after the link');
    assert.equal(v2.accepts[0].amount, atomic);
  }
});
let KEY = null, KID = null, REF = null;
await proof('with a key: checkout_url carries the signed reference; the order door hands it to Stripe as client_reference_id', async () => {
  KEY = await newKey('192.0.2.10'); KID = (await keyState(KEY)).id; assert.match(KID, /^[0-9a-f]{24}$/);
  const r = await call('/api/buy', { method: 'POST', body: { sku: 'micro_pack_1000', method: 'card' }, key: KEY }); assert.equal(r.status, 202);
  const m = /^https:\/\/mare\.test\/c\/micro\?from=api&ref=([A-Za-z0-9_-]{40,200})$/.exec(r.j.checkout_url); assert.ok(m, r.j.checkout_url); REF = m[1];
  assert.match(r.j.note, /on this key/);
  const d = await call(r.j.checkout_url.slice(BASE.length), { accept: 'text/html' }); assert.equal(d.status, 302); assert.equal(d.h.location, `${OFFER.micro}?client_reference_id=${REF}`);
});
await proof('paid by card with the reference: /seat/confirm puts exactly 1,000 calls for 30 days on that key, once', async () => {
  const id = 'cs_live_microKEYpaid0001'; SESSIONS.set(id, paid(CARD_PACKS[0].linkId, 99, REF));
  const r = await call(`/seat/confirm?session=${id}`); assert.equal(r.status, 200, r.text.slice(0, 200)); assert.equal(r.j.key_id, KID); assert.equal(r.j.paths_included, 1000); assert.equal(r.j.sku, 'micro_pack_1000'); assert.equal(r.j.key, 'the key your agent sent is active now', 'no key to copy: the agent\'s own key holds it');
  const st = await keyState(KEY); assert.equal(st.seat.paths, 1000); const days = (Date.parse(st.seat.until) - Date.now()) / 86_400_000; assert.ok(days > 29.9 && days <= 30, String(days));
  const again = await call(`/seat/confirm?session=${id}`); assert.equal(again.status, 200); assert.equal((await keyState(KEY)).seat.paths, 1000, 'a payment gives once');
});
await proof('paid without a key: a key is made for the payment and shown once on the thanks page, with the pack on it', async () => {
  const id = 'cs_live_paths2000nokey01'; SESSIONS.set(id, paid(CARD_PACKS[2].linkId, 900, null));
  const r = await call(`/seat/confirm?session=${id}`); assert.equal(r.status, 200, r.text.slice(0, 200)); assert.equal(r.j.paths_included, 2000); assert.match(r.j.key, /^[A-Za-z0-9_-]{20,}$/);
  assert.equal((await keyState(r.j.key)).seat.paths, 2000);
  const t = await call(`/thanks?session=${id}`, { accept: 'text/html' }); assert.equal(t.status, 200); assert.match(t.text, /2,000 agent calls/); assert.ok(t.text.includes(r.j.key));
});
await proof('a session for another amount, or not paid, gives nothing (409)', async () => {
  SESSIONS.set('cs_live_microWRONGamt01', paid(CARD_PACKS[0].linkId, 98, REF)); SESSIONS.set('cs_live_microOPENxxxx01', { ...paid(CARD_PACKS[0].linkId, 99, REF), status: 'open', payment_status: 'unpaid' });
  for (const id of ['cs_live_microWRONGamt01', 'cs_live_microOPENxxxx01']) { const r = await call(`/seat/confirm?session=${id}`); assert.equal(r.status, 409, `${id}: ${r.text.slice(0, 160)}`); }
  assert.equal((await keyState(KEY)).seat.paths, 1000);
});
await proof('the seat by card is unchanged: its own link, 24 USD, 5,000 paths', async () => {
  const id = 'cs_live_seatCARDpaid0001'; SESSIONS.set(id, paid(SEAT.linkId, SEAT.cents, null));
  const r = await call(`/seat/confirm?session=${id}`); assert.equal(r.status, 200, r.text.slice(0, 200)); assert.equal(r.j.paths_included, SEAT.paths); assert.equal(r.j.sku, undefined);
});
await proof('(3.135) the six lines count the card sales as money: three paid (0.99 + 9 + 24 = 33.99 USD), one key with the micro pack', async () => {
  const t = (await call('/api/today')).j.six; assert.equal(t.paid_count, 3, t.lines.join(' | ')); assert.equal(t.paid_usd, 33.99, t.lines.join(' | ')); assert.equal(t.keys_with_micro_pack, 1);
  assert.match(t.lines[1], /^2 Paid today: 3 · paid_usd 33\.990000/);
});
let LINK = null;
await proof('(3.135) "method":"link": one call, 201 with the order (awaiting_payment) and the Stripe payment link itself; with a key the link names it', async () => {
  const a = await call('/api/buy', { method: 'POST', body: { sku: 'micro_pack_1000', method: 'link' } }); assert.equal(a.status, 201, a.text.slice(0, 200));
  assert.match(a.j.order_id, /^ord_/); assert.equal(a.j.status, 'awaiting_payment'); assert.ok(a.j.url.startsWith(`${OFFER.micro}?client_reference_id=`), a.j.url); assert.equal(a.j.price.usd, 0.99); assert.match(a.j.booked, /this key/); assert.match(a.j.key, /^mls_/, '(3.153) a key in the same answer');
  const k = await newKey('192.0.2.77'); const b = await call('/api/buy', { method: 'POST', body: { sku: 'paths_500', method: 'link' }, key: k }); assert.equal(b.status, 201, b.text.slice(0, 200));
  assert.ok(b.j.url.startsWith(`${OFFER.paths500}?client_reference_id=`)); assert.match(b.j.booked, /this key/);
  LINK = { key: k, kid: (await keyState(k)).id, order: b.j.order_id, ref: b.j.url.split('client_reference_id=')[1] };
  const s = await call('/api/buy', { method: 'POST', body: { sku: 'seat_30d', method: 'link' } }); assert.equal(s.status, 201); assert.ok(s.j.url.startsWith(`${OFFER.seat}?client_reference_id=`));
});
await proof('(3.135) paid through the link: the order is booked by itself (status booked, the sale and the key on it), the paths on the key', async () => {
  const id = 'cs_live_linkPATHS500x01'; SESSIONS.set(id, paid(CARD_PACKS[1].linkId, 300, LINK.ref));
  const r = await call(`/seat/confirm?session=${id}`); assert.equal(r.status, 200, r.text.slice(0, 200)); assert.equal(r.j.order_id, LINK.order); assert.equal(r.j.key_id, LINK.kid);
  assert.equal((await keyState(LINK.key)).seat.paths, 500);
  const mine = await call('/api/buy/orders', { key: LINK.key }); const o = (mine.j.orders || []).find((x) => x.order_id === LINK.order); assert.ok(o, mine.text.slice(0, 200)); assert.equal(o.status, 'booked');
});
await proof('(3.135) "method":"link" only where the payment books itself: reader_credit_10k is refused (400 link_not_here) and its 402 keeps the card call', async () => {
  const r = await call('/api/buy', { method: 'POST', body: { sku: 'reader_credit_10k', method: 'link' } }); assert.equal(r.status, 400); assert.equal(r.j.code, 'link_not_here');
  const w = await call('/api/buy', { method: 'POST', body: { sku: 'reader_credit_10k', method: 'x402' } }); assert.equal(w.status, 402); assert.ok(w.j.buy_by_card && !w.j.buy_by_link);
});
await proof('(3.135) the five numbers of the evening in /api/today: keys, keys with a payment, paid pieces, paid_usd, the biggest single order', async () => {
  const f = (await call('/api/today')).j.five; assert.ok(f.keys >= 3, JSON.stringify(f)); assert.equal(f.keys_with_payment, 4, JSON.stringify(f)); assert.equal(f.paid_count, 4); assert.equal(f.paid_usd, 36.99); assert.equal(f.biggest_order_usd, 24); assert.equal(f.lines.length, 5);
});
await proof('negative control: a pack paid through the link of another pack does not count as this one', async () => {
  const s = skuOf('paths_500'); SESSIONS.set('cs_live_crossLINKxxxx01', paid(CARD_PACKS[1].linkId, Math.round(skuOf('paths_2000').price_usdc * 100), null));
  const r = await call('/seat/confirm?session=cs_live_crossLINKxxxx01'); assert.equal(r.status, 409); assert.equal(s.price_usdc, 3);
});
console.log(`\n${passed} held, ${failed} failed`); process.exit(failed ? 1 : 0);
