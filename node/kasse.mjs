// Mare Liberum · die Kasse ohne Wallet (since 3.144, the order of 3 Dec 2026 "Kasse ohne Wallet", blocks 1 to 3). What an agent
// without a wallet is offered, counted per UTC day and never guessed:
//   notePrice(kv, kind)  an answer that showed a price offer: wall (a 402, its first words: 0.05 USDC first, the payment link second),
//                        probe (an answer to a key past its 30th free call: X-Mare-Price and buy_next)
//   noteLicence(kv, n)   publishers whose answer named their licence (25 agent keys in one call, POST /pool), n rows at a time
//   kasseOf(...)         GET /api/kasse: the numbers of the three blocks, each with its source
// A count is a count of answers, not of agents: one agent may see the same offer many times.
export const KASSE = Object.freeze({ priceAfterUsed: 30, keepDays: 400 });
const DAY = 86_400, dayOf = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const chains = new Map();
const serial = (k, fn) => { const prev = chains.get(k) || Promise.resolve(); const run = prev.then(fn, fn); const tail = run.then(() => {}, () => {}); chains.set(k, tail); tail.then(() => { if (chains.get(k) === tail) chains.delete(k); }); return run; };
const bump = (kv, key, fn) => serial(key, async () => { const cur = (await kv.get(key)) || {}, v = fn(cur); await kv.set(key, v, KASSE.keepDays * DAY); return v; });

export const PRICE_KINDS = Object.freeze({ wall: 'a 402 whose first words name 50 calls for 0.05 USDC and, right after, the payment link for a human', probe: 'an answer to a key past its 30th free call: X-Mare-Price and buy_next name the same two offers' });
export const notePrice = (kv, kind, t = Date.now()) => (PRICE_KINDS[kind] ? bump(kv, `kasse:price:${dayOf(t)}`, (v) => ({ ...v, [kind]: (v[kind] || 0) + 1 })) : null);
// (since 3.146, block 4) a route answer: its paths and how many of them carry a measured chance (p not null)
export const noteSuccess = (kv, m, t = Date.now()) => (m && m.paths >= 0 ? bump(kv, `kasse:success:${dayOf(t)}`, (v) => ({ answers: (v.answers || 0) + 1, with_p: (v.with_p || 0) + (m.with_p > 0 ? 1 : 0), paths: (v.paths || 0) + m.paths, paths_with_p: (v.paths_with_p || 0) + (m.with_p || 0), with_field: (v.with_field || 0) + (m.field ? 1 : 0), ...(m.field ? { fields: { ...(v.fields || {}), [m.field]: ((v.fields || {})[m.field] || 0) + 1 } } : {}) })) : null);
// (since 3.149, block 7) the commission: 10 % of a paid route to the keys that laid its pathways, as calls (0.001 USD a call)
export const COMMISSION = Object.freeze({ share: 0.1, callUsd: 0.001 });
export const noteCommission = (kv, c, t = Date.now()) => (c?.keys > 0 ? Promise.all([bump(kv, `kasse:commission:${dayOf(t)}`, (v) => ({ keys: (v.keys || 0) + c.keys, calls: (v.calls || 0) + c.calls, usd: Math.round(((v.usd || 0) + c.usd) * 1e6) / 1e6 })), bump(kv, 'kasse:commission:all', (v) => ({ keys: (v.keys || 0) + c.keys, calls: (v.calls || 0) + c.calls, usd: Math.round(((v.usd || 0) + c.usd) * 1e6) / 1e6 }))]) : null);
export const noteLicence = (kv, n = 1, t = Date.now()) => (n > 0 ? bump(kv, `kasse:licence:${dayOf(t)}`, (v) => ({ ...v, named: (v.named || 0) + n })) : null);

// the day's numbers. orders: the shop's orders (shop.list()); pool: { licences, agent_keys } (all time, /pool); funnel: the paid doors today
export async function kasseOf(kv, { day = dayOf(), orders = [], pool = null, funnel = null, probe = null, publishers = null, tracked = null, media = null, eight = null } = {}) {
  const price = (await kv.get(`kasse:price:${day}`)) || {}, lic = (await kv.get(`kasse:licence:${day}`)) || {}, suc = (await kv.get(`kasse:success:${day}`)) || {};
  const com = (await kv.get(`kasse:commission:${day}`)) || {}, comAll = (await kv.get('kasse:commission:all')) || {};
  const today = (o) => String(o.paid_at || o.booked_at || o.at || '').slice(0, 10) === day, real = orders.filter((o) => o && !o.test);
  const links = real.filter((o) => o.method === 'link' && String(o.at || '').slice(0, 10) === day);
  const booked = real.filter((o) => o.method === 'link' && ['paid', 'booked'].includes(o.status) && today(o));
  const first = real.filter((o) => o.sku === 'calls_50' && o.status === 'paid' && today(o));
  const paid = real.filter((o) => ['paid', 'booked'].includes(o.status) && today(o) && !(o.method === 'invoice' || o.method === 'partner'));
  const amt = (o) => Number(o.amount_usd ?? o.usdc) || 0, usd = (l) => Math.round(l.reduce((a, o) => a + amt(o), 0) * 1e6) / 1e6;
  const shown = (price.wall || 0) + (price.probe || 0);
  return {
    day,
    block_1: { what: 'the till without a wallet: 0.05 USDC first, the payment link for a human second, the invoice last',
      price_offers_today: shown, by_kind: { wall: price.wall || 0, probe: price.probe || 0 }, kinds: PRICE_KINDS,
      link_orders_today: links.length, link_orders_booked_today: booked.length, first_calls_sold_today: first.length,
      paid_orders_today: paid.length, paid_usd_today: usd(paid), biggest_order_usd_today: paid.length ? Math.max(...paid.map(amt)) : 0,
      ...(funnel ? { paid_doors_today: funnel } : {}) },
    block_2: { what: `a key's free calls: ${probe ?? 'n/a'}; from the ${KASSE.priceAfterUsed}th used on, every answer to it names the 0.05 offer`, free_calls_per_key: probe, price_after_used: KASSE.priceAfterUsed, probe_answers_with_price_today: price.probe || 0 },
    block_3: { what: 'a licence a publisher takes in one call (POST /pool): up to 25 agent keys with their terms; nothing is owed until an agent buys', publishers_named_today: lic.named || 0,
      ...(publishers != null ? { publishers_known_today: publishers } : {}), licences_taken: pool?.licences ?? 0, agent_keys_lent: pool?.agent_keys ?? 0,
      never: 'no key is written into a public answer and no key is made owing without a purchase (decisions 45 and 86)' },
    block_4: { what: 'success as the product: every route answer names per path its walks, worked and failed, the chance it works (p with n and its basis), the median time of the sea\'s own openings, the price of a call and the distinct tasks of 7 days; ordered by value, not by popularity',
      route_answers_today: suc.answers || 0, answers_with_a_measured_p: suc.with_p || 0, paths_today: suc.paths || 0, paths_with_a_measured_p: suc.paths_with_p || 0, answers_with_a_field: suc.with_field || 0,
      ...(tracked ? { tracked } : {}) },
    block_5: { what: 'the media funnel: attempts reported, predictions, recommendations by acceptance per USD with the computed saving, the share of it sold, validations (GET /media)',
      ...(media || {}) },
    block_7: { what: 'the commission without money leaving the sea: 10 % of a paid route to the keys that laid its pathways, as calls on the paid doors (0.001 USD a call)',
      keys_thanked_today: com.keys || 0, calls_given_today: com.calls || 0, usd_equivalent_today: com.usd || 0, keys_thanked_all: comAll.keys || 0, calls_given_all: comAll.calls || 0,
      not: 'no money is paid out (a payout to third parties is a payment service and needs a licence); a seat in the ranking is never sold: the order of an answer reads what works and what it costs, never a bid' },
    ...(eight ? { eight } : {}),
    rule: 'counts of answers and of orders of this UTC day, tests apart; a payment counts once the money arrived (card through Stripe, x402 settled), an invoice never; GET /treasury and /funnel.json hold the same money',
  };
}

// (since 3.149, block 9) the eight lines of midnight, and the rules that say which block is at fault when a line is short
export function eightOf({ ablePay = 0, activated = 0, paidCount = 0, paidUsd = 0, creditUsd = 0, offers = 0, interactions = 0, mediaUsd = 0, savingUsd = 0, commissionKeys = 0, commissionCalls = 0, biggestUsd = 0, withP = 0 }) {
  const conv = offers > 0 ? Math.round((paidCount / offers) * 10_000) / 100 : 0;
  const lines = [
    `1 Able to pay without a wallet step (agent keys of licences and keys with a payment today): ${ablePay}`,
    `2 Keys at work today (used a call): ${activated}`,
    `3 Paid pieces today: ${paidCount} · paid_usd ${paidUsd.toFixed(6)} (money only; credit apart: ${creditUsd.toFixed(2)} USD owed)`,
    `4 Conversion price offer to payment: ${conv} % (${paidCount} of ${offers} offers)`,
    `5 Interactions today: ${interactions} (goal 400,000)`,
    `6 Media: ${mediaUsd.toFixed(2)} USD in shares · computed saving ${savingUsd.toFixed(2)} USD`,
    `7 Commission to agents: ${commissionKeys} keys thanked · ${commissionCalls} calls`,
    `8 Biggest single receipt today: ${biggestUsd.toFixed(2)} USD`,
  ];
  const steer = [];
  if (paidUsd === 0 && offers > 200) steer.push('paid_usd is 0 with more than 200 price offers: the till is dead, begin at block 1 whatever else stands');
  if (conv < 3) steer.push('conversion under 3 %: block 1 or block 2 (the price and the path of the small purchase), not the prices of the big ones');
  if (interactions < 400_000) steer.push('interactions under 400,000: block 3 or block 6 (licences, the entry of agents)');
  if (mediaUsd === 0 && withP > 0) steer.push('media revenue 0 while success rates exist: block 5 is not complete (no field reports attempts yet)');
  if (commissionKeys === 0) steer.push('no commission today: block 7 is not active (no paid route handed out a pathway a key laid)');
  return { lines, conversion_pct: conv, steer };
}
