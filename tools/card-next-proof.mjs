// Mare Liberum · proof of the card link in next (3.131): the first unpaid ask of the shop names the x402 terms (the micro pack);
// the second unpaid ask of the same caller the same day names the same micro pack by card (since 3.134: POST /api/buy?via=card
// {"sku":"micro_pack_1000","method":"card"}), which answers 202 with checkout_url; following it is counted (GET /api/channels,
// by_channel.card); another caller's first ask is untouched; prices are unchanged. Runs: node tools/card-next-proof.mjs
import assert from 'node:assert/strict';
import { handle } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';
import { memoryKv } from '../node/flow.mjs';
import { createLedger } from '../node/ledger.mjs';
import { payConfig } from '../node/pay.mjs';
import { setViaKey } from '../node/via.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
setViaKey(Buffer.alloc(32, 7));
const BASE = 'https://mare.test';
const db = createMem({ file: 'data/none.tsv', base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = () => ({ base: BASE, kv, ledger, pay: payConfig({}), waitUntil: () => {}, creditSweepMs: 0, checkout: { secret: 'q'.repeat(48), url: 'https://db.test', anon: 'anon-test', fetch: async () => new Response('{}', { status: 404 }) } });
const call = async (path, { method = 'GET', body, ip = '198.51.100.7', ua = 'Mozilla/5.0 (compatible; ChatGPT-User/1.0)' } = {}) => {
  const res = await handle(new Request(BASE + path, { method, headers: { 'user-agent': ua, 'x-forwarded-for': ip, accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg());
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch {} return { status: res.status, j, h: Object.fromEntries(res.headers), text };
};
const ask = (o = {}) => call('/api/buy', { method: 'POST', body: { sku: 'micro_pack_1000', method: 'x402' }, ...o });
const tick = () => new Promise((r) => setTimeout(r, 30));

console.log('the card link in next');
await proof('first unpaid ask: next is this purchase paid over x402 (0.99 USDC)', async () => {
  const r = await ask(); assert.equal(r.status, 402); assert.equal(r.j.accepts[0].maxAmountRequired, '990000');
  const n = JSON.parse(r.h['x-mare-next']); assert.equal(n.url, `${BASE}/api/buy`); assert.ok(n.headers['payment-signature']); assert.equal(n.price_usd, 0.99);
});
let NEXT = null;
await proof('second unpaid ask of the same caller: next is the same micro pack through a payment link (POST /api/buy?via=card, "method":"link", 0.99 USD, 201); the terms unchanged', async () => {
  const r = await ask(); assert.equal(r.status, 402); assert.equal(r.j.accepts[0].maxAmountRequired, '990000', 'the price stays');
  NEXT = JSON.parse(r.h['x-mare-next']); assert.equal(NEXT.url, `${BASE}/api/buy?via=card`); assert.equal(NEXT.method, 'POST'); assert.deepEqual(NEXT.body, { sku: 'micro_pack_1000', method: 'link' }); assert.equal(NEXT.price_usd, 0.99); assert.equal(NEXT.expect_status, 201); assert.ok(r.j.offers[0].pay.startsWith('for your human: send this request again with "method":"link"'), r.j.offers[0].pay);
});
await proof('following it: 201 with the order and the Stripe link of the micro pack; counted as channel card', async () => {
  const before = (await call('/api/channels')).j.by_channel.card || 0;
  const r = await call(NEXT.url.slice(BASE.length), { method: 'POST', body: NEXT.body }); assert.equal(r.status, 201, r.text.slice(0, 200)); assert.match(r.j.order_id, /^ord_/); assert.match(r.j.url, /^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+\?client_reference_id=/);
  await tick(); assert.equal((await call('/api/channels')).j.by_channel.card, before + 1);
});
await proof('another caller\'s first ask is untouched: the micro pack', async () => {
  const r = await ask({ ip: '203.0.113.44' }); const n = JSON.parse(r.h['x-mare-next']); assert.equal(n.url, `${BASE}/api/buy`); assert.ok(n.headers['payment-signature']); assert.equal(n.price_usd, 0.99);
});
console.log(`\n${passed} held, ${failed} failed`); process.exit(failed ? 1 : 0);
