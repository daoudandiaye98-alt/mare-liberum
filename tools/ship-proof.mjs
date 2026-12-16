// Proof: code reaches the server without GitHub (since 3.160) — the door POST /_ship (node/ship.mjs) and the session's
// tool (tools/ship.mjs). The updater's half (deploy/update.sh: checked again against the database, taken into the
// server's own copy, built) is proven in tools/server-proof.mjs.
//   node tools/ship-proof.mjs
import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { generateKeyPairSync, sign, createHash } from 'node:crypto';
import { mkdtempSync, rmSync, readdirSync, readFileSync, writeFileSync, mkdirSync, statSync, existsSync } from 'node:fs';
import { execFileSync, spawnSync, spawn } from 'node:child_process';
// (the door of this proof runs in this process: a child that talks to it is awaited, never waited for in a block)
const run = (args, opts) => new Promise((resolve) => { const c = spawn(process.execPath, args, opts); let stdout = '', stderr = ''; c.stdout.on('data', (d) => { stdout += d; }); c.stderr.on('data', (d) => { stderr += d; }); c.on('close', (status) => resolve({ status, stdout, stderr })); });
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHIP, shipMessage, signedBy, checkShip, shipKeys, takeShip } from '../node/ship.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const tmp = mkdtempSync(join(tmpdir(), 'mare-ship-proof-')); process.once('exit', () => { try { rmSync(tmp, { recursive: true, force: true }); } catch {} });
const pair = () => { const { publicKey, privateKey } = generateKeyPairSync('ed25519'); return { pub: publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64'), privateKey }; };
const A = pair(), B = pair(), OLD = pair();
const KEYS = [{ pub: A.pub, expires_at: new Date(Date.now() + 3600e3).toISOString() }];
const sha = (b) => createHash('sha256').update(b).digest('hex');
const signed = (k, { commit = 'a'.repeat(40), body = Buffer.from('a bundle'), at = Math.floor(Date.now() / 1000), sum } = {}) => {
  const m = { commit, at: String(at), sha256: sum || sha(body), key: k.pub }; return { ...m, sig: sign(null, Buffer.from(shipMessage(m)), k.privateKey).toString('base64') };
};

// ------------------------------------------------------------------ the checks themselves
console.log('the checks: the form, the time, a key the database names, the signature');
await proof('a shipment signed with a valid key holds; the four lines are what is signed', async () => {
  const m = signed(A); assert.deepEqual(checkShip(m, KEYS), { ok: true });
  assert.equal(shipMessage(m), `mare-ship/v1\n${m.commit}\n${m.sha256}\n${m.at}`); assert.ok(signedBy(m.key, m.sig, shipMessage(m)));
  assert.ok(!signedBy(m.key, m.sig, shipMessage({ ...m, commit: 'b'.repeat(40) })), 'another commit under the same signature');
});
await proof('a key the database does not name, or names as run out, is refused; so is a signature of another key', async () => {
  assert.equal(checkShip(signed(B), KEYS).status, 401);
  assert.equal(checkShip(signed(OLD), [{ pub: OLD.pub, expires_at: new Date(Date.now() - 1000).toISOString() }]).status, 401);
  const m = signed(B); assert.match(checkShip({ ...m, key: A.pub }, KEYS).why, /signature/);
});
await proof('a time a day old or five minutes ahead is refused; a field out of form is named', async () => {
  const t = Math.floor(Date.now() / 1000);
  assert.match(checkShip(signed(A, { at: t - 86401 }), KEYS).why, /too far/); assert.match(checkShip(signed(A, { at: t + 400 }), KEYS).why, /too far/);
  assert.equal(checkShip(signed(A, { at: t - 86000 }), KEYS).ok, true);
  for (const [k, v] of [['commit', 'HEAD'], ['sha256', 'x'], ['key', 'short'], ['sig', 'nope'], ['at', '12']]) { const c = checkShip({ ...signed(A), [k]: v }, KEYS); assert.equal(c.status, 400, k); assert.match(c.why, new RegExp(k)); }
  assert.equal(checkShip(signed(A), []).status, 401, 'no key at all');
});
await proof('the keys are asked of the database once a minute; when it cannot be asked, none is valid', async () => {
  let asked = 0; const get = async (u, o) => { asked++; assert.equal(o.headers.apikey, 'k'); return { ok: true, json: async () => [{ pub: A.pub, expires_at: null }, { pub: 'not a key' }] }; };
  const keys = shipKeys({ url: 'https://db.example/rest/v1/rpc/mare_ship_keys', key: 'k', fetch: get });
  assert.deepEqual(await keys(), [{ pub: A.pub, expires_at: null }]); await keys(); assert.equal(asked, 1);
  assert.deepEqual(await shipKeys({ url: 'x', fetch: async () => { throw new Error('down'); } })(), []); assert.deepEqual(await shipKeys({})(), []);
});

// ------------------------------------------------------------------ the door, over HTTP
console.log('the door: POST /_ship keeps a bundle only when everything holds');
const dir = join(tmp, 'ship'); let BASE_COMMIT = '';
const server = createServer((req, res) => {
  if (req.url === '/_boot/status.json') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ commit: BASE_COMMIT })); }
  if (req.url.startsWith('/_ship')) return takeShip(req, res, { dir: req.headers['x-no-dir'] ? '' : dir, keys: async () => KEYS });
  res.writeHead(404); res.end();
});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const URL0 = `http://127.0.0.1:${server.address().port}`;
const post = async (m, body, extra = {}) => { const r = await fetch(`${URL0}/_ship`, { method: 'POST', headers: { 'x-mare-ship-commit': m.commit, 'x-mare-ship-at': m.at, 'x-mare-ship-sha256': m.sha256, 'x-mare-ship-key': m.key, 'x-mare-ship-sig': m.sig, ...extra }, body }); return { status: r.status, j: await r.json() }; };
const files = () => { try { return readdirSync(dir).sort(); } catch { return []; } };
await proof('a signed bundle is kept as <time>-<commit>.bundle with its manifest; the answer says what happens next', async () => {
  const body = Buffer.from('PACK of a commit'), m = signed(A, { body, commit: '1'.repeat(40) }), r = await post(m, body);
  assert.equal(r.status, 202); assert.equal(r.j.commit, m.commit); assert.equal(r.j.bytes, body.length); assert.match(r.j.next, /status\.json/);
  assert.deepEqual(files(), [`${m.at}-${m.commit}.bundle`, `${m.at}-${m.commit}.json`]);
  const j = JSON.parse(readFileSync(join(dir, `${m.at}-${m.commit}.json`), 'utf8')); assert.deepEqual(j, { ...m, at: Number(m.at), bytes: body.length });
  assert.equal(readFileSync(join(dir, `${m.at}-${m.commit}.bundle`)).toString(), body.toString());
  assert.equal(statSync(dir).mode & 0o777, 0o750); assert.equal(statSync(join(dir, `${m.at}-${m.commit}.bundle`)).mode & 0o777, 0o640);
});
await proof('a wrong signature, an unknown key, a stale time or bytes that do not match the signed sum leave nothing behind', async () => {
  const before = files(), body = Buffer.from('other bytes');
  assert.equal((await post({ ...signed(A, { body }), sig: signed(B, { body }).sig }, body)).status, 401);
  assert.equal((await post(signed(B, { body }), body)).status, 401);
  assert.equal((await post(signed(A, { body, at: Math.floor(Date.now() / 1000) - 90000 }), body)).status, 401);
  const r = await post(signed(A, { body, sum: sha(Buffer.from('what was signed')) }), body); assert.equal(r.status, 400); assert.match(r.j.error.message, /signed sum/);
  assert.equal((await post({ ...signed(A, { body }), commit: 'main' }, body)).status, 400);
  assert.deepEqual(files(), before, 'no bundle, no manifest, no part left');
});
await proof('GET says whether the node takes code and how; without a folder it takes none (503); other methods 405', async () => {
  const g = await (await fetch(`${URL0}/_ship`)).json(); assert.equal(g.takes_code, true); assert.equal(g.keys_valid, 1); assert.equal(g.pending, 1); assert.match(g.how, /mare-ship\/v1/);
  const body = Buffer.from('x'), n = await post(signed(A, { body }), body, { 'x-no-dir': '1' }); assert.equal(n.status, 503);
  assert.equal((await fetch(`${URL0}/_ship`, { method: 'PUT', body: 'x' })).status, 405);
});
await proof('a body larger than 64 MB is refused before it is read; five waiting shipments are enough (429)', async () => {
  const m = signed(A), st = await new Promise((resolve) => { const q = request(`${URL0}/_ship`, { method: 'POST', headers: { 'content-length': String(SHIP.maxBytes + 1), 'x-mare-ship-commit': m.commit, 'x-mare-ship-at': m.at, 'x-mare-ship-sha256': m.sha256, 'x-mare-ship-key': m.key, 'x-mare-ship-sig': m.sig } }, (r) => { r.resume(); resolve(r.statusCode); }); q.on('error', () => resolve(0)); q.write('x'); setTimeout(() => q.destroy(), 500); });
  assert.equal(st, 413);
  for (let i = 2; i <= 5; i++) { const body = Buffer.from(`bundle ${i}`); assert.equal((await post(signed(A, { body, commit: String(i).repeat(40) }), body)).status, 202); }
  const body = Buffer.from('the sixth'); assert.equal((await post(signed(A, { body, commit: '6'.repeat(40) }), body)).status, 429);
});

// ------------------------------------------------------------------ the session's tool
console.log('the session\'s tool: a key of its own, a bundle of what the server lacks, signed and sent');
await proof('key: the private half stays in a folder of mode 700 (file 600), the public half and the line that makes it valid are printed', async () => {
  const home = join(tmp, 'home'), r = spawnSync(process.execPath, [join(ROOT, 'tools/ship.mjs'), 'key', '3'], { env: { ...process.env, MARE_SHIP_HOME: home }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr); const o = JSON.parse(r.stdout);
  assert.match(o.key, /^[A-Za-z0-9+/]{43}=$/); assert.equal(o.hours, 3); assert.match(o.make_it_valid, new RegExp(`^insert into mare_ship\\.keys \\(pub, note, expires_at\\) values \\('${o.key.replace(/[+/]/g, '\\$&')}', 'session [^']+', now\\(\\) \\+ interval '3 hours'\\);$`));
  assert.equal(statSync(home).mode & 0o777, 0o700); assert.equal(statSync(join(home, 'key.pem')).mode & 0o777, 0o600);
  assert.ok(!r.stdout.includes('PRIVATE'), 'the private half is never printed');
  KEYS.push({ pub: o.key, expires_at: new Date(Date.now() + 3600e3).toISOString() });
});
await proof('send: a bundle of only what the server lacks (one ref, refs/ship/main), signed, kept by the door; it applies on a copy at the server\'s commit', async () => {
  for (const f of readdirSync(dir)) rmSync(join(dir, f));
  const repo = join(tmp, 'repo'), g = (...a) => execFileSync('git', ['-C', repo, '-c', 'user.name=proof', '-c', 'user.email=proof@mare.test', ...a], { encoding: 'utf8' }).trim();
  mkdirSync(repo); g('init', '-q', '-b', 'main'); writeFileSync(join(repo, 'a.txt'), 'one\n'); g('add', '-A'); g('commit', '-q', '-m', 'the server runs this'); BASE_COMMIT = g('rev-parse', 'HEAD');
  const server_copy = join(tmp, 'server.git'); execFileSync('git', ['clone', '-q', '--bare', repo, server_copy]);
  writeFileSync(join(repo, 'b.txt'), 'two\n'); g('add', '-A'); g('commit', '-q', '-m', 'a mend [keep-sea]'); const head = g('rev-parse', 'HEAD');
  const env = { ...process.env, MARE_SHIP_HOME: join(tmp, 'home'), MARE_SHIP_URL: URL0, NO_PROXY: '127.0.0.1', no_proxy: '127.0.0.1' };
  const r = await run([join(ROOT, 'tools/ship.mjs'), 'send'], { cwd: repo, env });
  assert.equal(r.status, 0, r.stdout + r.stderr); const o = JSON.parse(r.stdout); assert.equal(o.status, 202); assert.equal(o.commit, head); assert.equal(o.base, BASE_COMMIT);
  const [bundle] = readdirSync(dir).filter((f) => f.endsWith('.bundle')); assert.ok(bundle.endsWith(`-${head}.bundle`));
  assert.equal(execFileSync('git', ['bundle', 'list-heads', join(dir, bundle)], { encoding: 'utf8' }).trim(), `${head} refs/ship/main`);
  execFileSync('git', ['-C', server_copy, 'fetch', '-q', join(dir, bundle), '+refs/ship/main:refs/heads/ship']);
  assert.equal(execFileSync('git', ['-C', server_copy, 'rev-parse', 'ship'], { encoding: 'utf8' }).trim(), head);
  assert.ok(!g('for-each-ref', 'refs/ship').length, 'the helper ref is gone again');
  const again = await run([join(ROOT, 'tools/ship.mjs'), 'send'], { cwd: repo, env });
  BASE_COMMIT = head; const same = await run([join(ROOT, 'tools/ship.mjs'), 'send'], { cwd: repo, env });
  assert.equal(again.status, 0); assert.match(same.stdout, /runs this commit already/);
});
await proof('the wiring: serve.mjs answers /_ship before any body is read, from MARE_SHIP_DIR or <MARE_STATE>/ship; the web server lets 64 MB through only there', async () => {
  const s = readFileSync(join(ROOT, 'serve.mjs'), 'utf8'), c = readFileSync(join(ROOT, 'deploy/Caddyfile'), 'utf8');
  assert.ok(s.indexOf("'/_ship') return await takeShip") > 0 && s.indexOf("'/_ship') return await takeShip") < s.indexOf('const chunks = []'), 'before the 1 MB body is read');
  assert.match(s, /MARE_SHIP_DIR \|\| \(process\.env\.MARE_STATE \? join\(process\.env\.MARE_STATE, 'ship'\)/); assert.match(s, /rest\/v1\/rpc\/mare_ship_keys/);
  assert.match(c, /@small \{\n\t\tnot \{\n\t\t\thost hz\.mareliberum\.dev\n\t\t\tpath \/_ship\n\t\t\}\n\t\tnot path_regexp \^\/dock\/p\/\[a-z0-9-\]\+\/\[a-z0-9_-\]\+\\\.git\/git-receive-pack\$\n\t\}\n\trequest_body @small \{\n\t\tmax_size 1MB/, 'and 9 MB for a push to a project at the dock (since 3.224)'); assert.match(c, /@push path_regexp \^\/dock\/p\/\S+git-receive-pack\$\n\trequest_body @push \{\n\t\tmax_size 9MB/);
  assert.match(c, /hz\.mareliberum\.dev \{[\s\S]*?request_body \/_ship \{\n\t\tmax_size 64MB\n\t\}\n\timport sea/);
  const u = readFileSync(join(ROOT, 'deploy/update.sh'), 'utf8'); assert.match(u, /printf 'mare-ship\/v1\\n%s\\n%s\\n%s' "\$commit" "\$sum" "\$at"/, 'the updater signs the same four lines');
  assert.ok(existsSync(join(ROOT, 'deploy/mare-ship.sql')), 'the table and the function in the database, as SQL');
});

server.close();
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed ? 1 : 0);
