// Mare Liberum · when more come than the node can serve (since 3.260, order OMEGA II, §9.2). On 24 December 2026 a node on two cores answered 100 calls a second with 95 of 100 in 372 ms.
// Asked 300 times a second it still took everybody in, and so nobody was served: half of all waited longer than 19 seconds, and 731 gave up. A queue without an end is no kindness.
// So the node looks at two things before it opens a request: how many are open, and whether its loop had a free moment within the last third of a second (or has not come round for long). The loop
// alone does not show it: work here is cut into pieces and lets others in between, so it comes round quickly while everybody waits. Where both say too much, whoever can come again is told so
// at once with the seconds to wait; an agent goes on with its own search meanwhile. Who is turned away first:
//   3  crawlers and whatever only collects pages          2  pages, lists, searches            1  questions of agents (brain, think, sonar, MCP, A2A)
//   0  never: a payment, a key, a handoff being left or fetched, the health of the node, the sea's own calls
// A node that had air in the seconds before lets twice as many wait: they came during one long breath and are served within a second or two. One that has had none for some seconds does not.
// One long breath of the node (an index being laid out) turns nobody away: then few are open. And many that wait for somebody else's page turn nobody away: then the loop is free.
import { performance } from 'node:perf_hooks';
import { createServer as netServer } from 'node:net';

export const CROWD = Object.freeze({ tickMs: 100, busy: 0.96, ticks: 3, calm: 0.9, wide: 2, doors: 16, open: { 3: 16, 2: 32, 1: 64 }, lagMs: { 3: 300, 2: 600, 1: 1200 }, wait: [2, 6] });
const CRAWL = /bot\b|crawl|spider|slurp|facebookexternalhit|preview|scan|monitor|archive|http-client|python-requests\/|go-http|okhttp|libwww|scrapy/i, HELPER = /(?:chatgpt|claude|perplexity|gemini|mistral|copilot)[a-z-]*-?user/i;
const NEVER = /^\/(?:health|_[^/]*|k|pass|api\/buy|api\/keys?|buy|till|session|settle|mandate|quote|statement|takt|webhooks?|stripe|x402|pearls|perlen|dock|uptime|security)(?=[/.]|$)/, ASKED = /^\/(?:brain|think|ask|decide|route|course|mcp|a2a|v1|api\/v1|api\/r|read|sonar|sse|rpc|deal|check)(?=\/|$)/;
export function rankOf({ method = 'GET', url = '/', headers = {} } = {}) {
  const p = String(url).split('?')[0], ua = String(headers['user-agent'] || ''); if (/^MareLiberum-/.test(ua) || headers.authorization || headers['x-sea-session'] || headers['x-payment'] || headers['payment-signature'] || headers['stripe-signature'] || NEVER.test(p)) return 0;
  if (CRAWL.test(ua) && !HELPER.test(ua)) return 3; return ASKED.test(p) || (method === 'POST' && p === '/') ? 1 : method === 'GET' || method === 'HEAD' ? 2 : 1;
}
export function createCrowd({ now = () => performance.now(), limits = CROWD, random = Math.random, timer = true, used = () => performance.eventLoopUtilization() } = {}) {
  let last = now(), lag = 0, clock = null, before = used(), load = 0, full = 0, long = 0; const count = { let_in: 0, turned_away: { 1: 0, 2: 0, 3: 0 }, since: new Date().toISOString(), last: null, longest_ms: 0 };
  // how late the loop is: what it was late by at its last round (fading), or what has passed since then beyond the tick, whichever is more
  const tick = () => { const t = now(), late = Math.max(0, t - last - limits.tickMs); lag = Math.max(late, lag * 0.5); last = t; const u = used(), act = u.active - before.active, idle = u.idle - before.idle; before = u; if (act + idle > 0) { load = act / (act + idle); full = load >= limits.busy ? full + 1 : 0; long = long * 0.95 + 0.05 * load; } count.longest_ms = Math.max(count.longest_ms, Math.round(late)); }, lagNow = () => Math.max(lag, now() - last - limits.tickMs, 0);
  if (timer) { clock = setInterval(tick, limits.tickMs); clock.unref?.(); }
  return {
    tick, lag: lagNow, load: () => load, stop: () => clearInterval(clock),
    // open: how many are open now, this one with them → null (come in) or { rank, seconds }
    turn(req, open) { const rank = rankOf(req); const room = limits.open[rank] * (long < limits.calm ? limits.wide : 1); if (!rank || open <= room || (full < limits.ticks && lagNow() <= limits.lagMs[rank])) { count.let_in++; return null; } count.turned_away[rank]++; count.last = new Date().toISOString(); return { rank, seconds: limits.wait[0] + Math.floor(random() * (limits.wait[1] - limits.wait[0] + 1)) }; },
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
export function busyAnswer({ seconds }) { const body = JSON.stringify({ error: { code: 'BUSY', message: `more ask at this moment than this node can serve; ask again in ${seconds} seconds and use your own search meanwhile` }, retry_after_s: seconds, charged: false }); return { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(body), 'retry-after': String(seconds), 'cache-control': 'no-store', 'access-control-allow-origin': '*' }, body }; }
