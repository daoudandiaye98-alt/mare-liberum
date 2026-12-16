// Mare Liberum · code that reaches the server without GitHub (since 3.160)
// A session bundles its commit (git bundle, one ref: refs/ship/main), signs four lines with a key of its own and sends
// the bundle to POST /_ship. The node keeps it only when the signature holds for a key the database names as valid
// (public.mare_ship_keys(); only the owner of the database writes those keys) and the bytes match the sum that was
// signed. It never runs anything: the updater (root, deploy/update.sh) checks the same again against the database
// itself, takes the bundle into the server's own copy of the code and builds from there.
// The private key never leaves the session that made it; a key is valid for hours, at most seven days.
import { createPublicKey, verify, createHash, randomBytes } from 'node:crypto';
import { mkdirSync, createWriteStream, renameSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const SHIP = Object.freeze({ path: '/_ship', maxBytes: 64 * 1024 * 1024, maxAgeSeconds: 86400, skewSeconds: 300, pending: 5, keysMs: 60000, ref: 'refs/ship/main', v: 'mare-ship/v1' });
const SPKI = Buffer.from('302a300506032b6570032100', 'hex');
// (since 3.222) the form of a branch at the dock (node/dock.mjs): a plain name, never main, never something git reads as a commit
export const branchOk = (b) => typeof b === 'string' && b.length <= 100 && /^[A-Za-z0-9][A-Za-z0-9._-]*(?:\/[A-Za-z0-9][A-Za-z0-9._-]*){0,4}$/.test(b) && !/\.\.|\.lock(?:\/|$)|\.$/.test(b) && !/^(?:main$|HEAD$|lost\/)/.test(b) && !/^[0-9a-f]{7,40}$/.test(b);
export const RX_KEY = /^[A-Za-z0-9+/]{43}=$/;
const RX = { commit: /^[0-9a-f]{40}$/, at: /^[0-9]{10}$/, sha256: /^[0-9a-f]{64}$/, key: /^[A-Za-z0-9+/]{43}=$/, sig: /^[A-Za-z0-9+/]{86}==$/ };

// the four lines a session signs (the updater builds the same bytes in bash)
export const shipMessage = ({ commit, sha256, at }) => `${SHIP.v}\n${commit}\n${sha256}\n${at}`;
// (since 3.222) a branch for the dock: its name and the commit the sender saw there are signed too, so nobody writes over another's work
export const branchMessage = ({ commit, sha256, at, branch, was }) => `mare-ship/v2\n${commit}\n${sha256}\n${at}\n${branch}\n${was}`;
export const validKey = (pub, keys, now = Date.now()) => (keys || []).some((x) => RX_KEY.test(String(x?.pub || '')) && x.pub === pub && (!x.expires_at || Date.parse(x.expires_at) > now));

// does the signature hold for this key? (Ed25519, the key as 32 bytes in base64)
export function signedBy(key, sig, message) {
  try {
    const raw = Buffer.from(key, 'base64'), s = Buffer.from(sig, 'base64');
    if (raw.length !== 32 || s.length !== 64) return false;
    return verify(null, Buffer.from(message), createPublicKey({ key: Buffer.concat([SPKI, raw]), format: 'der', type: 'spki' }), s);
  } catch { return false; }
}

// what a shipment claims, checked before a single byte of the bundle is read: the form of every field, the time, a key
// the database names as valid, the signature. keys: [{ pub, expires_at }]
export function checkShip(m, keys, now = Date.now()) {
  for (const [k, rx] of Object.entries(RX)) if (!rx.test(String(m?.[k] ?? ''))) return { ok: false, status: 400, why: `${k} is missing or malformed` };
  const at = Number(m.at), t = Math.floor(now / 1000);
  if (t - at > SHIP.maxAgeSeconds || at - t > SHIP.skewSeconds) return { ok: false, status: 401, why: 'the signed time is too far from now' };
  const branch = m.branch !== undefined; if (branch && (!branchOk(m.branch) || !RX.commit.test(String(m.was ?? '')))) return { ok: false, status: 400, why: 'the branch, or the commit it was at, is missing or malformed' };
  if (!validKey(m.key, keys, now)) return { ok: false, status: 401, why: 'the key is not one the database names as valid now' };
  if (!signedBy(m.key, m.sig, branch ? branchMessage(m) : shipMessage(m))) return { ok: false, status: 401, why: 'the signature does not hold' };
  return { ok: true };
}

// the keys that may sign now, as the database says (cached for a minute; an empty list when it cannot be asked)
export function shipKeys({ url, key, fetch: get = fetch, ms = SHIP.keysMs } = {}) {
  let cached = null, at = 0;
  return async () => {
    if (!url) return [];
    if (cached && Date.now() - at < ms) return cached;
    try {
      const headers = { 'content-type': 'application/json', ...(key ? { apikey: key } : {}), ...(key?.startsWith('eyJ') ? { authorization: `Bearer ${key}` } : {}) };
      const r = await get(url, { method: 'POST', headers, body: '{}', signal: AbortSignal.timeout(8000) });
      const rows = r.ok ? await r.json() : null;
      cached = Array.isArray(rows) ? rows.filter((x) => RX.key.test(String(x?.pub || ''))).map((x) => ({ pub: x.pub, expires_at: x.expires_at || null })) : (cached || []);
    } catch { cached = cached || []; }
    at = Date.now(); return cached;
  };
}

const send = (res, status, body) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', connection: status >= 400 ? 'close' : 'keep-alive' }); res.end(JSON.stringify(body)); };
const pendingIn = (dir) => { try { return readdirSync(dir).filter((f) => /^[0-9]{10}-[0-9a-f]{40}\.json$/.test(f)).length; } catch { return 0; } };

// the door itself, for node:http (serve.mjs answers /_ship before anything else reads a body)
export async function takeShip(req, res, { dir, keys, log = () => {}, now = () => Date.now(), dock = null } = {}) {
  const drain = () => { req.resume(); };
  if (req.method === 'GET' || req.method === 'HEAD') {
    const n = dir ? (await keys()).length : 0;
    return send(res, 200, { door: SHIP.path, takes_code: !!dir, keys_valid: n, pending: dir ? pendingIn(dir) : 0,
      how: 'POST a git bundle (one ref, refs/ship/main) with x-mare-ship-commit, -at, -sha256, -key and -sig; the signature covers "mare-ship/v1\\n<commit>\\n<sha256>\\n<at>". tools/ship.mjs does all of it. The server builds it within minutes; watch /_boot/status.json.' });
  }
  if (req.method !== 'POST') { drain(); return send(res, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: 'GET or POST' } }); }
  if (!dir) { drain(); return send(res, 503, { error: { code: 'NOT_HERE', message: 'this node takes no code (no folder for it)' } }); }
  const h = (k) => req.headers[`x-mare-ship-${k}`];
  const m = { commit: h('commit'), at: h('at'), sha256: h('sha256'), key: h('key'), sig: h('sig'), ...(h('branch') !== undefined ? { branch: h('branch'), was: h('was') } : {}) };
  if (m.branch !== undefined && !dock) { drain(); return send(res, 503, { error: { code: 'NOT_HERE', message: 'this node has no dock: only main is taken here' } }); }
  const said = Number(req.headers['content-length']);
  if (Number.isFinite(said) && said > SHIP.maxBytes) { drain(); return send(res, 413, { error: { code: 'PAYLOAD_TOO_LARGE', message: `at most ${SHIP.maxBytes} bytes` } }); }
  const c = checkShip(m, await keys(), now());
  if (!c.ok) { drain(); return send(res, c.status, { error: { code: c.status === 400 ? 'INVALID_ARGUMENT' : 'UNAUTHENTICATED', message: c.why } }); }
  try { mkdirSync(dir, { recursive: true, mode: 0o750 }); } catch {}
  if (m.branch === undefined && pendingIn(dir) >= SHIP.pending) { drain(); return send(res, 429, { error: { code: 'RATE_LIMITED', message: 'shipments are waiting already; the server takes them within two minutes' } }); }
  const part = join(dir, `.in-${randomBytes(6).toString('hex')}`), hash = createHash('sha256'); let size = 0, cut = false;
  try {
    await new Promise((resolve, reject) => {
      const out = createWriteStream(part, { mode: 0o640 });
      req.on('data', (chunk) => { size += chunk.length; if (size > SHIP.maxBytes) { cut = true; req.destroy(); out.destroy(); return resolve(); } hash.update(chunk); if (!out.write(chunk)) { req.pause(); out.once('drain', () => req.resume()); } });
      req.on('end', () => out.end(resolve)); req.on('error', reject); out.on('error', reject);
    });
  } catch (e) { rmSync(part, { force: true }); return send(res, 400, { error: { code: 'INVALID_ARGUMENT', message: 'the bundle did not arrive whole' } }); }
  if (cut) { rmSync(part, { force: true }); return send(res, 413, { error: { code: 'PAYLOAD_TOO_LARGE', message: `at most ${SHIP.maxBytes} bytes` } }); }
  if (hash.digest('hex') !== m.sha256) { rmSync(part, { force: true }); return send(res, 400, { error: { code: 'INVALID_ARGUMENT', message: 'the bundle does not match the signed sum' } }); }
  // (since 3.222) a branch goes into the dock and nowhere else: the updater never sees it
  if (m.branch !== undefined) { const r = await dock.takeBranch(size ? part : null, m).catch((e) => ({ ok: false, status: 500, why: String(e?.message || e).slice(0, 160) })); rmSync(part, { force: true }); if (!r.ok) return send(res, r.status, { error: { code: r.status === 409 ? 'CONFLICT' : 'INVALID_ARGUMENT', message: r.why } }); log('ship:', `${m.branch} at ${m.commit.slice(0, 7)} (${size} bytes, key ${m.key.slice(0, 8)})`); return send(res, 200, { ok: true, branch: m.branch, commit: m.commit, bytes: size }); }
  // and main has to hold everything the dock's main has; a dock that cannot say does not stand in the way
  if (dock && await dock.takeMain(part, m.commit).catch(() => null) === false) { rmSync(part, { force: true }); return send(res, 409, { error: { code: 'CONFLICT', message: 'main moved meanwhile: take it in, run the proofs that read the same files, and merge again' } }); }
  const name = `${m.at}-${m.commit}`;
  renameSync(part, join(dir, `${name}.bundle`));
  writeFileSync(join(dir, `.${name}.json`), JSON.stringify({ ...m, at: Number(m.at), bytes: size }), { mode: 0o640 });
  renameSync(join(dir, `.${name}.json`), join(dir, `${name}.json`));
  log('ship:', `${m.commit.slice(0, 7)} taken in (${size} bytes, key ${m.key.slice(0, 8)})`);
  return send(res, 202, { ok: true, commit: m.commit, bytes: size, queued: true, next: 'the server checks it again against the database and builds it within two minutes; watch https://hz.mareliberum.dev/_boot/status.json (commit, codeFrom)' });
}
