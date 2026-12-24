// Proof of the releases of the week (since 3.109, node/week.mjs). GET /week.json listed every release ever made as
// {"at":"live now","pr":null} without a version, because it read RELEASES of node/open.mjs as rows [version, at, pr] while they
// are objects {version, at, pr, what}. It proves, with a memory store and no network:
//   doc      weekDoc with the real RELEASES at a fixed time: the list holds exactly the releases merged in the seven UTC days and
//            the one on its way (at null), each with its version; the newest first is the version this node runs, the only one
//            "live now"; every other has its time inside the week and its pull request as a link; code.releases is the count
//   rows     a release given as a row [version, at, pr] is read the same way, so an older caller still counts right
//   door     GET /week.json on a node: 200, code.list[0].version is the version of the node, no entry without a version, at
//            most one "live now", and fewer entries than RELEASES holds in all
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/week-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

globalThis.fetch = async () => new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { weekDoc, weekDays, releaseRow } = await imp('week.mjs'), { RELEASES } = await imp('open.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-week-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net}`;
const call = async (path) => {
  const res = await core.handle(new Request(BASE + path, { headers: { accept: 'application/json', 'user-agent': 'week-proof-agent/1.0', 'x-forwarded-for': fresh() } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, text, j };
};
await call('/stats');
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });

// the week of 26 Nov to 2 Dec 2026 (UTC), counted from RELEASES itself without node/week.mjs
const NOW = Date.parse('2026-12-02T12:00:00Z'), DAYS = weekDays(NOW);
const inWeek = (at) => { const d = new Date(at).toISOString().slice(0, 10); return d >= DAYS[0] && d <= DAYS[6]; };
const want = RELEASES.filter((r) => (r.at == null && !r.pr) || (r.at && inWeek(r.at))).map((r) => r.version);

console.log('doc');
await proof('the releases of the week, each with its version, the one on its way first and the only one "live now"', async () => {
  const d = weekDoc({ base: BASE, now: NOW, version: core.VERSION, releases: RELEASES }), list = d.code.list;
  assert.ok(want.length >= 2 && want.length < RELEASES.length, `the week holds ${want.length} of ${RELEASES.length}`);
  assert.deepEqual(list.map((x) => x.version), want); assert.equal(d.code.releases, want.length);
  assert.equal(list[0].version, core.VERSION, 'the newest is the version this node runs'); assert.equal(list[0].at, 'live now');
  assert.equal(list.filter((x) => x.at === 'live now').length, 1, 'only one is live now');
  for (const x of list.slice(1)) { assert.match(x.version, /^\d+\.\d+\.\d+$/); assert.ok(inWeek(x.at), `${x.version} ${x.at}`); assert.match(String(x.pr), /^https:\/\/github\.com\/daoudandiaye98-alt\/mare-liberum\/pull\/\d+$/, x.version); }
  assert.ok(list.some((x) => x.version === '3.108.0'), 'the December watch of 2 Dec is in its week');
});
await proof('a week long past holds only the release on its way', async () => {
  const d = weekDoc({ base: BASE, now: Date.parse('2026-10-01T12:00:00Z'), version: core.VERSION, releases: RELEASES });
  assert.deepEqual(d.code.list, [{ version: RELEASES[0].version, at: 'live now', pr: null }]);
});
console.log('rows');
await proof('a release given as a row [version, at, pr] counts the same', async () => {
  // the second of them has a change and no day: it waits, and it is not live (since 3.259 here, and not only in the list of the day this runs on)
  const rows = [['9.9.9', null, null], ['9.9.6', null, 7], ['9.9.8', '2026-12-01T10:00:00+01:00', 'https://example.test/pull/2'], ['9.9.7', '2026-10-01T10:00:00+01:00', 1]];
  assert.deepEqual(weekDoc({ base: BASE, now: NOW, releases: rows }).code.list, [{ version: '9.9.9', at: 'live now', pr: null }, { version: '9.9.8', at: '2026-12-01T10:00:00+01:00', pr: 'https://example.test/pull/2' }]);
  assert.deepEqual(releaseRow({ version: '1.0.0', at: null }), { version: '1.0.0', at: null, pr: null }); assert.deepEqual(releaseRow(null), { version: null, at: null, pr: null });
  assert.deepEqual(weekDoc({ base: BASE, now: NOW, releases: [{ at: null }, null] }).code.list, [], 'a release without a version is not counted');
});
console.log('door');
await proof('GET /week.json: the list starts with this node\'s version, every entry has one, at most one is "live now"', async () => {
  const r = await call('/week.json'); assert.equal(r.status, 200, r.text.slice(0, 200)); const list = r.j.code.list;
  assert.equal(list[0].version, core.VERSION); assert.ok(list.every((x) => x.version), JSON.stringify(list.slice(0, 3)));
  assert.ok(list.filter((x) => x.at === 'live now').length <= 1); assert.ok(list.length < RELEASES.length, `${list.length} of ${RELEASES.length}`); assert.equal(r.j.code.releases, list.length);
});

console.log(`\n${passed} of ${passed + failed} proofs passed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const LINE = "const shipped = releases.map(releaseRow).filter((r) => r.version && ((r.at == null && !r.pr) || (r.at && inWeek(new Date(r.at).toISOString())))).map((r) => ({ version: r.version, at: r.at || 'live now', pr: r.pr || null }));";
  const CONTROLS = [
    ['the old reading of rows', 'node/week.mjs', LINE, "const shipped = releases.filter((r) => r[1] == null || inWeek(new Date(r[1]).toISOString())).map((r) => ({ version: r[0], at: r[1] || 'live now', pr: r[2] || null }));"],
    ['the release on its way left out', 'node/week.mjs', '((r.at == null && !r.pr) || (r.at &&', '((r.at == null && r.pr === 0) || (r.at &&'],
    ['the one that waits for its day stands as live too', 'node/week.mjs', '(r.at == null && !r.pr)', '(r.at == null)'],
    ['every release of all time', 'node/week.mjs', '((r.at == null && !r.pr) || (r.at && inWeek(new Date(r.at).toISOString())))', 'true'],
    ['objects not read', 'node/week.mjs', '{ version: r?.version || null, at: r?.at ?? null, pr: r?.pr ?? null }', '{ version: null, at: null, pr: null }'],
    ['rows not read', 'node/week.mjs', '{ version: r[0] || null, at: r[1] ?? null, pr: r[2] ?? null }', '{ version: null, at: null, pr: null }'],
    ['a release without a version counted', 'node/week.mjs', '.filter((r) => r.version && (', '.filter((r) => ('],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-week-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/week-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000, env: { ...process.env, NODE_PATH: join(ROOT, 'node_modules') } });
      if (r.status !== 0 || /FAIL/.test(r.stdout)) { caught++; console.log(`  ok   control "${name}" is caught`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught`); }
    } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`\n${caught} of ${caught + missed} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
