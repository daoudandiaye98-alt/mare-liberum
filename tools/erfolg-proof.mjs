// Mare Liberum · proof of success as the product (3.146, the order "Kasse ohne Wallet" of 3 Dec 2026, block 4).
// On a node in this process (handle, as serve.mjs answers), no network (the doors' openings answer from a stub):
//   chance    p = (k + 1) / (n + 2) over the agents' reports, else over the sea's own openings, else null (unmeasured); n and basis named
//   field     a task's field by its words (authority, infrastructure, science, commerce); a specialist of the field 1.25, a general
//             or social source 0.8; value = score × (0.5 + p) × competence ÷ (1 + 10 × price)
//   route     every path of a route answer carries success (walks, worked, failed, n, p, basis, latency, price, tasks_7d), value and
//             competence; a door an agent said worked rises with p from the agents; a specialist stands before the general door
//   tests     the sea's own opening of a door is counted (runs, opened) and timed; doorTests names the median time
//   tasks     distinct tasks that led agents to a domain in 7 days: the same words in another order are one task
//   counted   GET /api/kasse block_4: route answers, answers with a measured p, paths, and what carries a measurement at all
// Negative controls at the end: each rule broken in a copy, and this proof must fail there.
// Runs without the network: node tools/erfolg-proof.mjs   (--no-controls: only the proofs)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'erfolg-proof-via-key, a test value';
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
let opening = null;
globalThis.fetch = async (u) => { if (opening) return opening(String(u?.url ?? u)); throw new Error(`no network in this proof: ${String(u?.url ?? u)}`); };

const S = await imp('success.mjs');
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { createPublishers } = await imp('publishers.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-erfolg-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({}), waits = [];
const cfg = { base: BASE, kv, ledger, pay: { ...payConfig({}), facilitator: 'https://facilitator.erfolg-proof.dev' }, site: SITE, waitUntil: (p) => { waits.push(p); }, creditSweepMs: 0 };
let n = 0; const ip = () => `198.51.100.${(n++ % 250) + 1}`;
const call = async (path, { method = 'GET', headers = {}, body, from } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { accept: 'application/json', 'user-agent': 'erfolg-proof-agent/1.0', 'x-forwarded-for': from || ip(), ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg);
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), j, text };
};
const settle = async () => { while (waits.length) await Promise.allSettled(waits.splice(0)); };
await call('/stats', { from: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const sample = async (q) => (await call(`/route?q=${encodeURIComponent(q)}&free=true`, { method: 'POST' })).j;

await proof('chance: (k + 1) / (n + 2) over the agents\' reports, else the sea\'s own openings, else null; n and basis named', async () => {
  assert.deepEqual(S.successOf({ signals: { walks: 4, worked: 3, failed: 1 }, tests: { runs: 9, opened: 0 } }).p, 0.667, 'agents before tests: (3+1)/(4+2)');
  const a = S.successOf({ signals: { worked: 3, failed: 1 } }); assert.deepEqual([a.n, a.basis], [4, 'agents']);
  const t = S.successOf({ tests: { runs: 8, opened: 8, ms: [300, 100, 200] } }); assert.deepEqual([t.p, t.basis, t.latency_ms_median, t.tests.runs], [0.9, 'tests', 200, 8]);
  const u = S.successOf({}); assert.deepEqual([u.p, u.basis, u.price_usd, u.price_basis], [null, 'none', null, 'unknown']);
  assert.equal(S.successOf({ free: true }).price_usd, 0); assert.equal(S.successOf({ priceUsd: 0.02 }).price_usd, 0.02);
  assert.equal(S.median([5, 1, 3, 9]), 4); assert.equal(S.median([]), null);
});
await proof('field: a task\'s field by its words; specialist 1.25, general or social 0.8; value = score × (0.5 + p) × competence ÷ (1 + 10 × price)', async () => {
  assert.equal(S.taskField('dns records for example.com')?.id, 'infrastructure'); assert.equal(S.taskField('arxiv papers on protein folding')?.id, 'science');
  assert.equal(S.taskField('visa and tax registration in germany')?.id, 'authority'); assert.equal(S.taskField('cheapest price for running shoes')?.id, 'commerce'); assert.equal(S.taskField('weather api'), null);
  const f = S.taskField('dns records for example.com');
  assert.deepEqual([S.competenceOf(f, { title: 'RDAP', to: 'https://rdap.org/domain/example.com' }).standing, S.competenceOf(f, { title: 'RDAP', to: 'https://rdap.org/domain/example.com' }).factor], ['specialist', 1.25]);
  assert.equal(S.competenceOf(f, { title: 'Reddit search', to: 'https://www.reddit.com/search?q=dns' }).standing, 'generalist');
  assert.equal(S.valueOf(40, { p: 0.75, price_usd: 0 }, { factor: 1.25 }), 62.5); assert.equal(S.valueOf(40, { p: null, price_usd: 0.1 }, { factor: 1 }), 20);
  assert.ok(S.valueOf(30, { p: 0.5, price_usd: 0 }, { factor: 1.25 }) > S.valueOf(30, { p: 0.5, price_usd: 0 }, { factor: 0.8 }), 'a specialist before a generalist at the same fit');
  assert.deepEqual(['outsider', 0.7], ((c) => [c.standing, c.factor])(S.competenceOf(f, { title: 'Recherche', to: 'https://example.org/search' })), '(3.146.1) another place in a task of a field');
  assert.equal(S.competenceOf(f, { title: 'Reddit search', to: 'https://www.reddit.com/search?q=dns' }).factor, 0.5); assert.equal(S.competenceOf(null, { title: 'Recherche' }).factor, 1);
});
await proof('route: every path carries success, value and competence; a door an agent said worked rises with p from the agents', async () => {
  const a = await sample('weather api'); assert.ok(a.paths.length >= 2);
  for (const p of a.paths) { for (const k of ['walks', 'worked', 'failed', 'n', 'p', 'basis', 'latency_ms_median', 'price_usd', 'price_basis', 'tasks_7d']) assert.ok(k in p.success, `${p.title}: ${k}`); assert.equal(typeof p.value, 'number'); assert.ok(p.competence.standing); }
  const door = a.paths.find((p) => /\/d\/[^/]+\/worked$/.test(p.worked_it || '') && p.success.basis === 'none'); assert.ok(door, 'a door without a measurement');
  assert.equal(door.success.price_usd, 0); assert.equal(door.success.p, null);
  assert.equal((await call(door.worked_it.replace(BASE, ''))).status, 200);
  const b = await sample('weather api'), again = b.paths.find((p) => p.title === door.title);
  assert.deepEqual([again.success.p, again.success.n, again.success.basis], [0.667, 1, 'agents']); assert.equal(b.paths[0].title, door.title, 'the door that worked comes first');
  for (let i = 1; i < b.paths.length; i++) assert.ok(b.paths[i - 1].value >= b.paths[i].value, 'ordered by value');
});
await proof('route: a specialist of the task\'s field stands before a source of no field at the same fit', async () => {
  const a = await sample('dns records for example.com'), sp = a.paths.filter((p) => p.competence.standing === 'specialist');
  assert.ok(sp.length >= 1, JSON.stringify(a.paths.map((p) => [p.title, p.competence]))); assert.equal(a.paths[0].competence.standing, 'specialist');
  for (const p of sp.filter((x) => x.success.basis === 'none' && x.success.price_usd === 0)) assert.ok(Math.abs(p.value - p.score * 1.25) < 0.1, `${p.title}: value ${p.value} is 1.25 × score ${p.score}`);
  for (const p of a.paths.filter((x) => x.competence.standing === 'outsider' && x.success.basis === 'none' && x.success.price_usd === 0)) assert.ok(Math.abs(p.value - p.score * 0.7) < 0.1, `${p.title}: an outsider counts 0.7`);
  assert.ok(a.paths.every((p) => p.competence.task_field === 'infrastructure'));
});
await proof('tests: the sea\'s own opening of a door is counted (runs, opened) and timed; doorTests names the times', async () => {
  opening = async () => new Response(JSON.stringify({ ok: true, data: 'x'.repeat(200) }), { status: 200, headers: { 'content-type': 'application/json' } });
  const sea = db.flow, got = await sea.doorStep(3); opening = null; const ids = got.filter((r) => r.ok).map((r) => r.id); assert.ok(ids.length >= 1, JSON.stringify(got));
  assert.ok(got.every((r) => !r.ok || Number.isFinite(r.ms)), 'every opening timed');
  const t = await sea.doorTests(ids); for (const id of ids) { assert.equal(t[id].runs, 1); assert.equal(t[id].opened, 1); assert.equal(t[id].ms.length, 1); }
  const c = await sea.doorCounts(); assert.ok(c.tested >= ids.length);
});
await proof('tasks: distinct tasks that led agents to a domain in 7 days; the same words in another order are one task', async () => {
  const P = createPublishers({ kv: memoryKv() }), ts = new Date().toISOString();
  for (const q of ['weather in rome', 'rome weather', 'tide tables kiel', 'weather in rome']) P.note({ kind: 'walk', target_domain: 'wttr.in', q, ts });
  await P.flush(); const row = (await P.table()).list.find((x) => x.domain === 'wttr.in'); assert.deepEqual([row.walks_7d, row.tasks_7d], [4, 2]);
});
await proof('counted: GET /api/kasse block_4 counts route answers, the answers with a measured p and what carries a measurement', async () => {
  await settle(); const k = (await call('/api/kasse')).j.block_4;
  assert.ok(k.route_answers_today >= 3, JSON.stringify(k)); assert.ok(k.answers_with_a_measured_p >= 1); assert.ok(k.paths_with_a_measured_p >= 1); assert.ok(k.answers_with_a_field >= 1);
  assert.ok(k.tracked.doors_rated_by_agents >= 1); assert.ok(k.tracked.doors_opened_by_the_sea >= 1); assert.ok('entries_with_traces' in k.tracked);
});

console.log(`\n${passed} proofs held, ${failed} failed`);

let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['p without the prior: k / n', 'node/success.mjs', "const p = basis === 'none' ? null : r3((k + 1) / (m + 2));", "const p = basis === 'none' ? null : r3(k / m);"],
    ['the tests before the agents', 'node/success.mjs', "const basis = n > 0 ? 'agents' : runs > 0 ? 'tests' : 'none';", "const basis = runs > 0 ? 'tests' : n > 0 ? 'agents' : 'none';"],
    ['ordered by score again', 'node/paid.mjs', 'cand.sort((a, b) => b.value - a.value || b.score - a.score || a.order - b.order);', 'cand.sort((a, b) => b.score - a.score || a.order - b.order);'],
    ['an outsider counts as much as a specialist', 'node/success.mjs', "standing: 'outsider', factor: SUCCESS.outsider };", "standing: 'outsider', factor: 1 };"],
    ['no factor for a specialist', 'node/success.mjs', "standing: 'specialist', factor: SUCCESS.specialist };", "standing: 'specialist', factor: 1 };"],
    ['an opening not timed', 'node/route.mjs', 'status = r.status; const body = (await r.text()).slice(0, 200000); ms = Date.now() - t1;', 'status = r.status; const body = (await r.text()).slice(0, 200000);'],
    ['every walk a new task', 'node/publishers.mjs', 'h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };', 'h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36) + Math.random(); };'],
    ['route answers not counted', 'node/core.mjs', 'if (!ctx.own && r?.measured) behind(cfg, noteSuccess(hKv(db, cfg), r.measured));', ''],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-erfolg-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/erfolg-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `\n${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
