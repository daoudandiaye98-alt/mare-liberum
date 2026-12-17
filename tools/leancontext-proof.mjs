// Proof of the lean context (3.205.0): where the tokens of AI go and what the sea does about each (node/tokens.mjs, /tokens),
// the skill lean-context (skills/ and site/, second in the skill index) and the tool lean.mjs (clients/js and site/).
//   map      /tokens as a page, Markdown and JSON: six sinks, each with a named public source (the web sink with the sea's
//            own measurement), a lever, what the sea offers, and a measurement only where one exists; the chat sink says the
//            sea has no lever; HEAD without a body, POST refused, no working session counted
//   skill    one file in two places, served at its long and short address, second in the index with the digest of its bytes
//   tool     one file in two places, served as JavaScript; it keeps the lines that decide and the end, keeps a short output
//            whole, books what it kept out, counts a page with the reader's own numbers, and refuses to send what looks like
//            an e-mail address, a long number or a key
// Runs without the network: node tools/leancontext-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, cpSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const ROOT = process.env.LEANCTX_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const realFetch = globalThis.fetch; let stub = null;
globalThis.fetch = async (u, o) => { if (stub) return stub(u, o); throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };
const read = (f) => readFileSync(join(ROOT, f), 'utf8'), imp = (f) => import(pathToFileURL(join(ROOT, f)).href);

const BASE = 'https://mare.test';
const core = await imp('node/core.mjs'), { createMem } = await imp('node/mem.mjs'), { memoryKv } = await imp('node/flow.mjs');
const { createLedger } = await imp('node/ledger.mjs'), { payConfig } = await imp('node/pay.mjs'), { immune } = await imp('node/immune.mjs');
const { SINKS, SOURCES, tokensDoc } = await imp('node/tokens.mjs');
const lean = await imp('clients/js/lean.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-leanctx-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-12-11T05:59:45.676Z', entries: 0, lakes: {} }));
const md = (f) => ({ body: read(f), type: 'text/markdown; charset=utf-8' });
const site = { '/ask-first.md': md('site/ask-first.md'), '/skill.md': md('site/mare-first.md'), '/lean-web-reading.md': md('site/lean-web-reading.md'), '/deal-check.md': md('site/deal-check.md'), '/lean-context.md': md('site/lean-context.md'), '/lean.mjs': { body: read('site/lean.mjs'), type: 'text/javascript; charset=utf-8' } };
const db = createMem({ file, base: BASE }), kv = memoryKv();
const cfg = { base: BASE, kv, openMemoMs: 0, ledger: createLedger({}), pay: payConfig({}), site, waitUntil: () => {}, creditSweepMs: 0 };
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
let net = 0;
const call = async (path, { method = 'GET', accept = 'text/html' } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { 'user-agent': 'leancontext-proof-agent/1.0', 'x-forwarded-for': `198.51.100.${(net++ % 250) + 1}`, accept } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};

await proof('map: /tokens names six sinks with sources, levers and only real measurements, as page, Markdown and JSON', async () => {
  const d = (await call('/tokens.json', { accept: 'application/json' })).j;
  assert.equal(d.sinks.length, 6); assert.deepEqual(d.sinks.map((s) => s.id), ['context', 'code', 'prompts', 'reasoning', 'web', 'chat']);
  for (const s of d.sinks) { assert.ok(s.evidence && s.lever, s.id); if (s.id !== 'web') assert.ok(Object.values(SOURCES).includes(s.source), s.id); for (const x of s.sea) assert.ok(!/(^|\s)\/[a-z]/.test(x), `${s.id}: a relative address ${x}`); }
  assert.match(d.sinks[0].evidence, /119,000 tokens of history again, adds 875 new and writes 214/); assert.match(d.sinks[0].measured, /471,199 tokens of output, 2,231 read/);
  assert.match(d.sinks[1].evidence, /about 11% of all tokens on OpenRouter in early 2025 to over 50%/); assert.match(d.sinks[2].measured, /1,076 tokens a task through the sea against 170,251 for the raw page \(158 times\)/);
  assert.equal(d.sinks[5].sea.length, 0); assert.match(d.sinks[5].lever, /^None from the sea/); assert.equal(d.sinks[1].measured, null); assert.equal(d.sinks[3].measured, null);
  assert.match(d.not_promised, /Savings without a file are a lever, not a measurement/); assert.equal(d.skill, `${BASE}/skills/lean-context/SKILL.md`); assert.equal(d.tool, `${BASE}/lean.mjs`);
  const m = await call('/tokens.md'); assert.match(m.h['content-type'], /text\/markdown/); assert.ok(m.text.startsWith('# Where the tokens of AI go\n'));
  const p = await call('/tokens'); assert.match(p.h['content-type'], /text\/html/); assert.match(p.text, /<h1>Where the tokens of AI go<\/h1>/); assert.match(p.text, /<a href="https:\/\/openrouter\.ai\/state-of-ai">/);
  assert.equal((await call('/tokens', { accept: 'text/markdown' })).text, m.text);
  const hd = await call('/tokens.json', { method: 'HEAD' }); assert.equal(hd.status, 200); assert.equal(hd.text, ''); assert.equal((await call('/tokens', { method: 'POST' })).status, 405);
  const before = (await call('/open.json', { accept: 'application/json' })).j?.work?.today; for (let i = 0; i < 3; i++) await call('/tokens?q=coding+agent+tokens', { accept: 'application/json' }); assert.equal((await call('/open.json', { accept: 'application/json' })).j?.work?.today, before, 'reading the map is no session');
});

await proof('skill: lean-context is one file in two places, served long and short, second in the index with its digest', async () => {
  const body = read('skills/lean-context/SKILL.md'); assert.equal(read('site/lean-context.md'), body); assert.match(body, /^---\nname: lean-context\ndescription: Spend far fewer tokens on any long task/);
  for (const w of ['https://mareliberum.dev/tokens', 'https://mareliberum.dev/brain?q=<error line>&fmt=compact', 'https://mareliberum.dev/lean.mjs', '471,199', '170,251']) assert.ok(body.includes(w), w);
  const idx = (await call('/.well-known/agent-skills/index.json', { accept: 'application/json' })).j; assert.deepEqual(idx.skills.slice(0, 2).map((s) => s.name), ['ask-first', 'lean-context']);
  const s = idx.skills[1]; assert.equal(s.digest, `sha256:${createHash('sha256').update(body).digest('hex')}`); assert.equal(s.url, `${BASE}/.well-known/agent-skills/lean-context/SKILL.md`);
  assert.equal((await call('/.well-known/agent-skills/lean-context/SKILL.md')).text, body); assert.equal((await call('/skills/lean-context/SKILL.md')).text, body);
});

await proof('tool: lean.mjs keeps what decides, books what it kept out, reads with the reader\'s numbers, refuses what looks private', async () => {
  assert.equal(read('site/lean.mjs'), read('clients/js/lean.mjs')); const t = await call('/lean.mjs'); assert.equal(t.status, 200); assert.match(t.h['content-type'], /text\/javascript/);
  const big = [...Array.from({ length: 3000 }, (_, i) => `line ${i}`), 'Error: boom', ...Array.from({ length: 50 }, (_, i) => `tail ${i}`)].join('\n');
  const k = lean.keep(big, { tail: 5 }); assert.match(k, /^Error: boom$/m); assert.match(k, /^tail 49$/m); assert.ok(!/^line 10$/m.test(k)); assert.ok(k.length < big.length / 50);
  assert.equal(lean.keep('ok\nall good'), 'ok\nall good', 'a short output stays whole');
  process.env.MARE_LEDGER = join(dir, 'ledger.jsonl');
  const r = lean.run(`node -e "for (let i = 0; i < 4000; i++) console.log('row ' + i); console.error('FAIL one'); process.exitCode = 3"`, { tail: 3 });
  assert.equal(r.code, 3); assert.match(r.shown, /FAIL one/); assert.match(r.shown, /all in .*mare-lean/);
  stub = async (u) => { assert.ok(String(u).startsWith('https://mareliberum.dev/r/https://example.org/a')); return new Response('# A\n\ntext', { headers: { 'x-mare-tokens-out': '900', 'x-mare-tokens-saved-raw-html': '29100' } }); };
  const p = await lean.read('https://example.org/a'); stub = null; assert.equal(p.shown, '# A\n\ntext');
  const L = lean.ledger(); assert.equal(L.by.run.calls, 1); assert.ok(L.by.run.full > 20 * L.by.run.shown, JSON.stringify(L.by.run)); assert.equal(L.by.read.full, 30000); assert.ok(L.kept_out > 0 && L.times > 10);
  for (const bad of ['mail me at a@b.co', 'card 4111 1111 1111 1111', 'key sk-ABCDEFGHIJKLMNOPQRSTUV', 'ghp_abcdefghijklmnopqrstuvwxyz0123']) { assert.equal(lean.unsafe(bad), true, bad); await assert.rejects(lean.ask(bad), /not sent/); }
  assert.equal(lean.unsafe("TypeError: Cannot read properties of undefined (reading 'map') at /home/user/project/src/components/List.tsx:12"), false);
});

const CONTROLS = [
  ['the skill left out of the index', 'node/core.mjs', "      if (cfg.site?.['/lean-context.md']?.body) list.push(['lean-context',", "      if (false) list.push(['lean-context',"],
  ['the deciding lines dropped', 'clients/js/lean.mjs', 'hits = lines.filter((l) => re.test(l)).slice(0, 40)', 'hits = lines.filter((l) => re.test(l)).slice(0, 0)'],
  ['an e-mail address let through', 'clients/js/lean.mjs', 'export const unsafe = (s) => /[^\\s@]+@[^\\s@]+\\.[a-z]{2,}/i.test(s) ||', 'export const unsafe = (s) =>'],
  ['what was shown booked as kept out', 'clients/js/lean.mjs', "book({ kind: 'run', what: cmd.slice(0, 80), full: approx(out), shown: approx(shown) });", "book({ kind: 'run', what: cmd.slice(0, 80), full: approx(shown), shown: approx(shown) });"],
  ['a measurement claimed where there is none', 'node/tokens.mjs', "sea: ['ask the brain for the task in words first: a confirmed path, a brief (/brief?q=) or a decision another agent made is shorter than reasoning to it again'],\n    measured: null }),", "sea: ['ask the brain for the task in words first: a confirmed path, a brief (/brief?q=) or a decision another agent made is shorter than reasoning to it again'],\n    measured: 'ten times fewer' }),"],
  ['the map counted as a working session', 'node/core.mjs', 'const WORK_PATH = /^\\/(ask|decide|', 'const WORK_PATH = /^\\/(tokens|ask|decide|'],
];
if (!process.argv.includes('--no-controls') && !process.env.LEANCTX_ROOT) {
  let caught = 0;
  for (const [what, f, from, to] of CONTROLS) {
    const w = mkdtempSync(join(tmpdir(), 'mare-leanctx-ctl-'));
    for (const d of ['node', 'tools', 'site', 'skills', 'config', 'schemas', 'clients', 'package.json', 'server.json']) { try { cpSync(join(ROOT, d), join(w, d), { recursive: true }); } catch {} }
    try { execFileSync('ln', ['-s', join(ROOT, 'node_modules'), join(w, 'node_modules')]); } catch {}
    const src = readFileSync(join(w, f), 'utf8'); if (!src.includes(from)) { log(`  FAIL control "${what}": the line to break is gone from ${f}`); failed++; continue; }
    writeFileSync(join(w, f), src.replace(from, to)); if (f.startsWith('clients/js/')) cpSync(join(w, f), join(w, 'site/lean.mjs'));
    try { execFileSync(process.execPath, [join(ROOT, 'tools/leancontext-proof.mjs'), '--no-controls'], { env: { ...process.env, LEANCTX_ROOT: w }, stdio: 'pipe', timeout: 240_000 }); log(`  FAIL control "${what}" was not caught`); failed++; }
    catch { caught++; }
    rmSync(w, { recursive: true, force: true });
  }
  log(`negative controls caught ${caught} of ${CONTROLS.length}`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed ? 1 : 0);
