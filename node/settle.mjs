// Mare Liberum · the sea settles by itself where the facilitator does not (since 29 December 2026). PayAI settles for a seller without an account until the 1,000 credits of its wallet are used up, 1.33 for each payment on Base
// (docs.payai.network, read that day): after some 750 payments nothing more is sold here, and a facilitator that is down sells nothing either. At one cent a call that is a day of one good customer.
//   when     only when the facilitator gives no verdict, or takes a good payment and then cannot settle for a reason of its own. Its no to a payment stays a no
//   verify   the transfer is tried on the chain without being sent, as the wallet of the sea would send it: a wrong signature, a used number, an empty wallet, a wrong time revert there
//   settle   the payments of one moment go out in one transaction (Multicall3; each may fail alone), so one wallet carries dozens a second. What arrived is what the chain wrote down (AuthorizationUsed), nothing else
//   once     the number of a payment works once on the chain: sent by two hands it moves money once, and a payment the facilitator did settle after all is found there and counts as settled
//   the fee  is paid in ETH by the wallet of the payouts; when it holds too little for a bundle this lane takes nothing, and the caller hears it before anything was taken
// Switch: MARE_TILL_OWN=off, or "settle" among the doors at rest of immune:policy.
import { keccak256 } from './evm.mjs';
import { USDC_BASE } from './pricing.mjs';
import { nextNonce, sentNonce, walletLine } from './payout.mjs';

export const SETTLE = Object.freeze({ multicall: '0xcA11bde05977b3631167028862bE2a173976CA11', chainId: 8453, most: 40, air: 8, gatherMs: 350, gasEach: 110_000n, gasSmart: 400_000n, gasBase: 60_000n, waitMs: 45_000, askMs: 700, room: 3n });
const hex = (b) => Buffer.from(b).toString('hex'), sel = (sig) => hex(keccak256(Buffer.from(sig))).slice(0, 8), word = (x) => (typeof x === 'string' ? x.replace(/^0x/, '').toLowerCase() : BigInt(x).toString(16)).padStart(64, '0'), bytes = (h) => { const x = h.replace(/^0x/, ''); return `${word(x.length / 2)}${x.padEnd(Math.ceil(x.length / 64) * 64, '0')}`; };
export const SELECTORS = Object.freeze({ transfer: sel('transferWithAuthorization(address,address,uint256,uint256,uint256,bytes32,uint8,bytes32,bytes32)'), smart: sel('transferWithAuthorization(address,address,uint256,uint256,uint256,bytes32,bytes)'), used: sel('authorizationState(address,bytes32)'), many: sel('aggregate3((address,bool,bytes)[])') });
export const USED_TOPIC = `0x${hex(keccak256(Buffer.from('AuthorizationUsed(address,bytes32)')))}`;
const HEX = /^0x(?:[0-9a-f]{2})+$/i, ADDR = /^0x[0-9a-f]{40}$/i, NUM = /^0x[0-9a-f]{64}$/i;

// the call that moves one signed payment: a signature of 65 bytes is taken apart, a longer one (a smart wallet) goes whole
export function transferCall(p) {
  const a = p?.payload?.authorization, s = String(p?.payload?.signature || ''); if (!a || !HEX.test(s) || !ADDR.test(String(a.from)) || !ADDR.test(String(a.to)) || !NUM.test(String(a.nonce))) return null; let head; try { head = `${word(a.from)}${word(a.to)}${word(BigInt(a.value))}${word(BigInt(a.validAfter ?? 0))}${word(BigInt(a.validBefore))}${word(a.nonce)}`; } catch { return null; }
  if (s.length === 132) { let v = parseInt(s.slice(130), 16); if (v < 27) v += 27; return { data: `0x${SELECTORS.transfer}${head}${word(v)}${s.slice(2, 66)}${s.slice(66, 130)}`, gas: SETTLE.gasEach, from: String(a.from).toLowerCase(), nonce: String(a.nonce).toLowerCase() }; }
  return { data: `0x${SELECTORS.smart}${head}${word(7 * 32)}${bytes(s)}`, gas: SETTLE.gasSmart, from: String(a.from).toLowerCase(), nonce: String(a.nonce).toLowerCase() };
}
// many calls in one: aggregate3((target, allowFailure, callData)[])
export function manyCall(target, calls) {
  const parts = calls.map((c) => `${word(target)}${word(1)}${word(96)}${bytes(c.data)}`), at = []; let o = calls.length * 32; for (const x of parts) { at.push(word(o)); o += x.length / 2; }
  return `0x${SELECTORS.many}${word(32)}${word(calls.length)}${at.join('')}${parts.join('')}`;
}
const reason = (e) => { const m = String(e?.message || e); return /used or canceled/i.test(m) ? 'authorization_used' : /exceeds balance/i.test(m) ? 'insufficient_funds' : /invalid signature/i.test(m) ? 'invalid_signature' : /expired/i.test(m) ? 'authorization_expired' : /not yet valid/i.test(m) ? 'authorization_not_yet_valid' : /revert/i.test(m) ? 'transfer_reverts' : null; };

const UNBORN = /(?:6492){16}$/, FINAL = new Set(['insufficient_funds', 'authorization_used', 'authorization_expired', 'invalid_signature']);

export function createOwnTill({ wallet = null, call, rest = () => false, now = () => Date.now(), log = () => {}, usdc = USDC_BASE, sleep = (ms) => new Promise((r) => { setTimeout(r, ms).unref?.(); }) } = {}) {
  const off = () => !wallet?.address || !wallet.sign || /^off$/i.test(process.env.MARE_TILL_OWN || '') || !!rest(), line = []; let pumping = null, purse = { at: 0, eth: 0n, fee: 0n };
  const fees = async () => { const block = await call('eth_getBlockByNumber', ['latest', false]), base = BigInt(block?.baseFeePerGas || '0x0'), tip = BigInt(await call('eth_maxPriorityFeePerGas', []).catch(() => '0xf4240')); return { tip, max: base * 2n + tip }; };
  // enough ETH for three payments of this kind at the fee of the moment, looked at once in twenty seconds
  const covered = async () => { if (now() - purse.at > 20_000) { const [eth, f] = await Promise.all([call('eth_getBalance', [wallet.address, 'latest']), fees()]); purse = { at: now(), eth: BigInt(eth), fee: f.max }; } return purse.eth >= purse.fee * (SETTLE.gasBase + SETTLE.gasEach * SETTLE.room); };
  const usedUp = async (t) => BigInt(await call('eth_call', [{ to: usdc, data: `0x${SELECTORS.used}${word(t.from)}${word(t.nonce)}` }, 'latest'])) === 1n;

  async function verify(pay, terms) {
    if (off()) return null; const t = transferCall(pay?.payload); if (!t) return { isValid: false, invalidReason: 'invalid_payload' }; const a = pay.payload.payload.authorization;
    if (String(a.to).toLowerCase() !== String(terms.payTo).toLowerCase() || BigInt(a.value) !== BigInt(terms.atomic)) return { isValid: false, invalidReason: 'another wallet or another sum' }; if (!(await covered())) return null;
    try { await call('eth_call', [{ from: wallet.address, to: usdc, data: t.data }, 'latest']); return { isValid: true, payer: a.from }; } catch (e) { const why = reason(e); return why ? { isValid: false, invalidReason: why } : null; }
  }
  // (since 30 December 2026) a look at the chain before any work is done for a payment (node/pay.mjs lookFirst): the transfer is tried and not sent. It moves nothing, asks no facilitator and needs neither ETH nor our wallet.
  // Only a no that stays a no counts here: an empty wallet, a used number, a time that has run out, a signature that is none. Everything else is left to who verifies the payment, also the signature of a smart wallet that is not on the chain yet (ERC-6492)
  async function look(pay) {
    const t = transferCall(pay?.payload); if (!t || UNBORN.test(String(pay.payload.payload.signature))) return null;
    try { await call('eth_call', [{ from: wallet?.address || pay.payload.payload.authorization.to, to: usdc, data: t.data }, 'latest']); return { isValid: true }; } catch (e) { const why = reason(e); return FINAL.has(why) ? { isValid: false, invalidReason: why } : null; }
  }
  // one bundle: signed and sent in the line of the wallet, so that a payout and a bundle never take the same number; the wait for the block stands outside of it
  async function bundle(items) {
    const data = items.length === 1 ? items[0].t.data : manyCall(usdc, items.map((x) => x.t)), to = items.length === 1 ? usdc : SETTLE.multicall, gas = SETTLE.gasBase + items.reduce((m, x) => m + x.t.gas, 0n);
    const tx = await walletLine(wallet.address, async () => { const f = await fees(), nonce = nextNonce(wallet.address, Number(BigInt(await call('eth_getTransactionCount', [wallet.address, 'pending'])))), signed = wallet.sign({ chainId: SETTLE.chainId, nonce, maxPriorityFeePerGas: f.tip, maxFeePerGas: f.max, gas, to, data }); try { await call('eth_sendRawTransaction', [signed.raw]); } catch (e) { if (!/already known/i.test(String(e?.message))) throw e; } sentNonce(wallet.address, nonce); return signed; });
    purse.at = 0; const until = now() + SETTLE.waitMs; let rc = null; while (!rc && now() < until) { await sleep(SETTLE.askMs); rc = await call('eth_getTransactionReceipt', [tx.hash]).catch(() => null); if (!rc) await call('eth_sendRawTransaction', [tx.raw]).catch(() => null); }
    if (!rc) throw new Error('the bundle is not in a block yet');
    const there = new Set((rc.logs || []).filter((l) => l.topics?.[0]?.toLowerCase() === USED_TOPIC && String(l.address).toLowerCase() === usdc.toLowerCase()).map((l) => `0x${l.topics[1].slice(-40)}|${l.topics[2]}`.toLowerCase()));
    for (const x of items) { if (there.has(`${x.t.from}|${x.t.nonce}`)) x.done({ success: true, transaction: tx.hash, network: 'eip155:8453', payer: x.t.from }); else if (await usedUp(x.t).catch(() => false)) x.done({ success: true, transaction: null, network: 'eip155:8453', payer: x.t.from }); else x.done({ success: false, errorReason: 'the transfer did not go through on the chain' }); }
  }
  // the next bundle does not wait for the block of the one before: at most eight are on their way, 320 payments within the two seconds of a block
  const pump = () => (pumping ||= (async () => { const air = new Set(); try { while (line.length) { await sleep(SETTLE.gatherMs); const items = line.splice(0, SETTLE.most); if (!items.length) continue; const b = bundle(items).catch((e) => { log('mare_settle', String(e?.message || e).slice(0, 200)); for (const x of items) x.lost(e); }).finally(() => air.delete(b)); air.add(b); if (air.size >= SETTLE.air) await Promise.race(air); } } finally { pumping = null; } })());
  return {
    ready: () => !off(), verify, look, waiting: () => line.length,
    // → { success, transaction, payer } as a facilitator says it; throws when no word came in time (the sale then stays on its way)
    settle(pay) { const t = transferCall(pay?.payload); if (off() || !t) return Promise.resolve({ success: false, errorReason: 'this node does not settle by itself' }); return new Promise((done, lost) => { line.push({ t, done, lost }); pump(); }); },
    // a payment the facilitator gave no clear word on: is its number used on the chain? Then the money has arrived
    async arrived(pay) { const t = transferCall(pay?.payload); return !!t && !off() && usedUp(t).catch(() => false); },
  };
}
// a settlement that failed for a reason of the facilitator or of its plan, not of the payment
export const ITS_OWN = /credit|quota|\bplan\b|billing|top[ -]?up|unauthori[sz]ed|forbidden|api[ _-]?key|rate[ _-]?limit|too many|merchant|internal|unavailable|timeout|gas|nonce too low|unexpected/i;
