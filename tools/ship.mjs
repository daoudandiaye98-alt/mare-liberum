#!/usr/bin/env node
// Mare Liberum · send code to the server without GitHub (since 3.160; the door is node/ship.mjs, the updater deploy/update.sh)
//   node tools/ship.mjs key [hours]   a key of this session (Ed25519, private half in ~/.mare-ship, mode 600, never printed);
//                                     prints the public half and the line the owner of the database runs himself to make it
//                                     valid (in the Supabase SQL editor; a session never makes its own key valid)
//                                     (at most 168 hours; 6 when no hours are given)
//   node tools/ship.mjs send          bundles HEAD as refs/ship/main (only what the server lacks), signs it and sends it
//   node tools/ship.mjs status        what the door and the server say now
//   MARE_SHIP_URL (default https://hz.mareliberum.dev) · MARE_SHIP_HOME (default ~/.mare-ship) · --full sends the whole history
import { generateKeyPairSync, createPrivateKey, sign, createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, chmodSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { shipMessage, SHIP } from '../node/ship.mjs';

const TO = (process.env.MARE_SHIP_URL || 'https://hz.mareliberum.dev').replace(/\/+$/, '');
const HOME = process.env.MARE_SHIP_HOME || join(homedir(), '.mare-ship'), KEY = join(HOME, 'key.pem'), PUB = join(HOME, 'key.pub');
const UA = { 'user-agent': 'MareLiberum-session/1.0 (ship)' };
const git = (...a) => execFileSync('git', a, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }).toString().trim();
const [cmd = 'status', arg] = process.argv.slice(2);

if (cmd === 'key') {
  const hours = Math.min(168, Math.max(1, Number(arg) || 6));
  mkdirSync(HOME, { recursive: true, mode: 0o700 }); chmodSync(HOME, 0o700);
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  writeFileSync(KEY, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
  const pub = publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64'); writeFileSync(PUB, pub);
  console.log(JSON.stringify({ key: pub, hours, make_it_valid: `insert into mare_ship.keys (pub, note, expires_at) values ('${pub}', 'session ${new Date().toISOString().slice(0, 16)}', now() + interval '${hours} hours');` }, null, 2));
  process.exit(0);
}

if (cmd === 'send') {
  if (!existsSync(KEY)) { console.error('no key yet: node tools/ship.mjs key'); process.exit(2); }
  const commit = git('rev-parse', 'HEAD'); if (git('status', '--porcelain', '--untracked-files=no')) { console.error('the tree has changes that are not committed'); process.exit(2); }
  // what the server runs now: a bundle needs only what it lacks
  let base = '';
  if (!process.argv.includes('--full')) { try { const st = await (await fetch(`${TO}/_boot/status.json`, { headers: UA, signal: AbortSignal.timeout(15000) })).json(); base = /^[0-9a-f]{40}$/.test(st.commit || '') ? st.commit : ''; } catch {} }
  if (base === commit) { console.log(JSON.stringify({ ok: true, commit, note: 'the server runs this commit already' })); process.exit(0); }
  if (base) { try { git('cat-file', '-e', `${base}^{commit}`); git('merge-base', '--is-ancestor', base, commit); } catch { base = ''; } }
  const dir = join(tmpdir(), `mare-ship-${process.pid}`); mkdirSync(dir, { recursive: true }); const file = join(dir, 'sea.bundle');
  try {
    git('update-ref', SHIP.ref, commit);
    git('bundle', 'create', '-q', file, SHIP.ref, ...(base ? [`^${base}`] : []));
    const bytes = readFileSync(file), sha256 = createHash('sha256').update(bytes).digest('hex'), at = String(Math.floor(Date.now() / 1000));
    const key = readFileSync(PUB, 'utf8').trim(), sig = sign(null, Buffer.from(shipMessage({ commit, sha256, at })), createPrivateKey(readFileSync(KEY))).toString('base64');
    const r = await fetch(`${TO}${SHIP.path}`, { method: 'POST', headers: { ...UA, 'content-type': 'application/x-git-bundle', 'x-mare-ship-commit': commit, 'x-mare-ship-at': at, 'x-mare-ship-sha256': sha256, 'x-mare-ship-key': key, 'x-mare-ship-sig': sig }, body: bytes, signal: AbortSignal.timeout(300000) });
    const out = await r.json().catch(() => ({}));
    console.log(JSON.stringify({ status: r.status, commit, base: base || null, bytes: bytes.length, ...out }, null, 2));
    process.exitCode = r.status === 202 ? 0 : 1;
  } finally { rmSync(dir, { recursive: true, force: true }); try { git('update-ref', '-d', SHIP.ref); } catch {} }
  process.exit();
}

if (cmd === 'status') {
  const door = await fetch(`${TO}${SHIP.path}`, { headers: UA }).then((r) => r.json()).catch((e) => ({ error: String(e) }));
  const st = await fetch(`${TO}/_boot/status.json`, { headers: UA }).then((r) => r.json()).catch(() => ({}));
  console.log(JSON.stringify({ door, server: { commit: st.commit, codeFrom: st.codeFrom ?? null, shipped: st.shipped ?? null, release: st.release } }, null, 2));
  process.exit(0);
}

console.error('node tools/ship.mjs key [hours] | send [--full] | status'); process.exit(2);
