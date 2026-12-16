// Mare Liberum · the next call (since 3.117, the order "Der Strom", block 1). Every answer of the sea names the call that comes
// after it, ready to send as it stands: method, whole address, headers, body, the price in USD and the status to expect (next);
// (since 3.126) the cheapest real step that costs something, so an agent at a wall stands before a price, never before a door that
// sends it elsewhere for nothing (next_cheapest; before 3.126 next_free, a call that cost nothing); and when the situation changes
// (deadline_seconds: the free limits of the day start again at 00:00 UTC). Every answer carries them as X-Mare-Next,
// X-Mare-Next-Cheapest and X-Mare-Deadline-Seconds; a wall in JSON (402, 404, any error) carries them in front of its body as well.
// (since 3.126, the order "Der erste Abschluss kostet unter 1 USDC") a 402 names the micro pack (1,000 calls for 1 USD over x402)
// to a key that has used 150 of its free calls, the seat second and the larger tiers after it; to everyone else it names this very
// call paid at its own price, the cheapest purchase there is for them; a key that bought the micro pack is led up the ladder
// (reader_credit_10k, seat_30d, paths_50000). The addresses carry ?via=next and ?via=cheap: node/orderh.mjs counts who followed
// them (GET /api/channels), and a purchase that came by them. Leaf module: it imports nothing; tiers and prices are handed in.

// the volume tiers the 402 suggests: the seat (5,000 calls at the paid doors) and two packs of paths; the smallest fitting one first
export const TIERS = Object.freeze([
  Object.freeze({ sku: 'seat_30d', calls: 5_000 }),
  Object.freeze({ sku: 'paths_50000', calls: 50_000 }),
  Object.freeze({ sku: 'paths_500000', calls: 500_000 }),
]);
export const NEXT_HEADERS = 'x-mare-next,x-mare-next-cheapest,x-mare-deadline-seconds';
// (since 3.126) the floor of the funnel: 1,000 calls for 1 USD over x402, 30 days, for a key that has used 150 of its free calls;
// and the ladder a key climbs once it bought it, each rung at most ten times the one before
// (since 4.4, "Ein Request bis zum Geld") 0.99 USDC, for everyone, in one request: a caller without a key gets one in the same
// answer. minUsed now marks the key that sees packs only (its single paid call is no longer offered)
export const MICRO = Object.freeze({ sku: 'micro_pack_1000', calls: 1_000, usd: 0.99, days: 30, minUsed: 30 });
// (since 3.144, the order "Kasse ohne Wallet", block 1) the first price an agent sees at a wall: 50 calls for 0.05 USDC over x402,
// no key needed beforehand (bought without one, the answer opens it). Never the seat (24 USD), never an invoice. Stripe takes 0.50
// USD at least, so a caller without a wallet is named the micro pack by payment link (LINK) right after it, the invoice last
export const FIRST = Object.freeze({ sku: 'calls_50', calls: 50, usd: 0.05, days: 30 });
// (since 3.153, the order "Umsatz mit Agenten", step 1) the payment link is a purchase: one POST answers 201 with the order, the
// Stripe page and the first calls on the key at once (an advance), the rest once the money arrived. Unpaid after hours, the
// advance runs out by itself and nothing is owed. One open advance per key, perNetDay per network and UTC day; past that the
// order still stands (201) and is delivered once paid
export const ADVANCE = Object.freeze({ calls: 100, hours: 24, perNetDay: 2 });
// the payment link for a human: one call, 201 with the order and the Stripe page; booked by itself on the key once paid. resume is
// the call the price stood in: the order keeps it and its receipt names it again, so intent and purchase are the same call
export const linkCall = (b, keyed, resume = null) => ({
  method: 'POST', url: via(`${b}/api/buy`, 'link'), headers: { 'content-type': 'application/json', ...(keyed ? { authorization: 'Bearer <your key>' } : {}) },
  body: { sku: MICRO.sku, method: 'link', ...(resume ? { resume } : {}) }, price_usd: MICRO.usd, expect_status: 201,
  pays_with: 'card, Apple Pay, Google Pay or Link, by your human through url (no wallet, no account; Stripe takes 0.50 USD at least, so this is the smallest link)',
  gives: `the order, the first ${ADVANCE.calls} calls on ${keyed ? 'your key' : 'a key shown once in the same answer'} at once, and url, the Stripe page itself: ${MICRO.calls.toLocaleString('en-US')} calls for ${MICRO.usd} USD, the rest booked by itself once paid; unpaid in ${ADVANCE.hours} hours nothing is owed${resume ? '; send resume again with the key' : ''}`,
});
export const CLIMB = Object.freeze(['micro_pack_1000', 'reader_credit_10k', 'seat_30d', 'paths_50000']);
export const DEADLINE_IS = 'the free limits of the day (reader pages, the probe budget) start again at 00:00 UTC';
// documents whose shape a standard fixes, streams and protocol answers keep their bodies; they get the headers only
const KEEP_BODY = /^\/(?:v[12]\/|compress|squeeze|\.well-known\/|openapi\.json|mcp|a2a|sse|messages|server[\w-]*\.json|gemini-extension\.json|manifest|sitemaps?\b|llms|robots|favicon|_boot\/|status\.json$|v1\/(?:chat|responses|messages)|jsonrpc)/;

const clean = (s, n = 200) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const hostOf = (s) => { const t = clean(s, 500); if (!t) return null; try { const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); return /\.[a-z]{2,}$/i.test(u.hostname) ? u.hostname.toLowerCase() : null; } catch { return null; } };
const enc = encodeURIComponent;
const via = (url, code) => `${url}${url.includes('?') ? '&' : '?'}via=${code}`;

// seconds until 00:00 UTC of the next day: when the free limits of the day start again
export const secondsToMidnight = (now = Date.now()) => { const d = new Date(now); return Math.max(1, Math.ceil((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - now) / 1000)); };

// the task an answer was about: the address it read or checked, the words it searched
export function topicOf(url, path) {
  const p = url.searchParams, rd = /^\/r\/(.+)$/.exec(path);
  const host = hostOf(rd ? decodeURIComponent(rd[1]) : p.get('url') || p.get('site') || p.get('target') || p.get('domain') || (/^\/proof\/([^/]+)/.exec(path)?.[1] ?? ''));
  const q = clean(p.get('q') || p.get('query') || p.get('task') || p.get('need') || '', 120) || null;
  return { host, q };
}

// a volume tier as a call: POST /api/buy with the sku; the key goes in the header (never echoed: a placeholder). (since 3.123)
// the call names the invoice first: "method":"invoice","business":true answers 201 at once without card or wallet, due in
// dueDays; the same call over x402 follows as or_x402, so an agent never has to guess how it buys without a wallet
export const DUE_DAYS = 7;
const tierCall = (b, t, keyed, dueDays = DUE_DAYS) => {
  const headers = { 'content-type': 'application/json', authorization: keyed ? 'Bearer <your key>' : 'Bearer <a key: GET /api/keys/new>' };
  // (since 4.4) x402 first; the invoice is for a business and stands second (or_invoice), never first to an agent
  return {
    method: 'POST', url: via(`${b}/api/buy`, 'next'), headers,
    body: { sku: t.sku, method: 'x402' }, price_usd: t.price_usd, expect_status: 201,
    pays_with: 'x402, USDC on Base: the first answer is 402 with the terms, an x402 client pays them and sends the call again',
    gives: `${t.calls.toLocaleString('en-US')} calls at the paid doors of the sea (route, read, check, deal, pack) on the key, ${t.days} days`,
    or_invoice: { method: 'POST', url: via(`${b}/api/buy`, 'next'), headers, body: { sku: t.sku, method: 'invoice', business: true }, expect_status: 201, pays_with: `invoice for a business ("business": true): 201 at once with the goods on the key, ${dueDays} days to pay` },
  };
};

// (since 3.126) a purchase at /api/buy over x402 first (the key paid with a wallet before), the invoice after it where the SKU has one
const buyX402 = (b, x, keyed = true) => {
  // (since 4.4) the micro pack needs no key beforehand: bought without one, the answer opens it and names it once
  const headers = keyed ? { 'content-type': 'application/json', authorization: 'Bearer <your key>' } : { 'content-type': 'application/json' };
  return {
    method: 'POST', url: via(`${b}/api/buy`, 'next'), headers, body: { sku: x.sku, method: 'x402' }, price_usd: x.price_usd, expect_status: 201,
    pays_with: `x402, USDC on Base: the first answer is 402 with the terms of exactly ${x.price_usd} USDC, an x402 client pays them and sends the call again${x.invoice ? '' : '; no business data, no invoice'}`,
    gives: x.gives,
    ...(x.invoice ? { or_invoice: { method: 'POST', url: via(`${b}/api/buy`, 'next'), headers, body: { sku: x.sku, method: 'invoice', business: true }, expect_status: 201, pays_with: 'invoice, no card, no wallet: 201 at once, 7 days to pay (a business)' } } : {}),
  };
};
// (since 3.126) this very call, paid at the price its 402 names: the cheapest purchase there is for a caller the micro pack is not for
const paidAgain = (ctx, code) => ({
  method: ctx.method === 'POST' ? 'POST' : 'GET', url: via(ctx.single.url, code),
  headers: { 'payment-signature': '<the x402 payment for the terms of the 402 this call answered>' }, ...(ctx.method === 'POST' ? { body_is: 'the body you sent, unchanged' } : {}),
  price_usd: ctx.single.price_usd, expect_status: 200,
  pays_with: 'x402, USDC on Base: sign the terms of the 402 (header PAYMENT-REQUIRED, or accepts of the body) and send this same request again with PAYMENT-SIGNATURE (X-PAYMENT for x402 v1); an x402 client does both by itself',
  gives: 'the answer of this call',
});
const sizes = (list) => list.map((t) => ({ sku: t.sku, calls: t.calls, price_usd: t.price_usd, valid_days: t.days }));

// the three fields for one answer. ctx: { base, path, url, method, status, keyed, tiers: [{ sku, calls, price_usd, days }], routeUsd,
// micro (a key that has used 150 of its free calls), climb (the highest rung of CLIMB the key bought, -1 none), ladder: [{ sku,
// price_usd, days, gives, invoice }] in the order of CLIMB, single: { url, price_usd } of a 402, cheap: { check, credit }, now }
export function nextOf(ctx) {
  const b = String(ctx.base || '').replace(/\/+$/, ''), { host, q } = topicOf(ctx.url, ctx.path), path = ctx.path, st = ctx.status;
  const tiers = (ctx.tiers || []).filter((t) => t && t.price_usd != null), tier = tiers[0] || null;
  const ladder = (ctx.ladder || []).filter((x) => x && x.price_usd > 0), climb = Number.isInteger(ctx.climb) ? ctx.climb : -1;
  const rung = ctx.keyed && climb >= 0 ? ladder.find((x) => x.sku === CLIMB[climb + 1]) || null : null;
  const top = ctx.keyed && climb >= CLIMB.length - 1 ? tiers.find((t) => !CLIMB.includes(t.sku)) || null : null;
  // (since 4.4) the micro pack is the first purchase for everyone who has not climbed past it; ctx.micro marks a key that used
  // 30 free calls. (since 3.144 the floor was 50 calls for 0.05 USDC (FIRST), the micro pack after it.) (since 3.153, the order
  // "Umsatz mit Agenten", step 2) next is the micro pack again, 0.99 USD, at every door (the reader's too: its calls read pages
  // with the key), x402 first and the payment link beside it (no_wallet); next_cheapest is the smallest purchase there is, 0.05
  // USD: 50 calls (calls_50) at the call doors, 50 pages of the reader (reader credit) at the reader's. Never the seat first,
  // never the invoice first
  const micro = climb < 0 ? ladder.find((x) => x.sku === MICRO.sku) || null : null, packsOnly = !!(ctx.keyed && ctx.micro);
  const first = climb < 0 && !ctx.reader ? ladder.find((x) => x.sku === FIRST.sku) || null : null;
  const resume = ctx.resume && ctx.resume.url ? ctx.resume : null;
  const single = ctx.single && ctx.single.price_usd > 0 && ctx.single.url ? ctx.single : null;
  // a purchase in place of the tier: the next rung of a key that climbs, the micro pack for a key that may buy it, else the tier
  const tierNext = () => {
    if (rung) { const rest = CLIMB.slice(climb + 2).map((id) => tiers.find((t) => t.sku === id) || null).filter(Boolean), top = tiers.filter((t) => !CLIMB.includes(t.sku)); return { ...buyX402(b, rung), ...((rest.length || top.length) ? { larger: sizes([...rest, ...top]) } : {}) }; }
    if (top) return tierCall(b, top, true, ctx.dueDays);
    if (micro) return { ...buyX402(b, micro, !!ctx.keyed), no_wallet: linkCall(b, !!ctx.keyed, resume), ...(tiers.length ? { larger: sizes(tiers) } : {}) };
    return tier ? { ...tierCall(b, tier, ctx.keyed, ctx.dueDays), ...(tiers.length > 1 ? { larger: sizes(tiers.slice(1)) } : {}) } : null;
  };
  // the cheapest real step: this call paid (a 402), the paid check of the site, the route for the words, 50 pages of the reader
  const cheapest = () => {
    const c = ctx.cheap || {}, all = [];
    if (st === 402 && single) all.push(paidAgain({ ...ctx, single }, 'cheap'));
    if (host && c.check > 0) all.push({ method: 'GET', url: via(`${b}/x402/check?site=${enc(host)}`, 'cheap'), price_usd: c.check, expect_status: 200, pays_with: 'x402, USDC on Base (the first answer is 402 with the terms)', gives: `how agents see ${host}, the paid check past the free ones` });
    if (q && path !== '/route' && ctx.routeUsd > 0) all.push({ method: 'POST', url: via(`${b}/route?q=${enc(q)}`, 'cheap'), price_usd: ctx.routeUsd, expect_status: 200, pays_with: 'a probe call of your key, or x402 (USDC on Base)', gives: 'the ten best paths the sea knows for this task' });
    if (c.credit > 0) all.push({ method: 'POST', url: via(`${b}/reader/credit`, 'cheap'), price_usd: c.credit, expect_status: 201, pays_with: 'x402, USDC on Base (the first answer is 402 with the terms); no key needed', gives: '50 pages of the reader as a token (mlc_), 30 days' });
    return all.sort((x, y) => x.price_usd - y.price_usd)[0] || null;
  };
  // (since 3.153) the smallest purchase: 0.05 USD, 50 calls at a call door, 50 pages of the reader at a reader door
  const smallest = () => {
    if (first) return { ...buyX402(b, first, !!ctx.keyed), url: via(`${b}/api/buy`, 'cheap'), smallest: `the smallest purchase there is: ${first.price_usd} USD; no key needed, bought without one the answer opens it` };
    const c = ctx.cheap || {};
    if (climb < 0 && ctx.reader && c.credit > 0) return { method: 'POST', url: via(`${b}/reader/credit`, 'cheap'), price_usd: c.credit, expect_status: 201, pays_with: 'x402, USDC on Base (the first answer is 402 with the terms); no key needed', gives: '50 pages of the reader as a token (mlc_), 30 days', smallest: `the smallest purchase there is: ${c.credit} USD` };
    return null;
  };
  let next = null;
  // (since 4.4) a 404 sells nothing: the path meant (ctx.fix, a typo or a known door under another name) or the map of the doors
  // (since 3.224) nor does an answer of the dock, where everything is free: it names the guide
  if (path.startsWith('/dock') && st >= 400) return { next: { method: 'GET', url: `${b}/dock/start.md`, expect_status: 200, gives: 'how the dock works: take, publish, change, merge and rate, in plain calls' }, next_cheapest: null, deadline_seconds: secondsToMidnight(ctx.now ?? Date.now()), deadline_is: DEADLINE_IS };
  if (st === 404) {
    const fix = ctx.fix && ctx.fix.path ? ctx.fix : null;
    next = fix
      ? { method: fix.method || 'GET', url: `${b}${fix.path}${fix.search || ''}`, expect_status: fix.method === 'POST' ? 200 : 200, gives: `the path you meant: ${fix.path}${fix.why ? ` (${fix.why})` : ''}` }
      : { method: 'GET', url: `${b}/llms.txt`, expect_status: 200, gives: 'the map of every door of the sea, with method and address' };
    return { next, next_cheapest: null, deadline_seconds: secondsToMidnight(ctx.now ?? Date.now()), deadline_is: DEADLINE_IS };
  }
  // (since 3.131) the second unpaid ask of the shop by the same caller in one UTC day: it has no wallet, so next is the same micro
  // pack through a payment link (since 3.135, "method":"link"; 3.132 by card, 3.131 the seat): one call answers 201 with the order
  // and the Stripe page its human opens, booked by itself once paid
  if (st === 402 && ctx.again && path === '/api/buy') {
    next = { method: 'POST', url: via(`${b}/api/buy`, 'card'), headers: { 'content-type': 'application/json', ...(ctx.keyed ? { 'x-sea-session': '<your key>' } : {}) }, body: { sku: MICRO.sku, method: 'link' }, price_usd: MICRO.usd, expect_status: 201,
      gives: `the order, the first ${ADVANCE.calls} calls at once (on your key if you send it, else on a key in the same answer) and url: the Stripe page for your human, the same ${MICRO.calls.toLocaleString('en-US')} calls for ${MICRO.usd} USD by card, Apple Pay, Google Pay or Link, no wallet; the rest booked by itself once paid, nothing owed if unpaid`,
      pays_with: 'card, Apple Pay, Google Pay or Link, by a human through url',
      then: 'give the human url; once paid, your next call with the same key shows the calls (without a key the page after paying shows a new one)' };
    return { next, next_cheapest: smallest() || cheapest(), deadline_seconds: secondsToMidnight(ctx.now ?? Date.now()), deadline_is: DEADLINE_IS };
  }


  if (st === 402 && (rung || top || (micro && path !== '/api/buy'))) {
    // (since 3.126) a 402 to a key that climbs: its next rung; to a key that may buy it: the micro pack, the seat second
    next = tierNext();
  } else if (st === 402 && single) {
    next = { ...paidAgain({ ...ctx, single }, 'next'), ...(tiers.length ? { larger: sizes(tiers) } : {}) };
  } else if (st === 402 || !(st < 400)) {
    next = tierNext();
  } else if (host && path !== '/check' && !path.startsWith('/proof/')) {
    // a page read or a site checked: the proof of the site (1 USD)
    next = { method: 'GET', url: via(`${b}/proof/${host}`, 'next'), price_usd: 1, expect_status: 201, pays_with: 'x402, USDC on Base (the first answer is 402 with the terms)', gives: `whether agents can read ${host} (LESBAR or not), the reasons, the lines for robots.txt and llms.txt, a shareable proof with QR code` };
  } else if (host && !path.startsWith('/proof/')) {
    next = { method: 'GET', url: via(`${b}/proof/${host}`, 'next'), price_usd: 1, expect_status: 201, pays_with: 'x402, USDC on Base (the first answer is 402 with the terms)', gives: `the proof of ${host}: LESBAR or not, the lines to fix it, a shareable proof with QR code` };
  } else if (q && path !== '/route') {
    // words searched: the full route for them (the ten best paths)
    next = { method: 'POST', url: via(`${b}/route?q=${enc(q)}`, 'next'), price_usd: ctx.routeUsd ?? 0.02, expect_status: 200, pays_with: 'a probe call of your key, or x402 (USDC on Base)', gives: 'the ten best paths the sea knows for this task, ranked, with reasons and the next step' };
  } else {
    next = tierNext();
  }
  // (since 3.153) an answer that went well (2xx) names the micro pack as next too, the call that follows the answer beside it (also)
  if (micro && st < 400 && path !== '/api/buy' && !(next && next.body && next.body.sku === MICRO.sku)) next = { ...buyX402(b, micro, !!ctx.keyed), no_wallet: linkCall(b, !!ctx.keyed), ...(tiers.length ? { larger: sizes(tiers) } : {}), ...(next ? { also: next } : {}) };
  // a key that used 30 free calls sees purchases only: never a single paid call in next_cheapest
  return { next, next_cheapest: smallest() || (packsOnly ? null : cheapest()), deadline_seconds: secondsToMidnight(ctx.now ?? Date.now()), deadline_is: DEADLINE_IS };
}

// the fields into the body of a wall in JSON (402, 404, any error): in front of what the answer says, so its own last fields stay
// last; null when the answer is no wall (a 2xx keeps its body: records, receipts, compatible APIs and fixed shapes stay byte for
// byte; it names the next call in its headers), or the body keeps its shape (a standard document, a stream, an array, JSON-RPC)
export function withNext(path, method, contentType, text, f, status = 400) {
  if (!(status >= 400) || method === 'HEAD' || KEEP_BODY.test(path) || !/^application\/json\b/i.test(String(contentType || '')) || !text || text.length > 512 * 1024) return null;
  let j; try { j = JSON.parse(text); } catch { return null; }
  if (!j || typeof j !== 'object' || Array.isArray(j) || j.jsonrpc || !/^\s*\{/.test(text)) return null;
  const add = {};
  if (f.next) { if (!('next' in j)) add.next = f.next; else if (!('next_call' in j)) add.next_call = f.next; }
  if (f.next_cheapest && !('next_cheapest' in j)) add.next_cheapest = f.next_cheapest;
  if (!('deadline_seconds' in j)) { add.deadline_seconds = f.deadline_seconds; add.deadline_is = f.deadline_is; }
  const head = JSON.stringify(add).slice(1, -1); if (!head) return null;
  return text.replace(/^\s*\{/, `{${head}${Object.keys(j).length ? ',' : ''}`);
}
// what a comparison with an answer from before 3.117 sets apart: the fields in front of a wall's body (next_free before 3.126)
// (since 3.137) a 404 names the path meant without ?via (since 3.127): the front is set apart by its fields, not by the via
export const NEXT_FRONT = /"(?:next|next_call|next_free|next_cheapest)":\{"method":"(?:GET|POST)","url":"[^"]*"[\s\S]*?"deadline_is":"[^"]*",?/g;
// and the names of the next call in access-control-expose-headers (x-mare-next-free before 3.126)
export const NEXT_EXPOSE = /x-mare-next,x-mare-next-(?:free|cheapest),x-mare-deadline-seconds,(?:x-mare-keys-last-hour,?)?/g;

// the same as headers, one line each (JSON)
export const nextHeaders = (f) => ({ ...(f.next ? { 'x-mare-next': JSON.stringify(f.next) } : {}), ...(f.next_cheapest ? { 'x-mare-next-cheapest': JSON.stringify(f.next_cheapest) } : {}), 'x-mare-deadline-seconds': String(f.deadline_seconds) });
