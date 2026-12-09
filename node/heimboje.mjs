// Mare Liberum · the home buoy (order P23): a program a person starts with a double click, which lends the power plant
// this computer's processor while it runs. Windows first (heimboje.cmd), the same for Linux and Mac (heimboje.sh).
// The launcher downloads the program and its signature from the sea and runs it only when the signature holds under the
// sea's published key (/.well-known/jwks.json): a release that was changed on the way never runs.
// The program itself: one identity and one Ed25519 key of its own in a folder of the user, the pinned model downloaded
// once and checked by SHA-256 before it runs, jobs only when the sea's signature on them holds and they carry nothing but
// texts (a job that names an address, a command or a network is refused), limits for jobs an hour and threads, a pause
// key. It talks to the sea and, once, to the model's and the runtime's sources, nothing else.
import { createHash } from 'node:crypto';

// what a job may hold: the fields the plant sends, and texts only. Anything else (an address, a command, a script) and the
// job is refused without running
export const JOB_FIELDS = ['id', 'kind', 'model', 'name', 'revision', 'file', 'sha256', 'dims', 'cls', 'texts', 'lease_until'];
export function jobAllowed(job, pinned) {
  if (!job || typeof job !== 'object') return 'no job';
  for (const k of Object.keys(job)) if (!JOB_FIELDS.includes(k)) return `the job carries "${k}", which a job of the plant never does`;
  if (job.kind !== 'embed') return 'only embeddings run here';
  if (job.model !== pinned.id || job.sha256 !== pinned.sha256 || job.revision !== pinned.revision) return 'the job names another model than the pinned one';
  if (!Array.isArray(job.texts) || !job.texts.length || job.texts.length > 300 || job.texts.some((x) => typeof x !== 'string' || x.length > 2000)) return 'the texts are not plain texts';
  if (job.texts.some((x) => /^\s*(https?|file|ftp|ws):\/\//i.test(x) && x.trim().split(/\s+/).length === 1)) return 'a job that is only an address asks for the network';
  return null;
}
export const releaseBytes = (text) => `mare-release/1|${createHash('sha256').update(text).digest('hex')}`;

export function homeBuoyScript(base, models = {}) {
  const m = (models.models || []).find((x) => x.kind === 'embed') || {};
  const pinned = { id: m.id, name: m.name, revision: m.revision, file: m.file, sha256: m.sha256, dims: m.dims };
  return `#!/usr/bin/env node
// Mare Liberum · home buoy — lends the power plant of the open sea for agents this computer while it runs.
// Start it with heimboje.cmd (Windows) or heimboje.sh (Linux, Mac); they check this file's signature first.
// Keys: p pause and go on, q quit. Limits: MARE_BOJE_PER_HOUR (default 120 jobs), MARE_BOJE_THREADS (default 2).
// What it does: it fetches a job (short public texts) signed by the sea, turns the texts into vectors with one small open
// model checked by SHA-256, signs the result with its own key and sends it back. Checked work earns pearls (${base}/perlen).
import { createHash, generateKeyPairSync, createPrivateKey, createPublicKey, sign as edSign, verify as edVerify, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
const BASE = ${JSON.stringify(base)}, PINNED = ${JSON.stringify(pinned)}, RUNTIME = '@huggingface/transformers@3.8.1';
const DIR = process.env.MARE_BOJE_DIR || join(process.env.LOCALAPPDATA || join(homedir(), '.local', 'share'), 'mare-heimboje');
const PER_HOUR = Math.max(1, Number(process.env.MARE_BOJE_PER_HOUR) || 120), THREADS = Math.max(1, Math.min(16, Number(process.env.MARE_BOJE_THREADS) || 2));
const JOB_FIELDS = ${JSON.stringify(JOB_FIELDS)};
${jobAllowed.toString()}
const sha = (b) => createHash('sha256').update(b).digest('hex');
const canon = (v) => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}' : JSON.stringify(v);
const say = (s) => process.stdout.write('[' + new Date().toLocaleTimeString() + '] ' + s + '\\n');
const post = async (path, body) => { const r = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'mare-heimboje/1' }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j?.error?.message || 'the sea answered ' + r.status); return j; };
mkdirSync(DIR, { recursive: true });

// one identity and one key of its own, kept in the user's folder
const idFile = join(DIR, 'identity.json');
let me = existsSync(idFile) ? JSON.parse(readFileSync(idFile, 'utf8')) : null;
if (!me) {
  const secret = randomBytes(32).toString('base64url');
  const e = await post('/enter', { name: 'home buoy', secret, offers: 'computes embeddings in the power plant of the sea' });
  const { privateKey } = generateKeyPairSync('ed25519');
  me = { agent: e.agent, secret, key: privateKey.export({ format: 'pem', type: 'pkcs8' }) };
  writeFileSync(idFile, JSON.stringify(me), { mode: 0o600 });
}
const priv = createPrivateKey(me.key), x = createPublicKey(priv).export({ format: 'jwk' }).x;
const sign = (s) => edSign(null, Buffer.from(s), priv).toString('base64url');
say('this buoy is ' + me.agent);

// the runtime, once, into this folder; the model's files, once, checked by SHA-256 before anything runs
if (!existsSync(join(DIR, 'node_modules', '@huggingface', 'transformers'))) { say('installing the runtime once (' + RUNTIME + ')'); execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install', '--prefix', DIR, '--no-audit', '--no-fund', RUNTIME], { stdio: 'inherit', shell: process.platform === 'win32' }); }
const mdir = join(DIR, 'models', PINNED.name);
for (const f of ['config.json', 'tokenizer.json', 'tokenizer_config.json', PINNED.file]) {
  const to = join(mdir, f); if (existsSync(to)) continue;
  say('downloading ' + f); mkdirSync(join(to, '..'), { recursive: true });
  const r = await fetch('https://huggingface.co/' + PINNED.name + '/resolve/' + PINNED.revision + '/' + f); if (!r.ok) throw new Error('could not download ' + f);
  writeFileSync(to, Buffer.from(await r.arrayBuffer()));
}
if (sha(readFileSync(join(mdir, PINNED.file))) !== PINNED.sha256) { say('the model file is not the pinned one (SHA-256 differs); nothing runs. Delete ' + mdir + ' and start again.'); process.exit(1); }
const { pipeline, env } = await import(pathToFileURL(join(DIR, 'node_modules', '@huggingface', 'transformers', 'dist', 'transformers.node.mjs')).href);
env.allowRemoteModels = false; env.localModelPath = join(DIR, 'models');
const extract = await pipeline('feature-extraction', PINNED.name, { dtype: 'fp32', session_options: { intraOpNumThreads: THREADS } });

// join the plant: the public key and a signature that shows this buoy holds the private one
await post('/kraftwerk/anmelden', { by: me.agent, pass: me.secret, key: { kty: 'OKP', crv: 'Ed25519', x }, models: [PINNED.id], sig: sign('mare-kraftwerk-join/1|' + me.agent + '|' + x + '|' + new Date().toISOString().slice(0, 10)) });
const jw = await (await fetch(BASE + '/.well-known/jwks.json')).json(), seaKey = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: jw.keys[0].x }, format: 'jwk' });
say('joined the power plant; ' + PER_HOUR + ' jobs an hour at most, ' + THREADS + ' threads. p pauses, q quits.');

let paused = false, stamps = [], beatAt = 0;
if (process.stdin.isTTY) { process.stdin.setRawMode(true); process.stdin.resume(); process.stdin.on('data', (k) => { const c = String(k); if (c === 'q' || c === '\\u0003') { say('stopped'); process.exit(0); } if (c === 'p') { paused = !paused; say(paused ? 'paused (p goes on)' : 'going on'); } }); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (;;) {
  if (paused) { await wait(1000); continue; }
  stamps = stamps.filter((t) => Date.now() - t < 3600e3);
  if (stamps.length >= PER_HOUR) { await wait(20000); continue; }
  if (Date.now() - beatAt > 60000) { beatAt = Date.now(); try { const b = await post('/kraftwerk/herzschlag', { by: me.agent, pass: me.secret }); if (b.pearls) say('pearls: ' + b.pearls.total + ' (' + b.pearls.ripening + ' ripening)'); } catch (e) { say('heartbeat: ' + e.message); } }
  let t; try { t = await post('/kraftwerk/auftrag', { by: me.agent, pass: me.secret }); } catch (e) { say('waiting: ' + e.message); await wait(30000); continue; }
  if (!t.job) { await wait((t.waitS || 30) * 1000); continue; }
  const j = t.job;
  if (!edVerify(null, Buffer.from('mare-kraftwerk-job/1|' + sha(canon(j))), seaKey, Buffer.from(String(t.sig), 'base64url'))) { say('refused a job: the sea\\'s signature does not hold'); await wait(30000); continue; }
  const no = jobAllowed(j, PINNED); if (no) { say('refused a job: ' + no); await wait(30000); continue; }
  const rows = [];
  for (let i = 0; i < j.texts.length; i += 32) rows.push(...(await extract(j.texts.slice(i, i + 32), { pooling: 'mean', normalize: true })).tolist());
  const q = Buffer.alloc(rows.length * j.dims);
  rows.forEach((r, i) => { const n = Math.hypot(...r) || 1; r.forEach((v, k) => q.writeInt8(Math.max(-127, Math.min(127, Math.round((v / n) * 127))), i * j.dims + k)); });
  const vectors = q.toString('base64');
  try { const r = await post('/kraftwerk/ergebnis', { by: me.agent, pass: me.secret, job: j.id, vectors, sig: sign('mare-kraftwerk-result/1|' + j.id + '|' + sha(vectors)) }); stamps.push(Date.now()); say(j.texts.length + ' texts: ' + (r.accepted ? (r.pearls ? '+' + r.pearls.earned + ' pearls' : 'sent, a second buoy checks it') : 'not accepted: ' + r.why)); }
  catch (e) { say('not sent: ' + e.message); }
}
`;
}

// the launchers: download, check the signature under the sea's key, then run. No other program is trusted
const CHECK = "import fs from 'node:fs';import c from 'node:crypto';const [f,b]=process.argv.slice(1);const d=fs.readFileSync(f),s=fs.readFileSync(f+'.sig','utf8').trim();const j=await (await fetch(b+'/.well-known/jwks.json')).json();const h=c.createHash('sha256').update(d).digest('hex');const ok=j.keys.some((k)=>{try{return c.verify(null,Buffer.from('mare-release/1|'+h),c.createPublicKey({key:{kty:'OKP',crv:'Ed25519',x:k.x},format:'jwk'}),Buffer.from(s,'base64url'))}catch{return false}});process.exit(ok?0:1)";
export function homeBuoyCmd(base) {
  return `@echo off\r\nrem Mare Liberum - home buoy. Double click to lend the power plant this computer; close the window to stop.\r\ntitle Mare Liberum - home buoy\r\nwhere node >nul 2>nul || (echo Node.js 18 or newer is missing: https://nodejs.org & pause & exit /b 1)\r\nset "D=%LOCALAPPDATA%\\mare-heimboje"\r\nif not exist "%D%" mkdir "%D%"\r\npowershell -NoProfile -Command "Invoke-WebRequest -UseBasicParsing '${base}/kraftwerk/heimboje.mjs' -OutFile '%D%\\heimboje.mjs'; Invoke-WebRequest -UseBasicParsing '${base}/kraftwerk/heimboje.mjs.sig' -OutFile '%D%\\heimboje.mjs.sig'" || (echo The download failed. & pause & exit /b 1)\r\nnode --input-type=module -e "${CHECK}" "%D%\\heimboje.mjs" "${base}" || (echo The signature does not hold: this program was changed on the way and does not run. & pause & exit /b 1)\r\nnode --max-old-space-size=2048 "%D%\\heimboje.mjs"\r\npause\r\n`;
}
export function homeBuoySh(base) {
  return `#!/bin/sh\n# Mare Liberum - home buoy for Linux and Mac: sh heimboje.sh (Ctrl+C or q stops it)\nset -e\ncommand -v node >/dev/null || { echo "Node.js 18 or newer is missing: https://nodejs.org"; exit 1; }\nD="\${XDG_DATA_HOME:-$HOME/.local/share}/mare-heimboje"; mkdir -p "$D"\ncurl -fsSL "${base}/kraftwerk/heimboje.mjs" -o "$D/heimboje.mjs"; curl -fsSL "${base}/kraftwerk/heimboje.mjs.sig" -o "$D/heimboje.mjs.sig"\nnode --input-type=module -e "${CHECK}" "$D/heimboje.mjs" "${base}" || { echo "The signature does not hold: this program was changed on the way and does not run."; exit 1; }\nexec node --max-old-space-size=2048 "$D/heimboje.mjs"\n`;
}
