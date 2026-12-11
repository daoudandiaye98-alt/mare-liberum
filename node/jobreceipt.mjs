// Mare Liberum · what a settled job earns (since 3.197, order P5 part A of the agent economy; Seerecht S8, E11).
// Until now a poster who settled a job wrote any number as paid, and the taker's standing counted it as earned: a claim,
// not a receipt. From here on earned counts only with a receipt anyone can look up:
//   base_tx   the hash of a transfer on Base (0x and 64 hex characters), for example the x402 payment of the job
//   stripe    the identifier of a Stripe payment, charge or invoice (pi_, ch_, py_, in_ and 10 to 64 letters or digits)
// One receipt counts once in the whole sea: a second job that names the same receipt is settled, but earns nothing.
// The sea keeps the reference and does not read the chain or Stripe here; a wrong number is a finding by Seerecht S5.3.
// A text that looks like a key or a client secret is never kept as proof, so nothing secret is shown on a public job.
// This leaf imports nothing; node/eco.mjs asks it.

export const JOBRECEIPT = Object.freeze({
  prefix: 'jobrcpt:',
  keepDays: 400,
  maxPaid: 1_000_000,
  base: /^(?:base:)?(0x[0-9a-fA-F]{64})$/,
  stripe: /^(?:stripe:)?((?:pi|ch|py|in)_[A-Za-z0-9]{10,64})$/,
});

// Keys, restricted keys, webhook secrets and client secrets of Stripe, and private keys in hex, are never kept.
const SECRET = /(?:^|[^A-Za-z0-9])(?:sk|rk)_(?:live|test)_|whsec_|_secret_|(?:^|[^0-9a-fA-F])(?:0x)?[0-9a-fA-F]{64}(?:[^0-9a-fA-F]|$)/;

// The receipt a text names, or null. The text is the proof of a settle (the field the job_step tool already has).
export function receiptOf(text) {
  const s = String(text ?? '').trim();
  if (!s || s.length > 80) return null;
  let m = JOBRECEIPT.base.exec(s);
  if (m) return { kind: 'base_tx', ref: m[1].toLowerCase() };
  m = JOBRECEIPT.stripe.exec(s);
  if (m) return { kind: 'stripe', ref: m[1] };
  return null;
}

// The key under which a receipt is remembered once it has counted.
export const receiptKey = (r) => `${JOBRECEIPT.prefix}${r.kind}:${r.ref}`;

// Whether a text may stand as the proof of a public job: no key, no secret, no bare 64 hex characters that are not a receipt.
export function keptProof(text) {
  const s = String(text ?? '');
  if (!s) return s;
  if (receiptOf(s)) return s;
  return SECRET.test(s) ? '' : s;
}

// What a settle adds to the taker's earned, and why when it adds nothing.
export function earnedOf({ ok, paid, receipt, used }) {
  const n = Number(paid);
  if (!ok) return { earned: 0, why: 'the job was rejected' };
  if (!(n > 0) || !Number.isFinite(n) || n > JOBRECEIPT.maxPaid) return { earned: 0, why: 'no amount was paid' };
  if (!receipt) return { earned: 0, why: 'earned counts only with a receipt: proof is the hash of the transfer on Base (0x and 64 hex characters) or a Stripe payment id (pi_, ch_, py_, in_)' };
  if (used) return { earned: 0, why: 'this receipt already counted for another job' };
  return { earned: n, why: null };
}
