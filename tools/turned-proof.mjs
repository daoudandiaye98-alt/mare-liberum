// Mare Liberum · proof of what happens to a payment that is not taken (node/turned.mjs, node/pay.mjs lookFirst, node/settle.mjs look), since 30 December 2026
//   sorted    the words of the till, of the chain and of the facilitator each lead to one reason; what nobody foresaw is "other"
//   first     whoever signs with an empty wallet costs no work, no model and no credit of the facilitator; whoever can pay is served as before; a chain that says nothing holds nobody up
//   again     the same payment buys as soon as the wallet holds the money: a refusal uses nothing up
//   said      the 402 after a refused payment names the next step, in the body and in the terms of the header, and stays short
//   listed    every paid door has a name, tags and a description a catalogue takes whole
//   counted   by day, door and reason in /funnel.json, without a wallet, a payment or a caller; our own calls are not in it
// Negative controls at the end. No network. node tools/turned-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
process.env.MARE_X402_FACILITATOR = 'https://house.facilitator.test'; process.env.MARE_SWARM_HOUSE = 'off';
const T = await import('../node/turned.mjs'), P = await import('../node/pay.mjs'), { createOwnTill } = await import('../node/settle.mjs'), { WALL } = await import('../node/wall.mjs'), { createFunnel } = await import('../node/readpay.mjs'), { memoryKv } = await import('../node/flow.mjs');
const PAYER = '0x3333333333333333333333333333333333333333', json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...h } }), hash = () => `0x${randomBytes(32).toString('hex')}`;
const terms = Buffer.from(JSON.stringify({ x402Version: 2, resource: { url: 'https://shop.example.org/lookup' }, accepts: [{ scheme: 'exact', network: 'eip155:8453', amount: '20000', payTo: PAYER, asset: P.USDC_BASE }] })).toString('base64');
const house = [], work = []; let verdict = { isValid: true, payer: PAYER }, chain = () => ({ isValid: true });
noNetwork(async (u) => { const { hostname: h, pathname: p } = new URL(u); if (h === 'house.facilitator.test') { house.push(p); return p === '/verify' ? json(verdict) : json({ success: true, transaction: hash(), network: 'eip155:8453', payer: PAYER }); }
  if (h === 'example.org') { work.push(p); return p === '/lookup' ? json({ error: 'pay' }, 402, { 'payment-required': terms }) : p === '/robots.txt' ? new Response('', { headers: { 'content-type': 'text/plain' } }) : new Response('<html><body><p>The Ister is 2,850 kilometres long.</p></body></html>', { headers: { 'content-type': 'text/html' } }); } return null; });
const pay = { ...P.payConfig(process.env), lookMs: 200, own: { ready: () => false, look: async (p) => chain(p) } }, { ask } = await nodeOf({ cfg: { pay } }), E = encodeURIComponent; let n = 0; const ip = () => `203.0.113.${(++n % 200) + 1}`;
const signed = (micro = 10_000, o = {}) => ({ 'payment-signature': Buffer.from(JSON.stringify({ x402Version: 2, accepted: { scheme: 'exact', network: 'eip155:8453', amount: String(micro), asset: P.USDC_BASE, payTo: pay.payTo }, payload: { signature: `0x${'ab'.repeat(65)}`, authorization: { from: PAYER, to: pay.payTo, value: String(micro), validAfter: '0', validBefore: String(Math.floor(Date.now() / 1000) + 300), nonce: hash(), ...o } } })).toString('base64') });
const look = `/x402/seller?host=${E('https://example.org/lookup')}`, head = (r) => JSON.parse(Buffer.from(r.h.get('payment-required'), 'base64').toString()), reset = () => { house.length = 0; work.length = 0; };
const refused = async () => (await ask('/funnel.json', { ip: ip() })).j.refused, none = { isValid: false, invalidReason: 'insufficient_funds' };

say('sorted');
await proof('every reason the till, the chain and the facilitator give has its word, its meaning and its next step', () => {
  for (const [why, ...l] of [['empty_wallet', 'the payment was not accepted: invalid_exact_evm_insufficient_balance', 'the payment was not accepted: insufficient_funds', 'ERC20: transfer amount exceeds balance'], ['amount', 'this payment is for 0.020000 USDC; an answer costs exactly 0.010000 USDC: pay that sum', 'invalid_exact_evm_payload_authorization_value'], ['time', 'invalid_exact_evm_payload_authorization_valid_before', 'authorization_expired', 'the signed transfer of this payment must end within 360 seconds (validBefore): a longer one is not taken'], ['used_before', 'this payment was used before: a payment buys once', 'authorization_used'], ['signature', 'invalid_exact_evm_payload_signature', 'invalid_signature'], ['smart_wallet', 'invalid_exact_evm_payload_undeployed_smart_wallet'], ['other_terms', 'invalid_exact_evm_payload_recipient_mismatch', 'this move is paid on Base (eip155:8453)', 'invalid_network'], ['unreadable', 'an answer is paid with a signed USDC transfer on Base (x402 "exact", EIP-3009): this payment carries none', 'the payment could not be read: send the payment payload as base64 JSON', 'invalid_payload'], ['no_word', 'the facilitator did not answer (timeout): the payment was not taken and nothing was charged; try again in a moment'], ['not_settled', 'the payment was checked but did not settle (insufficient_funds): nothing was delivered'], ['other', 'unexpected_error', '', null]]) for (const message of l) assert.equal(T.whyRefused({ message }), why, String(message));
  assert.equal(T.whyRefused({ bad: true, message: 'insufficient' }), 'unreadable'); for (const why of Object.keys(T.TURNED)) { const s = T.goOn(why, { usd: 0.01, free: 'https://mare.test/brain?q=x (a plain GET, no key)' }); assert.match(s, /^Nothing was charged\. To go on: /, why); assert.ok(s.length < 330 && T.TURNED[why].length > 10, why); assert.doesNotMatch(s, /\(a plain GET/); } assert.equal(T.goOn('nobody foresaw this'), null);
});

say('first');
await proof('an empty wallet: no work is done, no facilitator is asked, and the same payment buys as soon as the money is there', async () => {
  const h = signed(), a = ip(); chain = () => none; reset(); const r = await ask(look, { headers: h, ip: a }); assert.equal(r.s, 402); assert.deepEqual([house, work], [[], []], 'nothing was asked and nothing was read'); assert.match(r.j.error, /insufficient_funds/);
  chain = () => ({ isValid: true }); const ok = await ask(look, { headers: h, ip: a }); assert.equal(ok.s, 200, ok.x.slice(0, 200)); assert.equal(ok.j.paid.status, 'settled'); assert.ok(work.length > 0); assert.deepEqual(house, ['/verify', '/settle'], 'the facilitator verifies and settles as before');
});
await proof('a chain that is silent, slow or broken holds nobody up, and a till without one works as before', async () => {
  for (const c of [() => null, () => { throw new Error('rpc down'); }, () => new Promise(() => {}), () => ({ isValid: 'maybe' })]) { chain = c; assert.equal((await ask(look, { headers: signed(), ip: ip() })).s, 200, String(c)); } chain = () => ({ isValid: true }); assert.equal(await P.lookFirst({ cfg: {}, pay: { payload: {} } }), null); assert.equal(await P.lookFirst({ cfg: { own: { look: async () => none } }, pay: { pearls: true } }), null, 'pearls never meet the chain');
});
await proof('the look itself: a clear no is a no; a smart wallet that is not there yet, a clock a second ahead and a strange revert are left to who verifies; nothing is sent and no ETH is asked for', async () => {
  const calls = [], says = { v: null }, till = createOwnTill({ call: async (m) => { calls.push(m); if (says.v) throw new Error(says.v); return '0x'; } }), of = (sig = `0x${'ab'.repeat(65)}`) => ({ version: 2, payload: { payload: { signature: sig, authorization: { from: PAYER, to: PAYER, value: '10000', validAfter: '0', validBefore: '9999999999', nonce: hash() } } } });
  assert.deepEqual(await till.look(of()), { isValid: true }); for (const [m, why] of [['execution reverted: ERC20: transfer amount exceeds balance', 'insufficient_funds'], ['execution reverted: FiatTokenV2: authorization is used or canceled', 'authorization_used'], ['execution reverted: FiatTokenV2: authorization is expired', 'authorization_expired'], ['execution reverted: FiatTokenV2: invalid signature', 'invalid_signature']]) { says.v = m; assert.deepEqual(await till.look(of()), { isValid: false, invalidReason: why }); }
  for (const m of ['execution reverted: FiatTokenV2: authorization is not yet valid', 'execution reverted: Pausable: paused', 'HTTP 429']) { says.v = m; assert.equal(await till.look(of()), null, m); } says.v = 'execution reverted: ECRecover: invalid signature length'; assert.equal(await till.look(of(`0x${'cd'.repeat(200)}${'6492'.repeat(16)}`)), null); assert.equal(await till.look({ payload: {} }), null); assert.deepEqual([...new Set(calls)], ['eth_call']);
});

say('said');
await proof('the answer names the next step in the body and in the header, for an empty wallet with the free twin of this very call, and stays short', async () => {
  chain = () => none; const r = await ask(`/x402/answer?q=${E('how long is the Ister')}`, { headers: signed(), ip: ip() }); assert.equal(r.s, 402); assert.match(r.j.go_on, /at least 0\.01 USDC on Base .* No ETH is needed.*GET https:\/\/mare\.test\/brain\?q=how%20long/); const t = head(r); assert.match(t.error, /insufficient_funds\. Nothing was charged\. To go on: send at least 0\.01 USDC/); assert.equal(t.accepts[0].amount, '10000'); assert.ok(t.extensions.bazaar && r.x.length < WALL.max, `${r.x.length}`); chain = () => ({ isValid: true });
  const two = await ask(look, { headers: signed(20_000), ip: ip() }); assert.match(two.j.go_on, /sign exactly 0\.01 USDC/); const bad = await ask(look, { headers: { 'payment-signature': 'no-payment' }, ip: ip() }); assert.match(bad.j.go_on, /base64 of its JSON/); verdict = { isValid: false, invalidReason: 'invalid_exact_evm_insufficient_balance' }; const old = await ask(`/x402/read?url=${E('https://example.org/ister')}`, { headers: signed(), ip: ip() }); verdict = { isValid: true, payer: PAYER }; assert.equal(old.s, 402); assert.match(old.j.go_on, /GET https:\/\/mare\.test\/r\/https:\/\/example\.org\/ister/, 'the older doors say it too'); assert.match(head(old).error, /To go on:/);
  const asked = await ask(look, { ip: ip() }); assert.equal(asked.s, 402); assert.equal(asked.j.go_on, undefined, 'who sent no payment hears nothing about one'); assert.equal(T.termsWith('no base64 of terms', 'x'), null); assert.equal(T.termsWith(null, 'x'), null);
});

say('listed');
await proof('every paid door goes into a catalogue whole: a name of at most 32 letters, five tags of at most 32, a description of at most 500; PayAI listed the ten customers without a name because theirs had 34', async () => {
  const { SMALL_DOORS } = await import('../node/smallroutes.mjs'); for (const d of SMALL_DOORS) { assert.ok(d.name && d.name.length <= 32, `${d.path}: ${d.name}`); assert.ok(d.tags.length > 0 && d.tags.length <= 5 && d.tags.every((g) => g.length <= 32), d.path); assert.ok(d.what('https://mareliberum.dev', true).length <= 500, d.path); } assert.equal(new Set(SMALL_DOORS.map((d) => d.name)).size, SMALL_DOORS.length, 'no two of the same name');
});

say('counted');
await proof('door and reason stand in the count of the day, no wallet, no payment and no caller; our own calls are left out', async () => {
  const was = await refused(); assert.equal(was.answer.empty_wallet, 1); assert.equal(was.read.empty_wallet, 1); assert.deepEqual([was.seller.empty_wallet, was.seller.amount, was.seller.unreadable], [1, 1, 1]); chain = () => none; await ask(look, { headers: signed(), ip: ip(), ua: 'MareLiberum-session/1.0' }); assert.deepEqual(await refused(), was); await ask(look, { headers: signed(), ip: ip() }); assert.equal((await refused()).seller.empty_wallet, 2); chain = () => ({ isValid: true });
  const f = (await ask('/funnel.json', { ip: ip() })); assert.ok(!f.x.includes(PAYER) && !f.x.includes('203.0.113')); assert.equal(f.j.refused_rule, T.TURNED_RULE); const at = Date.parse('2026-12-30T12:00:00Z'); let now = at; const F = createFunnel({ kv: memoryKv(), now: () => now }); await F.refused('answer', 'time'); await F.refused('answer', '__proto__'); assert.deepEqual((await F.today()).refused, { answer: { time: 1, other: 1 } }); now += 864e5; assert.deepEqual((await F.today()).refused, {}); assert.deepEqual((await F.of('2026-12-30')).refused, { answer: { time: 1, other: 1 } });
});

await finish('turned-proof.mjs', [
  ['the work is done before the wallet is looked at', 'node/core.mjs', 'if (empty) { await book.release(claim); return not(empty); }', ''],
  ['a refused payment stays used up', 'node/core.mjs', 'if (empty) { await book.release(claim); return not(empty); }', 'if (empty) return not(empty);'],
  ['a slow chain holds the sale up', 'node/pay.mjs', 'tm = setTimeout(() => r(null), ms);', 'tm = setTimeout(() => {}, ms);'],
  ['a chain that fails is a no', 'node/pay.mjs', "o.look(pay)).catch(() => null)", "o.look(pay)).catch(() => ({ isValid: false }))"],
  ['any revert is a no', 'node/settle.mjs', 'return FINAL.has(why) ?', 'return why ?'],
  ['a smart wallet that is not there yet is turned away', 'node/settle.mjs', '|| UNBORN.test(String(pay.payload.payload.signature))', ''],
  ['the header says nothing about the way on', 'node/core.mjs', "if (h) headers.set('payment-required', h);", ''],
  ['the body says nothing about it', 'node/wall.mjs', 'if (ctx.go_on) out.go_on = ctx.go_on;', ''],
  ['a name too long for the catalogue', 'node/paneldoor.mjs', "name: 'Simulated customers read a page'", "name: 'Simulated customers read your page'"],
  ['our own calls are counted', 'node/core.mjs', "if (why && who.kind !== 'self') behind(", 'if (why) behind('],
  ['a word from outside becomes a reason', 'node/readpay.mjs', "Object.hasOwn(TURNED, why) ? why : 'other'", "why"],
  ['an empty wallet is called a wrong sum', 'node/turned.mjs', "['empty_wallet', /insufficient|exceeds balance|not enough|balance|funds/],", ''],
]);
