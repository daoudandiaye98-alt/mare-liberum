#!/usr/bin/env node
// Mare Liberum · work at the dock, the sea's own place for its code (since 3.222; node/dock.mjs). No GitHub needed.
//   node tools/dock.mjs key [hours] [who]      a key of this session (at most 168 hours, 12 when none are given; the private half stays in
//                                              ~/.mare-ship, mode 600, and is never printed) and the line that makes it valid: it holds only
//                                              while the owner's standing permit is open (deploy/mare-dock.sql)
//   node tools/dock.mjs push [branch]          sends the commits of HEAD as a branch (signed; never over somebody else's commits)
//   node tools/dock.mjs open "<title>" [--body file] [--draft]   opens a change for the branch you are on
//   node tools/dock.mjs list | show <n> | note <n> "<text>" | edit <n> [--title t] [--body file] [--ready|--draft] | close <n> | reopen <n>
//   node tools/dock.mjs merge <n> [--wait] [--no-mirror]   merges a change whose proofs held into main, sends main signed, waits until it
//                                              runs, and then gives a copy to the remote that is not the dock (GitHub), if there is one
//   node tools/dock.mjs deliver               sends HEAD as main without a change: only for data (flow/, seeds, store-pages.json), as the daily
//                                              ledger does it; code goes through a change and its proofs
//   node tools/dock.mjs house merge|note|close <project> <n> ["<text>"]   a change others sent to a project of the house (werft/…)
//   node tools/dock.mjs xray [seconds]         what the node is doing for so long (5 when none are given, at most 20): who has the time, what holds everybody up
//   node tools/dock.mjs xray hunt [minutes] | xray caught   lies in wait (at most 20 minutes) for what holds everybody up longer than 0.7 s · what it caught
//   node tools/dock.mjs status                 main, what runs, whether main may move now, whether this key is valid
// Clone: git clone https://mareliberum.dev/dock/mare-liberum.git · the proofs: node tools/prove.mjs --report <n>
//   MARE_DOCK_URL (https://mareliberum.dev) · MARE_SHIP_URL (https://hz.mareliberum.dev) · MARE_SHIP_HOME (~/.mare-ship) · MARE_WHO (a name)
import { generateKeyPairSync, createPrivateKey, sign, createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, chmodSync, mkdtempSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { shipMessage, branchMessage, branchOk, SHIP } from '../node/ship.mjs';
import { apiMessage, DOCK } from '../node/dock.mjs';

const SHIPS = (process.env.MARE_SHIP_URL || 'https://hz.mareliberum.dev').replace(/\/+$/, ''), SEA = (process.env.MARE_DOCK_URL || process.env.MARE_SHIP_URL || 'https://mareliberum.dev').replace(/\/+$/, '');
const HOME = process.env.MARE_SHIP_HOME || join(homedir(), '.mare-ship'), KEY = join(HOME, 'key.pem'), PUB = join(HOME, 'key.pub'), WHO = join(HOME, 'who');
const UA = { 'user-agent': 'MareLiberum-session/1.0 (dock)' }, NONE = '0'.repeat(40), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const git = (...a) => execFileSync('git', a, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }).toString().trim(), has = (c) => spawnSync('git', ['cat-file', '-e', `${c}^{commit}`]).status === 0;
const stop = (m, code = 2) => { throw Object.assign(new Error(m), { exit: code }); };
export const who = () => process.env.MARE_WHO || (existsSync(WHO) ? readFileSync(WHO, 'utf8').trim() : 'Sitzung');
const pair = () => { if (!existsSync(KEY)) stop('no key yet: node tools/dock.mjs key'); return { pub: readFileSync(PUB, 'utf8').trim(), priv: createPrivateKey(readFileSync(KEY)) }; };
const get = async (p) => { const r = await fetch(`${SEA}${p}`, { headers: { ...UA, accept: 'application/json' }, signal: AbortSignal.timeout(30_000) }), j = await r.json().catch(() => null); if (!r.ok) stop(`${p}: ${r.status} ${j?.error?.message || ''}`, 1); return j; };
// a key that was made valid a moment ago is known to the node within a minute: asked again for that long
async function patient(fn) { for (let i = 0; ; i++) { const r = await fn(), j = await r.json().catch(() => ({})); if (r.status === 401 && /database names/.test(j?.error?.message || '') && i < Number(process.env.MARE_KEY_TRIES ?? 5)) { await sleep(15_000); continue; } return { status: r.status, ...j }; } }
export async function api(b) {
  const { pub, priv } = pair(), body = Buffer.from(JSON.stringify({ by: who(), ...b }));
  const r = await patient(() => { const at = String(Math.floor(Date.now() / 1000)); return fetch(`${SEA}${DOCK.api}`, { method: 'POST', headers: { ...UA, 'content-type': 'application/json', 'x-mare-dock-at': at, 'x-mare-dock-key': pub, 'x-mare-dock-sig': sign(null, Buffer.from(apiMessage(body, at)), priv).toString('base64') }, body, signal: AbortSignal.timeout(60_000) }); });
  if (r.error) stop(`${r.status} ${r.error.message}`, 1); return r;
}
// (since 3.255) the commit whose results stand at a change, or null: a row that carries results over asks before it starts, not after two hours
export const standing = async (n) => (await get(`${DOCK.path}/changes/${Number(n)}.json`))?.proofs?.commit || null;
// a bundle of what the server lacks, with one ref; null when it has everything already
function bundle(ref, commit, known) {
  const dir = mkdtempSync(join(tmpdir(), 'mare-dock-')), file = join(dir, 'sea.bundle'), not = [...new Set(known)].filter((c) => c && c !== NONE && has(c));
  try { if (not.length && !git('rev-list', '-n1', commit, ...not.map((c) => `^${c}`))) return null; git('update-ref', ref, commit); git('bundle', 'create', '-q', file, ref, ...not.map((c) => `^${c}`)); return readFileSync(file); }
  finally { try { git('update-ref', '-d', ref); } catch {} rmSync(dir, { recursive: true, force: true }); }
}
async function send(commit, bytes, branch = null, was = NONE) {
  const { pub, priv } = pair(), sha256 = createHash('sha256').update(bytes).digest('hex');
  return patient(() => { const at = String(Math.floor(Date.now() / 1000)), m = { commit, sha256, at, ...(branch ? { branch, was } : {}) }, sig = sign(null, Buffer.from(branch ? branchMessage(m) : shipMessage(m)), priv).toString('base64'); return fetch(`${SHIPS}${SHIP.path}`, { method: 'POST', headers: { ...UA, 'content-type': 'application/x-git-bundle', 'x-mare-ship-commit': commit, 'x-mare-ship-at': at, 'x-mare-ship-sha256': sha256, 'x-mare-ship-key': pub, 'x-mare-ship-sig': sig, ...(branch ? { 'x-mare-ship-branch': branch, 'x-mare-ship-was': was } : {}) }, body: bytes, signal: AbortSignal.timeout(300_000) }); });
}
async function push(name) {
  const branch = name || git('rev-parse', '--abbrev-ref', 'HEAD'), commit = git('rev-parse', 'HEAD'); if (!branchOk(branch)) stop(`"${branch}" is no name for a branch at the dock (main moves by merge only)`);
  const b = (await get(`${DOCK.path}/branches.json`)).branches, was = b.find((x) => x.name === branch)?.sha || NONE, main = b.find((x) => x.name === 'main')?.sha; if (was === commit) return { branch, commit, same: true };
  if (was !== NONE && !has(was)) stop(`somebody else wrote to ${branch} (${was.slice(0, 12)}): git fetch ${SEA}${DOCK.git} ${branch}`, 1);
  const bytes = bundle('refs/ship/branch', commit, [main, was, ...b.slice(0, 20).map((x) => x.sha)]); if (!bytes) { const r = await api({ op: 'branch', branch, commit, was }); return { branch, commit: r.commit }; }
  const r = await send(commit, bytes, branch, was); if (r.status !== 200) stop(`${r.status} ${r.error?.message || ''}`, 1); return { branch, commit, bytes: bytes.length };
}
const DATA = /^(?:flow\/|seeds(?:-[a-z]+)?\.txt$|store-pages\.json$)/;
async function deliver({ mirror }) {
  git('fetch', '-q', '--no-tags', `${SEA}${DOCK.git}`, '+refs/heads/main:refs/dock/main'); const main = git('rev-parse', 'refs/dock/main'), commit = git('rev-parse', 'HEAD'); if (main === commit) return { main, same: true }; if (spawnSync('git', ['merge-base', '--is-ancestor', main, commit]).status !== 0) stop('main moved: git pull --rebase from the dock first', 1);
  const other = git('diff', '--name-only', main, commit).split('\n').filter((f) => f && !DATA.test(f)); if (other.length) stop(`this is more than data (${other.slice(0, 3).join(', ')}): open a change and run the proofs`, 1); const r = await send(commit, bundle(SHIP.ref, commit, [main])); if (r.status !== 202) stop(`${r.status} ${r.error?.message || ''}`, 1);
  return { main: commit, sent: true, copy: mirror ? copyOf(commit) : null };
}
// (the copy goes to GitHub, whatever that remote is called here; a clone of the dock has none)
function copyOf(commit) { const hub = (spawnSync('git', ['remote']).stdout?.toString() || '').split('\n').filter(Boolean).find((x) => !/\/dock\//.test(spawnSync('git', ['remote', 'get-url', x]).stdout?.toString() || '/dock/')); return hub ? (spawnSync('git', ['push', '-q', hub, `${commit}:refs/heads/main`], { timeout: 120_000 }).status === 0 ? `given to ${hub}` : 'not given (nothing depends on it)') : null; }
async function merge(n, { wait, mirror }) {
  const t0 = Date.now(); let c; for (;;) { c = await get(`${DOCK.path}/changes/${n}.json`); if (c.may_merge?.ok) break; const why = c.may_merge?.why || [`it is ${c.state}`], later = why.every((w) => /the hour|daily build|may restart|main moved|a build is running|MB free/.test(w)); if (!wait || !later || Date.now() - t0 > 90 * 60e3) stop(`change ${n} cannot be merged now: ${why.join('; ')}`, 1); await sleep(30_000); }
  const dir = mkdtempSync(join(tmpdir(), 'mare-merge-')), tree = join(dir, 'tree'); git('fetch', '-q', '--no-tags', `${SEA}${DOCK.git}`, '+refs/heads/main:refs/dock/main', `+refs/heads/${c.branch}:refs/dock/change`);
  const main = git('rev-parse', 'refs/dock/main'), head = git('rev-parse', 'refs/dock/change'); if (head !== c.head) stop('the branch moved while we looked; run its proofs again', 1); let commit;
  try {
    const keep = /\[keep-sea\]/.test(`${c.title}\n${git('log', '-1', '--format=%B', head)}`), force = /\[force-sea\]/.test(c.title), say = `Merge change #${n}: ${c.title.replace(/\s*\[(?:keep|force)-sea\]/g, '')}${keep ? ' [keep-sea]' : ''}${force ? ' [force-sea]' : ''}`;
    git('worktree', 'add', '-q', '--detach', tree, main); const id = ['-c', `user.name=${spawnSync('git', ['config', 'user.name']).stdout?.toString().trim() || 'Mare Liberum dock'}`, '-c', `user.email=${spawnSync('git', ['config', 'user.email']).stdout?.toString().trim() || 'dock@mareliberum.dev'}`];
    git('-C', tree, ...id, 'merge', '--no-ff', '-q', '-m', say, head); commit = git('-C', tree, 'rev-parse', 'HEAD');
    const r = await send(commit, bundle(SHIP.ref, commit, [main, head].filter((x) => x === main))); if (r.status !== 202) stop(`${r.status} ${r.error?.message || ''}`, 1);
  } finally { try { git('worktree', 'remove', '--force', tree); } catch {} rmSync(dir, { recursive: true, force: true }); }
  console.log(JSON.stringify({ merged: n, main: commit, sent: true })); let live = false; const t1 = Date.now();
  while (Date.now() - t1 < Number(process.env.MARE_LIVE_MS || 12 * 60e3)) { const s = await fetch(`${SHIPS}/_boot/status.json`, { headers: UA, signal: AbortSignal.timeout(15_000) }).then((x) => x.json()).catch(() => ({})); if (s.commit === commit && s.node === 'active') { live = true; break; } await sleep(10_000); }
  const copy = mirror ? copyOf(commit) : null;
  return { merged: n, main: commit, live, copy };
}

async function cli(argv) {
  const opt = (k) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : undefined; }, flag = (k) => argv.includes(k), plain = argv.filter((x, i) => !x.startsWith('--') && !['--body', '--title'].includes(argv[i - 1])), [cmd = 'status', a, b] = plain, body = () => (opt('--body') ? readFileSync(opt('--body'), 'utf8') : undefined);
  if (cmd === 'key') {
    const hours = Math.min(168, Math.max(1, Number(a) || 12)), name = String(b || process.env.MARE_WHO || 'Sitzung').replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 40); mkdirSync(HOME, { recursive: true, mode: 0o700 }); chmodSync(HOME, 0o700);
    const { publicKey, privateKey } = generateKeyPairSync('ed25519'), pub = publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64'); writeFileSync(KEY, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 }); writeFileSync(PUB, pub); writeFileSync(WHO, name);
    return { key: pub, hours, who: name, make_it_valid: `select * from mare_ship.knock('${pub}', '${name}', ${hours});` };
  }
  if (cmd === 'push') return push(a);
  if (cmd === 'open') { if (!a) stop('a change needs a title'); const p = await push(), r = await api({ op: 'open', title: a, body: body() || '', branch: p.branch, draft: flag('--draft') }); return { change: r.change.n, url: `${SEA}${DOCK.path}/changes/${r.change.n}`, head: r.change.head }; }
  if (cmd === 'list') return (await get(`${DOCK.path}/changes.json${a ? `?state=${a}` : '?state=open'}`)).changes.map((c) => ({ n: c.n, title: c.title, state: c.state, draft: c.draft, branch: c.branch, proofs: c.proofs }));
  if (cmd === 'show') return get(`${DOCK.path}/changes/${Number(a)}.json`);
  if (cmd === 'note') { await api({ op: 'note', n: Number(a), text: b }); return { noted: Number(a) }; }
  if (cmd === 'edit') { const r = await api({ op: 'edit', n: Number(a), title: opt('--title'), body: body(), ...(flag('--ready') ? { draft: false } : flag('--draft') ? { draft: true } : {}) }); return { change: r.change.n, title: r.change.title, draft: r.change.draft }; }
  if (cmd === 'close' || cmd === 'reopen') { const r = await api({ op: cmd, n: Number(a) }); return { change: r.change.n, state: r.change.state }; }
  if (cmd === 'deliver') return deliver({ mirror: !flag('--no-mirror') });
  if (cmd === 'house') { const [, move, project, n, text] = plain; const r = await api({ op: 'house', move, project, n: Number(n), text }); return r; }
  if (cmd === 'merge') return merge(Number(a), { wait: flag('--wait'), mirror: !flag('--no-mirror') });
  if (cmd === 'xray') return (await api(a === 'caught' ? { op: 'look', caught: true } : a === 'hunt' ? { op: 'look', hunt: true, ms: Math.round((Number(b) || 20) * 60_000) } : { op: 'look', ms: Math.round((Number(a) || 5) * 1000) })).look;
  if (cmd === 'status') { const d = await get(`${DOCK.path}.json`), s = await fetch(`${SHIPS}${SHIP.path}`, { headers: UA }).then((r) => r.json()).catch(() => ({})); return { ...d, keys_valid: s.keys_valid ?? null, waiting: s.pending ?? null, my_key: existsSync(PUB) ? readFileSync(PUB, 'utf8').trim().slice(0, 8) : null }; }
  return stop('node tools/dock.mjs key | push | open | list | show | note | edit | close | reopen | merge | deliver | house | status');
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) cli(process.argv.slice(2)).then((r) => { console.log(JSON.stringify(r, null, 2)); }).catch((e) => { console.error(`dock: ${e?.stderr?.toString().trim() || e?.message || e}`); process.exitCode = e?.exit || 1; });
