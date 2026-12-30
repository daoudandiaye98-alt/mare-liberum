// Mare Liberum · proof of the page where a person pays one call with a wallet in the browser (node/walletpay.mjs, since 3.262)
//   way      the script of the page against this node, a wallet and a settling service made for the proof: price, consent, one signature, answer, receipt
//   exact    what is signed is exactly the sum and the receiver of the door, on Base, for minutes, with a new number each time; the terms for the catalogues go along
//   refused  another coin, another network, a price above the ceiling, a no of the person, a no of the wallet: nothing is signed or nothing is sent
//   books    a payment of whoever runs the sea stands as a test, moves no sum of the till and fills no reserve; a stranger's stands as a sale
//   page     nothing that comes back is put on the page as markup; the page names the terms and the way without a wallet
// Negative controls at the end. No network. node tools/walletpay-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf, BASE } from './omega-kit.mjs';
const PAYER = '0x1111111111111111111111111111111111111111', TX = `0x${'ab'.repeat(32)}`, sent = [], b64 = (s) => Buffer.from(s, 'utf8').toString('base64'), unb64 = (s) => Buffer.from(s, 'base64').toString('utf8');
noNetwork((u, o) => { const k = /facilitator\.payai\.network\/(verify|settle)/.exec(u)?.[1]; if (!k) return null; sent.push([k, JSON.parse(o.body)]); return new Response(JSON.stringify(k === 'verify' ? { isValid: true, payer: PAYER } : { success: true, transaction: TX.replace(/..$/, String(sent.length % 90 + 10)), network: 'eip155:8453', payer: PAYER }), { headers: { 'content-type': 'application/json' } }); });
const W = await import('../node/walletpay.mjs'), { createLedger } = await import('../node/ledger.mjs'), { payConfig } = await import('../node/pay.mjs'), marePay = new Function(`${W.WALLET_JS}; return marePay;`)();
const nodeNew = async () => { const ledger = createLedger({}), pay = payConfig({}), N = await nodeOf({ cfg: { ledger, pay } }); return { N, ledger, pay }; };
// a wallet that signs what it is given, and what it was asked
const wallet = (o = {}) => { const w = { asked: [], chain: '0x1', async request({ method, params }) { w.asked.push([method, params]); if (o.no && method === 'eth_signTypedData_v4') throw Object.assign(new Error('no'), { code: 4001 }); return method === 'eth_requestAccounts' ? [PAYER] : method === 'eth_chainId' ? w.chain : method === 'wallet_switchEthereumChain' ? ((w.chain = params[0].chainId), null) : `0x${'cd'.repeat(65)}`; } }; return w; };
let nonce = 0; const run = async (N, door, values, o = {}) => { const eth = 'eth' in o ? o.eth : wallet(o), said = [], O = { own: o.own, origin: BASE, chain: W.WALLETPAY.chain, usdc: W.WALLETPAY.usdc, most: W.WALLETPAY.most, eth, say: (m) => said.push(m), now: Date.now, random: (n) => Array.from({ length: n }, () => (nonce = (nonce * 31 + 7) % 251)), b64, unb64, agree: async (t) => { O.terms = t; return o.agree ?? true; },
  fetch: async (u, i) => { const x = new URL(u); const h = new Headers(i.headers).get('payment-signature') || new Headers(i.headers).get('x-payment'); if (h) O.header = JSON.parse(unb64(h)); if (o.other) { const r = await N.ask(x.pathname + x.search, { method: i.method, headers: i.headers, ua: 'Mozilla/5.0 (Macintosh) Safari/605' }), t = JSON.parse(unb64(r.h.get('payment-required'))); o.other(t.accepts[0]); return new Response('{}', { status: 402, headers: { 'payment-required': b64(JSON.stringify(t)) } }); } const r = await N.ask(x.pathname + x.search, { method: i.method, headers: i.headers, ua: 'Mozilla/5.0 (Macintosh) Safari/605' }); return new Response(r.x, { status: r.s, headers: r.h }); } }; const r = await marePay(door, values, O).then((x) => ({ ok: x }), (e) => ({ bad: String(e.message), code: e.code })); return { ...r, eth, said, O }; };
const D = Object.fromEntries(W.walletDoors(BASE).map((d) => [d.id, d])), signed = (x) => JSON.parse(x.eth.asked.find(([m]) => m === 'eth_signTypedData_v4')?.[1][1] || 'null');

say('way');
await proof('price, consent, one signature, the answer and its receipt; the wallet is brought to Base first', async () => {
  const { N, ledger, pay } = await nodeNew(); sent.length = 0; const x = await run(N, D.route, { q: 'translate a contract from German to English' }); assert.equal(x.ok?.status, 200, x.bad); assert.match(x.ok.receipt.transaction, /^0x[0-9a-f]{64}$/); assert.equal(x.ok.usd, 0.01); assert.equal(JSON.parse(x.ok.text).count >= 0, true); assert.deepEqual(x.eth.asked.map(([m]) => m), ['eth_requestAccounts', 'eth_chainId', 'wallet_switchEthereumChain', 'eth_signTypedData_v4']); assert.equal(x.eth.chain, '0x2105'); assert.equal(x.O.terms.usd, 0.01); assert.equal(x.O.terms.to, pay.payTo);
  assert.deepEqual(sent.map(([k]) => k), ['verify', 'settle']); assert.equal(ledger.mem.sales.filter((s) => s.status === 'settled').length, 1);
});
await proof('what is signed is the sum and the receiver of the door and no more, good for minutes, with a new number each time; the terms for the catalogues go along', async () => {
  const { N, pay } = await nodeNew(); sent.length = 0; const a = await run(N, D.route, { q: 'one' }), b = await run(N, D.route, { q: 'two' }), s = signed(a); assert.equal(s.primaryType, 'TransferWithAuthorization'); assert.equal(s.domain.chainId, 8453); assert.equal(s.domain.verifyingContract.toLowerCase(), W.WALLETPAY.usdc); assert.equal(s.message.value, '10000'); assert.equal(s.message.to, pay.payTo); assert.equal(s.message.from, PAYER);
  const now = Date.now() / 1000; assert.ok(Number(s.message.validBefore) - now <= 601 && Number(s.message.validBefore) > now); assert.match(s.message.nonce, /^0x[0-9a-f]{64}$/); assert.notEqual(s.message.nonce, signed(b).message.nonce); const p = sent[0][1].paymentPayload; assert.equal(p.x402Version, 2); assert.deepEqual(p.payload.authorization, s.message); assert.ok(p.extensions?.bazaar?.info?.input, 'the catalogue learns how the door is called'); assert.ok(a.O.header.extensions?.bazaar?.info?.input, 'the wallet sends the terms along, also to a till that adds nothing by itself (ours does since 3.269)'); assert.equal(a.eth.asked.filter(([m]) => /sign|send|approve/i.test(m)).length, 1);
});
say('refused');
await proof('another coin, another network, a price above the ceiling or a receiver that is none: the wallet is never asked', async () => {
  const { N } = await nodeNew(); for (const other of [(a) => { a.asset = `0x${'2'.repeat(40)}`; }, (a) => { a.network = 'eip155:1'; }, (a) => { a.amount = '1000001'; }, (a) => { a.amount = '0'; }, (a) => { a.payTo = 'somebody'; }, (a) => { a.scheme = 'upto'; }]) { const x = await run(N, D.route, { q: 'x' }, { other }); assert.ok(x.bad, other.toString()); assert.deepEqual(x.eth.asked, []); assert.ok(!x.O.signed); }
});
await proof('a no of the person signs nothing, a no of the wallet sends nothing, and without a wallet the page says so', async () => {
  const { N, ledger } = await nodeNew(); sent.length = 0; const a = await run(N, D.route, { q: 'x' }, { agree: false }); assert.deepEqual(a.ok, { stopped: true }); assert.deepEqual(a.eth.asked, []); const b = await run(N, D.route, { q: 'x' }, { no: true }); assert.equal(b.code, 4001); const c = await run(N, D.route, { q: 'x' }, { eth: null }); assert.match(c.bad, /No wallet was found/); assert.deepEqual(sent, []); assert.equal(ledger.mem.sales.filter((s) => /settled|pending|unverified/.test(s.status)).length, 0);
});
say('books');
await proof('a try of whoever runs the sea is a test from its first line on: no sum of the till, no reserve, no session; the same call of a stranger is a sale', async () => {
  const { N, ledger } = await nodeNew(), x = await run(N, D.route, { q: 'own try' }, { own: true }); assert.equal(x.ok?.status, 200, x.bad); const s = ledger.mem.sales[0]; assert.equal(s.status, 'test'); assert.match(s.tx, /^0x/); const fu = (await N.ask('/funnel.json', { accept: 'application/json' })).x, fj = typeof fu === 'string' ? JSON.parse(fu) : fu; assert.deepEqual([fj.paid, fj.paid_usd, fj.tests?.route], [{}, '0.000000', 1], '(since 3.267) the public count of paid doors knows a try from a sale'); let t = await ledger.treasury(); assert.deepEqual([t.total_count, t.total_usd, t.today_count], [0, 0, 0]); const r = (await N.ask('/pearls/reserve.json')).j; assert.ok(!(Number(r?.payments) > 0), 'the reserve was filled by a test');
  const all = []; ledger.listen((what, row) => all.push([what, row.status])); await run(N, D.route, { q: 'own again' }, { own: true }); assert.ok(all.length && all.every(([, v]) => v === 'test'), JSON.stringify(all)); await run(N, D.route, { q: 'a stranger' }); t = await ledger.treasury(); assert.deepEqual([t.total_count, t.total_usd], [1, 0.01]);
});
say('every door once');
await proof('the round buys one call at each door with one signature each, all as tests, stops at a no, and pays nothing when a price is not the one on the page', async () => {
  const mareRound = new Function(`${W.WALLET_JS}; return mareRound;`)(), { N, ledger } = await nodeNew(), doors = W.walletDoors(BASE), O = (o = {}) => ({ origin: BASE, chain: W.WALLETPAY.chain, usdc: W.WALLETPAY.usdc, most: W.WALLETPAY.most, eth: wallet(o), say: () => {}, now: Date.now, random: (n) => Array.from({ length: n }, () => (nonce = (nonce * 31 + 7) % 251)), b64, unb64, fetch: async (u, i) => { const x = new URL(u), r = await N.ask(x.pathname + x.search, { method: i.method, headers: i.headers, ua: 'Mozilla/5.0 (Macintosh) Safari/605' }); return new Response(r.x, { status: r.s, headers: r.h }); } });
  assert.ok(doors.every((d) => d.round && Object.keys(d.round).every((k) => d.fields.some(([f]) => f === k)))); const o = O(), seen = [], out = await mareRound(doors, o, (x) => seen.push(x)); assert.equal(out.length, doors.length); assert.deepEqual(seen, out); assert.equal(o.eth.asked.filter(([m]) => m === 'eth_signTypedData_v4').length, doors.length); assert.ok(out.find((x) => x.door === 'route').ok, JSON.stringify(out));
  assert.ok(ledger.mem.sales.length >= 1 && ledger.mem.sales.every((s) => s.status === 'test'), JSON.stringify(ledger.mem.sales.map((s) => s.status))); assert.equal((await ledger.treasury()).total_count, 0);
  const no = await mareRound(doors, O({ no: true }), () => {}); assert.deepEqual(no.map((x) => x.says), ['you said no in the wallet']); const p = O(), dear = await mareRound([{ ...doors[0], usd: 0.5 }], p, () => {}); assert.match(dear[0].says, /price has changed/); assert.deepEqual(p.eth.asked, []);
});
say('page');
await proof('a page for a person, the doors as data for a program, and markup in an answer stays text', async () => {
  const { N } = await nodeNew(), h = await N.ask('/pay/wallet', { accept: 'text/html', ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15' }); assert.equal(h.s, 200); assert.match(h.x, /<h1>Pay one call with your wallet<\/h1>/); for (const w of ['No network fee for you', 'exactly this sum', 'the right to withdraw ends when it is here', '/de/widerruf#en', '/terms#s5a', '/impressum', '/c/micro', '/pay/howto', 'x-mare-own']) assert.ok(h.x.includes(w), w); const js = h.x.slice(h.x.lastIndexOf('<script>') + 8, h.x.lastIndexOf('</script>')); new Function(js); assert.ok(!/innerHTML|insertAdjacentHTML|document\.write|eval\(|approve/i.test(js)); assert.ok(!/<\/script/i.test(js));
  const j = (await N.ask('/pay/wallet')).j; assert.deepEqual(j.doors.map((d) => d.id), ['read', 'route', 'check', 'deal', 'pack', 'answer', 'claims', 'seller', 'preflight', 'customers', 'customers-ten', 'pick', 'swarm', 'ask-agents']); assert.ok(j.doors.every((d) => d.usd > 0 && d.asks_for.length)); for (const d of W.walletDoors(BASE)) { const r = await N.ask(`${d.path}?${d.fields.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`, { method: d.method }); assert.equal(r.s, 402, d.id); const t = JSON.parse(unb64(r.h.get('payment-required'))).accepts[0]; assert.equal(Number(t.amount) / 1e6, d.usd, `${d.id}: the page names another price than the door`); }
});

const P = 'node/walletpay.mjs';
await finish('walletpay-proof.mjs', [
  ['the round stands as sales', P, '{ ...o, own: true, agree:', '{ ...o, agree:'],
  ['the round takes any price', P, 'agree: async (t) => t.usd === d.usd', 'agree: async () => true'],
  ['the wallet is asked before the person', P, "if (!(await o.agree({ usd: Number(t.amount) / 1e6, to: t.payTo, seconds: t.maxTimeoutSeconds || 300 }))) return { stopped: true };", ''],
  ['any coin will do', P, " && String(a.asset).toLowerCase() === o.usdc);", ');'],
  ['any sum will do', P, " || Number(t.amount) > o.most)", ')'],
  ['the same number each time', P, "Array.from(o.random(32), (x) => x.toString(16).padStart(2, '0')).join('')", "'11'.repeat(32)"],
  ['good for a year', P, 'Math.min(600, t.maxTimeoutSeconds || 300)), nonce', '31536000), nonce'],
  ['the catalogues learn nothing', P, "...(terms.extensions ? { extensions: terms.extensions } : {})", ''],
  ['a try counts as paid in the funnel', 'node/core.mjs', '!!r?.sale?.own', 'false'],
  ['an own try is a sale', 'node/core.mjs', "ledger = ctx.tried ? testTill(ledgerOf(cfg)) : ", 'ledger = '],
  ['the settlement of a try counts after all', 'node/core.mjs', "...(p?.status ? { status: 'test' } : {}) })", '})'],
]);
