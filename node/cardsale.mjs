// Mare Liberum · work of 50 cents and more, paid by card or Link in one exchange (since 29 December 2026). The card till of node/mpp.mjs (Machine Payments Protocol, method
// "stripe", intent "charge"), until now only behind the reader's credit, at every small door that costs at least what a card takes. So whoever holds no USDC buys as well.
//   the door answers 402 with WWW-Authenticate: Payment …, beside the terms of x402; the agent calls again with Authorization: Payment <credential>
//   the order of things: the credential is checked, the work is done, THEN the card is charged, and only then the answer goes out. Work that failed is never charged, and a charge
//   that fails gives nothing away. One challenge buys once, one payment delivers once; an answer that got lost on its way is given again for an hour to the same caller
// A leaf: the charge itself is made by the Edge Function mare-mpp, which alone holds the key; this node never sees it.
import { MPP, mppKey, mppRequest, mppChallenge, mppCredential, mppVerify, mppReceipt, mppProblem, mppCharge } from './mpp.mjs';

export const CARD_LEAST = 500_000; // 0.50 USD in millionths: the least a Shared Payment Token pays
const centsOf = (d) => Math.round(d.micro / 10_000);
export function createCardSale({ kv, realm, secret = null, challengeSecret = null, url = null, anon = null, fetchFn = (...a) => globalThis.fetch(...a), now = () => Date.now(), off = () => false, sold = () => {} } = {}) {
  const key = mppKey(challengeSecret ?? secret), open = () => !!(key && secret && url) && !off(), what = (d) => `Mare Liberum: ${d.noun}`;
  const takes = (d) => d.micro >= CARD_LEAST && open();
  // the second offer beside the terms of x402; nothing where the card till rests or the sum is too small for a card
  const offer = (d) => (takes(d) ? mppChallenge({ realm, key, now: now(), request: mppRequest({ cents: centsOf(d), description: what(d) }) }).header : null);
  const has = (headers) => mppCredential(headers.get('authorization'));
  async function sale({ d, cred, make, own = false, asked = null }) {
    const no = (problem, detail) => ({ refuse: mppProblem(problem, detail) }); if (!takes(d)) return no('invalid-challenge', 'this door takes no card'); if (cred.problem) return no(cred.problem, 'the credential is not base64url JSON with challenge and payload');
    const v = mppVerify(cred, { key, now: now(), realm, cents: centsOf(d) }); if (!v.ok) return no(v.problem, v.detail);
    const ck = `mpp:ch:${v.challenge.id}`, had = await kv.get(ck); if (had?.answer && asked && had.asked === asked) return { answer: had.answer, receipt: had.receipt, paid: { ...had.paid, again: 'the same answer once more; nothing was charged for it' } }; if (had) return no('invalid-challenge', 'this challenge was used before; take the fresh one'); await kv.set(ck, { at: new Date(now()).toISOString() }, MPP.ttlSec * 2);
    // what is wrong with the order is thrown to the caller here, before anything is charged
    const w = await make(), ch = await mppCharge({ spt: v.spt, challenge: v.challenge, cents: centsOf(d), description: what(d) }, { url, anon, secret, fetchFn });
    if (!ch.ok) { await w.undo?.(); return no('verification-failed', `the card payment was not taken: ${ch.why}. Nothing was given.`); }
    const pk = `mpp:pi:${ch.id}`; if (await kv.get(pk)) { await w.undo?.(); return no('invalid-challenge', 'this payment bought its work before'); } await kv.set(pk, { at: new Date(now()).toISOString(), door: d.id }, 32 * 86_400);
    sold({ id: `mpp:${ch.id}`, micro: d.micro, door: d.id, own }); const answer = await w.deliver({ id: `mpp:${ch.id}`, own });
    const receipt = mppReceipt(ch.id, now()), paid = { status: 'settled', method: 'stripe (MPP)', amount_usd: (d.micro / 1e6).toFixed(2), reference: ch.id }; if (asked) await kv.set(ck, { at: new Date(now()).toISOString(), asked, answer, receipt, paid }, 3600);
    return { answer, receipt, paid };
  }
  return { takes, offer, has, sale };
}
