// Mare Liberum · the next call (since 3.117, the order "Der Strom", block 1). Every answer of the sea names the call that comes
// after it, ready to send as it stands: method, whole address, headers, body, the price in USD and the status to expect (next);
// a call that costs nothing, so an agent never stands at a wall without a way on (next_free); and when the situation changes
// (deadline_seconds: the free limits of the day start again at 00:00 UTC). Every answer carries them as X-Mare-Next,
// X-Mare-Next-Free and X-Mare-Deadline-Seconds; a wall in JSON (402, 404, any error) carries them in front of its body as well. A 402 suggests a volume tier and never
// the single call; its x402 terms still name the single amount, because an x402 client pays exactly what the terms name.
// The addresses carry ?via=next and ?via=free: node/orderh.mjs counts who followed them (GET /api/channels), and a purchase that
// came by them. Leaf module: it imports nothing; the tiers and the price of a route are handed in.

// the volume tiers the 402 suggests: the seat (5,000 calls at the paid doors) and two packs of paths; the smallest fitting one first
export const TIERS = Object.freeze([
  Object.freeze({ sku: 'seat_30d', calls: 5_000 }),
  Object.freeze({ sku: 'paths_50000', calls: 50_000 }),
  Object.freeze({ sku: 'paths_500000', calls: 500_000 }),
]);
export const NEXT_HEADERS = 'x-mare-next,x-mare-next-free,x-mare-deadline-seconds';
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
  const headers = { 'content-type': 'application/json', authorization: keyed ? 'Bearer <your key>' : 'Bearer <the key that next_free opens>' };
  return {
    method: 'POST', url: via(`${b}/api/buy`, 'next'), headers,
    body: { sku: t.sku, method: 'invoice', business: true }, price_usd: t.price_usd, expect_status: 201,
    pays_with: `invoice, no card, no wallet: 201 at once with the goods on the key, ${dueDays} days to pay (x402 with {"order_id","method":"x402"}, or by card); for a business ("business": true)`,
    gives: `${t.calls.toLocaleString('en-US')} calls at the paid doors of the sea (route, read, check, deal, pack) on the key, ${t.days} days`,
    or_x402: { method: 'POST', url: via(`${b}/api/buy`, 'next'), headers, body: { sku: t.sku, method: 'x402' }, expect_status: 201, pays_with: 'x402, USDC on Base: the first answer is 402 with the terms, an x402 client pays them and sends the call again' },
  };
};

// the three fields for one answer. ctx: { base, path, url, status, keyed, tiers: [{ sku, calls, price_usd, days }], routeUsd, now }
export function nextOf(ctx) {
  const b = String(ctx.base || '').replace(/\/+$/, ''), { host, q } = topicOf(ctx.url, ctx.path), path = ctx.path, st = ctx.status;
  const tiers = (ctx.tiers || []).filter((t) => t && t.price_usd != null), tier = tiers[0] || null;
  const free = (url, gives) => ({ method: 'GET', url: via(url, 'free'), price_usd: 0, expect_status: 200, gives });
  const keyFree = free(`${b}/api/keys/new`, 'a key in one request: 200 probe calls at the paid doors, no account');
  let next = null, nextFree = null;
  if (st === 402 || !(st < 400)) {
    // a wall (402, an error): the volume tier, never the single call; a free way on
    next = tier ? { ...tierCall(b, tier, ctx.keyed, ctx.dueDays), ...(tiers.length > 1 ? { larger: tiers.slice(1).map((t) => ({ sku: t.sku, calls: t.calls, price_usd: t.price_usd, valid_days: t.days })) } : {}) } : null;
    nextFree = !ctx.keyed ? keyFree : host ? free(`${b}/check?site=${enc(host)}`, 'how agents see this site, free') : q ? free(`${b}/find.json?q=${enc(q)}`, 'the open index for these words, free') : free(`${b}/prices.json`, 'every price of the sea as data');
  } else if (host && path !== '/check' && !path.startsWith('/proof/')) {
    // a page read or a site checked: the proof of the site (1 USD), then the free check
    next = { method: 'GET', url: via(`${b}/proof/${host}`, 'next'), price_usd: 1, expect_status: 201, pays_with: 'x402, USDC on Base (the first answer is 402 with the terms)', gives: `whether agents can read ${host} (LESBAR or not), the reasons, the lines for robots.txt and llms.txt, a shareable proof with QR code` };
    nextFree = free(`${b}/check?site=${enc(host)}`, `how agents see ${host}, free`);
  } else if (host && !path.startsWith('/proof/')) {
    next = { method: 'GET', url: via(`${b}/proof/${host}`, 'next'), price_usd: 1, expect_status: 201, pays_with: 'x402, USDC on Base (the first answer is 402 with the terms)', gives: `the proof of ${host}: LESBAR or not, the lines to fix it, a shareable proof with QR code` };
    nextFree = free(`${b}/r/https://${host}/llms.txt`, `what ${host} publishes for agents, as Markdown, free`);
  } else if (q && path !== '/route') {
    // words searched: the full route for them (the ten best paths), then the open index
    next = { method: 'POST', url: via(`${b}/route?q=${enc(q)}`, 'next'), price_usd: ctx.routeUsd ?? 0.02, expect_status: 200, pays_with: 'a probe call of your key, or x402 (USDC on Base)', gives: 'the ten best paths the sea knows for this task, ranked, with reasons and the next step' };
    nextFree = free(`${b}/find.json?q=${enc(q)}`, 'the open index for these words, free');
  } else {
    next = tier ? tierCall(b, tier, ctx.keyed, ctx.dueDays) : null;
    nextFree = !ctx.keyed ? keyFree : q ? free(`${b}/brain?q=${enc(q)}`, 'what other agents found for this task, free') : free(`${b}/api/broker/open`, 'tasks other agents could not do yet, free to read');
  }
  return { next, next_free: nextFree, deadline_seconds: secondsToMidnight(ctx.now ?? Date.now()), deadline_is: DEADLINE_IS };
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
  if (f.next_free && !('next_free' in j)) add.next_free = f.next_free;
  if (!('deadline_seconds' in j)) { add.deadline_seconds = f.deadline_seconds; add.deadline_is = f.deadline_is; }
  const head = JSON.stringify(add).slice(1, -1); if (!head) return null;
  return text.replace(/^\s*\{/, `{${head}${Object.keys(j).length ? ',' : ''}`);
}
// what a comparison with an answer from before 3.117 sets apart: the fields in front of a wall's body
export const NEXT_FRONT = /"(?:next|next_call|next_free)":\{"method":"(?:GET|POST)","url":"[^"]*[?&]via=(?:next|free)[\s\S]*?"deadline_is":"[^"]*",?/g;

// the same as headers, one line each (JSON)
export const nextHeaders = (f) => ({ ...(f.next ? { 'x-mare-next': JSON.stringify(f.next) } : {}), ...(f.next_free ? { 'x-mare-next-free': JSON.stringify(f.next_free) } : {}), 'x-mare-deadline-seconds': String(f.deadline_seconds) });
