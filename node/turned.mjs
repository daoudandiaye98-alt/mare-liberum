// Mare Liberum · a payment that was sent and not taken (since 30 December 2026): why, in one word that is counted, and what the sender does next, in one line he can act on.
// Ten minutes after the paid doors stood in the catalogue of PayAI two callers sent a payment and one was refused. Which door it was and what was wrong could be read nowhere, and the answer named the
// reason in the words of the facilitator ("invalid_exact_evm_insufficient_balance") and no way on. Now
//   counted   per UTC day, door and reason: /funnel.json, field refused. Never the wallet, the payment or who sent it
//   said      the same 402 says what to do about it, in the body (go_on) and behind the reason in the terms of the header, which is all a client of x402 v2 reads
// A leaf: it imports nothing.
export const TURNED = Object.freeze({
  empty_wallet: 'the wallet that signed holds too little USDC on Base',
  amount: 'another sum than the door asks',
  time: 'the time of the signed transfer has run out, or lies too far ahead',
  used_before: 'the same payment was used before',
  signature: 'the signature does not fit the transfer',
  smart_wallet: 'a smart wallet that does not stand on Base yet',
  other_terms: 'another network, coin, wallet or scheme than the terms name',
  unreadable: 'the header could not be read as a payment',
  no_word: 'neither the facilitator nor the chain gave an answer in time',
  not_settled: 'it was good, and the money did not arrive',
  other: 'a reason the facilitator named in words of its own',
});
export const TURNED_RULE = 'refused = payments that were sent and not taken, by door and reason; nothing was charged for any of them, and calls of whoever runs the sea are left out';
// the words are the till's own (node/pay.mjs, node/readpay.mjs exactFor), the chain's (node/settle.mjs) and the facilitator's
const SAYS = [
  ['not_settled', /did not settle|not settled|unsettled/], ['no_word', /no verdict|did not answer|no facilitator|try again in a moment|time ?out/], ['empty_wallet', /insufficient|exceeds balance|not enough|balance|funds/],
  ['used_before', /used before|buys once|already used|authorization_used|used or canceled|nonce_already|nonce_used/], ['time', /expired|valid_?before|valid_?after|not[ _]yet[ _]valid|must end within/],
  ['smart_wallet', /smart_?wallet|undeployed|6492/], ['amount', /costs exactly|smaller than|is for \d|accepted \d|amount|authorization_value|_value\b|another sum/], ['unreadable', /could not be read|base64|carries none|no nonce/], ['signature', /signature|signer/], ['other_terms', /network|another wallet|recipient|\bchain|asset|scheme|on base\b/], ['unreadable', /payload/],
];
export function whyRefused({ bad = false, message = '' } = {}) { if (bad) return 'unreadable'; const m = String(message || '').toLowerCase(); return SAYS.find(([, re]) => re.test(m))?.[0] || 'other'; }
// what to do next; usd: the price of this door as a number, free: the plain GET that gives the same for nothing (node/core.mjs plainWayOf), where there is one
export function goOn(why, { usd = null, free = null } = {}) {
  const sum = usd > 0 ? `${usd} USDC` : 'the price', or = free ? ` Or without a wallet: GET ${String(free).split(' ')[0]}` : '';
  const say = {
    empty_wallet: `send at least ${sum} on Base (eip155:8453) to the wallet that signed, then sign again. No ETH is needed for the fee.${or}`,
    amount: `sign exactly ${sum}, no more and no less, as accepts[0] names it in millionths.`,
    time: 'sign a new transfer now: validAfter in the past, validBefore five minutes ahead. If that is what you sent, the clock of your machine is off.',
    used_before: 'sign a new transfer with a fresh nonce: a payment buys once.',
    signature: 'sign TransferWithAuthorization (EIP-712) with the domain name "USD Coin", version "2", chainId 8453 and the USDC contract in accepts[0].asset.',
    smart_wallet: 'send one transaction from this smart wallet first, so that it stands on Base, or sign with a plain wallet (EOA).',
    other_terms: 'take the terms of this answer as they stand: scheme exact, Base, and the coin and the wallet in accepts[0].',
    unreadable: 'send the payment as base64 of its JSON, in PAYMENT-SIGNATURE (x402 v2) or X-PAYMENT (v1). An x402 client does it by itself.',
    no_word: 'send the same request with the same payment again in a minute.',
    not_settled: `sign a new transfer and send the request again.${or}`,
    other: `ask once more without a payment and sign the terms you get.${or}`,
  }[why] || null;
  return say && `Nothing was charged. To go on: ${say}`;
}
// the terms in the header with the way on behind their reason: { header } or null where the header holds no terms
export function termsWith(header, line) { if (!header || !line) return null; try { const t = JSON.parse(Buffer.from(String(header), 'base64').toString('utf8')); if (!t || typeof t.error !== 'string') return null; return Buffer.from(JSON.stringify({ ...t, error: `${t.error.replace(/[.\s]+$/, '')}. ${line}` }), 'utf8').toString('base64'); } catch { return null; } }
