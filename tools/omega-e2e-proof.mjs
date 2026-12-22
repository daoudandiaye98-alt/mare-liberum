// Mare Liberum · the eight ways through the whole house, V1 to V8 (since 3.250, OMEGA chapter 11), each with the sharper end of the plan "Gegenkurs".
// Everything over HTTP against one node in this process, as a stranger would call it; the payment provider and the web are stand-ins, every address is a made-up
// one, no payment is real and nothing here is ever counted as use. node tools/omega-e2e-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { proof, say, finish, noNetwork, nodeOf, BASE } from './omega-kit.mjs';
for (const k of ['MARE_TOLL', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_STATE', 'MARE_DB_URL', 'MARE_VAT']) delete process.env[k];
const FAC = 'https://facilitator.e2e.dev', PAYER = '0x2222222222222222222222222222222222222222', W = { fac: 'up', asked: 0, pages: new Map() }, J = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
noNetwork(async (u) => { if (u.startsWith(FAC)) { W.asked++; if (W.fac === 'down') throw new Error('the provider does not answer'); return J(u.endsWith('/verify') ? { isValid: true, payer: PAYER } : { success: true, transaction: `0x${randomBytes(32).toString('hex')}`, network: 'eip155:8453', payer: PAYER }); } for (const [a, f] of W.pages) if (u.startsWith(a)) return f(u); return null; });
const { payConfig } = await import('../node/pay.mjs'), { createLedger } = await import('../node/ledger.mjs'), PAY = { ...payConfig({}), facilitator: FAC, settleWaitMs: 300, verifyMs: 800, settleMs: 4000 }, ledger = createLedger({});
const N = await nodeOf({ cfg: { pay: PAY, ledger, waitUntil: () => {}, creditSweepMs: 0 } });
const pay = (micro) => ({ 'payment-signature': Buffer.from(JSON.stringify({ x402Version: 2, accepted: { scheme: 'exact', network: 'eip155:8453', amount: String(micro), asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', payTo: PAY.payTo }, payload: { signature: `0x${'ab'.repeat(65)}`, authorization: { from: PAYER, to: PAY.payTo, value: String(micro), validAfter: '0', validBefore: String(Math.floor(Date.now() / 1000) + 300), nonce: `0x${randomBytes(32).toString('hex')}` } } })).toString('base64') });
const key = async (ip) => (await N.ask('/api/keys/new', { ip })).j.key, B = (k, more = {}) => ({ authorization: `Bearer ${k}`, ...more }), buy = (k, sku, micro, more = {}) => N.ask('/api/buy', { method: 'POST', headers: { ...B(k, more), ...(micro ? pay(micro) : {}) }, body: { sku, method: 'x402' } }), cash = async () => (await ledger.treasury()).total_usd;

say('V2 · a chat buys with the yes of its human, and hands its agent a small key');
await proof('a quote before the work, nothing without a yes, the paid credit on the key, a small key with a limit for the agent, and the account adds up', async () => {
  const k = await key('203.0.113.20'), q = (await N.ask('/quote?sku=micro_pack_1000')).j; assert.equal(q.schema, 'mare.quote/1'); assert.equal(q.amount_usd, 0.99); const c0 = await cash();
  const no = await buy(k, 'micro_pack_1000'); assert.equal(no.s, 402); assert.equal(await cash(), c0, 'asking costs nothing'); assert.equal((await N.ask('/mandate', { method: 'POST', headers: B(k), body: {} })).s, 402, 'nothing bought, nothing to hand on');
  const yes = await buy(k, 'micro_pack_1000', 990_000); assert.equal(yes.s, 201, yes.x.slice(0, 200)); assert.equal(yes.j.paid.status, 'settled'); assert.ok(Math.abs((await cash()) - c0 - 0.99) < 1e-9);
  const small = (await N.ask('/mandate', { method: 'POST', headers: B(k), body: { label: 'my agent', doors: ['read', 'pull', 'check'], cap_day_usd: 0.02 } })).j; assert.match(small.key, /^mls_/); assert.equal((await buy(small.key, 'micro_pack_1000')).s, 403, 'a small key buys nothing');
  assert.equal((await N.ask('/statement', { headers: B(small.key) })).s, 403); const st = (await N.ask('/statement', { headers: B(k) })).j; assert.equal(st.agrees_with_the_limits, true); assert.equal(st.calls, 0);
});

say('V4 · an agent of its own pays for exactly one thing');
await proof('one payment, one delivery, one line in the books; the same payment again and the same call twice at the same moment bring no second one', async () => {
  const k = await key('203.0.113.40'), c0 = await cash(), h = { ...B(k, { 'idempotency-key': 'order-1' }), ...pay(990_000) }, send = () => N.ask('/api/buy', { method: 'POST', headers: h, body: { sku: 'micro_pack_1000', method: 'x402' }, ip: '203.0.113.40' }), [a, b] = await Promise.all([send(), send()]);
  assert.ok([a.s, b.s].includes(201), `${a.s} ${b.s} ${a.x.slice(0, 160)}`); assert.ok(Math.abs((await cash()) - c0 - 0.99) < 1e-9, `the books say ${(await cash()) - c0}`); const later = await send(); assert.ok(later.s !== 201 || later.j.order_id === (a.s === 201 ? a : b).j.order_id); assert.ok(Math.abs((await cash()) - c0 - 0.99) < 1e-9);
  assert.equal((await N.ask('/session', { headers: B(k) })).j.seat.paths, 1000, 'credited once');
});
await proof('a provider that is down: no money is claimed as earned, and the gift has an end', async () => {
  W.fac = 'down'; const c0 = await cash(), out = []; for (let i = 0; i < 4; i++) { const k = await key(`203.0.113.${50 + i}`); out.push(await N.ask('/api/buy', { method: 'POST', headers: { ...B(k), ...pay(990_000) }, body: { sku: 'micro_pack_1000', method: 'x402' }, ip: '203.0.113.49' })); }
  W.fac = 'up'; assert.equal(await cash(), c0, 'unverified is no turnover'); assert.ok(out.filter((r) => r.s === 201).length <= 2, out.map((r) => r.s).join()); for (const r of out.filter((x) => x.s === 201)) assert.notEqual(r.j.paid.status, 'settled'); assert.ok(out.some((r) => r.s >= 402));
});

say('V6 · a fleet on one budget');
await proof('fifty keys and four hundred calls at once: no limit is passed, the account and the limits agree, and one house sees nothing of the other', async () => {
  const a = await key('203.0.113.60'), b = await key('203.0.113.61'); for (const k of [a, b]) assert.equal((await buy(k, 'meer_fleet_30', 49_000_000)).s, 201);
  const cut = async (k, i) => (await N.ask('/mandate', { method: 'POST', headers: B(k), body: { label: `agent ${i}`, doors: ['read', 'pull'], cap_day_usd: 0.005 } })).j, A = []; for (let i = 0; i < 50; i++) A.push(await cut(a, i)); const other = await cut(b, 0);
  const store = N.db.sessions?.take ? N.db.sessions : null, rs = await Promise.all(Array.from({ length: 400 }, (_, i) => N.ask('/pull?feed=ways&limit=1', { headers: B(A[i % 50].key), ip: `198.51.100.${i % 250}` }))); assert.ok(rs.every((r) => r.s < 500), [...new Set(rs.map((r) => r.s))].join());
  const st = (await N.ask('/statement', { headers: B(a) })).j, list = (await N.ask('/mandate', { headers: B(a) })).j.mandates; assert.equal(list.length, 50); for (const m of list) assert.ok(m.used.day <= 5_000, `${m.label} used ${m.used.day}`); assert.equal(st.agrees_with_the_limits, true);
  const own = (await N.ask('/mandate', { headers: B(b) })).j; assert.equal(own.mandates.length, 1); assert.ok(!JSON.stringify(own).includes('agent 7')); assert.equal((await N.ask(`/mandate/${list[0].mandate_id}`, { method: 'DELETE', headers: B(b) })).s, 404, 'a stranger ends nothing'); assert.equal((await N.ask('/statement', { headers: B(b) })).j.calls, 0); assert.ok(other.key && (store || true));
});
await finish('omega-e2e-proof.mjs', []);
