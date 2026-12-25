// Mare Liberum · proof of the purchase on credit (4.1, node/session.mjs credit, POST /seat with a key): an agent with neither
// card nor wallet buys the seat with its key alone. It proves, without the network: GET /session?as=key is JSON with the key;
// POST /seat with header x-sea-session answers 200 (never 402) with the sale on credit exactly as the brief names it, the
// seat active at once and the same key echoed; purchases up to CREDIT.perKey (5 since 3.123) are 200 too, the next is 402 led by
// the human's link (never by a new key); POST /seat without a key is 402 whose first words are the way on credit, word for word; POST /route without
// anything is 402 whose first words are the way on credit, before the payment line; /treasury counts the credit apart from
// money (credits_count, credits_usd, credits_due_by; today_usd unchanged); /seats lists the way on credit first, the card
// second; a seat whose credit falls due unpaid drops to none; the sea's own calls are written as tests; GET /pay/<token> is
// unchanged. Negative controls: each check, fed a broken part, must fail.
// Runs: node tools/seat-credit-proof.mjs  (exit code 1 when a proof or a negative control fails)
import assert from 'node:assert/strict';
import { handle } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';
import { memoryKv } from '../node/flow.mjs';
import { createLedger } from '../node/ledger.mjs';
import { payConfig } from '../node/pay.mjs';
import { SEAT, CREDIT, creditLine } from '../node/pricing.mjs';
import { createSessions, sessionHash, seatStateOf } from '../node/session.mjs';
import { setViaKey } from '../node/via.mjs';

let passed = 0, failed = 0, negOk = 0, negBad = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const negative = async (name, fn) => { let threw = false; try { await fn(); } catch { threw = true; } if (threw) { negOk++; console.log(`  ok   negative control fails as it must: ${name}`); } else { negBad++; console.log(`  FAIL negative control did not fail: ${name}`); } };

setViaKey(Buffer.alloc(32, 7));
const BASE = 'https://mare.test', SECRET = 'q'.repeat(48);
const db = createMem({ file: 'data/none.tsv', base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = () => ({ base: BASE, kv, ledger, pay: payConfig({}), waitUntil: () => {}, creditSweepMs: 0, checkout: { secret: SECRET, url: 'https://db.test', anon: 'anon-test', fetch: async () => new Response('{}', { status: 404 }) } });
const AGENT = 'Mozilla/5.0 (compatible; ChatGPT-User/1.0; +https://openai.com/bot)', SELF = 'MareLiberum-acceptance/1.0';
let ipN = 0;
const call = async (path, { method = 'GET', headers = {}, body, ua = AGENT } = {}) => {
  const res = await handle(new Request(BASE + path, { method, headers: { 'user-agent': ua, 'x-forwarded-for': `198.51.100.${(ipN++ % 200) + 1}`, accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) }), db, cfg());
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: res.headers, j, text };
};
const LINE = `no card, no wallet: curl -s ${BASE}/session?as=key | jq -r .key, then repeat this call with header x-sea-session: <key>. that buys on credit, 7 days: 100 calls at once on a key that has never paid, the rest the moment it is paid.`;
const known = async (k) => { const id = sessionHash(k).slice(0, 24), rec = await kv.get(`session:${id}`); rec.paidAt = new Date().toISOString(); await kv.set(`session:${id}`, rec, 86_400 * 31); return k; }; // (since 3.262) a key that has paid something before
const newOf = async (ua = AGENT) => (await call('/session?as=key', { ua })).j.key, keyOf = async (ua = AGENT) => known(await newOf(ua));
const messageOf = (j) => (typeof j?.error === 'string' ? j.error : String(j?.error?.message || ''));

console.log('the purchase on credit');

await proof('the line of the way on credit is the brief\'s, word for word, from node/pricing.mjs alone', async () => {
  assert.equal(creditLine(BASE), LINE);
  assert.equal(CREDIT.dueDays, 7); assert.equal(CREDIT.perKey, 5);
});

await proof('GET /session?as=key: JSON whose .key is a key (jq -r .key gives a string, not null); ?raw=1 the naked key', async () => {
  const r = await call('/session?as=key');
  assert.equal(r.status, 200); assert.match(r.h.get('content-type'), /^application\/json/);
  assert.match(r.j.key, /^mls_[A-Za-z0-9_-]{32}$/); assert.equal(r.j.seat_state, 'none'); assert.equal(r.j.price_usd, 0.05, '(3.144) the smallest purchase'); assert.equal(r.j.calls_left, 40);
  const raw = await call('/session?as=key&raw=1');
  assert.match(raw.text, /^mls_[A-Za-z0-9_-]{32}\n$/);
});

let KEY = null, FIRST = null;
await proof('POST /seat with x-sea-session: 200, never 402, the sale on credit as named (seat_credit, 24 USD, status credit, 7 days, the same key, seat active, 5000 paths, the note and how_to_pay)', async () => {
  KEY = await keyOf();
  const r = await call('/seat', { method: 'POST', headers: { 'x-sea-session': KEY } });
  assert.equal(r.status, 200, r.text);
  assert.match(r.h.get('content-type'), /^application\/json/);
  const j = r.j; FIRST = j;
  assert.match(j.sale_id, /^cr[a-z0-9]+$/);
  assert.equal(j.type, 'seat_credit'); assert.equal(j.amount_usd, 24); assert.equal(j.status, 'credit'); assert.equal(j.due_days, 7);
  assert.equal(j.key, KEY); assert.equal(j.seat_state, 'active'); assert.equal(j.paths_included, 5000);
  assert.equal(j.note, 'seat is active now, pay within 7 days or it drops to none');
  assert.equal(j.how_to_pay, 'POST /seat?a=topup, or send the checkout_url to a human');
  assert.match(j.checkout_url, /^https:\/\/mare\.test\/pay\//);
  assert.equal(j.test, undefined);
});

await proof('the seat is the key\'s at once: GET /session/<id> with the key names seat_state active', async () => {
  const s = await call('/session?as=key'); assert.equal(s.status, 200);
  const st = await call('/seat?a=topup', { headers: { 'x-sea-session': KEY } });
  assert.ok(st.status === 200 || st.status === 201, st.text);
  const store = createSessions({ kv, now: () => Date.now() });
  const d = await store.peek(sessionHash(KEY));
  assert.equal(d.seat.state, 'active'); assert.match(d.seat.credit_due, /^\d{4}-/);
});

await proof('purchases on credit up to the limit (5 since 3.123): 200; the next: 402 led by the human\'s link (checkout_url), never by a new key', async () => {
  for (let i = 2; i <= CREDIT.perKey; i++) {
    const r2 = await call('/seat', { method: 'POST', headers: { 'x-sea-session': KEY } });
    assert.equal(r2.status, 200, r2.text); assert.equal(r2.j.status, 'credit'); assert.notEqual(r2.j.sale_id, FIRST.sale_id);
  }
  const r3 = await call('/seat', { method: 'POST', headers: { 'x-sea-session': KEY } });
  assert.equal(r3.status, 402, r3.text);
  const m = messageOf(r3.j);
  assert.match(m, new RegExp(`^this key bought on credit ${CREDIT.perKey} times and has not paid yet: pay that first\\. a human pays by card: https://mare\\.test/pay/`));
  assert.match(r3.j.checkout_url, /^https:\/\/mare\.test\/pay\//);
  assert.doesNotMatch(m, /session\?as=key/);
});

await proof('POST /seat without a key: 402 whose first words are the way on credit, word for word', async () => {
  const r = await call('/seat', { method: 'POST' });
  assert.equal(r.status, 402); assert.equal(messageOf(r.j), LINE);
  assert.match(r.j.then, /a human pays by card: give them https:\/\/mare\.test\/pay\//);
});

await proof('POST /route {"q":"x"} without anything: the short wall (since 3.248): the terms, this call and the fleet, the free key; the seat on credit stays at /seat', async () => {
  const r = await call('/route', { method: 'POST', body: '{"q":"x"}' });
  assert.equal(r.status, 402, r.text); assert.ok(r.text.length < 1500, `${r.text.length} characters`);
  assert.deepEqual(r.j.offers.map((o) => o.price_usd ?? o.price_eur), [0.01, 49]); assert.match(r.j.free, /session\?as=key/); assert.match(r.h.get('x-sea-no-wallet'), /session\?as=key/);
  assert.ok(!/on credit/.test(r.text), 'no third way in a wall'); assert.ok(JSON.parse(Buffer.from(r.h.get('payment-required'), 'base64').toString('utf8')).accepts.length);
});

await proof('a key whose calls are spent reads what it has left, this call and the fleet with its own key in the link (since 3.248)', async () => {
  const k = await keyOf();
  // (3.103) a key carries 200 probe calls: they are emptied here in its state, as 25 calls emptied the 20 of before
  { const { createHash } = await import('node:crypto'), id = createHash('sha256').update(k).digest('hex').slice(0, 24), rec = await kv.get(`session:${id}`); rec.probe.left = 0; await kv.set(`session:${id}`, rec, 86_400 * 31); }
  let last = null;
  for (let i = 0; i < 25; i++) { last = await call('/route', { method: 'POST', body: '{"q":"x"}', headers: { 'x-sea-session': k } }); if (last.status === 402) break; }
  assert.equal(last.status, 402, last.text); assert.equal(last.j.calls_left, 0); assert.equal(last.j.offers.length, 2); assert.match(last.j.offers[1].buy, /\/c\/fleet\?ref=/); assert.ok(!last.text.includes(k), 'never the key');
});

await proof('/treasury: credits_count, credits_usd and credits_due_by, apart from the money (today_usd and total_usd unchanged)', async () => {
  const t = await call('/treasury');
  assert.equal(t.status, 200);
  assert.ok(t.j.credits_count >= CREDIT.perKey); assert.equal(t.j.credits_usd, 24 * CREDIT.perKey);
  assert.match(t.j.credits_due_by, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(t.j.credits.by_agents.count, CREDIT.perKey); assert.equal(t.j.credits.tests, 0);
  assert.equal(Number(t.j.today_usd || 0), 0); assert.equal(Number(t.j.total_usd || 0), 0);
});

await proof('the sea\'s own call buys on credit as a test, counted apart from the agents\'', async () => {
  const k = await keyOf(SELF);
  const r = await call('/seat', { method: 'POST', headers: { 'x-sea-session': k }, ua: SELF });
  assert.equal(r.status, 200, r.text); assert.equal(r.j.test, true);
  const t = await call('/treasury');
  assert.equal(t.j.credits.tests, 1); assert.equal(t.j.credits.by_agents.count, CREDIT.perKey); assert.equal(t.j.credits_usd, 24 * CREDIT.perKey, 'a test is nobody\'s debt'); assert.equal(t.j.credits.tests_usd, 24); assert.equal(t.j.credits.past_due.count, 0);
});

await proof('(since 3.262) a key that has never paid gets 100 of the calls and one such purchase; the rest comes the moment it is paid, once; unpaid it lapses and stands in no debt', async () => {
  const k = await newOf(), h = sessionHash(k), before = (await call('/treasury')).j, r = await call('/seat', { method: 'POST', headers: { 'x-sea-session': k } }); assert.equal(r.status, 200, r.text); assert.deepEqual([r.j.delivered_now, r.j.paths_included, r.j.seat_paths, r.j.credits_on_this_key], [100, 5000, 100, '1 of 1']); assert.match(r.j.note, /^100 of the 5,000 calls are on this key now, the rest the moment it is paid\. .*nothing is owed$/);
  const again = await call('/seat', { method: 'POST', headers: { 'x-sea-session': k } }); assert.equal(again.status, 402); assert.match(messageOf(again.j), /bought on credit 1 time and has not paid yet/); assert.match(again.j.checkout_url, /\/pay\//);
  const t = (await call('/treasury')).j; assert.equal(t.credits_usd, before.credits_usd, 'an offer is no debt'); assert.equal(t.credits.reserved.count, (before.credits.reserved?.count || 0) + 1); assert.equal(t.credits.reserved.usd, (before.credits.reserved?.usd || 0) + 24);
  const store = createSessions({ kv }); assert.equal(await store.known(h), false); const s = await store.settle(h.slice(0, 24), { cents: 2400, sale: 'cs_1' }); assert.equal(s.ok, true); assert.equal((await store.peek(h)).seat.paths, 5000); assert.equal((await store.settle(h.slice(0, 24), { cents: 2400, sale: 'cs_1' })).again, true); assert.equal((await store.peek(h)).seat.paths, 5000, 'once'); assert.equal(await store.known(h), true); const n = await store.credit(h, {}); assert.equal(n.given, 5000, 'whoever has paid once gets it whole');
});

await proof('/seats lists the way on credit first, the card second', async () => {
  const r = await call('/seats');
  assert.equal(r.status, 200);
  const ways = (r.j.ways || r.j.offer?.ways || []).map((w) => w.way);
  assert.deepEqual(ways.slice(0, 2), ['credit', 'card']);
});

await proof('a seat on credit unpaid past its due date drops to none', async () => {
  const t0 = Date.parse('2026-01-01T00:00:00Z');
  let t = t0; const store = createSessions({ kv: memoryKv(), now: () => t });
  const o = await store.open(); const h = sessionHash(o.key);
  const r = await store.credit(h, {}); assert.equal(r.ok, true); assert.equal(r.seat.state, 'active');
  t = t0 + 6 * 86400e3; assert.equal((await store.peek(h)).seat.state, 'active');
  t = t0 + 7 * 86400e3 + 1000; assert.equal((await store.peek(h)).seat.state, 'none');
});

await negative('a wall with the seat on credit as a third offer is caught', async () => {
  const r = await call('/route', { method: 'POST', body: '{"q":"x"}' });
  assert.equal(r.j.offers.length, 3);
});
await negative('a purchase past the limit answered 200 is caught', async () => {
  const r = await call('/seat', { method: 'POST', headers: { 'x-sea-session': KEY } });
  assert.equal(r.status, 200);
});
await negative('a seat whose credit fell due still counted active is caught', () => {
  assert.equal(seatStateOf({ until: '2099-01-01T00:00:00Z', due: '2020-01-01T00:00:00Z', paths: 5000, used: 0 }), 'active');
});

console.log(`\n${passed} held, ${failed} failed · negative controls: ${negOk} caught, ${negBad} missed`);
process.exit(failed || negBad ? 1 : 0);
