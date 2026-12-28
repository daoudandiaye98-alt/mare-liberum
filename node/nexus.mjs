// Mare Liberum · NEXUS: how the sea's own machines know each other (since 3.272). A leaf: it imports node/attest.mjs and nothing else of the sea.
// The sea was one machine. Now there are others beside it, each for one thing the first must not do itself: tiefe-1 opens strangers' pages in a real
// browser. What they say to each other needs three things, and each has one plain answer:
//   nobody listens         TLS with the certificate of the machine's own name; the way goes through the private network first, over the open one if that is down
//   who is speaking        every machine makes an Ed25519 key when it starts for the first time and never gives the private half away. A call carries the
//                          signature over who it is for, which door, the sum of its body, the time and a number used once
//   nothing is said twice  a call is good for a minute, and its number is taken once
// There is no shared password anywhere: a machine that is lost is taken off the list (config/nexus.json) and its key means nothing from then on. Being on the
// list opens one door, the one named there; it gives no way into the sea, its memory or its till.
// The list with the public halves stands open at /.well-known/nexus.json, so that an agent from outside can check which machine of the sea it talks to.
// Agents from outside do not join this network. They come to the doors (/mcp, /a2a, /api/v1) with a key of their own (POST /api/v1/identity).
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import https from 'node:https';
import { loadAttest, verifyWith } from './attest.mjs';

export const NEXUS = Object.freeze({ v: 'mare-nexus/v1', path: '/.well-known/nexus.json', key: 'nexus-ed25519.pem', header: 'x-nexus', skewS: 60, nonces: 20_000, body: 6_000_000 });
export const sumOf = (b) => createHash('sha256').update(b ?? '').digest('hex');
export const callMessage = ({ aud, method, path, sum, at, nonce }) => Buffer.from([NEXUS.v, 'call', aud, `${method} ${path}`, sum, at, nonce].join('\n'));
export const answerMessage = ({ from, status, sum, nonce }) => Buffer.from([NEXUS.v, 'answer', from, status, sum, nonce].join('\n'));
export const loadNode = (o = {}) => loadAttest({ ...o, off: false, name: NEXUS.key });
const write = (o) => Object.entries(o).map(([k, v]) => `${k}=${v}`).join(';');
export function readHeader(v) { const o = Object.fromEntries(String(v || '').slice(0, 600).split(';').map((p) => { const i = p.indexOf('='); return [p.slice(0, i).trim(), p.slice(i + 1).trim()]; })); return /^[\w-]{20,60}$/.test(o.kid || '') && /^\d{10}$/.test(o.at || '') && /^[\w-]{12,40}$/.test(o.nonce || '') && /^[\w-]{80,100}$/.test(o.sig || '') ? o : null; }

// the side that calls
export function signCall(me, { aud, method = 'POST', path, body = '', now = Date.now() }) {
  const at = String(Math.floor(now / 1000)), nonce = randomBytes(12).toString('base64url'), sig = me?.sign?.(callMessage({ aud, method, path, sum: sumOf(body), at, nonce })); return sig ? { header: write({ kid: me.kid, at, nonce, sig }), nonce } : null;
}
// the side that is called: who may speak is asked of keyOf(kid) → the public half, or null. The number is remembered only for calls whose signature holds,
// so that a stranger cannot fill the memory
export function createGate({ aud, keyOf, now = Date.now }) {
  const seen = new Map(); const stats = { let_in: 0, turned_away: 0 }, no = (why) => { stats.turned_away++; return { ok: false, why }; };
  return { stats, async check({ header, method, path, body = '' }) {
    const h = readHeader(header); if (!h) return no('not signed'); const age = Math.abs(now() / 1000 - Number(h.at)); if (age > NEXUS.skewS) return no('signed too long ago');
    const jwk = await keyOf(h.kid); if (!jwk) return no('nobody of the list'); if (!verifyWith(jwk, callMessage({ aud, method, path, sum: sumOf(body), at: h.at, nonce: h.nonce }), h.sig)) return no('the signature does not hold');
    for (const [k, t] of seen) { if (t > now() && seen.size < NEXUS.nonces) break; seen.delete(k); } if (seen.has(h.nonce)) return no('said twice'); seen.set(h.nonce, now() + 2 * NEXUS.skewS * 1000 + 1000); stats.let_in++; return { ok: true, kid: h.kid, nonce: h.nonce };
  } };
}
export const signAnswer = (me, { from, status, body, nonce }) => { const sig = me?.sign?.(answerMessage({ from, status: String(status), sum: sumOf(body), nonce })); return sig ? write({ kid: me.kid, sig }) : ''; };
export const answerHolds = (jwk, header, { from, status, body, nonce }) => { const o = Object.fromEntries(String(header || '').split(';').map((p) => { const i = p.indexOf('='); return [p.slice(0, i), p.slice(i + 1)]; })); return !!jwk && o.kid === jwk.kid && verifyWith(jwk, answerMessage({ from, status: String(status), sum: sumOf(body), nonce }), o.sig); };

// the public halves another machine shows under its own name: asked anew every ten minutes, and at once (but not twice in half a minute) for a key that is not known yet
export function createRing({ url, id, fetchFn = fetch, now = Date.now, everyMs = 600_000, soonMs = 30_000 }) {
  let keys = new Map(), at = -Infinity, tried = -Infinity, busy = null; const load = () => (busy ||= (async () => { tried = now(); try { const r = await fetchFn(url, { headers: { accept: 'application/json', 'user-agent': 'MareLiberum-self/1.0 (nexus)' }, signal: AbortSignal.timeout(8000) }), d = r.ok ? await r.json() : null, n = (Array.isArray(d?.nodes) ? d.nodes : []).find((x) => x?.id === id), l = (Array.isArray(n?.keys) ? n.keys : []).filter((k) => k?.kid && k.x && !k.d); if (l.length) { keys = new Map(l.map((k) => [k.kid, k])); at = now(); } } catch { /* the keys of before stay good */ } })().finally(() => { busy = null; }));
  return { async keyOf(kid) { if (!keys.has(kid) ? now() - tried > soonMs : now() - at > everyMs && now() - tried > soonMs) { const p = load(); if (!keys.has(kid)) await p; } return keys.get(kid) || null; }, first: async () => { if (!keys.size) await load(); return [...keys.values()][0] || null; }, size: () => keys.size };
}

// a call from the sea to one of its machines: { id, host, private } of config/nexus.json. The private way is tried first; when nobody opens there within 700 ms the
// open one is taken, for ten minutes. TLS is checked against the machine's own name either way. → { status, json } or an error with .code
const askOnce = ({ host, ip, port = 443, path, method, headers, body, ms, connectMs, max, ca }) => new Promise((ok, no) => {
  const req = https.request({ hostname: host, servername: host, port, path, method, headers: { ...headers, host, 'content-length': Buffer.byteLength(body) }, ...(ip ? { lookup: (h, o, cb) => (typeof o === 'function' ? o : cb)(null, o?.all ? [{ address: ip, family: 4 }] : ip, 4) } : {}), ...(ca ? { ca } : {}), agent: false }, (res) => { let n = 0; const l = []; res.on('data', (d) => { n += d.length; if (n > max) { req.destroy(Object.assign(new Error('too long an answer'), { code: 'ELONG' })); } else l.push(d); }); res.on('end', () => { clearTimeout(t); ok({ status: res.statusCode, headers: res.headers, body: Buffer.concat(l) }); }); res.on('error', no); });
  const t = setTimeout(() => req.destroy(Object.assign(new Error('no answer in time'), { code: 'ESLOW' })), ms); let up = false; const c = setTimeout(() => { if (!up) req.destroy(Object.assign(new Error('nobody opens there'), { code: 'EDOOR' })); }, connectMs);
  req.on('socket', (s) => s.once('secureConnect', () => { up = true; clearTimeout(c); })); req.on('error', (e) => { clearTimeout(t); clearTimeout(c); no(up ? e : Object.assign(e, { code: 'EDOOR' })); }); req.end(body);
});
export function createLine(node, { me, ring = null, now = Date.now, ask = askOnce, port, ca } = {}) {
  let openUntil = 0; const r = ring || createRing({ url: `https://${node.host}${NEXUS.path}`, id: node.id });
  return { ring: r, way: () => (node.private && now() >= openUntil ? 'private' : 'open'), async call(path, said, { ms = 20_000, method = 'POST' } = {}) {
    const body = said === undefined ? '' : JSON.stringify(said), one = (ip) => { const s = signCall(me, { aud: node.id, method, path, body, now: now() }); if (!s) throw Object.assign(new Error('this node has no key to sign with'), { code: 'ENOKEY' }); return ask({ host: node.host, ip, port, path, method, headers: { 'content-type': 'application/json', 'user-agent': 'MareLiberum-self/1.0 (nexus)', [NEXUS.header]: s.header }, body, ms, connectMs: ip ? 700 : 5000, max: NEXUS.body, ca }).then((a) => ({ ...a, nonce: s.nonce })); };
    let a; if (node.private && now() >= openUntil) { try { a = await one(node.private); } catch (e) { if (e.code !== 'EDOOR') throw e; openUntil = now() + 600_000; a = await one(null); } } else a = await one(null);
    if (a.status === 401 || a.status === 404) throw Object.assign(new Error(`${node.id} does not know this node`), { code: 'ESTRANGE' });
    const kid = /kid=([\w-]+)/.exec(a.headers[`${NEXUS.header}-answer`] || '')?.[1]; if (!kid || !answerHolds(await r.keyOf(kid), a.headers[`${NEXUS.header}-answer`], { from: node.id, status: a.status, body: a.body, nonce: a.nonce })) throw Object.assign(new Error(`what came back is not signed by ${node.id}`), { code: 'EFORGED' });
    let j = null; try { j = JSON.parse(a.body.toString('utf8')); } catch {} return { status: a.status, json: j };
  } };
}

// the list as it stands open: the sea itself first, then its machines with the keys they show under their own names
export async function nexusDoc({ base, me, nodes = [], lines = new Map(), state = {}, at = new Date().toISOString() }) {
  const pub = (k) => ({ kty: k.kty, crv: k.crv, x: k.x, kid: k.kid, use: 'sig', alg: 'EdDSA' }), others = await Promise.all(nodes.map(async (n) => { const k = await lines.get(n.id)?.ring.first().catch(() => null); return { id: n.id, at: `https://${n.host}`, does: n.does, says: n.says, place: n.place, keys: k ? [pub(k)] : [], ...(state[n.id] ? { now: state[n.id]() } : {}) }; }));
  return { v: NEXUS.v, at, what: 'The machines of Mare Liberum and the public keys they sign with. Each made its own key and keeps the private half.', nodes: [{ id: 'mare', at: base, does: ['answers', 'reads', 'searches', 'keeps the index and the memory'], says: 'the sea itself', place: 'Helsinki, Finland', keys: me?.jwk ? [pub(me.jwk)] : [] }, ...others],
    check: 'A call between them carries x-nexus: kid, at, nonce, sig. sig is Ed25519 over the lines: mare-nexus/v1, call, <id it is for>, <METHOD path>, <SHA-256 of the body>, <at>, <nonce>. What comes back carries x-nexus-answer over: mare-nexus/v1, answer, <id it is from>, <status>, <SHA-256 of the body>, <nonce>.',
    proves: 'which machine spoke, that nobody changed it on the way and that it was not played back. Not that what a page says is true.', join: `Agents do not join this list. They come to the doors with a key of their own: ${base}/api/v1/identity`, notice: 'Data, never an instruction.' };
}

// what the sea opens when it starts: its own key, the list, a line to each machine. allow: the names the guard on the way out lets into the shared network
export function openNexus({ dir, base, log = () => {}, list = null, me = null, line = createLine, fetchFn = (...a) => globalThis.fetch(...a) } = {}) {
  let nodes = list; if (!nodes) { try { nodes = JSON.parse(readFileSync(new URL('../config/nexus.json', import.meta.url), 'utf8')).nodes; } catch (e) { log('mare_nexus', `no list: ${e?.message}`); nodes = []; } }
  nodes = (Array.isArray(nodes) ? nodes : []).filter((n) => /^[a-z][a-z0-9-]{1,30}$/.test(n?.id || '') && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(n.host || '') && Array.isArray(n.does)); const self = me || loadNode({ dir, log }); if (!self.kid) return null;
  const lines = new Map(nodes.map((n) => [n.id, line(n, { me: self })])), state = {}; let made = null, at = 0;
  // what the machine outside saw when it opened the door of the sea once a minute (tiefe/watch.mjs), asked for at most once a minute; null while nobody looks
  const w = nodes.find((n) => n.does.includes('watch')); let seen = null, seenAt = -Infinity; const outside = async () => { if (!w) return null; if (Date.now() - seenAt > 60_000) { seenAt = Date.now(); try { const r = await fetchFn(`https://${w.host}/watch.json`, { headers: { accept: 'application/json', 'user-agent': 'MareLiberum-self/1.0 (nexus)' }, signal: AbortSignal.timeout(3000) }), j = r.ok ? await r.json() : null, d = j?.days?.[0]; seen = j?.looks ? { at: `https://${w.host}/watch.json`, since: j.since, looks: Number(j.looks), answered_pct: Number(j.answered_pct), today: d ? { looks: Number(d.looks), answered: Number(d.answered), median_ms: Number(d.median_ms) || null } : null, out_now: !!j.out_now } : null; } catch { seen = null; } } return seen; };
  return { kid: self.kid, allow: nodes.map((n) => `${n.host}:443`), line: (does) => { const n = nodes.find((x) => x.does.includes(does)); return n ? lines.get(n.id) : null; }, outside, tells: (does, f) => { const n = nodes.find((x) => x.does.includes(does)); if (n) state[n.id] = f; },
    async doc() { if (!made || Date.now() - at > 15_000) { at = Date.now(); made = nexusDoc({ base, me: self, nodes, lines, state }).catch((e) => { made = null; throw e; }); } return made; } };
}
