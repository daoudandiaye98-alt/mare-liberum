// Mare Liberum · proof of the proof file for Meta's Muse connector platform (3.157, Jäger-Werft 1). Under "Verify server" Muse
// shows a token of 64 hex characters and fetches https://<domain>/.well-known/muse-challenge/<token>; until that address answers,
// a submission stays "Submitted". It proves, without the network:
//   serve    with a token stored, exactly that address answers 200, type text/plain, the text muse-challenge=<token> and nothing
//            more (no line break), without a redirect, without a cookie, not cached; HEAD answers the same without the text
//   nothing  without a token every address below the prefix answers 404; with a token, every other address (another token,
//            the token in capitals, with a slash or an ending, the bare prefix) answers 404 the same way; POST answers 405
//   shape    only a token of exactly 64 lowercase hex characters is ever stored (spaces around it are trimmed); anything else in
//            the environment or the file stores nothing
//   source   the environment (MUSE_CHALLENGE_TOKEN) goes before the file config/challenges.json; the shipped file is JSON and
//            holds either no token or a token of the allowed shape
//   node     the whole node answers the address before any other door, and the doors around it answer as before
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/challenges-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
// the proof itself must not depend on a token the node may have found in the environment of whoever runs it
delete process.env.MUSE_CHALLENGE_TOKEN;
const ch = await imp('challenges.mjs');
const { challengeAnswer, setChallenges, challengeState, loadChallenges, parseChallenges, tokenOf, MUSE_PREFIX, MUSE_ENV } = ch;

const T1 = 'a'.repeat(32) + '0123456789abcdef0123456789abcdef';
const T2 = 'f'.repeat(64);
const read = async (res) => ({ status: res.status, h: Object.fromEntries(res.headers), text: res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : '' });

console.log('serve');
await proof('with a token stored, its address answers 200, text/plain, exactly muse-challenge=<token>, no redirect, no cookie, not cached', async () => {
  assert.deepEqual(setChallenges({ muse: T1 }), { muse: true, source: 'proof' });
  const r = await read(challengeAnswer(MUSE_PREFIX + T1, 'GET'));
  assert.equal(r.status, 200); assert.equal(r.h['content-type'], 'text/plain'); assert.equal(r.text, `muse-challenge=${T1}`);
  assert.equal(Buffer.byteLength(r.text), 15 + 64, 'no line break, nothing more');
  assert.equal(r.h.location, undefined); assert.equal(r.h['set-cookie'], undefined); assert.equal(r.h['cache-control'], 'no-store');
});
await proof('HEAD answers 200 the same way', async () => {
  setChallenges({ muse: T1 });
  const r = challengeAnswer(MUSE_PREFIX + T1, 'HEAD'); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'text/plain');
});

console.log('nothing');
await proof('without a token, every address below the prefix answers 404 (and the state says so)', async () => {
  setChallenges({ muse: '' }); assert.deepEqual(challengeState(), { muse: false, source: null });
  for (const p of [MUSE_PREFIX + T1, MUSE_PREFIX + T2, MUSE_PREFIX, MUSE_PREFIX.slice(0, -1)]) {
    const r = await read(challengeAnswer(p, 'GET')); assert.equal(r.status, 404, p); assert.equal(r.text, 'No such challenge.');
  }
});
await proof('with a token, every other address answers the same 404: another token, capitals, a slash, an ending, the bare prefix', async () => {
  setChallenges({ muse: T1 });
  const none = await read(challengeAnswer(MUSE_PREFIX + T2, 'GET'));
  for (const p of [MUSE_PREFIX + T2, MUSE_PREFIX + T1.toUpperCase(), `${MUSE_PREFIX}${T1}/`, `${MUSE_PREFIX}${T1}.txt`, MUSE_PREFIX, MUSE_PREFIX.slice(0, -1), `${MUSE_PREFIX}${T1.slice(0, 63)}`]) {
    const r = await read(challengeAnswer(p, 'GET'));
    assert.deepEqual([r.status, r.text, r.h['content-type']], [none.status, none.text, none.h['content-type']], p);
    assert.equal(r.status, 404, p);
  }
});
await proof('only GET and HEAD: POST answers 405 and says what to do', async () => {
  setChallenges({ muse: T1 });
  const r = await read(challengeAnswer(MUSE_PREFIX + T1, 'POST')); assert.equal(r.status, 405); assert.equal(r.h.allow, 'GET, HEAD'); assert.ok(!r.text.includes(T1));
});
await proof('every other path is left to the other doors of the node', async () => {
  for (const p of ['/', '/.well-known/openai-apps-challenge', '/.well-known/muse-challengex', '/llms.txt', '/deal']) assert.equal(challengeAnswer(p, 'GET'), null, p);
});

console.log('shape');
await proof('only 64 lowercase hex characters are a token; spaces around it are trimmed', async () => {
  assert.equal(tokenOf(T1), T1); assert.equal(tokenOf(`  ${T1}\n`), T1);
  for (const bad of [T1.slice(0, 63), T1 + 'a', T1.toUpperCase(), `${T1.slice(0, 63)}g`, `${T1.slice(0, 32)} ${T1.slice(33)}`, '', null, undefined, 42, { t: T1 }]) assert.equal(tokenOf(bad), null, String(bad));
  assert.deepEqual(setChallenges({ muse: T1.slice(0, 63) }), { muse: false, source: 'proof' }, 'a short token stores nothing');
  assert.equal(challengeAnswer(MUSE_PREFIX + T1.slice(0, 63), 'GET').status, 404);
});
await proof('the file: JSON with "muse"; anything else stores nothing', async () => {
  assert.deepEqual(parseChallenges(JSON.stringify({ muse: T1 })), { muse: T1 });
  for (const f of ['', 'not json', '[]', 'null', JSON.stringify({ muse: '' }), JSON.stringify({ muse: T1.toUpperCase() }), JSON.stringify({ google: T1 })]) assert.deepEqual(parseChallenges(f), { muse: null }, f);
});

console.log('source');
await proof('the environment goes first, then the file; a bad value in the environment falls back to the file', async () => {
  const file = () => JSON.stringify({ muse: T2 });
  assert.deepEqual(loadChallenges({ [MUSE_ENV]: T1 }, file), { muse: T1, source: MUSE_ENV });
  assert.deepEqual(loadChallenges({}, file), { muse: T2, source: 'config/challenges.json' });
  assert.deepEqual(loadChallenges({ [MUSE_ENV]: 'nope' }, file), { muse: T2, source: 'config/challenges.json' });
  assert.deepEqual(loadChallenges({}, () => { throw new Error('no file'); }), { muse: null, source: null });
  assert.equal(MUSE_ENV, 'MUSE_CHALLENGE_TOKEN');
});
await proof('the shipped config/challenges.json is JSON and holds no token or a token of the allowed shape', async () => {
  const j = JSON.parse(readFileSync(join(ROOT, 'config/challenges.json'), 'utf8'));
  assert.equal(typeof j.muse, 'string'); assert.ok(j.muse === '' || /^[0-9a-f]{64}$/.test(j.muse), 'empty or 64 lowercase hex');
  assert.deepEqual(Object.keys(j), ['muse']);
});

console.log('node');
const { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const core = await imp('core.mjs');
const BASE = 'https://mare.test', dir = mkdtempSync(join(tmpdir(), 'mare-challenges-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv();
const cfg = { base: BASE, kv, ledger: createLedger({}), pay: payConfig({}), openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const call = async (path, method = 'GET', headers = {}) => read(await core.handle(new Request(BASE + path, { method, headers: { 'x-forwarded-for': `198.51.100.${++net % 250 + 1}`, 'user-agent': 'Muse-Verifier-proof/1.0', ...headers } }), db, cfg));
await proof('the whole node answers the address with the token line before any other door, even when asked for Markdown or JSON', async () => {
  setChallenges({ muse: T1 });
  for (const accept of ['*/*', 'text/markdown', 'application/json', 'text/html']) {
    const r = await call(MUSE_PREFIX + T1, 'GET', { accept });
    assert.equal(r.status, 200, accept); assert.equal(r.text, `muse-challenge=${T1}`, accept); assert.equal(r.h['content-type'], 'text/plain', accept);
    assert.equal(r.h.location, undefined); assert.equal(r.h['set-cookie'], undefined);
  }
  const q = await call(`${MUSE_PREFIX}${T1}?via=muse`); assert.equal(q.status, 200, 'a query does not change the address'); assert.equal(q.text, `muse-challenge=${T1}`);
});
await proof('through the node, another token and no token answer 404; the doors around it answer as before', async () => {
  setChallenges({ muse: T1 });
  assert.equal((await call(MUSE_PREFIX + T2)).status, 404);
  setChallenges({ muse: '' });
  assert.equal((await call(MUSE_PREFIX + T1)).status, 404);
  const oa = await call('/.well-known/openai-apps-challenge'); assert.equal(oa.status, 200); assert.equal(oa.text, 'Pi9oE5cKQ-Toqqb_0hd8n9ivhEJHd40RfjIQJnh3FNA');
  assert.equal((await call('/.well-known/security.txt')).status, 200);
});

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['a token of any length', 'node/challenges.mjs', 'const TOKEN = /^[0-9a-f]{64}$/;', 'const TOKEN = /^[0-9a-f]+$/;'],
    ['a token in capitals', 'node/challenges.mjs', 'const TOKEN = /^[0-9a-f]{64}$/;', 'const TOKEN = /^[0-9a-f]{64}$/i;'],
    ['every token below the prefix answers', 'node/challenges.mjs', 'if (t && p === MUSE_PREFIX + t) return', 'if (t && p.startsWith(MUSE_PREFIX)) return'],
    ['a line break after the token line', 'node/challenges.mjs', 'return plain(`muse-challenge=${t}`, 200);', 'return plain(`muse-challenge=${t}\\n`, 200);'],
    ['another type than text/plain', 'node/challenges.mjs', "headers: { 'content-type': 'text/plain', 'cache-control'", "headers: { 'content-type': 'text/html', 'cache-control'"],
    ['the answer kept in caches', 'node/challenges.mjs', "'cache-control': 'no-store', ...extra", "'cache-control': 'public, max-age=86400', ...extra"],
    ['the file before the environment', 'node/challenges.mjs', 'if (e) return { muse: e, source: MUSE_ENV };', 'if (e && false) return { muse: e, source: MUSE_ENV };'],
    ['POST answered like GET', 'node/challenges.mjs', "if (method !== 'GET' && method !== 'HEAD') return", "if (false) return"],
    ['the node does not ask the leaf', 'node/core.mjs', '{ const ch = challengeAnswer(url.pathname, req.method); if (ch) return ch; }', ''],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-challenges-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/challenges-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
