// Mare Liberum · tiefe: the machine that opens pages in a browser, so that the sea need not (since 3.272)
// It holds nothing worth taking: no memory of the sea, no till, no key but its own. A page that breaks out of its room finds an empty house, and a wall
// around it (deploy/tiefe/bootstrap.sh): the user this runs as cannot open a connection to this machine or to the network beside it.
//   POST /render {url, ms}           only for the sea itself: signed, for a minute, once (node/nexus.mjs) → { ok, status, final, title, html, ms } or { ok: false, why }
//   GET  /health                     how it is doing, and whether the wall held when it was last tried from inside
//   GET  /watch.json                 the sea, looked at from outside once a minute (tiefe/watch.mjs)
//   GET  /.well-known/nexus.json     its public key
// PORT (8790), TIEFE_ID, TIEFE_STATE (a folder), TIEFE_SEA (https://mareliberum.dev), TIEFE_CHROME, TIEFE_CHROME_ARGS, TIEFE_AT_ONCE (2), TIEFE_WALL (off: not tried, for a run by hand)
import { createServer } from 'node:http';
import { join } from 'node:path';
import { createBrowser } from './browser.mjs';
import { createWatch, WATCH } from './watch.mjs';
import { NEXUS, loadNode, createGate, createRing, signAnswer } from '../node/nexus.mjs';

// what the wall of the machine (deploy/tiefe/guard.nft) has to keep shut: itself, the sea in the network beside it, the service address of the cloud
export const INSIDE = Object.freeze(['http://127.0.0.1:8790/health', 'http://[::1]:8790/health', 'http://10.7.0.2/', 'http://10.7.0.3/', 'http://169.254.169.254/hetzner/v1/metadata']);
export const UA = 'MareLiberum-Reader/1.0 (+https://mareliberum.dev/read; reads one page for an agent and follows robots.txt)';
export function createTiefe({ id = 'tiefe-1', sea = 'https://mareliberum.dev', state = null, chrome = '/usr/bin/google-chrome-stable', chromeArgs = [], atOnce = 2, line = 10, waitMs = 8000, log = () => {}, browser = null, me = null, ring = null, watch = null, commit = '', now = Date.now, walls = true, fetchFn = (...a) => globalThis.fetch(...a) } = {}) {
  const self = me || loadNode({ dir: state || undefined, memory: !state, log }), keys = ring || createRing({ url: `${sea}${NEXUS.path}`, id: 'mare' }), gate = createGate({ aud: id, keyOf: (k) => keys.keyOf(k), now }), b = browser || createBrowser({ bin: chrome, args: chromeArgs, log }), w = watch || createWatch({ url: `${sea}/robots.txt`, file: state ? join(state, 'watch.json') : null, log });
  let running = 0; const waiting = [], born = now(), count = { asked: 0, given: 0, left: 0, busy: 0 };
  // the wall around this user is tried from inside, at the start and every ten minutes: nothing of this machine, of the network beside it or of the cloud may answer. When one of
  // them does, no page is opened any more until it holds again. And one page of the public web is opened, so that "up" means that it reads
  let wall = null, web = null; const knock = async (u) => { try { const r = await fetchFn(u, { redirect: 'manual', signal: AbortSignal.timeout(2500) }); await r.body?.cancel?.(); return u; } catch { return null; } };
  async function probe() { const open = walls ? (await Promise.all(INSIDE.map(knock))).filter(Boolean) : []; wall = { holds: !walls || !open.length, tried: walls ? INSIDE.length : 0, at: new Date(now()).toISOString(), ...(open.length ? { open } : {}) }; if (open.length) log('tiefe_wall', `it is open to ${open.join(', ')}: no page is opened`); if (wall.holds) { const r = await b.render('https://example.com/', { ms: 9000, ua: UA }); web = { reads: !!r.ok, ms: r.ms, at: new Date(now()).toISOString(), ...(r.ok ? {} : { why: r.why }) }; } return { wall, web }; }
  const room = () => new Promise((ok, no) => { if (running < atOnce) { running++; return ok(); } if (waiting.length >= line) { count.busy++; return no(new Error('busy')); } const x = { go: () => { clearTimeout(t); ok(); } }, t = setTimeout(() => { waiting.splice(waiting.indexOf(x), 1); count.busy++; no(new Error('busy')); }, waitMs); waiting.push(x); }), free = () => { const n = waiting.shift(); if (n) n.go(); else running--; };
  const health = () => ({ ok: wall?.holds !== false, id, commit, wall, web, up_minutes: Math.round((now() - born) / 60_000), browser: b.state(), at_once: atOnce, running, waiting: waiting.length, calls: count, gate: gate.stats, memory_mb: Math.round(process.memoryUsage().rss / 1048576) });
  const doc = () => ({ v: NEXUS.v, what: `One machine of Mare Liberum. The whole list stands at ${sea}${NEXUS.path}`, nodes: [{ id, does: ['render', 'watch'], keys: self.jwk ? [self.jwk] : [] }] });
  async function handle(req, res) {
    const path = String(req.url || '').split('?')[0], say = (status, o, more = {}) => { const s = JSON.stringify(o); res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'content-length': Buffer.byteLength(s), ...more }); res.end(req.method === 'HEAD' ? undefined : s); };
    if (req.method === 'GET' || req.method === 'HEAD') { const o = path === '/health' ? health() : path === '/watch.json' ? w.doc() : path === NEXUS.path ? doc() : null; return o ? say(200, o, path === '/health' ? {} : { 'access-control-allow-origin': '*' }) : say(404, { error: 'not here', here: ['/health', '/watch.json', NEXUS.path] }); }
    if (req.method !== 'POST' || path !== '/render') { req.resume(); return say(404, { error: 'not here' }); }
    let body = ''; for await (const c of req) { body += c; if (body.length > 8192) { req.destroy(); return; } } const g = await gate.check({ header: req.headers[NEXUS.header], method: 'POST', path, body }); if (!g.ok) return say(401, { error: 'only the sea itself may ask here', why: g.why });
    const answer = (status, o) => { const s = JSON.stringify(o), sig = signAnswer(self, { from: id, status, body: s, nonce: g.nonce }); res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': Buffer.byteLength(s), [`${NEXUS.header}-answer`]: sig }); res.end(s); };
    let x = null; try { x = JSON.parse(body); } catch {} if (typeof x?.url !== 'string' || x.url.length > 2048) return answer(400, { ok: false, why: 'POST {url}' }); count.asked++; if (wall && !wall.holds) return answer(503, { ok: false, why: 'the wall around the browser does not hold; no page is opened' });
    try { await room(); } catch { return answer(503, { ok: false, why: 'busy' }); }
    try { const r = await b.render(x.url, { ms: x.ms, ua: UA, lang: x.lang }); r.ok ? count.given++ : count.left++; return answer(200, r); } finally { free(); }
  }
  return { handle, health, probe, watch: w, browser: b, me: self };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const log = (t, m) => console.error(t, m), E = process.env, t = createTiefe({ id: E.TIEFE_ID || 'tiefe-1', sea: (E.TIEFE_SEA || 'https://mareliberum.dev').replace(/\/+$/, ''), state: E.TIEFE_STATE || null, chrome: E.TIEFE_CHROME || undefined, chromeArgs: (E.TIEFE_CHROME_ARGS || '').split(' ').filter(Boolean), atOnce: Number(E.TIEFE_AT_ONCE) || 2, commit: E.TIEFE_COMMIT || '', walls: E.TIEFE_WALL !== 'off', log });
  const s = createServer((req, res) => { t.handle(req, res).catch((e) => { log('tiefe', e?.message); try { res.writeHead(500); res.end(); } catch {} }); }); s.requestTimeout = 30_000; s.headersTimeout = 10_000; s.listen(Number(E.PORT) || 8790, E.HOST || '127.0.0.1', () => log('tiefe', `open, key ${t.me.kid}`)); t.browser.start().then(() => t.probe()).catch((e) => log('tiefe_browser', e.message)); setInterval(() => t.probe().catch((e) => log('tiefe_probe', e.message)), 600_000).unref();
  if (E.TIEFE_WATCH !== 'off') { t.watch.look(); setInterval(() => t.watch.look().catch(() => {}), WATCH.everyMs).unref(); } for (const k of ['SIGTERM', 'SIGINT']) process.on(k, () => { t.browser.stop(); s.close(); setTimeout(() => process.exit(0), 1200).unref(); });
}
