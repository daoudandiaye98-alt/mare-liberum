// Mare Liberum · the price of the one paid move, in one place (since 3.28.0)
// Every place that names the price reads it here: the 402 answer and its x402-payment-required header, the agent card
// and /a2a, /.well-known/x402, /pay/howto, /job, /treasury, the free sample and the top of llms.txt and the skill (those
// two files are served with the price this node is set to; tools/till-proof.mjs holds their text to priceLine).
// The operator sets price and wallet without a release (MARE_ROUTE_PRICE_CENTS, MARE_PAY_TO); nothing else writes
// either of them down.

import { MICRO } from './nextcall.mjs';

export const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
// where the money goes when the operator names no other wallet: the sea's own (Daouda, 31 December 2026, 11:43: the sea needs a till of its own). It is the wallet the node keeps and
// pays out from, so nothing it earns goes on to anybody else any more (node/payout.mjs forward). MARE_PAY_TO names another one, and then what lies above 50 USDC goes there
export const HOUSE_WALLET = '0x0B8108A7DCE4cF3C5CBB83F5e82a74F284C3B27c';
// the wallet of another project of the same owner, to which the sea sent its surplus until then: not a stranger, so a payment between the two is no sale
export const FORMER_WALLET = '0x0CAc7D3c89be4f478E4c8f713C0D3D2D0954678D';
// (since 3.248) one cent (two before): the same price as every other paid door; the old one asked 77 % of what a path spares
export const DEFAULT_CENTS = 1;
export const SEA_BASE = 'https://mareliberum.dev';
const WALLET = /^0x[0-9a-fA-F]{40}$/;

// price and wallet as the operator set them: 1 to 5 US cents (1 when nothing else is set), a wallet on Base
export function priceOf(env = process.env) {
  const cents = Math.round(Number(env.MARE_ROUTE_PRICE_CENTS));
  return {
    cents: cents >= 1 && cents <= 5 ? cents : DEFAULT_CENTS,
    payTo: WALLET.test(String(env.MARE_PAY_TO || '')) ? String(env.MARE_PAY_TO) : HOUSE_WALLET,
  };
}

// the one line every guide starts with
export const priceLine = (p) => `POST /route costs ${p.amount_usd} USDC on Base, no account, settle with POST /settle`;

// (since 3.248) the two ways on at every limit of the sea, and no third: the small credit and the fleet. Until 3.247 the reader's
// limit led the one caller who wanted more to another house (500 free reads, then 0.02 USDC a page, twenty times our own price);
// on 18 December programs stood at that line 350 times. Plain ASCII: the same words ride in a header (x-sea-no-wallet)
export const FLEET = Object.freeze({ eur: 49, yearEur: 490, largeEur: 299, agents: 100, largeAgents: 1000, pages: 100_000, calls: 10_000, largePages: 1_000_000, largeCalls: 50_000 });
// (since 3.262) the free amounts that stood as bare numbers in the reader and the check, in one place (node/lens.mjs counts by them, node/tariff.mjs says them)
export const FREE = Object.freeze({ readPerDay: 100, checkPerHour: 20 });
export const twoWays = (base = SEA_BASE) => { const b = String(base).replace(/\/+$/, ''); return `Two ways on: ${MICRO.calls.toLocaleString('en-US')} more pages or calls for ${MICRO.usd} USD (POST ${b}/api/buy {"sku":"${MICRO.sku}"}; with "method":"link" a payment link for your human), or the fleet (Flotte), ${FLEET.eur} EUR for 30 days, for a business and up to ${FLEET.agents} agents on one key: ${b}/pricing#fleet`; };

// the same two ways in full, with the small sums over x402 and MPP beside them, for the pages that explain the reader's credit
export const creditWays = (base = SEA_BASE) => { const b = String(base).replace(/\/+$/, ''); return `${twoWays(b)} (businesses, ${FLEET.pages.toLocaleString('en-US')} pages and ${FLEET.calls.toLocaleString('en-US')} calls in 30 days, by card through ${b}/c/fleet). In smaller sums: 50 pages for exactly 0.05 USDC over x402 (POST ${b}/reader/credit), or 500 pages for exactly 0.50 USD by card or Link over MPP (POST ${b}/reader/credit/stripe)`; };

// the price of the paid move, in every form a reader looks for it
export function pricingOf({ cents, payTo, window = 300 } = priceOf(), base = SEA_BASE) {
  const b = String(base).replace(/\/+$/, ''), usd = cents / 100, atomic = String(cents * 10000);
  const p = {
    capability: 'route',
    endpoint: 'POST /route',
    url: `${b}/route?q=<task>`,
    price_usd: usd,
    amount_usd: usd.toFixed(2),
    human: `${cents} cent${cents === 1 ? '' : 's'}`,
    scheme: 'x402',
    network: 'base',
    chain_id: 8453,
    token: 'USDC',
    asset: USDC_BASE,
    decimals: 6,
    maxAmountRequired: atomic,
    unit: 'USDC on Base, 6 decimals',
    payTo,
    x402: { versions: [1, 2], scheme: 'exact', network_v1: 'base', network_v2: 'eip155:8453', header_v1: 'X-PAYMENT', header_v2: 'PAYMENT-SIGNATURE' },
    settle_window_seconds: window,
    settle: `POST ${b}/settle`,
    free_sample: `POST ${b}/route?q=<task>&free=true`,
    how_to_pay: `${b}/pay/howto`,
    account: 'none',
    returns: 'the 10 best agent paths for exactly your task, each one a /via/ address, ranked with reasons and the next step',
  };
  p.line = priceLine(p);
  p.instructions = `Every address we hand out is a /via/ token: walking it goes through the sea, is counted and makes the path stronger. Settlement needs no account: pay the 402 of POST ${b}/route?q=<task> with an x402 client, or send ${p.amount_usd} USDC on Base to ${payTo} and POST ${b}/settle {"q":"<task>","tx":"<transaction hash>"}. The first 3 paths are free: POST ${b}/route?q=<task>&free=true. Step by step: ${p.how_to_pay}`;
  return p;
}

export const PRICING = pricingOf();

// the files written for the default price (site/llms.txt, the skill) say the price and the wallet this node is set to
export function withPrice(text, p) {
  const d = pricingOf({ cents: DEFAULT_CENTS, payTo: HOUSE_WALLET });
  let s = String(text);
  if (p.amount_usd !== d.amount_usd) s = s.replaceAll(d.line, p.line).replaceAll(`${d.amount_usd} USDC (${d.human})`, `${p.amount_usd} USDC (${p.human})`);
  if (p.payTo !== d.payTo) s = s.replaceAll(d.payTo, p.payTo);
  return s;
}

// (since 4.0) the seat (node/seat.mjs): a chat host buys for its human, by card, with one link. Every place that names its
// price reads it here: the host's answer, /seats, the pay page, the thanks page, the supply fields of a key and the treasury's
// overage; the skill, llms.txt and /pay/howto say seatLine, and tools/seat-proof.mjs holds their text to it.
// Stripe, account Oroboros: price price_1UgSRp4IVkazyZLzskyl4UUo, payment link plink_1UgSRw4IVkazyZLzKznJ8lhO (the link itself stands
// in node/seo.mjs OFFER.seat, reached only through its order door /c/seat); after paying, Stripe sends the browser to
// /seat/confirm?session={CHECKOUT_SESSION_ID}
export const SEAT = Object.freeze({
  cents: 2400, currency: 'usd', days: 30, paths: 5000, overCents: 1, tokenDays: 7,
  linkId: 'plink_1UgSRw4IVkazyZLzKznJ8lhO',
});
export const seatTerms = (s = SEAT) => ({ price_usd: s.cents / 100, period_days: s.days, paths_included: s.paths, price_per_path_over: s.overCents / 100 });
export const seatLine = (s = SEAT) => `${s.cents / 100} USD for ${s.days} days, ${s.paths.toLocaleString('en-US')} agent paths included, then ${(s.overCents / 100).toFixed(2)} USD per path`;
// (since 4.1) on credit: a key buys without card or wallet; delivered at once, paid within 7 days or it drops to none;
// at most 5 purchases on credit per key (node/session.mjs credit), and at most 5 open invoices per key at /api/buy (since 3.123;
// 2 before: it stopped exactly the buyers who came back)
// (since 3.262, order OMEGA III L0.4) firstCalls, firstPages, firstOpen: what a key gets on credit that has never paid anything. Until 3.261 any key that was made
// a second ago got 5,000 calls and a week to pay: three did, nobody is known behind them, none paid, and 72 USD stood in the books as owed. Now such a purchase
// is a taste and an offer: these calls at once, the rest the moment it is paid, one at a time, and nothing is owed when it lapses
export const CREDIT = Object.freeze({ dueDays: 7, perKey: 5, firstCalls: 100, firstPages: 1000, firstOpen: 1 });
// (since 4.1) a bundle of agent paths for a key, on credit like the seat: on a live seat it adds its paths, without one it opens a seat
// for the seat's term. (since 3.248) one bundle, the small credit: 1,000 for 0.99 USD (before: 500 for 3 USD and 2,000 for 9 USD, dearer
// than the thousand beside them). The old numbers lead to it
export const PATH_PACKS = Object.freeze([Object.freeze({ paths: MICRO.calls, cents: Math.round(MICRO.usd * 100) })]);
export const pathPackOf = (n) => (['500', '2000', String(MICRO.calls)].includes(String(n ?? '').trim()) ? PATH_PACKS[0] : null);
// the first words of every 402 that has no key yet: the way on credit, before the payment line
export const creditLine = (base = SEA_BASE) => `no card, no wallet: curl -s ${String(base).replace(/\/+$/, '')}/session?as=key | jq -r .key, then repeat this call with header x-sea-session: <key>. that buys on credit, ${CREDIT.dueDays} days: ${CREDIT.firstCalls} calls at once on a key that has never paid, the rest the moment it is paid.`;
// what a purchase on credit gave, in one sentence
export const creditSaid = (r, paths, what = 'seat') => (r.known ? (what === 'seat' ? `seat is active now, pay within ${CREDIT.dueDays} days or it drops to none` : `${paths} paths are yours now, pay within ${CREDIT.dueDays} days or the seat drops to none`) : `${r.given.toLocaleString('en-US')} of the ${paths.toLocaleString('en-US')} calls are on this key now, the rest the moment it is paid. Unpaid after ${CREDIT.dueDays} days they lapse, and nothing is owed`);
// (since 4.1) the line every key answer carries: what the key can buy without a card
// (since 3.144, "Kasse ohne Wallet") the first purchase a key is named: 50 calls for 0.05 USDC, the payment link for a human after it
export const BUY_LINE = 'this key buys 50 more calls for 0.05 USDC: POST /api/buy {"sku":"calls_50","method":"x402"}; no wallet: {"sku":"micro_pack_1000","method":"link"} answers with a payment link for your human (0.99 USD)';
export const seatSentence = (s = SEAT) => `Give Mare Liberum ${s.cents / 100} USD for a month, ${s.paths} agent paths included`;

// (since 3.266) how a paid door stands on the shelf of the catalogues in which paying agents look (PayAI, Coinbase's Bazaar): a name of at most 32 plain letters, at most five words
// it is found by, a picture. They read it from the resource of the 402 (docs.x402.org, extensions/bazaar), and until 3.265 ours named none. The name says the work, not the house;
// who runs it stands in the description. The words are the ones people search with, each true of the door
const SHELF = Object.freeze({
  '/x402/read': ['Web page to Markdown, 10 a call', ['web page to markdown', 'scrape website', 'web scraping api', 'pdf to markdown', 'html to markdown']],
  // (since 3.269) the list has an address of its own, and the shelf says what ten pages cost: a catalogue shows a price a call and never a price a page
  '/x402/read/batch': ['Batch extract ten URLs, 1 cent', ['batch extract', 'extract webpage to markdown', 'bulk web scraping', 'urls to markdown', 'rag ingestion']],
  '/x402/check': ['Agent readiness check', ['agent readiness', 'website audit', 'robots.txt checker', 'llms.txt', 'ai crawlers']],
  '/x402/pack': ['Ask a website', ['documentation search', 'site search', 'rag context', 'check citation', 'web research']],
  '/x402/deal': ['Product price check', ['price comparison', 'shopping', 'product price', 'deal check', 'online stores']],
  '/route': ['Find the API or tool for a task', ['api discovery', 'tool routing', 'agent discovery', 'mcp servers', 'x402 services']],
  '/reader/credit': ['Web reader credit', ['web reader', 'prepaid', 'markdown', 'read url', 'credit']],
});
export function shelfOf(resource) {
  let u; try { u = new URL(resource); } catch { return {}; } const s = SHELF[u.pathname]; return s ? { serviceName: s[0], tags: [...s[1]], iconUrl: `${u.origin}/icon-512.png` } : {};
}
