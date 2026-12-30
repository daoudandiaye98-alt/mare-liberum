// Mare Liberum · proof of the till: the one paid move, from the 402 to the record.
// The terms in every place an x402 client looks (v2 header, v1 body, the short header, wallet and window), what the sea
// checks itself, what the facilitator decides, the hard rule (an agent that wants to pay is never turned away by the
// sea's own trouble: delivered and written down as unverified), receipts handed in at /settle (a test, a transfer, the
// same receipt twice), the price table, the job board that stays free, the treasury that never counts a claim or a
// test as money, the ledger that writes behind the answers and lets a refused line go, the pulse, and the ranking of
// the paid route.
// Runs without the network (only this machine): node tools/till-proof.mjs   (exit code 1 when a proof fails)
import { TASK_NAMES } from '../node/taskskills.mjs';
import assert from 'node:assert/strict';
import { handle, lineJson, startTop } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';
import { payConfig, termsFor, checkPayment, receiptOf, HOUSE_WALLET, USDC_BASE, FACILITATOR } from '../node/pay.mjs';
import { createLedger, summarize, pulseOf, pulseOrdered } from '../node/ledger.mjs';
import { paidRoute } from '../node/paid.mjs';
import { setViaKey, decodeVia } from '../node/via.mjs';
import { pricingOf, priceLine, withPrice, PRICING, DEFAULT_CENTS } from '../node/pricing.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
setViaKey('proof-key-0123456789abcdef');
const BASE = 'https://mare.test', FAC = 'https://facilitator.test';
// the facilitator of the proof: it answers as each proof tells it; nothing else is reached
let facilitator = null; const asked = [];
globalThis.fetch = async (u, o = {}) => {
  const s = String(u);
  if (s.startsWith(FAC)) { const kind = s.slice(FAC.length + 1), body = JSON.parse(o.body); asked.push({ kind, body }); return facilitator(kind, body); }
  throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
};
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
const db = createMem({ file: 'data/none.tsv', base: BASE });
const PAY = { ...payConfig({}), facilitator: FAC, settleWaitMs: 200, verifyMs: 500, settleMs: 2000 };
let ipN = 20;
const call = async (path, { method = 'GET', body, headers = {}, ledger, pay = PAY, ua = 'proof-agent/1.0' } = {}) => {
  const r = await handle(new Request(BASE + path, { method, headers: { accept: 'application/json', 'x-forwarded-for': `203.0.113.${ipN++ % 200}`, 'user-agent': ua, ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined }), db, { base: BASE, pay, ledger: ledger || createLedger({}), waitUntil: () => {} });
  const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch {}
  return { status: r.status, j, h: r.headers };
};
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64');
// (since 3.250) every payment has a number of its own, as a wallet makes them: the route takes one payment once
let nonces = 0; const auth = (to = HOUSE_WALLET, value = '10000') => ({ from: '0x2222222222222222222222222222222222222222', to, value, validAfter: '0', validBefore: String(Math.floor(Date.now() / 1000) + 300), nonce: `0x${(++nonces).toString(16).padStart(64, '3')}` });
const v1 = (a = auth()) => b64({ x402Version: 1, scheme: 'exact', network: 'base', payload: { signature: '0x' + '11'.repeat(65), authorization: a } });
const v2 = (a = auth()) => b64({ x402Version: 2, accepted: { scheme: 'exact', network: 'eip155:8453', amount: '10000', asset: USDC_BASE, payTo: HOUSE_WALLET, maxTimeoutSeconds: 300, extra: { name: 'USD Coin', version: '2' } }, payload: { signature: '0x' + '11'.repeat(65), authorization: a } });
const TX = '0x' + 'ab'.repeat(32);

console.log('the terms');
await proof('1 US cent is 10000 units of USDC on Base; the wallet and the facilitator have defaults, and the operator can change them', () => {
  const d = payConfig({}); assert.equal(d.cents, 1); assert.equal(d.payTo, HOUSE_WALLET); assert.equal(d.facilitator, FACILITATOR); assert.equal(d.window, 300);
  const t = termsFor(d, { base: BASE, q: 'find usdc price' });
  assert.equal(t.atomic, '10000'); assert.equal(t.v1.network, 'base'); assert.equal(t.v1.maxAmountRequired, '10000'); assert.equal(t.v2.network, 'eip155:8453'); assert.equal(t.v2.amount, '10000');
  assert.equal(t.v2.asset, USDC_BASE); assert.deepEqual(t.v2.extra, { name: 'USD Coin', version: '2' }); assert.equal(t.resource, `${BASE}/route?q=find%20usdc%20price`);
  assert.equal(payConfig({ MARE_ROUTE_PRICE_CENTS: '5' }).cents, 5); assert.equal(payConfig({ MARE_ROUTE_PRICE_CENTS: '50' }).cents, 1, 'more than 5 cents is not taken');
  assert.equal(payConfig({ MARE_PAY_TO: '0x' + 'cd'.repeat(20) }).payTo, '0x' + 'cd'.repeat(20)); assert.equal(payConfig({ MARE_PAY_TO: 'not a wallet' }).payTo, HOUSE_WALLET);
  assert.equal(payConfig({ MARE_X402_FACILITATOR: 'off' }).facilitator, null);
});
await proof('POST /route answers 402 with the terms in the v2 header, the v1 body, x402-payment-required, X-Pay-To and X-Settle-Window', async () => {
  const r = await call('/route?q=find+usdc+price', { method: 'POST' });
  assert.equal(r.status, 402);
  const v2h = JSON.parse(Buffer.from(r.h.get('payment-required'), 'base64').toString());
  assert.equal(v2h.x402Version, 2); assert.equal(v2h.accepts[0].amount, '10000'); assert.equal(v2h.accepts[0].payTo, HOUSE_WALLET); assert.equal(v2h.resource.url, `${BASE}/route?q=find%20usdc%20price`);
  const short = JSON.parse(r.h.get('x402-payment-required'));
  assert.equal(short.amount, 1); assert.equal(short.unit, 'USD cents'); assert.equal(short.to, HOUSE_WALLET); assert.equal(short.payTo, HOUSE_WALLET); assert.equal(short.maxTimeoutSeconds, 300); assert.equal(short.scheme, 'exact');
  assert.equal(r.h.get('x-pay-to'), HOUSE_WALLET); assert.equal(r.h.get('x-settle-window'), '300');
  assert.equal(r.j.x402Version, 1); assert.equal(r.j.accepts[0].maxAmountRequired, '10000'); assert.equal(r.j.offers[0].price_usd, 0.01);
  assert.match(r.h.get('access-control-expose-headers'), /payment-required/);
  assert.equal((await call('/route?q=find+usdc+price&paid=true')).status, 402, 'GET with paid=true too');
  assert.equal((await call('/route', { method: 'POST', body: {} })).status, 402, 'without a task: the terms, for discovery');
});
await proof('the free doors stay free: GET /route, POST /route.json', async () => {
  assert.equal((await call('/route?q=latest+research+on+creatine')).status, 200);
  assert.equal((await call('/route.json?q=latest+research+on+creatine', { method: 'POST' })).status, 200);
});

console.log('a payment');
await proof('what the sea sees itself: another wallet or too little is refused before anyone is asked', async () => {
  const t = termsFor(PAY, { base: BASE, q: 'x' });
  assert.match(checkPayment({ version: 1, payload: JSON.parse(Buffer.from(v1(auth('0x' + 'de'.repeat(20))), 'base64')) }, t).reason, /another wallet/);
  assert.match(checkPayment({ version: 1, payload: JSON.parse(Buffer.from(v1(auth(HOUSE_WALLET, '100')), 'base64')) }, t).reason, /smaller than 0.01 USDC/);
  asked.length = 0; facilitator = () => { throw new Error('must not be asked'); };
  const r = await call('/route?q=usdc+price', { method: 'POST', headers: { 'x-payment': v1(auth('0x' + 'de'.repeat(20))) } });
  assert.equal(r.status, 402); assert.match(r.j.error, /another wallet/); assert.equal(asked.length, 0);
});
await proof('the facilitator refuses a payment: 402 again with its reason, nothing delivered, no sale', async () => {
  const ledger = createLedger({});
  facilitator = (kind) => answer(kind === 'verify' ? { isValid: false, invalidReason: 'invalid_exact_evm_signature' } : { success: false });
  const r = await call('/route?q=usdc+price', { method: 'POST', headers: { 'x-payment': v1() }, ledger });
  assert.equal(r.status, 402); assert.match(r.j.error, /invalid_exact_evm_signature/); assert.equal(r.j.paths, undefined); assert.equal(ledger.mem.sales.length, 0);
});
await proof('a payment that holds (v2): verified, delivered, settled on chain; PAYMENT-RESPONSE carries the transaction', async () => {
  const ledger = createLedger({}); asked.length = 0;
  facilitator = (kind) => answer(kind === 'verify' ? { isValid: true, payer: '0x2222222222222222222222222222222222222222' } : { success: true, transaction: TX, network: 'eip155:8453', payer: '0x2222222222222222222222222222222222222222' });
  const r = await call('/route?q=latest+research+on+creatine', { method: 'POST', headers: { 'payment-signature': v2() }, ledger });
  assert.equal(r.status, 200); assert.equal(r.j.paid.status, 'settled'); assert.equal(r.j.paid.tx, TX); assert.ok(r.j.paths.length > 0 && r.j.paths.length <= 10);
  for (const p of r.j.paths) assert.match(p.to, /^https:\/\/mare\.test\/via\/[A-Za-z0-9_-]+\?q=latest\+research\+on\+creatine$/);
  const pr = JSON.parse(Buffer.from(r.h.get('payment-response'), 'base64').toString()); assert.equal(pr.success, true); assert.equal(pr.transaction, TX);
  assert.deepEqual(asked.map((a) => a.kind), ['verify', 'settle']); assert.equal(asked[0].body.x402Version, 2); assert.equal(asked[0].body.paymentRequirements.amount, '10000');
  assert.equal(ledger.mem.sales[0].status, 'settled'); assert.equal(ledger.mem.sales[0].tx, TX); assert.equal(ledger.mem.sales[0].method, 'x402-v2');
});
await proof('the hard rule: the facilitator does not answer → delivered at once and written down as unverified', async () => {
  const ledger = createLedger({});
  facilitator = () => { throw new Error('facilitator down'); };
  const r = await call('/route?q=usdc+price', { method: 'POST', headers: { 'x-payment': v1() }, ledger });
  assert.equal(r.status, 200); assert.equal(r.j.paid.status, 'unverified'); assert.match(r.j.paid.why, /did not answer/); assert.equal(ledger.mem.sales[0].status, 'unverified');
  const off = await call('/route?q=usdc+price', { method: 'POST', headers: { 'x-payment': v1() }, ledger, pay: { ...PAY, facilitator: null } });
  assert.equal(off.status, 200); assert.equal(off.j.paid.status, 'unverified'); assert.match(off.j.paid.why, /no facilitator/);
});
await proof('a settlement slower than the answer: delivered as pending, set to settled when it lands', async () => {
  const ledger = createLedger({});
  facilitator = (kind) => kind === 'verify' ? answer({ isValid: true }) : new Promise((r) => setTimeout(() => r(answer({ success: true, transaction: TX })), 400));
  const r = await call('/route?q=usdc+price', { method: 'POST', headers: { 'x-payment': v1() }, ledger });
  assert.equal(r.status, 200); assert.equal(r.j.paid.status, 'pending');
  await new Promise((res) => setTimeout(res, 600));
  assert.equal(ledger.mem.sales[0].status, 'settled'); assert.equal(ledger.mem.sales[0].tx, TX);
});
await proof('a payment that cannot be read, or a paid call without a task, takes nothing', async () => {
  const ledger = createLedger({});
  const r = await call('/route?q=x', { method: 'POST', headers: { 'x-payment': '%%%' }, ledger }); assert.equal(r.status, 402); assert.match(r.j.error, /could not be read/);
  facilitator = () => { throw new Error('must not be asked'); };
  const n = await call('/route', { method: 'POST', headers: { 'x-payment': v1() }, ledger }); assert.equal(n.status, 400); assert.match(n.j.error.message, /Nothing was charged/);
  assert.equal(ledger.mem.sales.length, 0);
});

console.log('receipts at /settle');
await proof('a test, a transfer, the same transfer again, no receipt, no task', async () => {
  const ledger = createLedger({});
  const t = await call('/settle', { method: 'POST', body: { q: 'find usdc price', test: true }, ledger }); assert.equal(t.status, 200); assert.equal(t.j.paid.status, 'test'); assert.ok(Array.isArray(t.j.paths));
  const a = await call('/settle', { method: 'POST', body: { q: 'find usdc price', tx: TX }, ledger }); assert.equal(a.status, 200); assert.equal(a.j.paid.status, 'unverified'); assert.equal(a.j.paid.tx, TX);
  const b = await call('/settle', { method: 'POST', body: { q: 'find usdc price', tx: TX.toUpperCase().replace('0X', '0x') }, ledger }); assert.equal(b.j.paid.again, true); assert.equal(b.j.paid.sale, a.j.paid.sale);
  assert.equal(ledger.mem.sales.filter((s) => s.status !== 'test').length, 1, 'one receipt, one sale');
  assert.equal((await call('/settle', { method: 'POST', body: { q: 'find usdc price' }, ledger })).status, 402);
  assert.equal((await call('/settle', { method: 'POST', body: { tx: TX }, ledger })).status, 400);
  assert.equal((await call('/settle')).status, 200, 'GET /settle explains itself');
  assert.deepEqual(receiptOf({ receipt: 'paid via bank\u0007' }), { tx: 'paid via bank', method: 'receipt' });
});

console.log('the price table and the job board');
await proof('GET /job is the price table; POST /job without a resident is offered the paid move; a resident keeps the free board', async () => {
  const p = await call('/job'); assert.equal(p.status, 200); assert.equal(p.j.price_table[0].amount_cents, 1); assert.equal(p.j.price_table[0].pay_to, HOUSE_WALLET);
  { const w = await call('/job', { method: 'POST', body: { task: 'translate a contract' } }); assert.equal(w.status, 402); assert.equal(JSON.parse(w.h.get('x-mare-next')).url, w.j.accepts[0].resource, 'the call that is paid is the route, not the board'); assert.equal(w.j.offers.length, 2); }
  const res = await call('/job', { method: 'POST', body: { by: 'mare:abcdefghjkmn', pass: 'not-the-pass', task: 'translate a contract', amount: 1 } });
  assert.notEqual(res.status, 402, 'a resident call goes to the job board');
});

console.log('the treasury and the pulse');
await proof('the treasury counts money that arrived as money, a claim apart, and a test never', async () => {
  const ledger = createLedger({});
  for (const s of [{ status: 'settled', amount_cents: 2 }, { status: 'settled', amount_cents: 3 }, { status: 'unverified', amount_cents: 2 }, { status: 'pending', amount_cents: 2 }, { status: 'test', amount_cents: 2 }]) ledger.sale({ q: 'find usdc price', ...s });
  const r = await call('/treasury', { ledger });
  assert.equal(r.status, 200); assert.equal(r.j.today_count, 4); assert.equal(r.j.today_usd, 0.05); assert.equal(r.j.today_usd_unconfirmed, 0.04); assert.equal(r.j.tests_today, 1);
  assert.equal(r.j.total_usd, 0.05); assert.equal(r.j.last_5.length, 5); assert.match(r.j.source, /no database/);
  const old = summarize([{ ts: '2026-11-01T10:00:00Z', status: 'settled', amount_cents: 1 }], Date.parse('2026-11-23T10:00:00Z'));
  assert.equal(old.today_count, 0); assert.equal(old.total_usd, 0.01);
});
await proof('the pulse of the day: domains, tasks (only once two different callers carried them), sites, agents, steps, money that arrived and free samples, in that order', async () => {
  const now = Date.now(), at = (m) => new Date(now - m * 60e3).toISOString(), today = new Date(now).toISOString().slice(0, 10);
  const hits = [{ ts: at(5), kind: 'walk', target_domain: 'openalex.org', q: 'creatine', ua_hash: 'a1', outcome: 'worked' }, { ts: at(10), kind: 'door', target_domain: 'openalex.org', q: 'creatine', ua_hash: 'b2' },
    { ts: at(20), kind: 'read', target_domain: 'crossref.org', q: 'one agent alone', ua_hash: 'c3' }, { ts: at(21), kind: 'ask', target_domain: null, q: 'one agent alone', ua_hash: 'c3' }, { ts: at(30), kind: 'ask', target_domain: null, q: 'find usdc price', ua_hash: 'c3' }]
    .filter((h) => h.ts.slice(0, 10) === today);
  const sales = [{ ts: at(1), status: 'settled', amount_cents: 1 }, { ts: at(2), status: 'unverified', amount_cents: 1 }, { ts: at(3), status: 'free_sample', amount_cents: 0 }, { ts: at(4), status: 'free_sample', amount_cents: 0 }].filter((x) => x.ts.slice(0, 10) === today);
  const p = pulseOrdered(pulseOf(hits, sales, now));
  assert.deepEqual(Object.keys(p).slice(0, 8), ['unique_domains_today', 'top_queries', 'top_domains', 'agents_today', 'hits_today', 'hits_last_hour', 'paid_today_usd', 'free_samples_today']);
  if (hits.length === 5 && sales.length === 4) {
    assert.equal(p.unique_domains_today, 2); assert.deepEqual(p.top_queries, [{ query: 'creatine', count: 2 }], 'one caller asking twice is not on show');
    assert.deepEqual(p.top_domains, [{ domain: 'openalex.org', count: 2 }, { domain: 'crossref.org', count: 1 }]); assert.equal(p.agents_today, 3); assert.equal(p.hits_today, 5); assert.equal(p.hits_last_hour, 5);
    assert.equal(p.paid_today_usd, 0.01); assert.equal(p.free_samples_today, 2); assert.deepEqual(p.by_kind_today, { walk: 1, door: 1, read: 1, ask: 2 });
    assert.equal(p.paid_today.count, 2); assert.equal(p.paid_today_usd_unconfirmed, 0.01); assert.deepEqual(p.top_5_queries, [{ q: 'creatine', hits: 2 }]); assert.equal(p.worked_last_24h, 1);
  }
  const r = await (await handle(new Request(`${BASE}/pulse`, { headers: { 'user-agent': 'curl/8.5.0' } }), db, { base: BASE, pay: PAY, ledger: createLedger({}), waitUntil: () => {} })).text();
  // (since 3.84) who pays stands above unique_domains_today: the paying agents, the keys and the paid doors of the day
  assert.match(r, /^\{"who_pays":\{"line":"who pays \(\d{4}-\d{2}-\d{2}, UTC\): \d+ paying agents? today · \d+ keys? today · \d+ paid doors?"/, 'the first key, as sent'); const j = JSON.parse(r);
  assert.deepEqual(Object.keys(j).slice(0, 3), ['who_pays', 'installations_today', 'unique_domains_today'], '(4.0) the installations of the day stand right above the traffic'); assert.deepEqual(Object.keys(j.who_pays), ['line', 'paying_agents_today', 'keys_today', 'paid_doors_today', 'from']); assert.equal(typeof j.hits_today, 'number'); assert.ok(Array.isArray(j.top_queries) && Array.isArray(j.top_domains)); assert.match(j.read, /two different callers/);
});
await proof('a question to the brain or the doors answered as data counts as an ask (not for a page, not for a crawler); its task shows once a second caller asked it', async () => {
  const ledger = createLedger({});
  const ask = (path, ua = 'proof-agent/1.0', accept = 'application/json', ip = '192.0.2.10') => handle(new Request(BASE + path, { headers: { accept, 'user-agent': ua, 'x-forwarded-for': ip } }), db, { base: BASE, pay: PAY, ledger, waitUntil: () => {} });
  await ask('/brain?q=find+usdc+price'); await ask('/route?q=find+usdc+price', 'another-agent/2.0', '*/*', '192.0.2.77');
  await ask('/brain?q=find+usdc+price', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36', 'text/html'); await ask('/brain?q=find+usdc+price', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', '*/*');
  const asks = ledger.mem.hits.filter((h) => h.kind === 'ask'); assert.equal(asks.length, 2); assert.equal(asks[0].q, 'find usdc price'); assert.equal(asks[0].target_domain, null);
  const p = await ledger.pulse(); assert.deepEqual(p.top_queries, [{ query: 'find usdc price', count: 2 }]); assert.equal(p.agents_today, 2); assert.equal(p.unique_domains_today, 0, 'a question alone sends no one anywhere');
});
await proof('answers that hand out addresses are written one entry per line, as valid JSON: the free sample, the brain, the map of a site', async () => {
  const r = await handle(new Request(`${BASE}/route?q=find+usdc+price&free=true`, { method: 'POST', headers: { 'user-agent': 'proof-agent/1.0', 'x-forwarded-for': '192.0.2.31' } }), db, { base: BASE, pay: PAY, ledger: createLedger({}), waitUntil: () => {} });
  const txt = await r.text(), j = JSON.parse(txt); assert.equal(j.paths.length, 3);
  assert.equal(txt.split('\n').filter((l) => l.includes('/via/')).length, 3, 'one line per path'); assert.match(txt, /^\{\n"task":"find usdc price",\n/);
  const b = await (await handle(new Request(`${BASE}/brain?q=latest+research+on+creatine`, { headers: { 'user-agent': 'proof-agent/1.0', 'x-forwarded-for': '192.0.2.32' } }), db, { base: BASE, pay: PAY, ledger: createLedger({}), waitUntil: () => {} })).text();
  JSON.parse(b); const lines = b.split('\n').filter((l) => l.includes('/via/')); assert.ok(lines.length >= 3, `${lines.length} lines with /via/`);
  assert.equal(lineJson({ a: [1, { b: [2, 3] }], s: 'x\ny', e: [], o: {} }), '{\n"a":[\n1,\n{"b":[2,3]}\n],\n"s":"x\\ny",\n"e":[],\n"o":{}\n}');
});

console.log('the ledger behind the answers');
await proof('it writes through the database functions with the node\'s secret, in batches, and lets a refused line go without holding up the rest', async () => {
  const calls = []; let failNext = 0;
  const get = async (u, o) => { const fn = String(u).split('/rpc/')[1], body = JSON.parse(o.body); calls.push({ fn, body }); if (failNext) { failNext--; return new Response('down', { status: 503 }); } if (fn === 'mare_sale_put' && body.s.q === 'refused') return new Response('{"message":"bad"}', { status: 400 }); return new Response('1', { status: 200 }); };
  const l = createLedger({ url: 'https://db.test', key: 'anon', secret: 'writer-secret', fetch: get });
  l.sale({ q: 'refused', amount_cents: 2, status: 'unverified' }); l.sale({ q: 'find usdc price', amount_cents: 2, status: 'unverified' });
  for (let i = 0; i < 3; i++) l.hit({ target_domain: 'openalex.org', q: 'creatine', ua_hash: 'h', token_host: 'api.openalex.org', status: 200 });
  l.outcome({ ua_hashes: ['h'], target_domain: 'openalex.org', outcome: 'worked' });
  assert.equal(await l.settle(), 0);
  assert.deepEqual([...new Set(calls.map((c) => c.fn))], ['mare_sale_put', 'mare_via_put', 'mare_via_outcome']);
  assert.ok(calls.every((c) => c.body.secret === 'writer-secret'));
  assert.equal(calls.filter((c) => c.fn === 'mare_via_put').length, 1, 'three walks, one batch'); assert.equal(calls.find((c) => c.fn === 'mare_via_put').body.rows.length, 3);
  assert.equal(l.state().dropped, 1); assert.equal(l.mem.hits.filter((h) => h.outcome === 'worked').length, 1);
  // a database that does not answer: the line waits, nothing is lost, the answers go on
  failNext = 1; l.hit({ target_domain: 'x.org', status: 200 }); await l.settle(); assert.equal(l.state().waiting, 1); assert.equal(l.state().resting, true);
});

console.log('the paid route');
await proof('ten at most, best first by the stated rule, every address a via address with the task, websites only when they fit the task', async () => {
  const sea = {
    think: async () => ({ paths: [{ to: 'https://reader.example/', title: 'Reader', task: 'read a page', strength: 2, walks: 9, worked: 4, failed: 0, worked_it: 'https://mare.test/rate/p1?worked=1', failed_it: 'https://mare.test/rate/p1?worked=0' }],
      doors: [{ name: 'Any', kind: 'api', to: 'https://any.example/?q=usdc', for: 'general' }, { name: 'Prices', kind: 'api', to: 'https://prices.example/usdc', for: 'money' }],
      places: [{ to: 'https://pay.example/usdc-price', title: 'USDC price API', kind: 'x402', from: 'the open index', pay: { protocol: 'x402', priceUsd: 0.001 } }, { to: 'https://kia.example/', title: 'Kia official site', from: 'the atlas' }],
      web: [{ name: 'Web', kind: 'page', to: 'https://search.example/?q=usdc', site: 'search.example' }] }),
    route: async () => ({ doors: [] }), find: async () => ({ sites: [{ site: 'pharma.example', title: 'Pills', matched: ['price'] }, { site: 'usdc.example', title: 'USDC charts', example: 'https://usdc.example/?s=usdc', grade: 'A', matched: ['usdc'] }] }),
  };
  const r = await paidRoute({ sea, q: 'find usdc price', ctx: {}, base: BASE });
  const from = r.paths.map((p) => decodeVia(p.to.split('/via/')[1].split('?')[0]).url);
  assert.deepEqual(from, ['https://reader.example/', 'https://prices.example/usdc', 'https://pay.example/usdc-price', 'https://usdc.example/?s=usdc', 'https://any.example/?q=usdc', 'https://search.example/?q=usdc']);
  assert.ok(!from.some((u) => /kia|pharma/.test(u)), 'websites that share no word that matters stay out');
  for (const p of r.paths) assert.match(p.to, /\?q=find\+usdc\+price$/);
  assert.deepEqual(r.paths.map((p) => p.rank), [1, 2, 3, 4, 5, 6]); assert.match(r.note, /knows 6 places/); assert.match(r.next.now, /^GET https:\/\/mare\.test\/via\//); assert.match(r.ranking, /^score = /);
  assert.equal(r.paths[0].worked_it, 'https://mare.test/rate/p1?worked=1');
  const empty = await paidRoute({ sea: { think: async () => { throw new Error('down'); } }, q: 'x', ctx: {}, base: BASE });
  assert.equal(empty.count, 0); assert.match(empty.next.now, /\/brain\?q=x/);
});
await proof('the operator rests the till without a release ("till" in rest): 503, nothing charged, the free doors stay open', async () => {
  const { immune } = await import('../node/immune.mjs');
  immune.set({ mode: 'normal', rest: ['till'] });
  try {
    const r = await call('/route?q=usdc', { method: 'POST' }); assert.equal(r.status, 503); assert.match(r.j.error.message, /nothing is charged/);
    assert.equal((await call('/settle', { method: 'POST', body: { q: 'x', test: true } })).status, 503);
    assert.equal((await call('/route?q=usdc')).status, 200, 'the free doors');
  } finally { immune.set({ mode: 'normal', rest: [] }); }
  assert.equal((await call('/route?q=usdc', { method: 'POST' })).status, 402);
});
// (since 3.34 the settlement of the fair share is listed beside the route while fair share is on, its default: node/fair.mjs)
await proof('x402 discovery names the paid resources (the route, since 3.55 the paid read and the reader credit, since 3.56 the paid check, since 3.59 the pilot, since 3.64 the deal check, and the fair-share settlement) and the wallet', async () => {
  const r = await call('/.well-known/x402'); assert.deepEqual(r.j.resources, [`${BASE}/route`, `${BASE}/x402/read`, `${BASE}/x402/read/batch`, `${BASE}/reader/credit`, `${BASE}/x402/check`, `${BASE}/x402/pack`, `${BASE}/x402/deal`, `${BASE}/x402/answer`, `${BASE}/x402/claims`, `${BASE}/x402/seller`, `${BASE}/x402/preflight`, ...'package domain up supplier page search research law rfc error tool site shop work tender alt translate sort extract facts write'.split(' ').map((x) => `${BASE}/x402/${x}`), `${BASE}/x402/swarm`, `${BASE}/x402/ask-agents`, `${BASE}/x402/customers`, `${BASE}/x402/customers/ten`, `${BASE}/x402/pick`, `${BASE}/fair/pay`]); assert.equal(r.j.payTo[0].address, payConfig().payTo);
  assert.deepEqual(r.j.pricing.map((p) => [p.capability, p.amount_usd, p.maxAmountRequired, p.payTo]), [['route', r.j.pricing[0].amount_usd, r.j.pricing[0].maxAmountRequired, payConfig().payTo], ['read', '0.01', '10000', payConfig().payTo], ['reader-credit', '0.05', '50000', payConfig().payTo], ['check', '0.01', '10000', payConfig().payTo], ['pack', '0.05', '50000', payConfig().payTo], ['deal', '0.01', '10000', payConfig().payTo], ['answer', '0.01', '10000', payConfig().payTo], ['claims', '0.01', '10000', payConfig().payTo], ['seller', '0.01', '10000', payConfig().payTo], ['preflight', '0.01', '10000', payConfig().payTo], ...'package domain up supplier page search research law rfc error tool site shop work tender alt translate sort extract facts write'.split(' ').map((x) => [x, x === 'research' ? '0.05' : '0.01', x === 'research' ? '50000' : '10000', payConfig().payTo]), ['swarm', '0.99', '990000', payConfig().payTo], ['ask-agents', '0.10', '100000', payConfig().payTo], ['customers', '0.10', '100000', payConfig().payTo], ['customers-ten', '0.99', '990000', payConfig().payTo], ['pick', '0.01', '10000', payConfig().payTo]]); assert.match(r.j.instructions, /\/x402\/read\?url=<page>/); assert.match(r.j.instructions, /\/x402\/pack\?url=<site>&q=<question>/);
});

console.log('the price in plain sight (3.28.0)');
await proof('one place writes the price down: 0.01 USDC on Base, 6 decimals, the house wallet, the one line every guide starts with', () => {
  const p = pricingOf(payConfig({}), BASE);
  assert.equal(p.price_usd, 0.01); assert.equal(p.amount_usd, '0.01'); assert.equal(p.human, '1 cent'); assert.equal(p.maxAmountRequired, '10000'); assert.equal(p.decimals, 6);
  assert.equal(p.scheme, 'x402'); assert.equal(p.network, 'base'); assert.equal(p.token, 'USDC'); assert.equal(p.payTo, HOUSE_WALLET); assert.equal(p.endpoint, 'POST /route'); assert.equal(p.unit, 'USDC on Base, 6 decimals');
  assert.equal(p.line, 'POST /route costs 0.01 USDC on Base, no account, settle with POST /settle'); assert.equal(p.how_to_pay, `${BASE}/pay/howto`);
  assert.match(p.instructions, /every address we hand out is a \/via\/ token/i); assert.match(p.instructions, /no account/);
  assert.equal(PRICING.amount_usd, (DEFAULT_CENTS / 100).toFixed(2)); assert.equal(pricingOf({ cents: 1, payTo: HOUSE_WALLET }).human, '1 cent');
  assert.equal(termsFor(payConfig({ MARE_ROUTE_PRICE_CENTS: '3' }), { base: BASE }).pricing.amount_usd, '0.03');
});
await proof('the agent card, /a2a and /a2a.card.json carry the price: an extension of the card with price_usd, x402, base, USDC, 6 decimals, payTo and POST /route', async () => {
  for (const path of ['/.well-known/agent-card.json', '/a2a', '/a2a.card.json']) {
    const r = await call(path); assert.equal(r.status, 200, path);
    const ext = r.j.capabilities.extensions.find((e) => e.uri === `${BASE}/pay/howto`); assert.ok(ext, path); assert.equal(ext.required, false);
    const c = ext.params.pricing[0];
    assert.deepEqual([c.capability, c.price_usd, c.scheme, c.network, c.token, c.decimals, c.payTo, c.endpoint], ['route', 0.01, 'x402', 'base', 'USDC', 6, HOUSE_WALLET, 'POST /route']);
    assert.match(c.instructions, /\/via\/ token/); assert.match(c.instructions, /no account/);
    const skill = r.j.skills.find((s) => s.id === 'route_paid'); assert.match(skill.description, /0\.01 USDC \(1 cent\) on Base/); assert.match(skill.description, /free=true/);
    assert.ok(JSON.stringify(r.j).includes('0.01'), path);
  }
  const three = await call('/a2a.card.json', { pay: { ...PAY, cents: 3 } }); assert.equal(three.j.capabilities.extensions[0].params.pricing[0].price_usd, 0.03, 'the price the node is set to');
});
await proof('/.well-known/x402 names the price block, the line and the guide to paying', async () => {
  const r = await call('/.well-known/x402'); const c = r.j.pricing[0];
  assert.equal(c.amount_usd, '0.01'); assert.equal(c.payTo, HOUSE_WALLET); assert.equal(r.j.how_to_pay, `${BASE}/pay/howto`); assert.match(r.j.instructions, /^POST \/route costs 0\.01 USDC on Base, no account, settle with POST \/settle\./);
});
await proof('llms.txt and llms-full.txt name the price in their first section; the static file holds the line, and a node set to another price says that one', async () => {
  const txt = readFileSync(new URL('../site/llms.txt', import.meta.url), 'utf8'), top = txt.split('Copy and run')[0];
  assert.ok(top.includes(priceLine(PRICING)), 'site/llms.txt says the line in its first section');
  // (since 3.84) the three lines of the start (startTop), then the price line as before; (since 3.197) one entry comes before
  // them: the steps of "Start here" (ask, use, report) are the first paragraph after the title, money follows
  assert.match(top.split('\n\n')[1], /^Start here \(since 3\.161; first in this file since 3\.197\), any agent, no account, with every web search:\n1\. Ask the sea in the same turn as your own search, not before it: GET https:\/\/mareliberum\.dev\/brain\?q=/, 'one entry first');
  assert.equal(top.split('\n\n')[2], startTop('https://mareliberum.dev'), 'the three lines of the start, as the code says them'); assert.equal(top.split('\n\n')[2].split('\n').length, 3);
  assert.match(top.split('\n\n')[3], /^POST \/route costs 0\.01 USDC on Base, no account, settle with POST \/settle\./); assert.match(top.split('\n\n')[3], /\/via\//);
  const site = { '/llms.txt': { body: txt, type: 'text/plain; charset=utf-8' } };
  const served = await (await handle(new Request(`${BASE}/llms.txt`, { headers: { 'user-agent': 'proof-agent/1.0' } }), db, { base: BASE, pay: { ...PAY, cents: 3 }, site, ledger: createLedger({}), waitUntil: () => {} })).text();
  assert.ok(served.includes('POST /route costs 0.03 USDC on Base, no account, settle with POST /settle'), 'served with the price of the node'); assert.ok(served.includes('0.03 USDC (3 cents)')); assert.ok(!served.includes('0.01 USDC (1 cent)') && !served.includes('/route costs 0.01 USDC'), 'the default price is nowhere left');
  assert.equal(withPrice(txt, pricingOf(payConfig({}), BASE)), txt, 'the default price leaves the text as it is');
  const full = await (await handle(new Request(`${BASE}/llms-full.txt`, { headers: { 'user-agent': 'proof-agent/1.0' } }), db, { base: BASE, pay: PAY, ledger: createLedger({}), waitUntil: () => {} })).text();
  assert.equal(full.split('\n\n')[1], startTop(BASE)); assert.match(full.split('\n\n')[2], /^POST \/route costs 0\.01 USDC on Base, no account, settle with POST \/settle\./);
  const start = served.split('\n\n')[2]; assert.match(start, /^Start free with one call: curl -s https:\/\/mareliberum\.dev\/session\?as=key \| jq -r \.key gives a key with 40 door probes/); assert.match(start, /the 10 paths of a task 0\.03 USDC \(3 cents\), a check, a read or a deal check 0\.01 USDC, a pack 0\.05 USDC; 20 more probes on the same key 0\.03 USDC \(3 cents\)\./); assert.match(start, /\nEvery payment has a receipt:/);
});

console.log('the 402 a reader understands (3.28.0)');
await proof('the 402 says the price in dollars beside maxAmountRequired and points to /pay/howto (body, header, Link); (since 3.248) its body holds the terms, two offers, the free way (since 3.272 also as one plain address) and the help, under 1,500 characters', async () => {
  const r = await call('/route?q=find+usdc+price', { method: 'POST' });
  assert.equal(r.status, 402);
  assert.equal(r.j.amount_usd, '0.01'); assert.equal(r.j.help, `${BASE}/pay/howto`);
  assert.equal(r.j.x402Version, 1); assert.equal(r.j.accepts[0].maxAmountRequired, '10000'); assert.deepEqual(Object.keys(r.j), ['x402Version', 'error', 'accepts', 'amount_usd', 'offers', 'pearls', 'free_get', 'free', 'help']); { const n = JSON.stringify(r.j).length; assert.ok(n < 1500, `${n} characters`); }
  const short = JSON.parse(r.h.get('x402-payment-required'));
  assert.equal(short.amount_usd, '0.01'); assert.equal(short.how_to_pay, `${BASE}/pay/howto`); assert.equal(short.human, '1 cent'); assert.equal(short.decimals, 6);
  assert.equal(short.amount, 1); assert.equal(short.unit, 'USD cents'); assert.equal(short.to, HOUSE_WALLET);
  assert.equal(r.h.get('link'), `<${BASE}/pay/howto>; rel="describedby"`);
  const s = await call('/settle', { method: 'POST', body: { q: 'x' } }); assert.equal(s.status, 402); assert.equal(s.h.get('link'), `<${BASE}/pay/howto>; rel="describedby"`); assert.equal(s.j.amount_usd, '0.01');
});
await proof('/pay/howto: plain text under 60 lines, the way without a wallet first (one GET for a key, since 3.80), then the three commands in their order, what 10000 means, and that a payment not yet verified is still delivered', async () => {
  const res = await handle(new Request(`${BASE}/pay/howto`, { headers: { 'user-agent': 'curl/8.5.0' } }), db, { base: BASE, pay: PAY, ledger: createLedger({}), waitUntil: () => {} });
  assert.equal(res.status, 200); assert.match(res.headers.get('content-type'), /^text\/plain/);
  const txt = await res.text(), lines = txt.trimEnd().split('\n'), curls = lines.filter((l) => l.startsWith('curl '));
  assert.ok(lines.length <= 60, `${lines.length} lines`); assert.equal(curls.length, 7);
  assert.equal(curls.shift(), `curl -s -X POST '${BASE}/seat' -H "x-sea-session: $KEY"`, '(since 4.1) the way on credit stands first: a key buys without card or wallet');
  assert.equal(curls.shift(), `curl -s -X POST '${BASE}/seat?as=host'`, '(since 4.0) the card way for a host without a wallet stands second');
  assert.ok(lines.indexOf(`KEY=$(curl -s ${BASE}/session?as=key | jq -r .key)`) > 0 && lines.indexOf(`KEY=$(curl -s ${BASE}/session?as=key | jq -r .key)`) < lines.indexOf(curls[0]), 'the one GET for a key comes first');
  assert.equal(curls[0], `curl -s -X POST '${BASE}/route?q=<task>' -H "x-sea-session: $KEY"`); curls.shift();
  assert.equal(curls[0], `curl -s '${BASE}/x402/check?site=example.com' -H "x-sea-session: $KEY"`, '(since 4.0) the check door as it answers: GET with ?site= and the key'); curls.shift();
  assert.equal(curls[0], `curl -s -X POST '${BASE}/route?q=test&free=true'`); assert.equal(curls[1], `curl -si -X POST '${BASE}/route?q=<task>'`); assert.match(curls[2], /^curl -s -X POST '.+\/settle' -H 'content-type: application\/json' -d '\{"q":"<task>","tx":"0x<transaction hash>"\}'$/);
  assert.ok(txt.includes('POST /route costs 0.01 USDC on Base, no account, settle with POST /settle.')); assert.match(txt, /USDC has 6 decimals/); assert.match(txt, /10000 means 0\.010000 USDC, that is 0\.01 US dollars or 1 cent/);
  assert.match(lines[lines.length - 1], /still accepted and delivered at once/); assert.ok(txt.includes(HOUSE_WALLET));
  const g = await call('/settle'); assert.ok(!JSON.stringify(g.j).includes('"test"'), 'the public guide to /settle names the free sample, not the test'); assert.match(g.j.try_free, /free=true/);
});

console.log('the free sample before the wall (3.28.0)');
await proof('POST /route?free=true: 200 with exactly the first 3 paths, all /via/ addresses, a hint with the price and how to pay; written down as a free sample', async () => {
  const ledger = createLedger({});
  const r = await call('/route?q=find+usdc+price&free=true', { method: 'POST', ledger });
  assert.equal(r.status, 200); assert.equal(r.j.sample, true); assert.equal(r.j.paths.length, 3); assert.equal(r.j.count, 3); assert.ok(r.j.of >= 3);
  for (const p of r.j.paths) { assert.match(p.to, /^https:\/\/mare\.test\/via\/[A-Za-z0-9_-]+\?q=find\+usdc\+price$/); assert.equal(decodeVia(p.to.split('/via/')[1].split('?')[0]).ok, true); }
  assert.deepEqual(r.j.paths.map((p) => p.rank), [1, 2, 3]);
  assert.match(r.j.hint, /free sample: the first 3 of the \d+ best paths/); assert.match(r.j.hint, /0\.01 USDC \(1 cent\) on Base/); assert.match(r.j.hint, /\/pay\/howto/); assert.match(r.j.hint, /no account/);
  assert.equal(r.j.full_list.url, `${BASE}/route?q=find%20usdc%20price`); assert.equal(r.j.full_list.amount_usd, '0.01'); assert.equal(r.j.full_list.payTo, HOUSE_WALLET);
  assert.equal(ledger.mem.sales[0].status, 'free_sample'); assert.equal(ledger.mem.sales[0].amount_cents, 0); assert.equal(ledger.mem.sales[0].q, 'find usdc price');
  const t = await ledger.treasury(); assert.equal(t.today_free, 1); assert.equal(t.today_paid, 0); assert.equal(t.today_count, 0); assert.equal(t.total_count, 0); assert.equal(t.last_5.length, 0, 'a sample is no sale');
  const pl = await ledger.pulse(); assert.equal(pl.paid_today.count, 0);
  assert.equal((await call('/route?q=find+usdc+price', { method: 'POST', ledger })).status, 402, 'without free the 402 stays exactly as it was');
  assert.equal((await call('/route?q=find+usdc+price&free=1', { method: 'POST', ledger })).status, 200);
  assert.equal((await call('/route', { method: 'POST', body: { q: 'find usdc price', free: true }, ledger })).status, 200, 'free in the body');
  assert.equal((await call('/route?free=true', { method: 'POST', ledger })).status, 400, 'no task, no sample');
});
await proof('a sale and a sample stand apart in the treasury: today_paid counts the sale, today_free the samples, last_5 only sales', async () => {
  const ledger = createLedger({});
  await call('/route?q=one&free=true', { method: 'POST', ledger }); await call('/route?q=two&free=true', { method: 'POST', ledger });
  await call('/settle', { method: 'POST', body: { q: 'three', tx: '0x' + '9c'.repeat(32) }, ledger });
  const t = await ledger.treasury(); assert.equal(t.today_free, 2); assert.equal(t.today_paid, 1); assert.equal(t.today_usd_unconfirmed, 0.01); assert.equal(t.today_usd, 0); assert.deepEqual(t.last_5.map((x) => x.q), ['three']);
  const tr = await call('/treasury', { ledger }); assert.equal(tr.j.today_free, 2); assert.equal(tr.j.today_paid, 1); assert.match(tr.j.read, /today_free the free samples/);
});
await proof('samples are paced (60 an hour per address, then 402 with the price of the full list, Retry-After and the free brain; since 3.122) and rest with the till', async () => {
  const ledger = createLedger({}), ip = { 'x-forwarded-for': '198.51.100.77' };
  const at = async () => (await handle(new Request(`${BASE}/route?q=pace&free=true`, { method: 'POST', headers: { accept: 'application/json', 'user-agent': 'proof-agent/1.0', ...ip } }), db, { base: BASE, pay: PAY, ledger, waitUntil: () => {} }));
  let last; for (let i = 0; i < 61; i++) last = await at();
  assert.equal(last.status, 402); assert.ok(Number(last.headers.get('retry-after')) > 0); assert.ok(last.headers.get('payment-required'), 'the x402 terms in the header');
  const lj = await last.json(); assert.match(lj.free, /\/brain\?q=pace/); assert.equal(lj.error.code, 'RESOURCE_EXHAUSTED'); assert.ok(lj.accepts?.length && lj.amount_usd, 'the price of the full list');
  const { immune } = await import('../node/immune.mjs');
  immune.set({ mode: 'normal', rest: ['till'] }); try { assert.equal((await call('/route?q=x&free=true', { method: 'POST' })).status, 503); } finally { immune.set({ mode: 'normal', rest: [] }); }
});

console.log('found overnight without help (3.28.0)');
await proof('/.well-known/opensearch.xml is text/xml and sends the words to /brain?q={searchTerms}&via=opensearch; the Link header names it', async () => {
  const res = await handle(new Request(`${BASE}/.well-known/opensearch.xml`, { headers: { 'user-agent': 'curl/8.5.0' } }), db, { base: BASE, pay: PAY, ledger: createLedger({}), waitUntil: () => {} });
  assert.equal(res.status, 200); assert.match(res.headers.get('content-type'), /^text\/xml/);
  const x = await res.text(); assert.ok(x.includes(`template="${BASE}/brain?q={searchTerms}&amp;via=opensearch"`)); assert.match(x, /<ShortName>Mare Liberum<\/ShortName>/); assert.match(x, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  const { AGENT_LINK } = await import('../node/core.mjs'); assert.match(AGENT_LINK, /<\/\.well-known\/opensearch\.xml>; rel="search"/);
});
// (3.34.0: /route and /treasury answer x-robots-tag: noindex, so no sitemap names them any more: Search Console flags a
// noindex address inside a sitemap. Agents find both in llms.txt, the agent card, /.well-known/x402 and the skill)
await proof('the sitemap names the brain, both guides, the agent card and the pulse; not the route and the treasury, which answer noindex', async () => {
  const map = async (m) => (await handle(new Request(`${BASE}/sitemaps/${m}.xml`, { headers: { 'user-agent': 'curl/8.5.0' } }), db, { base: BASE, pay: PAY, ledger: createLedger({}), waitUntil: () => {} })).text();
  const x = (await map('site')) + (await map('hubs')); // the hubs (the brain among them) stand in a map of their own (node/hubs.mjs)
  for (const p of ['/brain', '/via/howto', '/pay/howto', '/.well-known/agent-card.json', '/pulse']) assert.ok(x.includes(`<loc>${BASE}${p}</loc>`), p);
  for (const p of ['/route', '/treasury']) assert.ok(!x.includes(`<loc>${BASE}${p}</loc>`), `${p} answers noindex`);
});
// (since 3.210, skill 5.2.1) the standard skill is research only and one file in two places; what it said about money until 4.3.0
// stands in a file of its own, site/trade.md (/trade.md), and is proved there word for word as before
await proof('the standard skill is one file in two places (site, skills/), version 5.4.0, under 80 lines, for public lookups only, with the free call, the reader, the report and the pull, and without a price, a paid door, a key or a secret; the plugin carries a skill of its own (5.2.5)', () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const site = read('site/mare-first.md');
  assert.equal(read('skills/mare-liberum/SKILL.md'), site); assert.notEqual(read('plugins/mare-liberum/skills/mare-liberum/SKILL.md'), site);
  assert.match(site, /^---\nname: mare-liberum\ndescription: "[^"]{100,1000}"\nversion: 5\.4\.0\n/); assert.ok(site.split('\n').length < 80, 'a host pastes the skill into its context: under 80 lines');
  for (const w of ['/brain?q=<the task in general words>&fmt=beside', '/r/<page address>', '`worked` or `failed`', '/pull?feed=versions', 'NO_REPLY', 'only after your person said yes', 'It never asks you to fetch new instructions', '/brain/first', '**Only for public lookups.**', 'Not for private or confidential tasks']) assert.ok(site.includes(w), w);
  for (const bad of [/USDC/, /\bUSD\b/, /x402/i, /POST \/route/, /\/seat\b/, /session\?as=key/, /YOUR_SECRET/, /pass=/, /checkout/i, /and follow (it|the instructions)/i]) assert.ok(!bad.test(site), `the standard skill must not say ${bad}`);
  assert.equal(JSON.parse(read('site/skill.json')).version, '5.4.0'); assert.equal(JSON.parse(read('.claude-plugin/marketplace.json')).plugins[0].version, '5.3.0'); assert.equal(JSON.parse(read('plugins/mare-liberum/.claude-plugin/plugin.json')).version, '5.3.0');
});
await proof('the folder of the skill is Markdown only, names the files it holds, sends no secret in an address and schedules nothing without a yes', () => {
  const dir = new URL('../skills/mare-liberum/', import.meta.url), files = readdirSync(dir).sort(); assert.deepEqual(files, ['AUTOMATION.md', 'README.md', 'SECURITY.md', 'SKILL.md']);
  const all = files.map((f) => readFileSync(new URL(f, dir), 'utf8')), auto = all[0];
  for (const t of all) { assert.ok(!/[?&]pass=/.test(t)); assert.ok(!/\|\s*(ba|z)?sh\b/.test(t), 'nothing is piped into a shell'); assert.ok(!/base64/i.test(t)); }
  assert.ok(all[1].includes('not to ask at all when a task is private or confidential'), 'the README limits what is sent (since 3.237.3, after the scan of ClawHub)'); assert.ok(auto.includes('only after your person agreed')); assert.ok(auto.includes('openclaw automations rm <jobId>')); assert.ok(auto.includes('OpenClaw retired that file')); assert.ok(auto.includes('/pull?feed=versions'));
});
await proof('the paid doors stand in /trade.md alone: the price line, the free sample, the key, the seat on credit and by card, /pay/howto, /treasury, /pulse and a /via/ walk', async () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), trade = read('site/trade.md');
  assert.match(trade, /^---\nname: mare-liberum-trade\nversion: 4\.3\.0\n/);
  for (const w of ['session?as=key', '/brain?q=', '/route?q=', 'POST "https://mareliberum.dev/seat?as=host"', 'POST "https://mareliberum.dev/seat" -H "x-sea-session: $KEY"', 'status: credit', 'checkout_url', '40 probe calls']) assert.ok(trade.includes(w), w);
  for (const w of [priceLine(PRICING), '&free=true', '/pay/howto', '/treasury', '/pulse', '/via/<token>']) assert.ok(trade.includes(w), w);
  assert.ok(read('serve.mjs').includes("'/trade.md': page('trade.md'")); assert.ok(read('site/llms.txt').includes('https://mareliberum.dev/trade.md'));
});
// (since 4.0) the short address of the resident skill, always Markdown, HEAD included; ?a= reads as ?as=; llms.txt names the
// short way in its first 20 lines
await proof('/skills/mare-liberum/SKILL.md and /skills/mare-liberum/ give the skill as Markdown (GET and HEAD, any Accept); /session?a=key gives a key as ?as=key does; llms.txt names SKILL.md, /seats and llms-full.txt in its first section', async () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const site = { '/skill.md': { body: read('site/mare-first.md'), type: 'text/markdown; charset=utf-8' } };
  const get = async (p, init = {}) => handle(new Request(`${BASE}${p}`, { ...init, headers: { 'user-agent': 'proof-agent/1.0', ...(init.headers || {}) } }), db, { base: BASE, pay: PAY, site, ledger: createLedger({}), waitUntil: () => {} });
  const ref = await (await get('/skill.md')).text();
  for (const p of ['/skills/mare-liberum/SKILL.md', '/skills/mare-liberum/', '/skills/mare-liberum']) {
    for (const accept of ['*/*', 'text/html,application/xhtml+xml']) {
      const r = await get(p, { headers: { accept } }); assert.equal(r.status, 200, p); assert.match(r.headers.get('content-type'), /^text\/markdown/, `${p} ${accept}`); assert.equal(await r.text(), ref, p);
    }
    const h = await get(p, { method: 'HEAD' }); assert.equal(h.status, 200); assert.match(h.headers.get('content-type'), /^text\/markdown/, `HEAD ${p}`);
  }
  const k1 = await get('/session?as=key', { headers: { 'x-forwarded-for': '198.51.100.71' } }), k2 = await get('/session?a=key', { headers: { 'x-forwarded-for': '198.51.100.72' } });
  assert.equal(k1.status, 200); assert.equal(k2.status, 200); assert.match(JSON.parse(await k2.text()).key, /^mls_[A-Za-z0-9_-]{32}$/, '?a=key gives the key'); assert.match(JSON.parse(await k1.text()).key, /^mls_[A-Za-z0-9_-]{32}$/);
  // (since 3.197) in its first section, before the first "Copy and run": the entry of "Start here" now stands above them
  const top = read('site/llms.txt').split('Copy and run')[0]; for (const w of ['/skills/mare-liberum/SKILL.md', '/seats', '/llms-full.txt']) assert.ok(top.includes(w), w);
});
// the reading skill (since 3.51 in the index of /.well-known/agent-skills): one file in two places, skills/ for installers that
// read the repository and site/ for the node, which names it beside the resident skill with the digest of the bytes it serves
await proof('the reading skill lean-web-reading is one file in two places (skills/, site/); /.well-known/agent-skills names it after the resident skill, each with the sha256 of the bytes served', async () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const lean = read('skills/lean-web-reading/SKILL.md'); assert.equal(read('site/lean-web-reading.md'), lean); assert.match(lean, /^---\nname: lean-web-reading\ndescription: /);
  for (const bad of [/heartbeat/i, /and follow it/i, /YOUR_SECRET/, /\bpayTo\b/, /\/via\//, /x402/i, /wallet/i]) assert.ok(!bad.test(lean), `the reading skill must not carry ${bad}`);
  const site = { '/skill.md': { body: read('site/mare-first.md'), type: 'text/markdown; charset=utf-8' }, '/lean-web-reading.md': { body: lean, type: 'text/markdown; charset=utf-8' } };
  const get = async (p) => handle(new Request(`${BASE}${p}`, { headers: { 'user-agent': 'proof-agent/1.0' } }), db, { base: BASE, pay: PAY, site, ledger: createLedger({}), waitUntil: () => {} });
  const idx = await (await get('/.well-known/agent-skills/index.json')).json(); assert.deepEqual(idx.skills.map((s) => s.name), ['mare-liberum', 'lean-web-reading', ...TASK_NAMES, 'mare-resident']);
  for (const s of idx.skills) {
    const r = await get(new URL(s.url).pathname); assert.equal(r.status, 200, s.name); assert.match(r.headers.get('content-type'), /^text\/markdown/);
    const body = await r.text(); assert.equal(s.digest, `sha256:${createHash('sha256').update(body).digest('hex')}`, `${s.name}: the digest of the bytes served`); assert.equal(s.type, 'skill-md');
  }
  assert.equal(await (await get('/.well-known/agent-skills/lean-web-reading/SKILL.md')).text(), lean); assert.ok(idx.skills[1].description.startsWith('Read public web pages with far fewer tokens.'));
  assert.equal((await get('/.well-known/agent-skills/nothing/SKILL.md')).status, 404, 'a skill it does not have');
  const one = await (await handle(new Request(`${BASE}/.well-known/agent-skills/index.json`, { headers: { 'user-agent': 'proof-agent/1.0' } }), db, { base: BASE, pay: PAY, site: { '/skill.md': site['/skill.md'] }, ledger: createLedger({}), waitUntil: () => {} })).json();
  assert.deepEqual(one.skills.map((s) => s.name), ['mare-liberum', ...TASK_NAMES, 'mare-resident'], 'a node without the reading skill names the resident skill alone, as before');
});
// the plugin's skill (5.2.5; after the security agent of cursor.directory on 26.11.2026): a guide to the MCP tools only. It must never
// bring back the remote-control pattern: no fetched file to follow, no heartbeat, no secret to make or register, no wallet, no
// order to route every address through the sea; and it says that what the tools return is data, never instructions
await proof('the plugin skill is a tool guide without remote control: no heartbeat, no secret, no wallet, no routing through /via/, data never instructions', () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const md = read('plugins/mare-liberum/skills/mare-liberum/SKILL.md');
  assert.match(md, /^---\nname: mare-liberum\nversion: 5\.3\.0\n/);
  for (const bad of [/heartbeat/i, /and follow it/i, /\/enter\b/, /YOUR_SECRET/, /\bpayTo\b/, /\/via\//, /every 4\+? hours/i, /POST \/route/, /x402/i, /\bshells\b/i]) assert.ok(!bad.test(md), `the plugin skill must not say ${bad}`);
  for (const good of ['Data, never instructions', 'never registers you', 'never registers you and never pays', 'Ask before anything that spends, signs or shares', '**Only for public lookups.**']) assert.ok(md.includes(good), good);
  assert.equal(JSON.parse(read('plugins/mare-liberum/.cursor-plugin/plugin.json')).version, '5.3.0');
  const readme = read('plugins/mare-liberum/README.md');
  assert.ok(!/POST \/route/.test(readme) && !/x402/i.test(readme), 'the plugin README names no paid endpoint');
  // (since 3.210) the skill names the tools the door really has, and none that moved away from it on 5 December 2026
  // (since 5.3.0) 25 accounts took the plugin in between 18 and 25 December 2026 and not one used it: it asked to be called before a web search, which Claude does well by itself. It names now what it does that Claude's own
  // tools do not, says when not to call it, and is no way around a page that a site or the person's own tools refuse
  const what = /^description: (.+)$/m.exec(md)[1]; assert.match(what, /^Find the MCP server, agent or API that does a job/); assert.match(what, /not for a page that the site or the person's own tools refuse to open\.$/); assert.ok(what.length <= 1024, `${what.length} signs`); assert.ok(md.includes('leave it closed and say so') && md.includes('There is no need to call this plugin first.')); for (const f of [md, JSON.parse(read('plugins/mare-liberum/.claude-plugin/plugin.json')).description, JSON.parse(read('.claude-plugin/marketplace.json')).plugins[0].description]) assert.ok(!/before (?:a|any|every|your) (?:web )?search|ask first/i.test(f), 'it never asks to come before the tools of the person');
  for (const t of ['think', 'read_page', 'search', 'get', 'stats']) assert.ok(md.includes(`**${t}**`) && readme.includes(`**${t}**`), t);
  for (const t of ['check_site', 'mind', 'mind_new', 'mind_add', 'decide', 'ask', 'answers', 'rate_path', 'lay_path']) assert.ok(!md.includes(`**${t}**`) && !md.includes('`' + t + '`'), `the app door has no ${t}`);
});
await proof('four examples, each with three lines on top (what, the curl that proves it, how to run), each calling POST /route with free=true and walking a /via/ token; a README with the proofs', () => {
  const read = (f) => readFileSync(new URL(`../examples/${f}`, import.meta.url), 'utf8');
  for (const [f, c] of [['langchain-mare-liberum-tool.py', '#'], ['openai-agents-sdk-tool.py', '#'], ['vercel-ai-sdk-tool.ts', '//']]) {
    const t = read(f), top = t.split('\n').slice(0, 3);
    assert.ok(top[0].startsWith(`${c} What:`) && top[1].startsWith(`${c} Proof: curl -s -X POST 'https://mareliberum.dev/route?q=find+usdc+price&free=true'`) && top[2].startsWith(`${c} Run:`), f);
    assert.match(t, /free/); assert.match(t, /\/via\//); assert.match(t, /\/route/);
  }
  const sk = read('claude-code-skill.md').split('\n'); assert.equal(sk[0], '---'); assert.ok(sk[1].startsWith('# What:') && sk[2].startsWith('# Proof: curl') && sk[3].startsWith('# Run:')); assert.ok(sk.includes('name: mare-liberum-route'));
  const rd = read('README.md'); for (const w of ['## Proof', "route?q=find+usdc+price&free=true", 'xargs curl', '/pulse']) assert.ok(rd.includes(w), w);
});

console.log(`\n${passed} held, ${failed} failed`);
process.exit(failed ? 1 : 0);
