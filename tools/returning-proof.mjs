// Mare Liberum · proof of the returning count (3.195.0, node/open.mjs WORK.returnDays, node/core.mjs workRet): a caller of the
// day counts as returning when the same network and client family opened a working session on one of the 7 days before.
//   count    day 1 two callers, day 2 one of them again and a new one: 1 returning; the same caller twice on a day counts once
//   restart  a new node on the same disk knows the callers of the days before (the key and the hashes are kept)
//   window   a caller last seen 8 days before is new again; a change of key does not forget the last days
//   hosted   a session from a hosted network never counts as returning, whatever it sends
//   kept     the disk holds only short hashes of 16 hex characters under ret:<day>, never the network; ret: keys never reach
//            the database (node/durable.mjs KEPT); /open.json names returningToday, the days' returning and the rule
// Runs without the network: node tools/returning-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = process.env.RETURNING_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
const log = console.log;
const { createOpen, WORK, WORK_TEXT, openOf } = await imp('open.mjs'), { memoryKv } = await imp('flow.mjs'), { KEPT } = await imp('durable.mjs');

const DAY = 86400;
const store = () => { const kv = memoryKv(); return { kv, update: async (k, ttl, fn) => { await kv.set(k, fn(await kv.get(k)), ttl); } }; };
let clock = '2026-12-01T10:00:00.000Z';
const at = (d) => { clock = `${d}T10:00:00.000Z`; };
const node = async (s) => { const o = createOpen({ kv: s.kv, update: s.update, now: () => clock, DAY }); await o.workResumed(); return o; };
// a caller's key and network are the same all day, as at the doors (node/core.mjs workKey, workNet)
const visit = (o, raw, { hosted = false } = {}) => o.workSession(`${raw}|${clock.slice(0, 10)}`, 'other', 'http', `net|${raw.split('|')[0]}|${clock.slice(0, 10)}`, hosted, raw);
const today = async (o) => (await o.workDays(1)).days.at(-1);

await proof('count: a caller back on the next day is returning, a new caller is not, the same caller twice on a day counts once', async () => {
  const s = store(); at('2026-12-01'); const a = await node(s);
  visit(a, '203.0.113.7|other'); visit(a, '198.51.100.9|other');
  assert.equal((await today(a)).returning, 0); await a.flushOpen();
  at('2026-12-02'); visit(a, '203.0.113.7|other'); visit(a, '192.0.2.44|other'); visit(a, '203.0.113.7|other');
  const t = await today(a); assert.equal(t.returning, 1, JSON.stringify(t)); assert.equal(t.sessions, 2);
});
await proof('restart: a new node on the same disk knows the callers of the days before', async () => {
  const s = store(); at('2026-12-01'); const a = await node(s); visit(a, '203.0.113.7|other'); await a.flushOpen();
  at('2026-12-02'); const b = await node(s); visit(b, '203.0.113.7|other'); visit(b, '203.0.113.8|claude-code');
  assert.equal((await today(b)).returning, 1);
  await b.flushOpen(); const c = await node(s); visit(c, '203.0.113.8|claude-code'); assert.equal((await today(c)).returning, 1, 'the same day after a restart counts no one twice');
  at('2026-12-03'); const d = await node(s); const e = await node(s); visit(e, '203.0.113.7|other'); assert.equal((await today(e)).returning, 1, 'two restarts later the key is still the same');
});
await proof('window: a caller last seen 8 days before is new again; a change of key does not forget the days before', async () => {
  const s = store(); at('2026-12-01'); const a = await node(s); visit(a, '203.0.113.7|other'); await a.flushOpen();
  at('2026-12-09'); const b = await node(s); visit(b, '203.0.113.7|other'); assert.equal((await today(b)).returning, 0, '8 days later');
  await b.flushOpen(); at('2026-12-16'); const c = await node(s); visit(c, '203.0.113.7|other'); assert.equal((await today(c)).returning, 1, '7 days later');
  const t = store(); at('2026-11-10'); const d = await node(t); visit(d, '203.0.113.50|other'); await d.flushOpen();
  at('2026-12-08'); const e = await node(t); visit(e, '203.0.113.60|other'); await e.flushOpen();
  const k1 = (await t.kv.get('ret:salt')).k; at('2026-12-11'); const f = await node(t); const k2 = await t.kv.get('ret:salt');
  assert.notEqual(k2.k, k1, 'the key changed after 30 days'); assert.equal(k2.prev, k1);
  visit(f, '203.0.113.60|other'); assert.equal((await today(f)).returning, 1, 'seen 3 days before, under the old key');
});
await proof('hosted: a session from a hosted network never counts as returning', async () => {
  const s = store(); at('2026-12-01'); const a = await node(s); visit(a, '160.79.104.10|claude-ai', { hosted: true }); await a.flushOpen();
  at('2026-12-02'); visit(a, '160.79.104.10|claude-ai', { hosted: true }); const t = await today(a);
  assert.equal(t.returning, 0); assert.equal(t.hosted, 1);
  assert.deepEqual(s.kv.keys('ret:2026'), [], 'nothing kept for a hosted network');
  const core = readFileSync(join(ROOT, 'node/core.mjs'), 'utf8');
  assert.ok(core.includes("const workRet = (ip, headers) => (HOSTED_NETS.of(ip) ? null :"), 'the doors hand no caller of a hosted network');
});
await proof('kept: only short hashes under ret:<day>, never the network; ret: never reaches the database; /open.json names it', async () => {
  // openOf reads the day from the clock of the machine: this proof runs on yesterday and today
  const D1 = new Date().toISOString().slice(0, 10), D0 = new Date(Date.parse(D1) - DAY * 1000).toISOString().slice(0, 10);
  const s = store(); at(D0); const a = await node(s); visit(a, '203.0.113.7|other'); visit(a, '2001:db8:1:2|vscode'); await a.flushOpen();
  const v = await s.kv.get(`ret:${D0}`); assert.ok(Array.isArray(v) && v.length === 2 && v.every((h) => /^[0-9a-f]{16}$/.test(h)), JSON.stringify(v));
  const all = JSON.stringify(Object.fromEntries(await Promise.all(s.kv.keys('ret:').map(async (k) => [k, await s.kv.get(k)]))));
  assert.ok(!all.includes('203.0.113') && !all.includes('2001:db8') && !all.includes('vscode'), 'no network and no family kept');
  for (const k of [`ret:${D0}`, 'ret:salt', 'ret:since']) assert.equal(KEPT.test(k), false, k);
  at(D1); visit(a, '203.0.113.7|other');
  const o = await openOf({ sea: { workDays: (c) => a.workDays(c), censusDays: async () => [] }, ledger: null, version: 'x', base: 'https://mare.test' });
  assert.equal(o.work.returningToday, 1); assert.equal(o.work.returningSince, D0); assert.equal(o.work.returning, WORK_TEXT.returning);
  assert.match(WORK_TEXT.returning, /never in the database/); assert.match(WORK_TEXT.returning, /Hosted networks .* are left out/);
  assert.deepEqual([WORK.returnDays, WORK.saltDays], [7, 30]);
});

// negative controls: each change must turn a proof red
const CONTROLS = [
  ['a window of 30 days', 'node/open.mjs', 'Array.from({ length: WORK.returnDays }, (_, i) =>', 'Array.from({ length: 30 }, (_, i) =>'],
  ['the network kept as it is', 'node/open.mjs', 'if (rtoday.has(h) || rtoday.size >= WORK.returnCap) return false; rtoday.add(h);', 'if (rtoday.has(h) || rtoday.size >= WORK.returnCap) return false; rtoday.add(raw);'],
  ['a new key at every start', 'node/open.mjs', 'if (cur?.k && cur.at &&', 'if (false && cur?.k && cur.at &&'],
  ['the key before forgotten', 'node/open.mjs', '|| (old && set.has(old))', ''],
  ['hosted networks counted', 'node/open.mjs', 'if (!hosted && ret) {', 'if (ret) {'],
];
if (!process.argv.includes('--no-controls') && !process.env.RETURNING_ROOT) {
  let caught = 0;
  for (const [what, f, from, to] of CONTROLS) {
    const w = mkdtempSync(join(tmpdir(), 'mare-returning-ctl-'));
    for (const d of ['node', 'tools', 'site', 'skills', 'config', 'package.json', 'server.json']) { try { cpSync(join(ROOT, d), join(w, d), { recursive: true }); } catch {} }
    try { execFileSync('ln', ['-s', join(ROOT, 'node_modules'), join(w, 'node_modules')]); } catch {}
    const src = readFileSync(join(w, f), 'utf8'); if (!src.includes(from)) { log(`  FAIL control "${what}": the line to break is gone from ${f}`); failed++; continue; }
    writeFileSync(join(w, f), src.replace(from, to));
    try { execFileSync(process.execPath, [join(ROOT, 'tools/returning-proof.mjs'), '--no-controls'], { env: { ...process.env, RETURNING_ROOT: w }, stdio: 'pipe', timeout: 240_000 }); log(`  FAIL control "${what}" was not caught`); failed++; }
    catch { caught++; }
    rmSync(w, { recursive: true, force: true });
  }
  log(`negative controls caught ${caught} of ${CONTROLS.length}`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed ? 1 : 0);
