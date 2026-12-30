// Mare Liberum · the front of the node: small threads that open the door, so that a rush or a standstill of the node keeps nobody waiting (change 383)
// Order of Daouda Ndiaye of 29 December 2026, 16:32: the server has to stand and stay quick when a million come at once.
// The node is one thread, and everything passes through it. Measured that day: three of the four cores had nothing to do, while a light page took 0.37 s in the middle and
// 4 s at worst, because the one thread stood still for seconds. So the port belongs to a few threads that do nothing else (the hands):
//   a quiet hour   everything goes on to the node as before. It counts, it decides, it answers. The hand keeps a copy of the open pages that say they may be kept
//   a standstill   a page the hand has a copy of is given out after graceMs; the answer of the node renews the copy when it comes
//   a rush         no more than atMain such pages stand before the node at once. Whoever comes beyond that gets the copy at once, and is told to the node, which counts him when it
//                  has air. Many who want the same page no hand has yet wait for one answer
//   a new release  the hands open the door before the node has read its state, with the copies the last node left, and hold everything else until the node is there
// Never a copy: a call that writes, one with a key, a payment, a cookie or a range, one that did not come through the web server in front (the watch of this machine asks the node
// itself), and an answer that is not for everybody. A copy carries the header x-mare-front. Without the threads the node opens the port itself: nothing hangs on this file.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import http from 'node:http';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { brotliCompress, gzip, constants } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { callerOf } from './callers.mjs';

export const FRONT = Object.freeze({ pressFrom: 2048, quality: 9, hands: 3, graceMs: 150, atMain: 8, maxBody: 1_000_000, maxIn: 1024 * 1024, maxBytes: 40 * 1048576, most: 3000, lateMs: 900_000, staleMs: 86_400_000, holdMs: 25_000, held: 2000, keepMs: 300_000, tellMs: 1000, rows: 5000, sayMs: 5000, heapMB: 192, tries: 5 });
const HOP = new Set(['connection', 'keep-alive', 'transfer-encoding', 'proxy-connection', 'upgrade', 'te', 'trailer']), OWNED = /^(?:authorization|cookie|range|payment|x-payment|x-api-key|idempotency-key|x-(?:sea|mare|moltbook)-)/;
// the pages everybody can find and everybody sees the same: only of these a copy is kept. A question, a search and an address that carries somebody's own always go to the node
const OPEN = /^\/(?:$|de$|(?:e|site|code|earn|ways|index|repos|dock|reef|buy|x402-apis|facts|jobs|aboard|guides|sitemaps|start|developers|install|connect|prices|pricing|board|seen|atlas|works|week|trust|why|learn|research|open|skills)(?:[/.][^?]*)?$|(?:customers|customers\/versus|de\/kunden|pick|swarm|cents|(?:de\/)?home-assistant|research\/checked|de\/recherche)$|(?:llms|guide|robots)\.txt$|sitemap[\w-]*\.xml$|skill\.md$|openapi\.json$|entry\?id=[^&]+$|\.well-known\/(?!mare)[^?]+$)/;
// marks a link was given on its way (which newsletter, which search) change no page; the node still hears them, because it counts the address as it came
const bare = (u) => { const i = u.indexOf('?'); if (i < 0) return u; const q = u.slice(i + 1).split('&').filter((x) => !/^(?:utm_\w+|fbclid|gclid|msclkid)=/.test(x)).join('&'); return q ? `${u.slice(0, i)}?${q}` : u.slice(0, i); };
const accepts = (a = '') => (/text\/html/.test(a) ? 'h' : /application\/json/.test(a) ? 'j' : /text\/markdown/.test(a) ? 'm' : '-');

// may a copy answer this request at all? Its name for the store, or null
const kinds = new Map(), MARKS = ['sec-fetch-mode', 'sec-fetch-site', 'sec-fetch-dest', 'upgrade-insecure-requests'];
function kindOf(h) { const k = `${MARKS.some((m) => h[m]) ? 1 : 0}${h['user-agent'] || ''}`; let v = kinds.get(k); if (v === undefined) { { const w = callerOf({ get: (n) => h[n] || null }); v = `${w.kind} ${String(w.name || '').replace(/\s/g, '_').slice(0, 40)}`; } if (kinds.size > 5000) kinds.clear(); kinds.set(k, v); } return v; }
export function nameOf(req) {
  const h = req.headers; if (req.method !== 'GET' || !h['x-forwarded-for'] || req.url.length > 600 || req.url[0] !== '/') return null;
  for (const k in h) if (OWNED.test(k)) return null;
  const u = bare(req.url); if (!OPEN.test(u)) return null; return `${h.host || ''} ${accepts(h.accept)} ${/^\s*([a-z]{2})/i.exec(h['accept-language'] || '')?.[1].toLowerCase() || '-'} ${kindOf(h)} ${u}`;
}
// how long an answer may be kept, or null: only what it says itself (s-maxage, or public with max-age)
export function termOf(status, h) {
  const cc = String(h['cache-control'] || ''), s = /s-maxage=(\d+)/.exec(cc) || (/\bpublic\b/.test(cc) ? /max-age=(\d+)/.exec(cc) : null); if (status !== 200 || !s || !+s[1] || /private|no-store/.test(cc) || h['set-cookie'] || h['content-encoding']) return null;
  if (String(h.vary || '').split(',').some((v) => v.trim() && !/^(?:accept|accept-encoding|accept-language|user-agent)$/i.test(v.trim()))) return null;
  return { fresh: +s[1] * 1000, stale: (+s[1] + Number(/stale-while-revalidate=(\d+)/.exec(cc)?.[1] || 0)) * 1000 };
}
const pairs = (raw, drop = () => false) => { const out = []; for (let i = 0; i < raw.length; i += 2) { const k = raw[i].toLowerCase(); if (!HOP.has(k) && !drop(k)) out.push(raw[i], raw[i + 1]); } return out; };

// (since change 383) in a rush the same page is given out thousands of times, and the web server in front pressed it anew for each of them: a third of a millisecond to a whole one, more than the
// hand itself needs. So a copy that is asked for a second time is pressed once, better than the web server has time for, and goes out like that to whoever understands it
export function pressed(x, accept = '', limits = FRONT) {
  if (x.body.length < limits.pressFrom || !/^(?:text\/|application\/(?:json|xml|\w+\+(?:json|xml)))|\bjavascript\b/.test(headOf(x.head, 'content-type') || '')) return null;
  const how = /(?:^|[,\s])br(?!\s*;\s*q=0(?:\.0*)?(?:,|$))/i.test(accept) ? 'br' : /(?:^|[,\s])gzip(?!\s*;\s*q=0(?:\.0*)?(?:,|$))/i.test(accept) ? 'gzip' : null; if (!how) return null;
  const z = (x.z ||= {}); if (z[how]) return z[how]; if (z[how] === undefined && (z.asked = (z.asked || 0) + 1) > 1) {
    z[how] = null; const done = (e, b) => { if (!e && b.length < x.body.length) z[how] = { body: b, head: withPress(x.head, how) }; };
    if (how === 'br') brotliCompress(x.body, { params: { [constants.BROTLI_PARAM_QUALITY]: limits.quality, [constants.BROTLI_PARAM_SIZE_HINT]: x.body.length } }, done); else gzip(x.body, { level: 9 }, done);
  } return null;
}
const headOf = (head, name) => { for (let i = 0; i < head.length; i += 2) if (head[i].toLowerCase() === name) return head[i + 1]; return null; };
function withPress(head, how) {
  const out = [], vary = headOf(head, 'vary'); for (let i = 0; i < head.length; i += 2) { const k = head[i].toLowerCase(); if (k === 'vary') continue; out.push(head[i], k === 'etag' && !/^W\//.test(head[i + 1]) ? `W/${head[i + 1]}` : head[i + 1]); }
  return [...out, 'vary', !vary ? 'accept-encoding' : /accept-encoding|\*/i.test(vary) ? vary : `${vary}, accept-encoding`, 'content-encoding', how];
}

export function createCopies({ limits = FRONT, now = Date.now } = {}) {
  const m = new Map(); let bytes = 0; const drop = (k) => { const x = m.get(k); if (x) { bytes -= x.size; m.delete(k); } };
  return {
    // for a standstill: within what the answer allowed and at least a quarter of an hour; anyhow: up to a day, for a rush (where one goes for a new one, see below) and while the node is away
    get(k, anyhow = false) { const x = m.get(k); if (!x) return null; const age = now() - x.at; if (age > limits.staleMs) { drop(k); return null; } if (!anyhow && age > Math.max(x.stale, limits.lateMs)) return null; m.delete(k); m.set(k, x); return x; },
    put(k, { head, body, term, at = now() }) { if (body.length > limits.maxBody) return false; drop(k); const x = { head, body, at, stale: term.stale, size: Math.round(body.length * 1.3) + 600 }; m.set(k, x); bytes += x.size; for (const f of m.keys()) { if (bytes <= limits.maxBytes && m.size <= limits.most) break; drop(f); } return true; },
    write(file) { const l = []; for (const [k, x] of m) if (now() - x.at < limits.staleMs ) l.push(JSON.stringify([k, x.at, x.stale, x.head, x.body.toString('base64')])); writeFileSync(`${file}.tmp`, l.join('\n'), { mode: 0o600 }); renameSync(`${file}.tmp`, file); return l.length; },
    read(file) { let n = 0; try { for (const t of readFileSync(file, 'utf8').split('\n')) { if (!t) continue; try { const [k, at, stale, head, b] = JSON.parse(t); if (typeof k === 'string' && Array.isArray(head) && now() - at < limits.staleMs && this.put(k, { head, body: Buffer.from(b, 'base64'), term: { stale }, at })) n++; } catch { /* a torn line */ } } } catch { /* the first time there is none */ } return n; },
    size: () => m.size, bytes: () => bytes,
  };
}

// one hand: what it does with a request. main: the port of the node on this machine, null while it is not there. tell(rows): who got a copy the node never heard of
export function createHand({ limits = FRONT, copies = createCopies({ limits }), tell = () => {}, now = Date.now } = {}) {
  const agent = new http.Agent({ keepAlive: true, maxFreeSockets: 128, timeout: 60_000 }), flying = new Map(), waiting = new Set(), count = { passed: 0, copies_in_a_standstill: 0, copies_in_a_rush: 0, copies_without_the_node: 0, joined: 0, held: 0, refused: 0, pressed: 0 }; let main = null, there = 0, rows = [], lost = 0;
  const note = (req) => { if (rows.length < limits.rows) rows.push([req.url, req.headers]); else lost++; }, flush = () => { if (rows.length || lost) { tell(rows, lost); rows = []; lost = 0; } };
  const give = (res, x, why) => { count[why]++; if (res.headersSent || res.destroyed) return; const age = Math.max(0, Math.round((now() - x.at) / 1000)); const p = pressed(x, res.req?.headers['accept-encoding'], limits) || x; if (p !== x) count.pressed++; res.writeHead(200, [...p.head, 'content-length', String(p.body.length), 'age', String(age), 'x-mare-front', `${why.replace('copies_', '').replaceAll('_', ' ')}; age=${age}`]); res.end(p.body); };
  // (since change 384) paying: the connection broke while the node was at work on a call that carried a payment. Nobody here knows whether it was taken, so nobody says that it was not; the doors that
  // sell give an answer that was paid for once more to the same call with the same payment (node/core.mjs sellOne, node/cardsale.mjs)
  const PAYS = (h) => !!(h['payment-signature'] || h['x-payment'] || /^\s*payment\s/i.test(h.authorization || '')), sorry = (res, paying = false) => { count.refused++; if (res.headersSent) return res.destroy(); const b = JSON.stringify(paying ? { error: { code: 'BUSY', message: 'the connection to the node broke while it was at work. Send the very same call again in 5 seconds with the same payment: what was paid for is answered then, and not charged twice' }, retry_after_s: 5 } : { error: { code: 'BUSY', message: 'the node is not there at this moment; ask again in 5 seconds and use your own search meanwhile' }, retry_after_s: 5, charged: false }); res.writeHead(503, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(b), 'retry-after': '5', 'cache-control': 'no-store', 'access-control-allow-origin': '*' }); res.end(b); };
  // whoever cannot be served without the node waits for it, as he did at the web server; nothing of his request has been read yet
  const hold = (req, res, go) => { if (waiting.size >= limits.held) return sorry(res); count.held++; const w = { go, t: null }; w.t = setTimeout(() => { waiting.delete(w); sorry(res); }, limits.holdMs); waiting.add(w); res.once('close', () => { clearTimeout(w.t); waiting.delete(w); }); };
  // (the node says the same after a megabyte, and closes; its word would be lost on the way while the rest still comes in. A bundle of code and what git sends have ceilings of their own)
  const tooLarge = (res) => { if (res.headersSent) return res.destroy(); res.writeHead(413, { 'content-type': 'application/json', connection: 'close' }); res.end('{"error":{"code":"TOO_LARGE","message":"at most 1 MB"}}'); }, mostOf = (u) => (/^\/(?:_ship|dock\/)/.test(u) ? Infinity : limits.maxIn);
  // on to the node. name: the answer may be kept under it. rest: a copy for the case that the node does not come round in time
  function pass(req, res, name = null, rest = null, again = 0) {
    const most = req.method === 'GET' || req.method === 'HEAD' ? Infinity : mostOf(req.url); if (Number(req.headers['content-length']) > most) return tooLarge(res);
    if (main === null) return rest ? give(res, rest, 'copies_without_the_node') : hold(req, res, () => pass(req, res, name, rest, again));
    const headers = { ...req.headers }; for (const k of HOP) if (k !== 'transfer-encoding') delete headers[k]; delete headers.expect; const reads = req.method === 'GET' || req.method === 'HEAD'; if (reads) { delete headers['content-length']; delete headers['transfer-encoding']; }
    const up = http.request({ host: '127.0.0.1', port: main, method: req.method, path: req.url, headers, agent }); let grace = null, given = false, done = false; count.passed++;
    const fly = name ? { with: [] } : null; if (name) { there++; if (!flying.has(name)) flying.set(name, fly); }
    const end = (copy) => { if (done) return; done = true; clearTimeout(grace); if (!name) return; there--; if (flying.get(name) === fly) flying.delete(name); for (const j of fly.with) j(copy); };
    if (rest) grace = setTimeout(() => { given = true; give(res, rest, 'copies_in_a_standstill'); }, limits.graceMs);
    up.on('error', () => {
      // (since change 384) who has his copy while the node broke off, or turned him away because too many stood before it, is counted like everybody who got one
      end(null); if (given && rest) note(req); if (given || res.destroyed) return; if (res.headersSent) return res.destroy(); if (rest) { note(req); return give(res, rest, 'copies_without_the_node'); }
      // the connection had been closed on the other side while it lay idle, or the node has just gone: what only reads may ask once more
      if (reads && again < 2) return setTimeout(() => pass(req, res, name, rest, again + 1), again * 300); sorry(res, PAYS(req.headers));
    });
    up.on('response', (r) => {
      const term = name ? termOf(r.statusCode, r.headers) : null, keep = term && !(Number(r.headers['content-length']) > limits.maxBody); clearTimeout(grace);
      if (!keep) { end(null); if (given && rest && (r.statusCode >= 500 || r.statusCode === 429)) note(req); if (given) return r.resume(); if (res.destroyed) return r.destroy(); res.writeHead(r.statusCode, pairs(r.rawHeaders)); if (!r.headers['content-length']) res.flushHeaders(); r.on('error', () => res.destroy()); r.on('aborted', () => res.destroy()); return r.pipe(res); }
      const bufs = []; let n = 0, over = false; r.on('error', () => { end(null); if (!given) res.destroy(); });
      r.on('data', (d) => { n += d.length; if (over) { if (!given) res.write(d); return; } bufs.push(d); if (n > limits.maxBody) { over = true; end(null); if (!given && !res.destroyed) { res.writeHead(r.statusCode, pairs(r.rawHeaders)); for (const b of bufs) res.write(b); } } });
      r.on('end', () => { if (!r.complete) { end(null); if (!given) res.destroy(); return; } if (over) { if (!given) res.end(); return; } const x = { head: pairs(r.rawHeaders, (k) => k === 'content-length' || k === 'age' || k === 'date'), body: Buffer.concat(bufs), term }; copies.put(name, x); end({ ...x, at: now() }); if (!given && !res.destroyed) { res.writeHead(200, pairs(r.rawHeaders)); res.end(x.body); } });
    });
    res.once('close', () => { if (!res.writableFinished && !name) up.destroy(); }); // (an answer worth keeping is fetched to its end, also when the one who asked has gone)
    if (reads) { req.resume(); up.end(); } else { req.on('error', () => up.destroy()); req.on('aborted', () => up.destroy()); if (most < Infinity) { let n = 0; req.on('data', (d) => { n += d.length; if (n > most && !given) { given = true; tooLarge(res); up.destroy(); } }); } req.pipe(up); }
  }
  function hand(req, res) {
    res.on('error', () => {}); const name = nameOf(req); if (!name) return pass(req, res);
    if (main === null) { const x = copies.get(name, true); if (x) { note(req); return give(res, x, 'copies_without_the_node'); } return pass(req, res, name); }
    // (in a rush one of those who want a page past its time still goes to the node for it, so no copy grows old while many ask)
    const full = there >= limits.atMain, x = copies.get(name, full); if (x) { if (full && (now() - x.at < x.stale || flying.has(name))) { note(req); return give(res, x, 'copies_in_a_rush'); } return pass(req, res, name, x); }
    const f = full ? flying.get(name) : null; if (f) { count.joined++; f.with.push((c) => { if (c) { note(req); give(res, c, 'copies_in_a_rush'); } else pass(req, res, name); }); return undefined; }
    return pass(req, res, name);
  }
  return { hand, flush, copies, main(port) { main = port || null; if (main) for (const w of [...waiting]) { clearTimeout(w.t); waiting.delete(w); w.go(); } }, stats: () => ({ ...count, copies: copies.size(), copies_mb: Math.round(copies.bytes() / 104857.6) / 10 }), close: () => agent.destroy() };
}

// ---- in its own thread
function work({ port, host, file, first, limits }) {
  const copies = createCopies({ limits }), h = createHand({ limits, copies, tell: (rows, lost) => parentPort.postMessage({ rows, lost }) }), read = file ? copies.read(file) : 0;
  const server = http.createServer(h.hand); server.keepAliveTimeout = 65_000; server.headersTimeout = 20_000; server.requestTimeout = 45_000; server.on('checkContinue', (req, res) => { res.writeContinue(); h.hand(req, res); });
  server.on('error', (e) => parentPort.postMessage({ failed: e?.code || String(e?.message) })); server.listen({ port, host, backlog: 4096, reusePort: true }, () => parentPort.postMessage({ open: server.address().port, read }));
  const save = () => { if (first && file) try { copies.write(file); } catch (e) { parentPort.postMessage({ log: e?.message }); } };
  setInterval(h.flush, limits.tellMs).unref(); setInterval(() => parentPort.postMessage({ stats: h.stats() }), limits.sayMs).unref(); setInterval(save, limits.keepMs).unref();
  parentPort.on('message', (m) => { if ('main' in m) h.main(m.main); if (m.save) save(); if (m.close) { server.close(); server.closeIdleConnections?.(); } });
}
if (!isMainThread && workerData?.mareFront) work(workerData);

// ---- in the node. hands: how many threads; onRows(rows, lost): who got a copy, to be counted (it says how many of them it had no room for); onGone(): no thread holds the door any more, so the node has to open it itself
export function openFront({ port, host = '127.0.0.1', file = null, hands = Math.min(FRONT.hands, Math.max(1, cpus().length - 1)), limits = {}, onRows = () => {}, onGone = () => {}, log = () => {} } = {}) {
  const L = { ...FRONT, ...limits }, live = new Map(), stats = new Map(); let main = null, ended = false, falls = 0, gone = false, told = 0, uncounted = 0, readyNow; const ready = new Promise((ok) => { readyNow = ok; });
  const lose = () => { if (!live.size && !gone && !ended) { gone = true; readyNow(0); log('mare_front', 'no thread holds the door: the node opens it itself'); onGone(); } };
  function start(i) {
    if (ended) return; let w; try { w = new Worker(fileURLToPath(import.meta.url), { workerData: { mareFront: true, port, host, file, first: i === 0, limits: L }, resourceLimits: { maxOldGenerationSizeMb: L.heapMB, maxYoungGenerationSizeMb: 16 }, execArgv: [], env: {} }); } catch (e) { log('mare_front', e?.message); return lose(); }
    w.on('message', (m) => { if (m.open) { live.set(i, w); w.postMessage({ main }); if (m.read && i === 0) log('mare_front', `${m.read} copies of the node before`); readyNow(live.size); } if (m.rows) { told += m.rows.length; uncounted += m.lost || 0; try { uncounted += Number(onRows(m.rows, m.lost || 0)) || 0; } catch (e) { log('mare_front', e?.message); } } if (m.stats) stats.set(i, m.stats); if (m.log) log('mare_front', m.log); if (m.failed) { log('mare_front', m.failed); w.terminate(); } });
    w.on('error', (e) => log('mare_front', e?.message)); w.on('exit', (code) => { live.delete(i); if (ended) return; log('mare_front', `a thread ended (${code})`); if (++falls <= L.tries) setTimeout(() => start(i), 200 * falls).unref?.(); else lose(); }); w.unref(); return w;
  }
  for (let i = 0; i < hands; i++) start(i); setInterval(() => { falls = Math.max(0, falls - 1); }, 60_000).unref();
  return {
    ready, threads: () => [...live.values()], main(p) { main = p || null; for (const w of live.values()) w.postMessage({ main }); }, save() { live.get(0)?.postMessage({ save: true }); }, close() { ended = true; for (const w of live.values()) w.postMessage({ close: true }); }, async stop() { ended = true; await Promise.all([...live.values()].map((w) => w.terminate())); },
    stats: () => { const sum = {}; for (const s of stats.values()) for (const [k, v] of Object.entries(s)) sum[k] = Math.round(((sum[k] || 0) + v) * 10) / 10; return { what: 'the threads that hold the door: what they passed on to the node, and how often a copy answered because the node stood still, had too many before it or was not there', hands: live.size, ...sum, told_to_be_counted: told, never_counted: uncounted }; },
  };
}
