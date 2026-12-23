// Mare Liberum · proof that a task that lives here tells in time (tools/wake-bench.mjs on node/stay.mjs and node/wake.mjs, OMEGA-16), since 3.250
//   in time   every change of a staged stretch of days stands ready inside the promised window: failed looks, restarts and two standstills included
//   whole     none is lost, none comes again after it was confirmed, although visitors lose one answer in ten
//   the run   the report of the large run (1,000 tasks, 14 days) says what the bench counts, and is a test
// Negative controls at the end. No network. node tools/waketime-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, finish, noNetwork, ROOT } from './omega-kit.mjs';
noNetwork(); const run = (...a) => spawnSync(process.execPath, [join(ROOT, 'tools/wake-bench.mjs'), ...a], { encoding: 'utf8', timeout: 200_000 });
await proof('four staged days of 150 tasks: every change is told in the window, none lost, none twice', () => {
  const r = run('--tasks', '150', '--days', '4', '--seed', '11'); assert.equal(r.status, 0, `${r.stdout}${r.stderr.slice(-600)}`); const m = /^(\d+) of (\d+) changes .*never told 0, behind 0, twice 0; (\d+) restarts, (\d+) failed looks/.exec(r.stdout); assert.ok(m, r.stdout); assert.ok(Number(m[2]) > 300); assert.equal(m[1], m[2]); assert.ok(Number(m[3]) > 5 && Number(m[4]) > 100, 'it was not an easy week');
});
await proof('the report of the large run is a test of its own and adds up', () => {
  const f = join(ROOT, 'artifacts/omega/wake-2026-12-22/report.json'); if (!existsSync(f)) { assert.match(ROOT, /mare-omegac-/, 'only a broken copy goes without it'); return; } const r = JSON.parse(readFileSync(f, 'utf8')); assert.equal(r.origin, 'test'); assert.ok(r.changes > 10_000); assert.equal(r.never_told + r.behind_at_the_end + r.told_twice_after_confirming, 0); assert.ok(r.told_in_window / r.changes >= 0.999 && r.wilson95[0] >= 99.9); assert.equal(Object.values(r.event_to_ready).reduce((n, x) => n + x.changes, 0), r.changes); assert.ok(r.model_calls.fewer_percent >= 95);
});
await proof('package.json runs this proof', () => assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:waketime'], 'node tools/waketime-proof.mjs'));
await finish('waketime-proof.mjs', [
  ['a failed look is not made again', 'node/stay.mjs', 'if (!r) { x.d = at + STAY.leastMs;', 'if (!r) { x.d = at + 3 * x.v;'],
  ['the interval is taken lightly', 'node/stay.mjs', 'x.d = at + jitter(x.v);', 'x.d = at + 2 * jitter(x.v);'],
  ['a lost answer counts as read', 'node/wake.mjs', "since.n <= r.n && since.ms <= t ? since : null", 'null'],
  ['a pass looks at one task only', 'node/stay.mjs', 'const due = oldest(t, max);', 'const due = oldest(t, 1);'],
]);
