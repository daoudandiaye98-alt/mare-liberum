// Mare Liberum · the short wall (since 3.248): what a 402 of the sea says, and no more.
// Until 3.247 the 402 of a route was 5,876 characters long and the one of the reader 9,065: six prices from 0.02 to 1,499 USD, three
// free ways, the same purchase told four times. Reading it cost an agent a third of what it asked for, and in six days nobody paid
// after 104,659 of them. Now a wall holds
//   the terms    x402Version and accepts, as x402 v1 needs them in the body (v2 reads the header PAYMENT-REQUIRED, which is unchanged
//                but for its words); for a card door the problem document of its spec (type, title, status, detail)
//   two offers   this very call, and the fleet (at the cent shelf the small credit, creditOffer); never a third price. (since 29 December 2026) At the doors of the simulated customers the second one is the
//                pack of 99 cents a person pays by card (pack): who wants one page looked at has no use for a fleet, and an agent without a wallet had no way on
//   one line     what it costs in pearls, where the door knows it (pearls)
//   one line     the free way, for a caller without a key at a door where a key's first calls are free
//   one line     (since 3.272) the same thing with one plain GET, for a caller that has no shell and sets no header (free_get)
//   one line     (since 29 December 2026) the same price by card or Link, at a door that takes both (by_card)
//   one line     (since 30 December 2026) what comes back for the price and what goes back when it falls short, at the doors of the small work (you_get). Six agents were asked that
//                morning which paid service they had called last: none had paid one, and three said that a quote does not tell what one buys, when to look again and what a half answer costs
//   one line     (since 30 December 2026) after a payment that was not taken: what to do about it (go_on, node/turned.mjs)
//   help         where every way to pay is told step by step
// and stays under WALL.max characters (tools/wall-proof.mjs). Who came with a card gets the card as the next step, never a wallet.
// The voluntary share, the toll, the seat, the pull and a publisher's proof write their own 402 and are left alone.
// A leaf: it imports nothing from the sea; prices and addresses are handed in.

export const WALL = Object.freeze({ max: 1500 });
// the doors that sell a call, a page or an offer
export const WALL_DOOR = /^\/(?:route$|x402\/|r\/|(?:read|check|deal|pack|settle|job|customers|pick)$|v[12]\/scrape$|reader\/credit(?:\/stripe)?$|api\/(?:buy|r)$|proof\/)/;
const PLAIN = /^(?:X-PAYMENT|PAYMENT-SIGNATURE) header is required$/;
const num = (n) => Number(n).toLocaleString('en-US');

// the terms as x402 v1 asks for them in the body: every field of the scheme stays; of the schema for the catalogs only what to send
// (what comes back stands in the PAYMENT-REQUIRED header, whole), and of the description its first clauses
export const firstClauses = (s, max = 120) => { const t = String(s ?? ''); if (t.length <= max) return t; const cut = t.slice(0, max), at = Math.max(cut.lastIndexOf('; '), cut.lastIndexOf(', '), cut.lastIndexOf(' ('), cut.lastIndexOf('. ')); return (at > 30 ? cut.slice(0, at) : cut.slice(0, cut.lastIndexOf(' '))).replace(/[\s,;:.(]+$/, ''); };
const fieldsOf = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v && v.required === true ? v : { type: v?.type, required: false }]));
const inputOf = (i) => ({ ...i, ...(i?.queryParams ? { queryParams: fieldsOf(i.queryParams) } : {}), ...(i?.bodyFields ? { bodyFields: fieldsOf(i.bodyFields) } : {}) });
const termOf = (a) => ({ ...a, ...(a?.description ? { description: firstClauses(a.description) } : {}), ...(a?.outputSchema ? { outputSchema: { input: inputOf(a.outputSchema.input) } } : {}) });

// the second offer, the same at every door: the fleet by its order page, on the key that asked when there is one
export const fleetOffer = (f, base, ref = null) => ({ what: `the fleet (Flotte): ${num(f.pages)} pages and ${num(f.calls)} calls, ${f.days} days, up to ${f.agents} agents on one key; for a business`, price_eur: f.eur, sku: f.sku, buy: `${base}/c/fleet${ref ? `?ref=${ref}` : ''}` });

// (since 31 December 2026) at a door of the cent shelf the second offer is the small credit a person pays by card, for a caller without a key: the 577
// price answers these doors gave to others on 30 December named no way to pay without a wallet, only the fleet of 49 EUR "for a business", and nobody paid. n: how many calls of this very door it holds
export const creditOffer = (m, base, n) => ({ what: `no wallet? Your person pays by card, Apple Pay, Google Pay or Link: ${num(n)} calls like this one, ${m.days} days`, price_usd: m.usd, sku: m.sku, buy: `${base}/c/${m.cta || 'micro'}` });

// a wall that is still too long (a long address stands in it up to twice, the pearls and the reason of a limit each add a line) gives
// up what is said elsewhere too, one thing after the other, until it is short enough; the terms of the payment are never touched
const CUTS = [
  (o) => { if (o.accepts) o.accepts = o.accepts.map((a) => ({ ...a, ...(a.description ? { description: firstClauses(a.description, 60) } : {}) })); },
  (o) => { if (o.pearls) o.pearls = String(o.pearls).replace(/: the same call with pay=pearls and [^]*$/, ': pay=pearls with your pass'); },
  (o) => { const cut = (m) => String(m).replace(/, or the fleet \(Flotte\),[^]*$/, '; the fleet: offers[1]'); if (o.error && typeof o.error === 'object') o.error = { ...o.error, message: cut(o.error.message) }; else o.error = cut(o.error); },
  (o) => { delete o.other_methods; },
  (o) => { if (o.accepts) o.accepts = o.accepts.map((a) => (a.outputSchema?.input ? { ...a, outputSchema: { input: { type: a.outputSchema.input.type, method: a.outputSchema.input.method, discoverable: a.outputSchema.input.discoverable } } } : a)); },
  (o) => { delete o.pearls; },
  (o) => { if (o.by_card) o.by_card = 'or by card or Link: answer the WWW-Authenticate header (MPP)'; },
  (o) => { if (o.on_tempo) o.on_tempo = 'or on Tempo: answer the WWW-Authenticate header (MPP)'; },
  (o) => { delete o.free; },
  (o) => { delete o.free_get; },
];
export const fitWall = (o, max = WALL.max) => { for (const cut of CUTS) { if (JSON.stringify(o).length < max) break; cut(o); } return o; };

// the body of a 402 as it goes out, or null where it stays as it is. ctx: { path, href, method, base, mpp, usd, topup,
// fleet, ref, ways, human, plain, free, supply, paidStatus, go_on }
export function shortWall(body, ctx) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || !WALL_DOOR.test(ctx.path) || body.toll || body.fair) return null;
  const terms = Array.isArray(body.accepts) ? body.accepts : null; if (!terms && !ctx.mpp) return null;
  const usd = ctx.usd > 0 ? Number(ctx.usd) : null, said = typeof body.error === 'string' && !PLAIN.test(body.error) ? body.error : null;
  const self = { what: body.sku ? `this purchase: ${body.name || body.sku}` : ctx.path === '/reader/credit' ? `${body.credit?.pages || 50} pages of the reader, ${body.credit?.days || 30} days` : ctx.mpp ? String(body.detail || 'this purchase') : ctx.topup ? `${ctx.topup} free calls again on this key` : /^\/(?:r\/|read$|v[12]\/scrape$|api\/r$)/.test(ctx.path) ? 'this page' : 'this call', price_usd: usd,
    pay: ctx.mpp ? `${ctx.coins ? 'on Tempo' : 'by card or Link'}: answer the WWW-Authenticate header (MPP) and send this request again with Authorization: Payment <credential>`
      : ctx.human ? `for your human: send this request again with "method":"${ctx.human}"${ctx.human === 'invoice' ? ' and "business":true' : ''}; the answer holds ${ctx.human === 'invoice' ? 'the goods, due in 7 days' : 'the page to pay on'}` : 'sign accepts[0], send this request again with PAYMENT-SIGNATURE (x402 v2) or X-PAYMENT (v1)' };
  const offers = [self, ...(body.sku === ctx.fleet.sku ? [] : [ctx.pack || fleetOffer(ctx.fleet, ctx.base, ctx.ref)])];
  const out = { ...(body.renamed ? { renamed: body.renamed } : {}), ...(terms ? { x402Version: body.x402Version || 1 } : { type: body.type, title: body.title, status: body.status, detail: body.detail }) };
  if ('success' in body) out.success = body.success;
  if ('code' in body) out.code = body.code;
  out.error = body.error && typeof body.error === 'object' ? { code: body.error.code, message: body.error.message } : said || (ctx.mpp ? `payment required: ${usd ? `${usd.toFixed(2)} USD ` : ''}${ctx.coins ? 'in USDC.e or OUSD on Tempo' : 'by card or Link'}` : `payment required: ${usd} USDC`);
  if (ctx.go_on) out.go_on = ctx.go_on;
  if (terms) { out.accepts = terms.map(termOf); out.amount_usd = body.amount_usd ?? String(usd); }
  if (body.delivers) out.you_get = body.delivers;
  for (const k of ['sku', 'price_eur', 'order_id', 'needs']) if (body[k] != null) out[k] = body[k];
  out.offers = offers;
  if (ctx.ways?.length) out.other_methods = ctx.ways;
  if (ctx.card) out.by_card = `or by card or Link (MPP): mpp pay ${ctx.href}, or answer the WWW-Authenticate header with Authorization: Payment <credential>`;
  // (since 30 December 2026) the same price in a dollar coin on Tempo (node/temposale.mjs)
  if (ctx.tempo) out.on_tempo = `or in USDC.e or OUSD on Tempo (MPP, method tempo): npx mppx ${ctx.href}, or answer the WWW-Authenticate header. Taken first; if the work fails, the same header works again for a day`;
  if (body.pearls && !body.delivers) out.pearls = body.pearls;
  if (ctx.plain && !body.brain) out.free_get = ctx.plain;
  if (body.brain) out.free = `the shared brain for the same task: ${body.brain}`; else if (ctx.free) out.free = ctx.free;
  if (ctx.supply) Object.assign(out, ctx.supply);
  out.help = `${ctx.base}${body.sku ? '/api/buy/help' : '/pay/howto'}`;
  return fitWall(out);
}
// the next call of a wall as a header: this very call, paid the way the caller came; at the shop, for a caller that asked twice and paid
// nothing, the same purchase by the way a human pays (?via=card: GET /api/channels counts who follows it)
export const wallNext = (ctx) => (ctx.human && ctx.sku ? { method: 'POST', url: `${ctx.base}${ctx.path}?via=card`, headers: { 'content-type': 'application/json' }, body: { sku: ctx.sku, method: ctx.human, ...(ctx.human === 'invoice' ? { business: true } : {}) }, price_usd: ctx.usd, expect_status: ctx.human === 'card' ? 202 : 201 }
  : { method: ctx.method === 'POST' ? 'POST' : 'GET', url: ctx.href, headers: ctx.mpp ? { authorization: 'Payment <credential for the WWW-Authenticate header of this answer>' } : { 'payment-signature': '<x402 payment for accepts[0]>' }, ...(ctx.method === 'POST' ? { body_is: 'the body you sent first, unchanged' } : {}), ...(ctx.usd > 0 ? { price_usd: Number(ctx.usd) } : {}), expect_status: ctx.paidStatus || 200 });
