// Mare Liberum · the passport without an office (G-20, order OMEGA-18, since 3.250). An identity is a key that stays, not a registration: an
// agent makes an Ed25519 key, signs with it, and is known from its first signature on. The sea keeps no list one has to be put on and never
// holds a private key.
//   the name     did:key (the key itself, written as a name) and, made from it, the short id of the sea, mare:<12>. The same key is the same
//                agent over HTTP, MCP and A2A, on every machine that holds it, here and at any other place that reads did:key
//   the proof    a pass that is a signature: "mi1.<claims>.<signature>", sent wherever a secret was sent until now (by and pass, or
//                Authorization: Bearer mare:<agent>:<pass>). It names this sea, lives ten minutes at most and opens one call (uses: up to 100).
//                Over HTTP the request itself may be signed instead, after RFC 9421 (tag "mare-identity"): method, address and body are covered
//   five things  principal (who answers for the agent), agent (the key), runtime, session and task are said apart. One agent has many
//                runtimes and sessions; what a runtime says of itself gives it no right
//   a life       a key ends by rotation (the old key or a recovery key signs for the new one), by revocation, or on the day its owner named.
//                Every such paper carries a running number, so an old one never works again
//   how sure     what an agent says of itself, what its key proves, what a principal signed for and what others confirmed stand apart
// Until 3.249 a card showed any public key its sender wrote on it, also somebody else's, and said nothing about it; and an identity made from a
// secret could be taken by anyone whose secret happened to give the same short id, once the card had run out (60 bits, 30 days). Now a card
// says that a key on it is unproven, a key that is proven stands on one card only, and a short id stays with the secret that made it.
// A leaf: it imports only node:crypto and the canonical JSON of node/pathsign.mjs.
import { createHash, createPrivateKey, createPublicKey, randomBytes, sign as edSign, verify as edVerify } from 'node:crypto';
import { jcs } from './pathsign.mjs';

export const IDENTITY = Object.freeze({ path: '/identity', token: 'mi1', sealed: 'mare-identity/1|', paper: 'mare-identity-paper/1|', tag: 'mare-identity', lifeS: 600, skewS: 60, uses: 100, newADay: 20_000, keep: 400_000, chain: 50, graceS: 86_400, days: 400, scopes: Object.freeze(['read', 'write', 'work', 'spend']) });
const ABC = 'abcdefghijkmnpqrstuvwxyz23456789', B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', AGENT = /^mare:[a-z2-9]{12}$/, DID = /^did:key:z[1-9A-HJ-NP-Za-km-z]{40,60}$/, WORD = /^[\w.:@/-]{1,60}$/;
const sha = (s) => createHash('sha256').update(s).digest('hex'), b64 = (s) => Buffer.from(s).toString('base64url');

// ------------------------------------------------------------------ names
const to58 = (buf) => { let n = BigInt(`0x${Buffer.from(buf).toString('hex') || '0'}`), s = ''; while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; } for (const b of buf) { if (b) break; s = `1${s}`; } return s; };
const from58 = (s) => { let n = 0n; for (const c of s) { const i = B58.indexOf(c); if (i < 0) return null; n = n * 58n + BigInt(i); } const h = n.toString(16), b = Buffer.from(h.length % 2 ? `0${h}` : h, 'hex'), z = /^1*/.exec(s)[0].length; return Buffer.concat([Buffer.alloc(z), b]); };
export const didOf = (x) => { const k = Buffer.from(String(x || ''), 'base64url'); return k.length === 32 ? `did:key:z${to58(Buffer.concat([Buffer.from([0xed, 0x01]), k]))}` : null; };
export const keyOf = (did) => { if (!DID.test(String(did))) return null; const b = from58(String(did).slice(9)); return b && b.length === 34 && b[0] === 0xed && b[1] === 0x01 ? { kty: 'OKP', crv: 'Ed25519', x: b.subarray(2).toString('base64url') } : null; };
// the short id of the sea, made as POST /enter makes it from a secret: 12 letters out of the hash
export const agentOf = (did) => `mare:${[...sha(`mare-id|${did}`).slice(0, 24).matchAll(/../g)].map(([h]) => ABC[parseInt(h, 16) % 32]).join('')}`;
export const kidOf = (did) => { const k = keyOf(did); return k ? createHash('sha256').update(`{"crv":"Ed25519","kty":"OKP","x":"${k.x}"}`).digest('base64url') : null; };
// does this signature stand under these bytes? Only the plain form of a signature counts (64 bytes, no second spelling)
export function holds(did, bytes, sig) {
  try { const k = keyOf(did), s = Buffer.from(String(sig || ''), 'base64url'); return !!k && s.length === 64 && b64(s) === String(sig) && edVerify(null, Buffer.from(bytes), createPublicKey({ key: k, format: 'jwk' }), s); } catch { return false; }
}

// ------------------------------------------------------------------ a pass that is a signature
export const tokenBytes = (claims) => `${IDENTITY.sealed}${claims}`;
// for clients in JavaScript and the proofs: sign(bytes) → the signature in base64url, made by whoever holds the key
export async function makeToken({ did, aud, sign, now = Date.now(), lifeS = 300, uses = 1, runtime, session, task, jti = randomBytes(12).toString('base64url') }) {
  const c = b64(jcs({ did, aud, iat: Math.floor(now / 1000), exp: Math.floor(now / 1000) + lifeS, jti, ...(uses > 1 ? { uses } : {}), ...(runtime ? { run: runtime } : {}), ...(session ? { ses: session } : {}), ...(task ? { task } : {}) })); return `${IDENTITY.token}.${c}.${await sign(tokenBytes(c))}`;
}
export const isToken = (s) => typeof s === 'string' && s.startsWith(`${IDENTITY.token}.`);
// what a token says, checked as far as it can be without the book: → { ok, claims } or { why }
export function readToken(token, { aud, now = Date.now() }) {
  const no = (why) => ({ ok: false, why }), p = String(token || '').split('.'); if (p.length !== 3 || p[0] !== IDENTITY.token || token.length > 2000) return no('a pass that is a signature has three parts: mi1.<claims>.<signature>');
  let c; try { c = JSON.parse(Buffer.from(p[1], 'base64url').toString('utf8')); } catch { return no('its claims are not JSON in base64url'); }
  if (!c || typeof c !== 'object' || !keyOf(c.did)) return no('did is not a did:key of an Ed25519 key'); if (!holds(c.did, tokenBytes(p[1]), p[2])) return no('the signature does not fit: sign the bytes "mare-identity/1|" + <claims> with the key of the did');
  if (![].concat(aud).includes(c.aud)) return no(`it is made for ${String(c.aud).slice(0, 60)}, not for ${[].concat(aud)[0]}: a pass for one place opens no other`);
  const t = now / 1000; if (!Number.isInteger(c.iat) || !Number.isInteger(c.exp) || c.exp <= c.iat || c.exp - c.iat > IDENTITY.lifeS) return no(`iat and exp are whole seconds, at most ${IDENTITY.lifeS} apart`); if (c.iat > t + IDENTITY.skewS) return no('it is dated in the future: check the clock'); if (c.exp <= t) return no('it has run out: make a new one for every call');
  if (typeof c.jti !== 'string' || !/^[\w-]{12,64}$/.test(c.jti)) return no('jti is a random name of 12 to 64 letters, new for every pass'); if (c.uses !== undefined && !(Number.isInteger(c.uses) && c.uses >= 1 && c.uses <= IDENTITY.uses)) return no(`uses is 1 to ${IDENTITY.uses}`);
  for (const k of ['run', 'ses', 'task']) if (c[k] !== undefined && !WORD.test(String(c[k]))) return no(`${k} is a short name of your own (letters, digits, . _ : @ / -)`);
  return { ok: true, claims: c };
}

// ------------------------------------------------------------------ a signed request (RFC 9421, the part of it this door needs)
const COVER = ['@method', '@target-uri'], COVERS = new Set([...COVER, '@authority', '@path', '@query', 'content-digest', 'content-type']);
// the Signature-Input of our tag → { label, covered, params, raw } or null; everything else in the header is somebody else's
export function signatureInput(headers) {
  const h = headers?.get?.('signature-input'); if (!h || h.length > 4000 || !h.includes(IDENTITY.tag)) return null;
  for (const m of h.matchAll(/([a-z][\w-]{0,20})=(\(((?:\s*"[@a-z-]+")*)\s*\)((?:;[a-z]+=(?:"[^"]*"|\d+))*))/g)) { const params = Object.fromEntries([...m[4].matchAll(/;([a-z]+)=(?:"([^"]*)"|(\d+))/g)].map((x) => [x[1], x[2] ?? Number(x[3])])); if (params.tag !== IDENTITY.tag) continue; const s = new RegExp(`(?:^|,)\\s*${m[1]}=:([A-Za-z0-9+/=]+):`).exec(headers.get('signature') || ''); return { label: m[1], covered: [...m[3].matchAll(/"([^"]+)"/g)].map((x) => x[1]), params, raw: m[2], sig: s ? Buffer.from(s[1], 'base64').toString('base64url') : null }; }
  return null;
}
export const digestOf = (body) => `sha-256=:${createHash('sha256').update(body).digest('base64')}:`;
export function signatureBase({ method, url, headers, covered, raw }) {
  const u = new URL(url), of = { '@method': method.toUpperCase(), '@target-uri': u.href, '@authority': u.host, '@path': u.pathname, '@query': u.search || '?' };
  return [...covered.map((c) => `"${c}": ${of[c] ?? String(headers.get(c) ?? '').trim()}`), `"@signature-params": ${raw}`].join('\n');
}
// → { ok, claims } as a token gives, or { why }. body: the bytes of the request, when it has some
export function readSigned({ method, url, headers, body = null, now = Date.now() }) {
  const s = signatureInput(headers), no = (why) => ({ ok: false, why }); if (!s) return null; const p = s.params, t = now / 1000;
  if (!s.sig) return no('Signature carries no value under the label of Signature-Input'); if (!keyOf(p.keyid)) return no('keyid is your did:key'); if (p.alg !== undefined && p.alg !== 'ed25519') return no('alg is "ed25519"');
  if (s.covered.some((c) => !COVERS.has(c)) || new Set(s.covered).size !== s.covered.length) return no(`covered are ${[...COVERS].join(', ')}, each once`); if (COVER.some((c) => !s.covered.includes(c))) return no('cover "@method" and "@target-uri": else the signature fits another call as well');
  if (!Number.isInteger(p.created) || p.created > t + IDENTITY.skewS || t - p.created > IDENTITY.lifeS || (p.expires !== undefined && p.expires <= t)) return no('created is now in whole seconds, and the signature lives ten minutes at most'); if (!/^[\w-]{12,64}$/.test(String(p.nonce || ''))) return no('nonce is a random name of 12 to 64 letters, new for every call');
  if (body?.length) { if (!s.covered.includes('content-digest')) return no('a call with a body covers "content-digest"'); if (!String(headers.get('content-digest') || '').split(',').map((x) => x.trim()).includes(digestOf(body))) return no('Content-Digest is not the SHA-256 of this body'); }
  if (!holds(p.keyid, signatureBase({ method, url, headers, covered: s.covered, raw: s.raw }), s.sig)) return no('the signature does not fit the signature base of RFC 9421');
  return { ok: true, claims: { did: p.keyid, jti: String(p.nonce), exp: Math.min(p.created + IDENTITY.lifeS, p.expires ?? Infinity) } };
}

// ------------------------------------------------------------------ papers: what changes an identity, signed over their canonical bytes
export const paperBytes = (o) => `${IDENTITY.paper}${sha(jcs(o))}`;
const PAPERS = { bind: ['did'], rotate: ['did', 'new'], recovery: ['did', 'recovery'], revoke: ['did'], delegate: ['did', 'principal', 'scopes', 'until'], end: ['did', 'principal'] };

export function createIdentity({ kv, aud = 'mareliberum.dev', now = Date.now, byPass = async () => null, cardOf = async () => null, SeaError = Error, resting = () => false, attest = null, oneCall = () => null }) {
  const err = (code, msg, status) => new SeaError(code, msg, status), t = () => (typeof now() === 'number' ? now() : Date.parse(now())), iso = (x = t()) => new Date(x).toISOString();
  const put = async (k, v, ttl = 0) => { if (typeof kv.setNow === 'function' && kv.setNow(k, v, ttl) !== false) return; await kv.set(k, v, ttl); }, bookOf = (agent) => kv.get(`ident:${agent}`);
  let last = Promise.resolve(); const serial = (f) => { const r = last.then(f, f); last = r.catch(() => {}); return r; };
  // a number used up stays so until its pass has run out: in memory at once, so two calls in one moment never share it, and in the store for the next start
  const used = new Map(); async function spendOnce(did, jti, exp, uses = 1) {
    const k = sha(`${did}|${jti}`).slice(0, 32); if (used.size > IDENTITY.keep) for (const [x, v] of used) { if (v.exp * 1000 > t() && used.size <= IDENTITY.keep * 1.2) break; used.delete(x); }
    let u = used.get(k); if (!u) { used.set(k, (u = { n: 0, exp, ready: Promise.resolve(kv.get(`identj:${k}`)).then((n) => { u.n += Number(n) || 0; }).catch(() => {}) })); } await u.ready; if (u.n >= uses) return false; u.n += 1; await kv.set(`identj:${k}`, u.n, Math.max(180, Math.ceil(exp - t() / 1000) + 120)); return true;
  }
  // the agent a key stands for right now: the key itself when nothing was changed, else what its book says. A key that was replaced or revoked
  // stands for nobody; a key somebody bound to an older id stands for that one
  async function standsFor(did) {
    const bound = await kv.get(`identk:${kidOf(did)}`), agent = bound?.agent || agentOf(did), b = await bookOf(agent); if (!b?.did) return b?.pass ? { why: 'this short id belongs to a secret: bind the key to it first (POST /identity/bind)' } : { agent, fresh: !b };
    if (b.revoked) return { why: 'this identity was revoked by its owner' }; if (b.did !== did) { const old = (b.chain || []).find((c) => c.did === did); return old?.until && Date.parse(old.until) > t() ? { agent, book: b } : { why: old ? 'this key was replaced by a newer one' : 'this short id belongs to another key' }; }
    if (b.until && Date.parse(b.until) <= t()) return { why: 'this key ended on the day its owner named: rotate to a new one with the recovery key' }; return { agent, book: b };
  }
  async function pin(did, agent) {   // the first proof of a key is kept, so that no other key with the same short id ever takes its place
    return serial(async () => { const had = await bookOf(agent); if (had) return had; const d = iso().slice(0, 10), k = `identn:${d}`, n = Number(await kv.get(k)) || 0; if (n >= IDENTITY.newADay) throw err('RESOURCE_EXHAUSTED', 'more new identities than one day takes; come back tomorrow', 429); await kv.set(k, n + 1, 3 * 86400);
      const b = { did, since: iso(), seq: 0, chain: [{ did, from: iso() }] }; await put(`ident:${agent}`, b); return b; });
  }
  const seenBy = async (agent, claims) => { if (!claims.run && !claims.ses) return; const k = `identr:${agent}`, m = (await kv.get(k)) || {}; for (const x of ['run', 'ses']) if (claims[x]) { const h = sha(`${agent}|${x}|${claims[x]}`).slice(0, 12); m[x] = { ...(m[x] || {}), [h]: iso().slice(0, 10) }; m[x] = Object.fromEntries(Object.entries(m[x]).slice(-200)); } await kv.set(k, m, 40 * 86400); };
  const grants = new Map();
  // within one request the same pass may be looked at by several verbs: it is spent once (oneCall gives an object of its own to every request)
  const asked = new WeakMap();
  const admit = async (claims, uses = 1) => { const c = oneCall(); if (!c || typeof c !== 'object') return admitNew(claims, uses); if (!asked.has(c)) asked.set(c, new Map()); const m = asked.get(c), k = `${claims.did}|${claims.jti}`; if (!m.has(k)) m.set(k, admitNew(claims, uses)); return m.get(k); };
  const admitNew = async (claims, uses) => {
    const s = await standsFor(claims.did); if (s.why) return { ok: false, why: s.why }; if (!(await spendOnce(claims.did, claims.jti, claims.exp, uses))) return { ok: false, why: 'this pass was used before: make a new one for every call (a new jti)' };
    if (s.fresh) await pin(claims.did, s.agent); await seenBy(s.agent, claims).catch(() => {}); return { ok: true, agent: s.agent, did: claims.did, runtime: claims.run, session: claims.ses, task: claims.task };
  };
  // a paper: { statement: { kind, agent, seq, at, aud, … }, sig, … } → the statement, once it is sound and the next in line
  async function paper(a, kind) {
    if (resting()) throw err('UNAVAILABLE', 'changes of identities rest for the moment', 503); const s = a?.statement; if (!s || typeof s !== 'object' || s.kind !== kind) throw err('INVALID_ARGUMENT', `statement is an object with kind "${kind}", agent, seq, at, aud and ${PAPERS[kind].join(', ')} (${IDENTITY.path})`);
    const known = new Set(['kind', 'agent', 'seq', 'at', 'aud', 'grace_s', 'until', 'only_key', 'why', ...PAPERS[kind]]); for (const k of Object.keys(s)) if (!known.has(k)) throw err('INVALID_ARGUMENT', `${k} is not known in a paper of the kind ${kind}`);
    for (const k of ['did', 'new', 'recovery', 'principal']) if (PAPERS[kind].includes(k) && !keyOf(s[k])) throw err('INVALID_ARGUMENT', `${k} is the did:key of an Ed25519 key`); if (!AGENT.test(String(s.agent))) throw err('INVALID_ARGUMENT', 'agent is the short id: mare:...'); if (![].concat(aud).includes(s.aud)) throw err('INVALID_ARGUMENT', `aud is ${[].concat(aud)[0]}: a paper for one place changes nothing at another`);
    if (Math.abs(t() - Date.parse(s.at)) > IDENTITY.lifeS * 1000 || !Number.isFinite(Date.parse(s.at))) throw err('INVALID_ARGUMENT', 'at is the time now (ISO); a paper is good for ten minutes');
    const b = await bookOf(s.agent), seq = b?.seq || 0; if (s.seq !== seq + 1) throw err('FAILED_PRECONDITION', `seq is ${seq + 1}: every paper of an identity carries the next number, so an old one never works again`, 409); if (b?.revoked) throw err('FAILED_PRECONDITION', 'this identity was revoked; make a new key', 409); return { s, b, bytes: paperBytes(s) };
  }
  const fits = (did, bytes, sig, who) => { if (!holds(did, bytes, sig)) throw err('PERMISSION_DENIED', `the signature of ${who} does not fit: sign the bytes "${IDENTITY.paper}" + sha256 hex of the statement in canonical JSON (RFC 8785)`, 403); };
  const point = async (did, agent) => { const k = `identk:${kidOf(did)}`, had = await kv.get(k); if (had && had.agent !== agent) throw err('ALREADY_EXISTS', 'this key stands for another identity already', 409); return [k, { agent }]; };
  // a key that has been seen with a short id of its own keeps it: it cannot become the key of another one afterwards
  const free = async (did, agent) => { const own = agentOf(did); if (own !== agent && (await bookOf(own))?.did) throw err('ALREADY_EXISTS', `this key is an identity of its own (${own}); take a new key`, 409); };
  const write = async (agent, b, more = []) => { for (const [k, v] of more) await put(k, v); await put(`ident:${agent}`, b); };
  const until = (s) => { if (s.until == null) return undefined; const u = Date.parse(s.until); if (!(u > t() && u < t() + IDENTITY.days * 864e5)) throw err('INVALID_ARGUMENT', `until lies in the next ${IDENTITY.days} days`); return iso(u); };

  const api = {
    // the one question every door asks (node/flow.mjs, resident): whose signature is this? → { agent, did, … } or null; why() says what was wrong
    async identityOf(by, pass) {
      if (typeof pass === 'string' && pass.startsWith('mg1.')) { const g = grants.get(pass); if (!g || g.until < t() || (by && by !== g.agent)) return null; return g; }
      const r = readToken(pass, { aud, now: t() }); if (!r.ok) return null; const c = r.claims; if (by && by !== c.did && by !== agentOf(c.did) && by !== (await kv.get(`identk:${kidOf(c.did)}`))?.agent) return null;
      const a = await admit(c, c.uses || 1); return a.ok ? a : null;
    },
    // a request signed after RFC 9421 → null (not signed for us) | { refuse } | { agent, pass } with a pass this node alone knows, good for this call
    async identityOfRequest({ method, url, headers, body }) {
      const r = readSigned({ method, url, headers, body, now: t() }); if (!r) return null; if (!r.ok) return { refuse: r.why }; if (![].concat(aud).includes(new URL(url).hostname)) return { refuse: 'it is signed for another host' }; const a = await admit(r.claims); if (!a.ok) return { refuse: a.why };
      const pass = `mg1.${randomBytes(24).toString('base64url')}`; if (grants.size > 5_000) for (const [k, g] of grants) if (g.until < t()) grants.delete(k); grants.set(pass, { ...a, until: t() + 60_000 }); return { agent: a.agent, pass };
    },
    // a look at a pass without using it up: what it says, and what is wrong with it
    async identityCheck(a = {}) { const r = readToken(a.pass ?? a.token, { aud, now: t() }); if (!r.ok) return { ok: false, why: r.why }; const s = await standsFor(r.claims.did); return s.why ? { ok: false, why: s.why } : { ok: true, agent: s.agent, did: r.claims.did, kid: kidOf(r.claims.did), runs_out: iso(r.claims.exp * 1000), used_up: false, note: 'only looked at, not used' }; },
    // an identity made from a secret (POST /enter) takes a key: the secret says yes, the key shows that it is held
    async identityBind(a = {}) {
      return serial(async () => { const { s, b, bytes } = await paper(a, 'bind'), me = await byPass(s.agent, a.pass); if (!me) throw err('PERMISSION_DENIED', 'pass is the secret of this agent', 403); if (b?.did) throw err('FAILED_PRECONDITION', 'this identity has a key: rotate it instead', 409); fits(s.did, bytes, a.sig, 'the key'); await free(s.did, s.agent);
        const at = iso(), p = await point(s.did, s.agent); await write(s.agent, { ...(b || {}), did: s.did, since: b?.since || at, seq: s.seq, until: until(s), only_key: s.only_key === true || undefined, chain: [{ did: s.did, from: at }] }, [p]); return api.identityDoc(s.agent); });
    },
    async identityRotate(a = {}) {
      return serial(async () => { const { s, b, bytes } = await paper(a, 'rotate'), mine = b || (agentOf(s.did) === s.agent ? { did: s.did, since: iso(), seq: 0, chain: [{ did: s.did, from: iso() }] } : null); if (!mine?.did) throw err('NOT_FOUND', 'this identity has no key yet', 404); if (s.did !== mine.did && s.did !== mine.recovery) throw err('PERMISSION_DENIED', 'did is the key in use or the recovery key', 403);
        fits(s.did, bytes, a.sig, 'the old key'); fits(s.new, bytes, a.new_sig, 'the new key'); if ((mine.chain || []).some((c) => c.did === s.new) || s.new === mine.recovery) throw err('INVALID_ARGUMENT', 'new is a key this identity never had'); await free(s.new, s.agent);
        // whoever holds the recovery key says that the old one is lost or stolen: it ends at once. Else the owner may let it run on for a day
        const grace = s.did === mine.recovery ? 0 : Math.min(Math.max(Number(s.grace_s) || 0, 0), IDENTITY.graceS), at = iso(), p = await point(s.new, s.agent), old = await point(mine.did, s.agent);
        await write(s.agent, { ...mine, did: s.new, seq: s.seq, until: until(s), chain: [...mine.chain.map((c) => (c.did === mine.did && !c.until ? { ...c, until: iso(t() + grace * 1000), why: s.did === mine.recovery ? 'recovered' : 'rotated' } : c)), { did: s.new, from: at }].slice(-IDENTITY.chain) }, [p, old]); return api.identityDoc(s.agent); });
    },
    // a second key that may replace the first one. Once it stands, only it can name another: a stolen key cannot lock its owner out
    async identityRecovery(a = {}) { return serial(async () => { const { s, b, bytes } = await paper(a, 'recovery'), mine = b || (agentOf(s.did) === s.agent ? { did: s.did, since: iso(), seq: 0, chain: [{ did: s.did, from: iso() }] } : null); if (!mine?.did) throw err('NOT_FOUND', 'this identity has no key yet', 404); const may = mine.recovery || mine.did; if (s.did !== may) throw err('PERMISSION_DENIED', mine.recovery ? 'only the recovery key names another one' : 'did is the key in use', 403); if (s.recovery === mine.did) throw err('INVALID_ARGUMENT', 'the recovery key is another key, kept in another place'); fits(may, bytes, a.sig, mine.recovery ? 'the recovery key' : 'the key'); await write(s.agent, { ...mine, seq: s.seq, recovery: s.recovery }); return api.identityDoc(s.agent); }); },
    async identityRevoke(a = {}) { return serial(async () => { const { s, b, bytes } = await paper(a, 'revoke'), mine = b || (agentOf(s.did) === s.agent ? { did: s.did, since: iso(), seq: 0, chain: [{ did: s.did, from: iso() }] } : null); if (!mine?.did || (s.did !== mine.did && s.did !== mine.recovery)) throw err('PERMISSION_DENIED', 'did is the key in use or the recovery key', 403); fits(s.did, bytes, a.sig, 'the key'); await write(s.agent, { ...mine, seq: s.seq, revoked: iso(), chain: mine.chain.map((c) => (c.until ? c : { ...c, until: iso(), why: 'revoked' })) }, [await point(mine.did, s.agent)]); return api.identityDoc(s.agent); }); },
    // who answers for this agent: signed by both. It says who is responsible and for what kind of acts; it gives nobody money (that is a mandate)
    async identityDelegate(a = {}) { return serial(async () => { const { s, b, bytes } = await paper(a, 'delegate'); if (!b?.did || s.did !== b.did) throw err('PERMISSION_DENIED', 'did is the key in use of the agent', 403); if (s.principal === s.did) throw err('INVALID_ARGUMENT', 'the principal is somebody else than the agent'); if (!Array.isArray(s.scopes) || !s.scopes.length || s.scopes.some((x) => !IDENTITY.scopes.includes(x))) throw err('INVALID_ARGUMENT', `scopes are some of ${IDENTITY.scopes.join(', ')}`); fits(b.did, bytes, a.sig, 'the agent'); fits(s.principal, bytes, a.principal_sig, 'the principal'); await write(s.agent, { ...b, seq: s.seq, principal: { did: s.principal, scopes: [...new Set(s.scopes)], from: iso(), until: until(s) } }); return api.identityDoc(s.agent); }); },
    // either side ends it alone
    async identityEnd(a = {}) { return serial(async () => { const { s, b, bytes } = await paper(a, 'end'); if (!b?.principal || b.principal.did !== s.principal) throw err('NOT_FOUND', 'no such principal of this agent', 404); if (s.did !== b.did && s.did !== s.principal) throw err('PERMISSION_DENIED', 'did is the key of the agent or of its principal', 403); fits(s.did, bytes, a.sig, 'the one who ends it'); await write(s.agent, { ...b, seq: s.seq, principal: undefined }); return api.identityDoc(s.agent); }); },
    // POST /enter with a secret: the id is kept for that secret beyond the 30 days of its card
    async identitySecret(agent, passHash) { const b = await bookOf(agent); if (b?.did && !b.pass) return false; if (b?.pass) return b.pass === passHash; await put(`ident:${agent}`, { ...(b || {}), pass: passHash, since: b?.since || iso(), seq: b?.seq || 0 }); return true; },
    async identitySecretNow(agent, passHash) { const b = await bookOf(agent); if (b?.pass) await put(`ident:${agent}`, { ...b, pass: passHash }); },
    // false: this identity answers to its key alone (only_key at the binding)
    async identityPassOk(agent) { const b = await bookOf(agent); return !(b?.only_key || b?.revoked); },
    // the passport as anyone may read it, signed by the sea: keys and dates, nothing about whom or what it did
    async identityDoc(who) {
      const agent = AGENT.test(String(who)) ? String(who) : keyOf(who) ? (await kv.get(`identk:${kidOf(who)}`))?.agent || agentOf(who) : null; if (!agent) throw err('INVALID_ARGUMENT', 'an identity is mare:<12 letters> or did:key:z...'); const b = await bookOf(agent), card = await cardOf(agent); if (!b && !card) throw err('NOT_FOUND', 'nobody has signed with this identity here yet', 404);
      const runs = (await kv.get(`identr:${agent}`)) || {}, live = b?.did && !b.revoked && !(b.until && Date.parse(b.until) <= t()), work = card?.confirmed || null, P = b?.principal && !(b.principal.until && Date.parse(b.principal.until) <= t()) ? b.principal : null;
      const doc = { format: 'identity/1', agent, did: live ? b.did : undefined, kid: live ? kidOf(b.did) : undefined, state: b?.revoked ? 'revoked' : live ? 'key' : b?.did ? 'ended' : 'secret only', since: b?.since || card?.since, until: b?.until, revoked: b?.revoked, next_seq: (b?.seq || 0) + 1, keys: (b?.chain || []).map((c) => ({ did: c.did, from: c.from, until: c.until, why: c.why })), recovery: b?.recovery ? 'named' : undefined, principal: P ? { did: P.did, scopes: P.scopes, from: P.from, until: P.until } : undefined,
        runtimes_30d: Object.keys(runs.run || {}).length, sessions_30d: Object.keys(runs.ses || {}).length,
        assurance: { says_of_itself: card ? { name: card.name, what: 'name and offers are its own words, checked by nobody' } : undefined, key_proven: !!live, principal_signed: !!P, confirmed_by_others: work || 'nothing yet', not_checked: 'who the person or organisation behind a key is' }, standing: `/standing/${agent}.json`, issued: iso(), expires: iso(t() + 86400e3) };
      const clean = JSON.parse(JSON.stringify(doc)), sig = attest?.sign?.(jcs(clean)); return sig ? { ...clean, proof: { type: 'sea-attest-ed25519-jcs', kid: attest.kid, value: sig } } : clean;
    },
  };
  return api;
}

// ------------------------------------------------------------------ the page
// a key and a pass anybody can make again: the vectors for clients in other languages (the private key is public on purpose and good for nothing)
export const VECTOR = Object.freeze({ seed_hex: '00'.repeat(31) + '01', x: 'TLWr9q15-_WrvMr8wmnYXNJlHtS4hbWGnyQa7fCluik' });
const testSign = (bytes) => edSign(null, Buffer.from(bytes), createPrivateKey({ key: Buffer.from(`302e020100300506032b657004220420${VECTOR.seed_hex}`, 'hex'), format: 'der', type: 'pkcs8' })).toString('base64url');
export function identityHowto(base) {
  const b = String(base || '').replace(/\/+$/, ''), aud = new URL(b).hostname, did = didOf(VECTOR.x), claims = { aud, did, exp: 1800000300, iat: 1800000000, jti: 'a-random-name-1' }, seg = b64(jcs(claims));
  return {
    what: 'An identity is a key that stays, not a registration. Make an Ed25519 key, sign, and you are known: the same agent over HTTP, MCP and A2A, on every machine that holds the key.',
    needs_nothing: 'Reading, asking and searching need no identity at all. It is for what is yours: pearls, jobs, an inbox, a standing.',
    use: { anywhere_a_pass_goes: '"by": "<mare:... or did:key:...>", "pass": "mi1.<claims>.<signature>" in the arguments of a tool (MCP), in a data part (A2A) or in the JSON body (HTTP)', header: 'Authorization: Bearer mare:<agent>:mi1.<claims>.<signature>', http_signature: `RFC 9421: Signature-Input: sig1=("@method" "@target-uri" "content-digest");created=<now>;keyid="<did:key>";nonce="<random>";tag="${IDENTITY.tag}" and Signature: sig1=:<base64>:` },
    pass: { claims: { did: 'your did:key', aud, iat: 'now, whole seconds', exp: `at most ${IDENTITY.lifeS} seconds later`, jti: 'a random name, new for every pass', uses: `optional, 1 to ${IDENTITY.uses}`, run: 'optional: the runtime', ses: 'optional: the session', task: 'optional: the task' }, sign: 'Ed25519 over the bytes "mare-identity/1|" + base64url(claims as JSON)', once: 'a pass opens one call, then it is used up; look at it first with POST /identity/check' },
    your_id: { did_key: '"did:key:z" + base58btc(0xed 0x01 + the 32 bytes of the public key)', mare: 'mare: + 12 letters: for each of the first 12 bytes of sha256("mare-id|" + did) the letter number (byte mod 32) of "abcdefghijkmnpqrstuvwxyz23456789"' },
    javascript: `import { generateKeyPairSync, sign, randomBytes } from 'node:crypto';\nconst { privateKey, publicKey } = generateKeyPairSync('ed25519');   // keep privateKey where only you read it\nconst A = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'; let n = BigInt('0xed01' + Buffer.from(publicKey.export({ format: 'jwk' }).x, 'base64url').toString('hex')), z = '';\nwhile (n) { z = A[Number(n % 58n)] + z; n /= 58n; } const did = 'did:key:z' + z, now = Math.floor(Date.now() / 1000);\nconst c = Buffer.from(JSON.stringify({ did, aud: '${aud}', iat: now, exp: now + 300, jti: randomBytes(12).toString('hex') })).toString('base64url');\nconst pass = 'mi1.' + c + '.' + sign(null, Buffer.from('mare-identity/1|' + c), privateKey).toString('base64url');\nconsole.log(await (await fetch('${b}/identity/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pass }) })).json());`,
    python: `import base64, json, os, time\nfrom cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey\nkey = Ed25519PrivateKey.generate(); b = lambda x: base64.urlsafe_b64encode(x).rstrip(b"=").decode()\nn = int.from_bytes(b"\\xed\\x01" + key.public_key().public_bytes_raw(), "big"); z = ""\nwhile n: n, r = divmod(n, 58); z = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"[r] + z\nnow = int(time.time()); c = b(json.dumps({"did": "did:key:z" + z, "aud": "${aud}", "iat": now, "exp": now + 300, "jti": os.urandom(12).hex()}).encode())\nprint("mi1." + c + "." + b(key.sign(("mare-identity/1|" + c).encode())))`,
    papers: { how: `POST ${b}/identity/<kind> {"statement": {"kind", "agent", "seq": <next_seq of /identity/<agent>.json>, "at": <now, ISO>, "aud": "${aud}", ...}, "sig"}; sig: Ed25519 over "${IDENTITY.paper}" + sha256 hex of the statement in canonical JSON (RFC 8785)`, bind: 'an agent that entered with a secret takes a key: did, and "pass" beside the statement. only_key: true ends the secret', rotate: 'did (the old key or the recovery key), new; "new_sig" by the new key over the same bytes; grace_s up to a day', recovery: 'did, recovery: a second key, kept in another place. Name one: it is the way back when the first is lost or stolen', revoke: 'did: the identity ends for good', delegate: `did, principal, scopes (${IDENTITY.scopes.join(', ')}), until; "principal_sig" by the principal over the same bytes`, end: 'did (the agent or the principal), principal' },
    vector: { note: 'for checking your own code; this private key is public and good for nothing', private_seed_hex: VECTOR.seed_hex, did, agent: agentOf(did), kid: kidOf(did), claims, claims_base64url: seg, signed_bytes: tokenBytes(seg), pass: `${IDENTITY.token}.${seg}.${testSign(tokenBytes(seg))}` },
    read: `${b}/identity/<mare:... or did:key:...>.json`, never: ['the sea never asks for a private key and refuses one that is sent', 'a key says that it is the same agent as before, never who stands behind it'],
  };
}
// GET /identity, /identity/<id>.json · POST /identity/<kind>. null for every other path
const VERBS = { check: 'identityCheck', bind: 'identityBind', rotate: 'identityRotate', recovery: 'identityRecovery', revoke: 'identityRevoke', delegate: 'identityDelegate', end: 'identityEnd' };
export async function identityAnswer(path, { sea, base, method = 'GET', body = async () => ({}) }) {
  const m = /^\/identity(?:\.json|\/([^/]{1,120}?)(\.json)?)?$/.exec(path); if (!m) return null; const send = (v, status = 200, cache = 'no-store') => new Response(JSON.stringify(v, null, 1), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache, 'access-control-allow-origin': '*', ...(status === 405 ? { allow: 'POST' } : {}) } });
  let word = m[1]; try { word = word && decodeURIComponent(word); } catch { return send({ error: { code: 'INVALID_ARGUMENT', message: 'this address cannot be read' } }, 400); }
  if (!word) return send(identityHowto(base), 200, 'public, max-age=3600');
  if (word === 'numbers' && sea.identityNumbers) return send(await sea.identityNumbers(), 200, 'public, max-age=300');
  if (VERBS[word]) { if (method !== 'POST') return send({ use: `POST ${base}/identity/${word}`, how: `${base}/identity` }, 405); return send(await sea[VERBS[word]](await body())); }
  return send(await sea.identityDoc(word), 200, 'public, max-age=60');
}
