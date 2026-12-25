// Mare Liberum · when more come than the node can serve (since 3.260, order OMEGA II, §9.2). On 24 December 2026 a node on two cores answered 100 calls a second with 95 of 100 in 372 ms.
// Asked 300 times a second it still took everybody in, and so nobody was served: half of all waited longer than 19 seconds, and 731 gave up. A queue without an end is no kindness.
// So the node looks at two things before it opens a request: how many are open, and whether its loop had a free moment within the last third of a second (or has not come round for long). The loop
// alone does not show it: work here is cut into pieces and lets others in between, so it comes round quickly while everybody waits. Where both say too much, whoever can come again is told so
// at once with the seconds to wait; an agent goes on with its own search meanwhile. Who is turned away first:
//   3  crawlers and whatever only collects pages          2  pages, lists, searches            1  questions of agents (brain, think, sonar, MCP, A2A)
//   0  the doors that must stay open have places of their own (since 3.262, order OMEGA III, L0.3): the health of the node, a payment or a handoff, a key that was good minutes ago, this machine
//      itself. So many of each come in whatever stands outside; beyond them they wait like everybody else. Until 3.261 a header was enough: "authorization: x" or the name of our own programs was
//      never turned away, by the thousand, before anybody had looked whether the key was one. Now a header says nothing; a key counts once the node has answered it with what only a paid key gets
// And the pages one needs to find the way in (home, llms.txt, prices, how to connect) are handed out as they were a moment ago, when there is no time to make them anew.
// A node that had air in the seconds before lets twice as many wait: they came during one long breath and are served within a second or two. One that has had none for some seconds does not.
// One long breath of the node (an index being laid out) turns nobody away: then few are open. And many that wait for somebody else's page turn nobody away: then the loop is free.
import { performance } from 'node:perf_hooks';
import { createHash } from 'node:crypto';
import { createServer as netServer } from 'node:net';

export const CROWD = Object.freeze({ tickMs: 100, busy: 0.96, ticks: 3, calm: 0.9, wide: 2, doors: 16, open: { 3: 16, 2: 32, 1: 64 }, lagMs: { 3: 300, 2: 600, 1: 1200 }, wait: [2, 6], places: Object.freeze({ health: 8, pay: 32, claim: 8, vouched: 48, house: 16 }), each: 24, vouchMs: 600_000, vouchMost: 5000, readyMs: 3_600_000, againMs: 20_000 });
const CRAWL = /bot\b|crawl|spider|slurp|facebookexternalhit|preview|scan|monitor|archive|http-client|python-requests\/|go-http|okhttp|libwww|scrapy/i, HELPER = /(?:chatgpt|claude|perplexity|gemini|mistral|copilot)[a-z-]*-?user/i;
const HEALTH = /^\/(?:health|uptime|security|_[^/]*|dock)(?=[/.]|$)/, PAY = /^\/(?:k|pass|api\/buy|api\/keys?|buy|till|session|settle|mandate|quote|statement|takt|webhooks?|stripe|x402|pearls|perlen)(?=[/.]|$)/, ASKED = /^\/(?:brain|think|ask|decide|route|course|mcp|a2a|v1|api\/v1|api\/r|read|sonar|sse|rpc|deal|check)(?=\/|$)/;
// which of the places of its own a request may ask for, or null. vouched and house come from the node, never from what the caller writes; a payment in a header is only claimed, so it has few
export function placeOf({ url = '/', headers = {} } = {}, { vouched = false, house = false } = {}) {
  const p = String(url).split('?')[0]; if (house) return 'house'; if (HEALTH.test(p)) return 'health'; if (vouched) return 'vouched'; if (PAY.test(p)) return 'pay'; return headers['x-payment'] || headers['payment-signature'] ? 'claim' : null;
}
export function rankOf({ method = 'GET', url = '/', headers = {} } = {}) {
  const p = String(url).split('?')[0], ua = String(headers['user-agent'] || '');
  if (CRAWL.test(ua) && !HELPER.test(ua)) return 3; return ASKED.test(p) || PAY.test(p) || HEALTH.test(p) || (method === 'POST' && p === '/') ? 1 : method === 'GET' || method === 'HEAD' ? 2 : 1;
}
// the key a request carries, as a hash: it is remembered only so, and only in the memory of this process
const keyHash = (h = {}) => { const k = h['x-sea-credit'] || h['x-sea-session'] || h.authorization; return k ? createHash('sha256').update(String(k).slice(0, 4096)).digest('base64url') : null; };
export function createCrowd({ now = () => performance.now(), limits = CROWD, random = Math.random, timer = true, used = () => performance.eventLoopUtilization() } = {}) {
  let last = now(), lag = 0, clock = null, before = used(), load = 0, full = 0, long = 0; const held = { health: 0, pay: 0, claim: 0, vouched: 0, house: 0 }, good = new Map(), per = new Map(), seats = new WeakMap(); const count = { let_in: 0, turned_away: { 1: 0, 2: 0, 3: 0 }, since: new Date().toISOString(), last: null, longest_ms: 0 };
  // how late the loop is: what it was late by at its last round (fading), or what has passed since then beyond the tick, whichever is more
  const tick = () => { const t = now(), late = Math.max(0, t - last - limits.tickMs); lag = Math.max(late, lag * 0.5); last = t; const u = used(), act = u.active - before.active, idle = u.idle - before.idle; before = u; if (act + idle > 0) { load = act / (act + idle); full = load >= limits.busy ? full + 1 : 0; long = long * 0.95 + 0.05 * load; } count.longest_ms = Math.max(count.longest_ms, Math.round(late)); }, lagNow = () => Math.max(lag, now() - last - limits.tickMs, 0);
  if (timer) { clock = setInterval(tick, limits.tickMs); clock.unref?.(); }
  return {
    tick, lag: lagNow, load: () => load, stop: () => clearInterval(clock),
    // the node has just answered this request with what only a paid key gets: for ten minutes the same key has a place of its own
    vouch(req) { const k = keyHash(req.headers); if (!k) return false; good.delete(k); good.set(k, now() + limits.vouchMs); if (good.size > limits.vouchMost) good.delete(good.keys().next().value); return true; },
    // the request is over: its place is free again
    left(req) { const s = seats.get(req); if (!s) return; seats.delete(req); held[s.place]--; if (s.key) { const n = (per.get(s.key) || 1) - 1; if (n > 0) per.set(s.key, n); else per.delete(s.key); } },
    places: () => ({ ...held }),
    // open: how many are open now, this one with them → null (come in) or { rank, seconds }. house: it came from this machine itself, not through the web server in front
    turn(req, open, { house = false } = {}) {
      const key = keyHash(req.headers), until = key ? good.get(key) : 0, vouched = !!until && until > now(), place = placeOf(req, { vouched, house }), few = place !== 'vouched' || (per.get(key) || 0) < limits.each;
      if (place && held[place] < limits.places[place] && few) { held[place]++; if (place === 'vouched') per.set(key, (per.get(key) || 0) + 1); seats.set(req, { place, key: place === 'vouched' ? key : null }); count.let_in++; return null; }
      const rank = rankOf(req); const room = limits.open[rank] * (long < limits.calm ? limits.wide : 1); if (open <= room || (full < limits.ticks && lagNow() <= limits.lagMs[rank])) { count.let_in++; return null; } count.turned_away[rank]++; count.last = new Date().toISOString(); return { rank, seconds: limits.wait[0] + Math.floor(random() * (limits.wait[1] - limits.wait[0] + 1)) }; },
    stats: () => ({ what: 'who was told to come again because more came than the node could serve at once; counted since this node started', ...count, turned_away: { crawlers: count.turned_away[3], pages: count.turned_away[2], agents: count.turned_away[1] } }),
  };
}
// Whoever is new has to be let in before he can be told anything, and Node lets in one new connection for each round of its loop (libuv 1.51; measured here: 25 rounds, 25 let in). With rounds
// of a tenth of a second a burst of 300 stood outside for half a minute and no line of this file ever saw them. So the same port gets more doors: each listens for itself (SO_REUSEPORT, Node
// 22.12 and later), and what comes in is handed to the one server. Where the system does not allow it there is one door, as before
export function moreDoors(server, { port, host, backlog = 4096, n = CROWD.doors, log = () => {} } = {}) {
  const extra = []; let told = false; for (let i = 1; i < n; i++) { const d = netServer({ allowHalfOpen: true, noDelay: true }, (s) => server.emit('connection', s)); d.on('error', (e) => { if (!told) { told = true; log('mare_doors', `one door: ${e?.code || e?.message}`); } }); d.listen({ port, host, backlog, reusePort: true }); d.unref(); extra.push(d); }
  return { count: () => 1 + extra.filter((d) => d.listening).length, close: () => { for (const d of extra) { try { d.close(); } catch { /* it never opened */ } } } };
}
// the pages of the way in, as they were given out last: { put(path, kind, answer), take(path, kind) }. Only whole answers to a bare address without a key are kept, one of each kind
export const ENTRY = Object.freeze(['/', '/de', '/llms.txt', '/prices', '/prices.json', '/pricing', '/connect', '/connect.json', '/first', '/start', '/install', '/developers', '/skill.md', '/openapi.json', '/earn', '/earn.json', '/facts', '/terms', '/privacy', '/robots.txt', '/.well-known/agent-card.json', '/.well-known/x402', '/.well-known/mcp/server-card.json']);
export const kindOf = (h = {}) => { const a = String(h.accept || ''), ua = String(h['user-agent'] || ''); return `${/text\/markdown/.test(a) ? 'md' : /text\/html/.test(a) ? 'html' : /json/.test(a) ? 'json' : 'any'}|${HELPER.test(ua) ? 'helper' : CRAWL.test(ua) ? 'crawler' : 'plain'}`; };
export function createReady({ now = Date.now, limits = CROWD, paths = ENTRY, maxBody = 1_500_000 } = {}) {
  const m = new Map(), set = new Set(paths), bare = (req) => req.method === 'GET' && set.has(req.url) && !keyHash(req.headers);
  return {
    wants(req) { if (!bare(req)) return false; const x = m.get(`${req.url}|${kindOf(req.headers)}`); return !x || now() - x.at > limits.againMs; },
    put(req, { status, headers, body }) { if (status !== 200 || !body || body.length > maxBody || headers['set-cookie'] || /no-store|private/.test(headers['cache-control'] || '')) return false; m.set(`${req.url}|${kindOf(req.headers)}`, { at: now(), headers, body }); return true; },
    take(req) { const get = req.method === 'HEAD' ? { ...req, method: 'GET', url: req.url, headers: req.headers } : req; if (!bare(get)) return null; const x = m.get(`${req.url}|${kindOf(req.headers)}`); return x && now() - x.at < limits.readyMs ? { status: 200, headers: { ...x.headers, 'x-mare-ready': String(Math.round((now() - x.at) / 1000)) }, body: x.body } : null; }, size: () => m.size,
  };
}
export function busyAnswer({ seconds }) { const body = JSON.stringify({ error: { code: 'BUSY', message: `more ask at this moment than this node can serve; ask again in ${seconds} seconds and use your own search meanwhile` }, retry_after_s: seconds, charged: false }); return { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(body), 'retry-after': String(seconds), 'cache-control': 'no-store', 'access-control-allow-origin': '*' }, body }; }
