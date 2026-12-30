// Mare Liberum · work of one cent and more, paid in a dollar coin on Tempo (since 30 December 2026). The Machine Payments Protocol (node/mpp.mjs) with the method "tempo", intent "charge"
// (github.com/tempoxyz/mpp-specs, draft-tempo-charge-00). Why: read on the chain on 30 December 2026, 2,281 wallets made 16,367 such payments in one day, half of them of exactly one cent, and none of them
// could buy here: a card starts at 50 cents and x402 here takes USDC on Base only.
//   the offer    one challenge for each coin beside the terms of x402 (WWW-Authenticate: Payment …). Stateless: its id is an HMAC over realm, method, request and expiry
//   the payment  either the signed transfer itself (type "transaction": the sea sends it on) or the hash of one the caller sent (type "hash"). Both count only when the chain says so: the receipt
//                holds a TransferWithMemo of exactly this coin and sum to the wallet of the sea, and its memo carries the mark of this very challenge. So nobody pays with the transfer of somebody else
//   the order    a signed transfer lives 25 seconds, many answers take as long: here the payment is taken first and the work follows. What is wrong with the order is said before. Work that fails
//                leaves the payment with its payer: the same Authorization header works again for a day, with another question as well, and nothing more is taken
//   once         one challenge buys one answer; an answer that got lost on its way is given again for an hour to the same call
//   the fee      is paid by the payer in his coin (0.00002 USD on that day). The sea signs nothing here and holds no key for it: the coins land in the wallet that is named at every other door
// Switch: MARE_TEMPO=off, and every switch that lets the till rest. A leaf: no imports of the big modules.
import { randomBytes } from 'node:crypto';
import { MPP, mppCredential, mppEcho, mppKey, mppProblem, mppSeal } from './mpp.mjs';
import { keccak256 } from './evm.mjs';

export const TEMPO = Object.freeze({ chainId: 4217, method: 'tempo', least: 1000, ttlSec: MPP.ttlSec, keepSec: 86_400, tries: 5, waitMs: 20_000, askMs: 700, most: 16_384,
  rpcs: Object.freeze(['https://rpc.tempo.xyz']), coins: Object.freeze([Object.freeze({ id: 'USDC.e', address: '0x20C000000000000000000000b9537d11c60E8b50' }), Object.freeze({ id: 'OUSD', address: '0x20c0000000000000000000006a37da5c996874be' })]) });
const hex = (b) => Buffer.from(b).toString('hex'), kek = (s) => hex(keccak256(Buffer.from(s))), low = (s) => String(s || '').toLowerCase(), iso = (ms) => new Date(ms).toISOString();
export const MEMO_TOPIC = `0x${kek('TransferWithMemo(address,address,uint256,bytes32)')}`, MEMO_SELECTOR = kek('transferWithMemo(address,uint256,bytes32)').slice(0, 8);
const ADDR = /^0x[0-9a-f]{40}$/i, HASH = /^0x[0-9a-f]{64}$/i, RAW = /^0x7[68](?:[0-9a-f]{2})+$/i, MARK = kek('mpp').slice(0, 8);
// the memo of 32 bytes: the mark of the protocol, version 1, ten bytes of the server's name, ten of the client's (anybody), seven of the challenge
export const memoOf = (realm, id, client = '') => `0x${MARK}01${kek(realm).slice(0, 20)}${client ? kek(client).slice(0, 20) : '0'.repeat(20)}${kek(id).slice(0, 14)}`;
export const memoFits = (memo, realm, id) => { const m = low(memo), w = memoOf(realm, id); return m.length === 66 && m.slice(0, 32) === w.slice(0, 32) && m.slice(52) === w.slice(52); };

// one item of RLP, read without trust: → [value, where the next begins]; a list is an array
export function unrlp(b, i = 0, deep = 0) {
  const p = b[i], long = (n, at) => { const l = Number(`0x${hex(b.subarray(at, at + n)) || '0'}`); if (!Number.isSafeInteger(l)) throw new Error('rlp'); return l; }; if (p === undefined || deep > 8) throw new Error('rlp');
  const cut = (s, e) => { if (e > b.length) throw new Error('rlp'); return [b.subarray(s, e), e]; }; if (p < 0x80) return cut(i, i + 1); if (p < 0xb8) return cut(i + 1, i + 1 + p - 0x80); if (p < 0xc0) { const n = p - 0xb7; return cut(i + 1 + n, i + 1 + n + long(n, i + 1)); }
  let s = i + 1, e = s + p - 0xc0; if (p >= 0xf8) { const n = p - 0xf7; e = i + 1 + n + long(n, i + 1); s = i + 1 + n; } if (e > b.length) throw new Error('rlp'); const out = []; while (s < e) { const [v, x] = unrlp(b, s, deep + 1); out.push(v); s = x; } if (s !== e) throw new Error('rlp'); return [out, e];
}
// what a signed transfer would pay, read from its bytes before it is sent on: → { chainId, pays: [{ coin, to, amount, memo }], until } or null
export function readTransfer(raw) {
  if (!RAW.test(String(raw)) || raw.length > TEMPO.most) return null; const n = (x) => BigInt(`0x${hex(x) || '0'}`);
  try { const [t] = unrlp(Buffer.from(raw.slice(4), 'hex')); if (!Array.isArray(t) || !Array.isArray(t[4])) return null;
    return { chainId: Number(n(t[0])), until: Number(n(t[8])), pays: t[4].map((c) => { const d = hex(c[2]); return d.slice(0, 8) === MEMO_SELECTOR && d.length === 200 ? { coin: `0x${hex(c[0])}`, to: `0x${d.slice(32, 72)}`, amount: BigInt(`0x${d.slice(72, 136)}`), memo: `0x${d.slice(136, 200)}` } : null; }).filter(Boolean) }; } catch { return null; }
}

// how it stands in the description of the interface, as the catalogues of the protocol read it (x-payment-info: price and protocols for x402scan and MPPscan, offers for the discovery of mpp.dev)
export const tempoOn = () => !/^off$/i.test(process.env.MARE_TEMPO || '');
export function payInfo(micro, more = []) {
  const here = micro >= TEMPO.least && tempoOn() ? { method: TEMPO.method, intent: 'charge', currency: TEMPO.coins[0].address } : null;
  return { price: { mode: 'fixed', currency: 'USD', amount: (micro / 1e6).toFixed(2) }, protocols: [{ x402: {} }, ...(here ? [{ mpp: here }] : []), ...more], ...(here ? { offers: [{ ...here, amount: String(micro) }] } : {}) };
}
// the tills of one door behind one face: every offer stands in the same header, and a credential goes to the till of its method
export function tillsOf(card, tempo) {
  const of = (c) => (c?.challenge?.method === TEMPO.method ? tempo : card);
  return { takes: (d) => card.takes(d) || tempo.takes(d), offer: (d) => [tempo.offer(d), card.offer(d)].filter(Boolean).join(', ') || null, has: (headers) => mppCredential(headers.get('authorization')), sale: (o) => of(o.cred).sale(o), tempo };
}

// (since 3.288) the older doors with a 402 of their own (the paid read, its list, the check, the pack, the deal check): the offer goes into the header of their answer, and who pays that way gets the work
// they do for a key. run: that work, { answer } or { res }, the answer that says why not
const SHOWN = 'www-authenticate,payment-receipt,x-payment-protocol';
export function coinBeside(till, { json, hdr }) {
  const shown = (h) => ({ ...h, 'access-control-expose-headers': [h['access-control-expose-headers'], SHOWN].filter(Boolean).join(',') });
  const dress = (r, d) => { const o = till.offer(d); if (o) { r.headers.set('www-authenticate', o); r.headers.set('x-payment-protocol', 'x402, mpp'); r.headers.set('access-control-expose-headers', shown(Object.fromEntries(r.headers))['access-control-expose-headers']); } return r; };
  const works = (run) => async () => ({ deliver: async () => { const x = await run(); if (x?.answer) return x.answer; const j = await x?.res?.json().catch(() => null); throw Object.assign(new Error(String(j?.error?.message || 'the work failed here.').replace(' The probe call was given back.', '')), { status: x?.res?.status, code: j?.error?.code }); } });
  // → the answer to a call that carries such a payment, or null
  async function serve(d, { headers, run, lacks, own, asked, slow }) {
    const cred = mppCredential(headers.get('authorization')); if (!cred || !till.takes(d)) return null; const wait = slow?.(); if (wait) return wait; const s = await till.sale({ d, cred, make: works(run), lacks, own, asked });
    if (s.refuse) return dress(json(s.refuse, 402, hdr), d); if (s.wrong) return json({ error: { code: 'INVALID_ARGUMENT', message: `${s.wrong}. Nothing was taken${s.held ? ' for this call; your payment still waits for its answer: call again with the same Authorization header' : ''}.` } }, 400, hdr); const h = shown({ ...hdr, 'payment-receipt': s.receipt });
    if (s.failed) return json({ error: { code: s.failed.code || 'UNAVAILABLE', message: `${s.failed.message} Your payment stays yours: call this door again with the same Authorization header within a day, with another order as well, and nothing more is taken.` }, paid: s.paid }, Number(s.failed.status) || 502, h);
    return json({ ...s.answer, paid: s.paid }, 200, h);
  }
  return { dress, serve };
}

const BUSY = new Map(); // calls with one payment at the same moment, across the requests of this node
export function createTempoSale({ kv, realm, payTo = null, challengeSecret = null, call, now = () => Date.now(), off = () => false, sold = () => {}, sleep = (ms) => new Promise((r) => { setTimeout(r, ms).unref?.(); }) } = {}) {
  const key = mppKey(challengeSecret), open = () => !!(key && call && ADDR.test(String(payTo || ''))) && !off() && tempoOn(), what = (d) => `Mare Liberum: ${d.noun}`;
  const takes = (d) => Number(d?.micro) >= TEMPO.least && open();
  // the number of its own in every request keeps two challenges of the same second apart
  const request = (d, coin) => ({ amount: String(d.micro), currency: coin.address, description: what(d), externalId: `mare_${randomBytes(12).toString('base64url')}`, recipient: payTo, methodDetails: { chainId: TEMPO.chainId } });
  const offer = (d) => (takes(d) ? TEMPO.coins.map((c) => mppSeal({ realm, key, method: TEMPO.method, now: now(), ttlSec: TEMPO.ttlSec, request: request(d, c) }).header).join(', ') : null);
  const no = (problem, detail) => ({ refuse: mppProblem(problem, detail) });

  // the word of the chain on one transfer: → the payer, null (not in a block yet) or false (it is there and does not pay this)
  async function paid(hash, want) {
    const r = await call('eth_getTransactionReceipt', [hash]); if (!r) return null; if (r.status !== '0x1') return false;
    const l = (r.logs || []).find((x) => low(x.address) === low(want.coin) && low(x.topics?.[0]) === MEMO_TOPIC && low(`0x${String(x.topics[2]).slice(-40)}`) === low(payTo) && BigInt(String(x.data).slice(0, 66)) === want.amount && memoFits(x.topics[3], realm, want.id));
    return l ? low(`0x${l.topics[1].slice(-40)}`) : false;
  }
  // the payment of a credential, taken once: → { hash, payer } or { refuse }
  async function take(p, want, expired) {
    let hash = null; const late = no('invalid-challenge', 'the challenge expired; take the fresh one');
    if (p.type === 'hash') { hash = low(p.hash); if (!HASH.test(hash)) return no('malformed-credential', 'payload.hash is not the hash of a transaction'); }
    else if (p.type === 'transaction') {
      const raw = String(p.signature || ''), t = readTransfer(raw); if (!t) return no('malformed-credential', 'payload.signature is not a signed Tempo transaction'); if (t.chainId !== TEMPO.chainId) return no('verification-failed', `the transfer is for another chain (${t.chainId}, asked was ${TEMPO.chainId})`);
      if (!t.pays.some((x) => low(x.coin) === low(want.coin) && low(x.to) === low(payTo) && x.amount === want.amount && memoFits(x.memo, realm, want.id))) return no('verification-failed', 'the signed transfer does not pay this: it takes transferWithMemo of exactly the coin and the amount of the challenge to its recipient, with the memo of the protocol for this challenge');
      hash = `0x${hex(keccak256(Buffer.from(raw.slice(2), 'hex')))}`; const there = await paid(hash, want).catch(() => null); if (there === false) return no('verification-failed', 'this transfer did not go through on the chain; nothing arrived'); if (there) return { hash, payer: there }; if (expired) return late;
      try { await call('eth_sendRawTransaction', [raw]); } catch (e) { const m = String(e?.message || e); if (!/known|already/i.test(m)) { const again = await paid(hash, want).catch(() => null); return again ? { hash, payer: again } : no('verification-failed', `the chain did not take the transfer: ${m.replace(/^eth_sendRawTransaction: /, '').slice(0, 160)}. Nothing was given and nothing was taken.`); } }
    } else return no('malformed-credential', 'payload.type is "transaction" (the signed transfer) or "hash" (one you sent)');
    const until = now() + TEMPO.waitMs; for (;;) { const r = await paid(hash, want).catch(() => null); if (r) return { hash, payer: r }; if (r === false) return no('verification-failed', 'the transfer of this hash does not pay this challenge: coin, amount, recipient and memo have to fit'); if (expired) return late; if (now() >= until) return no('verification-failed', 'the transfer is not in a block yet. Call again with the same Authorization header: as soon as it is there, it counts'); await sleep(TEMPO.askMs); }
  }

  async function run({ d, cred, make, own, asked, lacks }) {
    if (!takes(d)) return no('invalid-challenge', 'this door takes no coin on Tempo'); if (cred.problem) return no(cred.problem, 'the credential is not base64url JSON with challenge and payload');
    const v = mppEcho(cred, { key, now: now(), realm, method: TEMPO.method }); if (v.problem) return no(v.problem, v.detail); const r = v.request, coin = TEMPO.coins.find((c) => low(c.address) === low(r?.currency));
    if (!coin || r.amount !== String(d.micro) || low(r.recipient) !== low(payTo) || r.methodDetails?.chainId !== TEMPO.chainId) return no('invalid-challenge', 'the amount, the coin or the recipient is not this door\'s');
    const ck = `mpp:ch:${v.challenge.id}`; let had = await kv.get(ck); if (had?.answer) return asked && had.asked === asked ? { answer: had.answer, receipt: had.receipt, paid: { ...had.paid, again: 'the same answer once more; nothing was taken for it' } } : no('invalid-challenge', 'this challenge was used before; take the fresh one');
    if (lacks) return { wrong: lacks, held: !!had?.hash };
    if (!had?.hash) {
      const t = await take(cred.payload, { coin: coin.address, amount: BigInt(d.micro), id: v.challenge.id }, v.expired); if (t.refuse) return t;
      had = { at: iso(now()), hash: t.hash, payer: t.payer, coin: coin.id, tries: 0 }; await kv.set(ck, had, TEMPO.keepSec); sold({ id: `mpp:tempo:${t.hash}`, micro: d.micro, door: d.id, own, payer: t.payer });
    } else if (had.tries >= TEMPO.tries) return no('invalid-challenge', `the work for this payment failed ${TEMPO.tries} times; write to the address in the imprint with the hash ${had.hash}, and it is given back`);
    const receipt = Buffer.from(JSON.stringify({ method: TEMPO.method, reference: had.hash, status: 'success', timestamp: had.at.replace(/\.\d{3}Z$/, 'Z') })).toString('base64url'), paid1 = { status: 'settled', method: 'tempo (MPP)', amount_usd: (d.micro / 1e6).toFixed(2), coin: had.coin, reference: had.hash };
    let answer; try { answer = await (await make()).deliver({ id: `mpp:tempo:${had.hash}`, own, payer: had.payer }); } catch (e) { await kv.set(ck, { ...had, tries: had.tries + 1 }, TEMPO.keepSec); return { failed: e, receipt, paid: paid1 }; }
    await kv.set(ck, { ...had, answer, receipt, paid: paid1, asked }, 3600); return { answer, receipt, paid: paid1 };
  }
  // two calls with one payment at the same moment are one: the second waits for the first and then sees what it left
  async function sale(o) { const id = String(o.cred?.challenge?.id || ''), before = BUSY.get(id) || Promise.resolve(), mine = before.catch(() => {}).then(() => run(o)); BUSY.set(id, mine); try { return await mine; } finally { if (BUSY.get(id) === mine) BUSY.delete(id); } }
  return { takes, offer, sale, open };
}
