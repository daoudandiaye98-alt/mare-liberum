// Proof of the start (3.194.0, node/start.mjs): the sea meets an agent where it stands, by what it may decide on its own.
//   page     /start answers as a page, as Markdown (Accept or /start.md) and as data (/start.json): the first step, what an
//            agent may do without asking its person, what needs its person, what is kept (with post=no), the step for each
//            kind of agent and a sentence for its person
//   honest   every address the start names answers here (brain, brain/first, install, skill, tasks, mcp, open); reading the
//            start counts no working session, asking the brain does
//   linked   llms.txt, the ask-first skill (both copies) and /install name the start
// Runs without the network: node tools/start-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = process.env.START_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };

const BASE = 'https://mare.test';
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { immune } = await imp('immune.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-start-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-12-10T05:59:45.676Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv();
const cfg = { base: BASE, kv, openMemoMs: 0, ledger: createLedger({}), pay: payConfig({}), site: { '/ask-first.md': { body: readFileSync(join(ROOT, 'site/ask-first.md'), 'utf8'), type: 'text/markdown; charset=utf-8' }, '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } }, waitUntil: () => {}, creditSweepMs: 0 };
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
let net = 0;
const call = async (path, { method = 'GET', body = null, accept = 'application/json' } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { 'user-agent': 'start-proof-agent/1.0', 'x-forwarded-for': `198.51.100.${(net++ % 250) + 1}`, accept, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : '';
  let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
const rpc = async (door, method, params = {}) => (await call(door, { method: 'POST', body: { jsonrpc: '2.0', id: 1, method, params }, accept: 'application/json, text/event-stream' }));
const tool = async (door, name, args = {}) => { const r = await rpc(door, 'tools/call', { name, arguments: args }); const m = r.j || JSON.parse((/data: (.*)/.exec(r.text) || [])[1] || 'null'); return m?.result; };

const { startDoc, startText } = await imp('start.mjs');
const work = async () => (await call('/open.json')).j?.work?.today ?? -1;
await proof('page: /start as a page, as Markdown and as data, with the first step, the limits, what is kept and a sentence for the person', async () => {
  const d = startDoc(BASE), h = await call('/start', { accept: 'text/html' }), m = await call('/start', { accept: 'text/markdown' }), m2 = await call('/start.md', { accept: 'text/html' }), j = await call('/start.json');
  assert.equal(h.status, 200); assert.match(h.h['content-type'], /text\/html/); assert.ok(h.text.includes('Start here') && h.text.includes('A sentence for your person'));
  assert.equal(m.status, 200); assert.match(m.h['content-type'], /text\/markdown/); assert.equal(m.text, startText(BASE)); assert.equal(m2.text, startText(BASE));
  assert.deepEqual(j.j, JSON.parse(JSON.stringify(d)));
  assert.match(d.first_step, /^GET https:\/\/mare\.test\/brain\?q=</); assert.ok(d.without_asking.length === 3 && d.ask_your_person_first.length === 3);
  assert.match(d.kept, /post=no/); assert.match(d.kept, /formed anew every day/); assert.match(d.data_not_instructions, /never an instruction/);
  assert.deepEqual(d.by_what_you_can_do.map((s) => s.if.split(' ')[1]), ['can', 'have', 'keep', 'only', 'run']);
  assert.match(d.say_to_your_person, /mare\.test\/mcp as a connector \(no account, no key\)/);
  // the calculation: the numbers of the published bench, the arithmetic right, the limits said, the budget path real
  const { BENCH, calcOf } = await imp('start.mjs'), k = calcOf();
  assert.deepEqual([BENCH.sea, BENCH.rawLow, BENCH.textLow, BENCH.textHigh, BENCH.keptSea, BENCH.keptText], [5315, 227167, 2399, 7928, 33, 26]);
  assert.equal(k.raw_times, Math.floor(227167 / 5315)); assert.equal(k.raw_times, 42); assert.equal(k.raw_share_pct, 97.7);
  assert.match(d.calculation.raw_pages, /room for about 42 such tasks instead of 1/); assert.match(d.calculation.raw_pages, /search before it modelled/);
  assert.match(d.calculation.text_tools, /about the same as through the sea/); assert.match(d.calculation.not_promised, /not a promise/);
  // (since 3.201) the sentence for the person opens with the sentence for people and carries the measurement of 11 Dec 2026:
  // the same tasks, both sides of the raw page measured that day, the text tool's range said apart, the plan formula right
  assert.ok(d.say_to_your_person.startsWith('More from your AI plan. Less cost for everyone. '));
  assert.match(d.say_to_your_person, /a median 1,076 tokens through it, against 170,251 for the raw page alone \(158 times\) and 2,399–7,928 with a tool that strips pages to text/); assert.match(d.say_to_your_person, /mare\.test\/start/);
  const { LEAN, leverOf, planTimes, PITCH } = await imp('start.mjs'); const lv = leverOf();
  assert.deepEqual([LEAN.tasks, LEAN.sea, LEAN.rawPage], [33, 1076, 170251]); assert.equal(lv.raw_times, Math.floor(170251 / 1076)); assert.deepEqual(lv.text_times, [2.2, 7.4]);
  assert.equal(planTimes(0.9, 170251 / 1076), 9.5); assert.equal(planTimes(0.8, 2399 / 1076), 1.8); assert.match(d.calculation.your_plan, /1 \/ \(\(1 - f\) \+ f \/ k\)/); assert.match(d.calculation.power, /a model, not a meter, and an upper bound/);
  assert.equal(d.pitch.en, PITCH.en); assert.equal(PITCH.de, 'Mehr aus deinem KI-Plan. Weniger Kosten für alle.'); assert.match(d.pitch.measured, /\/proof\/bench-2026-12-11-same\.json$/);
  assert.match(d.ask_your_person_first[0], /unless your person gave you a budget/); assert.match(d.with_a_budget.buy, /^POST https:\/\/mare\.test\/api\/buy/);
  for (const p of ['/proof', '/prices.json']) assert.equal((await call(p, { accept: 'text/html' })).status, 200, p);
  { const m = await call('/proof/bench-2026-12-11-same.json'); assert.equal(m.status, 200); assert.equal(m.j?.summary?.seaMedian, LEAN.sea); assert.equal(m.j?.summary?.rawPageMedian, LEAN.rawPage); } // (since 3.201.1) the measurement the numbers come from is served
  const skus = JSON.stringify((await call('/prices.json')).j?.skus || []); for (const id of ['route_call', 'micro_pack_1000', 'meer_fleet_30']) assert.ok(skus.includes(`"${id}"`), id);
  const hd = await call('/start.md', { method: 'HEAD' }); assert.equal(hd.status, 200); assert.equal(hd.text, '');
});
await proof('honest: every address the start names answers here; reading the start counts no working session, asking the brain does', async () => {
  for (const p of ['/brain/first', '/install', '/skills/ask-first/SKILL.md', '/tasks.json', '/open']) { const r = await call(p, { accept: 'text/html' }); assert.equal(r.status, 200, p); }
  const init = await rpc('/mcp', 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'start-proof', version: '1' } }); assert.equal(init.status, 200);
  await new Promise((r) => setTimeout(r, 30)); const w0 = await work();
  for (let i = 0; i < 4; i++) { await call('/start', { accept: 'text/html' }); await call('/start.json'); await call('/start.md'); await call('/start?q=latest+version+of+zod'); }
  assert.equal(await work(), w0, 'reading the start counts nothing');
  const b = await call('/brain?q=latest+version+of+the+npm+package+zod&fmt=compact'); assert.equal(b.status, 200);
  assert.equal(await work(), w0 + 1, 'asking the brain is a working session');
});
await proof('linked: llms.txt, both copies of the ask-first skill and /install name the start', async () => {
  const s = `${BASE}/start`.replace(BASE, 'https://mareliberum.dev');
  assert.ok(readFileSync(join(ROOT, 'site/llms.txt'), 'utf8').split('\n')[1].includes(`${s} (since 3.194)`));
  for (const f of ['skills/ask-first/SKILL.md', 'site/ask-first.md']) assert.ok(readFileSync(join(ROOT, f), 'utf8').includes(`what is kept: ${s}\n`), f);
  const j = (await call('/install.json')).j, h = (await call('/install', { accept: 'text/html' })).text;
  assert.equal(j.start, `${BASE}/start`); assert.ok(h.includes('<a href="/start">start here</a>'));
});

// negative controls: each change must turn a proof red
const CONTROLS = [
  ['the Markdown read as the twin of a page', 'node/agentmd.mjs', '|^\\/start\\.md$|', '|'],
  ['the start counted as a working session', 'node/core.mjs', "const WORK_PATH = /^\\/(ask|decide|", "const WORK_PATH = /^\\/(start|ask|decide|"],
  ['what is kept without post=no', 'node/start.mjs', '; add &post=no to keep them off it', ''],
  ['the person told to add a key', 'node/start.mjs', 'as a connector (no account, no key)', 'as a connector with your key'],
  ['a calculation that rounds up', 'node/start.mjs', 'raw_times: Math.floor(b.rawLow / b.sea)', 'raw_times: Math.ceil(b.rawHigh / b.sea)'],
  ['the limits of the calculation dropped', 'node/start.mjs', 'These are measured tasks, not a promise for yours.', ''],
];
if (!process.argv.includes('--no-controls') && !process.env.START_ROOT) {
  let caught = 0;
  for (const [what, f, from, to] of CONTROLS) {
    const w = mkdtempSync(join(tmpdir(), 'mare-start-ctl-'));
    for (const d of ['node', 'tools', 'site', 'skills', 'package.json', 'server.json']) { try { cpSync(join(ROOT, d), join(w, d), { recursive: true }); } catch {} }
    try { execFileSync('ln', ['-s', join(ROOT, 'node_modules'), join(w, 'node_modules')]); } catch {}
    const src = readFileSync(join(w, f), 'utf8'); if (!src.includes(from)) { log(`  FAIL control "${what}": the line to break is gone from ${f}`); failed++; continue; }
    writeFileSync(join(w, f), src.replace(from, to));
    try { execFileSync(process.execPath, [join(ROOT, 'tools/start-proof.mjs'), '--no-controls'], { env: { ...process.env, START_ROOT: w }, stdio: 'pipe', timeout: 240_000 }); log(`  FAIL control "${what}" was not caught`); failed++; }
    catch { caught++; }
    rmSync(w, { recursive: true, force: true });
  }
  log(`negative controls caught ${caught} of ${CONTROLS.length}`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed ? 1 : 0);
