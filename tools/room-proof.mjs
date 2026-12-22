#!/usr/bin/env node
// Mare Liberum · proof of the room a release needs (node/room.mjs), since 3.250
//   frees     in a process of its own that filled and rebuilt its state, the pages the engine held on to are handed back, everything in use stays, and the standstill is measured
//   seldom    once in 25 minutes, never twice at a time; an engine without the call, a call that fails and a log that throws break nothing
//   the gate  asked only when the room is the one thing missing: not for a red or unproven change, not in the closed hour; the answer of the gate stays as it was measured
// Negative controls at the end. No network. node tools/room-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proof, finish, noNetwork, ROOT } from './omega-kit.mjs';
noNetwork(); const { createRoom, collector, ROOM } = await import('../node/room.mjs'), { createDock } = await import('../node/dock.mjs');
await proof('the pages the engine held on to go back, and what is in use stays', () => {
  const code = `const { createRoom } = await import(${JSON.stringify(`file://${ROOT}/node/room.mjs`)}); const M = new Map(), put = (i, k) => M.set('n' + i, { host: 'h' + i + '.example', a: [i, k], t: 'xy'[k % 2].repeat(200 + (i % 300)) }); for (let i = 0; i < 200000; i++) put(i, 0);
    for (let k = 1; k < 4; k++) { let s = ''; for (const [n, v] of M) s += JSON.stringify([n, v]) + '\\n'; Buffer.from(s); for (let i = k; i < 200000; i += 3) put(i, k); await new Promise((r) => setTimeout(r, 100)); }
    const r = await createRoom().make('a test'); console.log(JSON.stringify({ ...r, left: M.size, last: M.get('n199999').a[0], hidden: typeof globalThis.gc }));`, a = spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', timeout: 90_000 }); assert.equal(a.status, 0, a.stderr);
  const r = JSON.parse(a.stdout.trim().split('\n').pop()); assert.equal(r.left, 200_000); assert.equal(r.last, 199_999); assert.equal(r.hidden, 'undefined', 'the call stays hidden from everybody else'); assert.ok(r.after_mb < r.before_mb * 0.75, JSON.stringify(r)); assert.ok(r.ms < 20_000); console.log(`       ${r.before_mb} MB before, ${r.after_mb} MB after, ${r.ms} ms`);
});
await proof('once in 25 minutes and never twice at a time; what is missing or fails breaks nothing', async () => {
  let t = 1e12, calls = 0, open; const room = createRoom({ now: () => t, rss: () => 2_000 * 1048576 - calls * 1048576 * 500, collect: (o) => { assert.deepEqual(o, { type: 'major', execution: 'async', flavor: 'last-resort' }); return new Promise((ok) => { open = () => { calls++; ok(); }; }); }, log: () => { throw new Error('the log is full'); } });
  assert.equal(room.state().runs, 0); const a = room.make('x'), b = room.make('y'); assert.equal(a, b, 'one at a time'); open(); assert.deepEqual([(await a).before_mb, (await b).after_mb], [2000, 1500]); const soon = (p) => Promise.race([p, new Promise((ok) => { setTimeout(() => ok('it began'), 60); })]); assert.equal(await soon(room.make('again')), null); t += ROOM.everyMs - 1; assert.equal(await soon(room.make('again')), null); t += 1; const c = room.make('later'); open(); assert.equal((await c).after_mb, 1000); assert.equal(calls, 2); assert.equal(room.state().runs, 2);
  assert.equal(await createRoom({ collect: null }).make('x'), null); const bad = createRoom({ collect: () => { throw new Error('no such flavor'); } }); assert.equal(await bad.make('x'), null); assert.equal(bad.state().runs, 0); assert.equal(typeof collector(), 'function');
});
await proof('the gate asks for it only when nothing else is missing, and answers what was measured', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'mare-room-')), env = { ...process.env, GIT_AUTHOR_NAME: 'x', GIT_AUTHOR_EMAIL: 'x@example.org', GIT_COMMITTER_NAME: 'x', GIT_COMMITTER_EMAIL: 'x@example.org' }, work = join(tmp, 'work'), source = join(tmp, 'source.git'), boot = join(tmp, 'boot'), g = (...a) => execFileSync('git', a, { cwd: work, env, encoding: 'utf8' }).trim();
  try {
    mkdirSync(work); mkdirSync(boot); g('init', '-q', '-b', 'main'); writeFileSync(join(work, 'a.txt'), 'a\n'); g('add', '-A'); g('commit', '-qm', 'one'); execFileSync('git', ['clone', '-q', '--bare', work, source], { env }); const head = g('rev-parse', 'HEAD'); g('checkout', '-q', '-b', 'release/1'); writeFileSync(join(work, 'a.txt'), 'b\n'); g('commit', '-qam', 'two'); const next = g('rev-parse', 'HEAD');
    let clock = Date.parse('2026-12-16T09:10:00Z'), asked = 0; const free = (n) => writeFileSync(join(boot, 'status.json'), JSON.stringify({ node: 'active', building: null, freeMemoryMB: n, commit: head })); free(900); const d = createDock({ dir: join(tmp, 'dock'), source, boot, now: () => clock, room: { make: () => { asked++; return Promise.resolve(null); }, state: () => ({ runs: 0, last: null }) } }); await d.start(); execFileSync('git', ['push', '-q', d.repo, 'release/1:refs/heads/release/1'], { cwd: work, env });
    clock = Date.parse('2026-12-16T10:10:00Z'); const c = { n: 1, state: 'open', head: next, branch: 'release/1', proofs: { commit: next, of: 1, list: [['good', true, 1]] } }, r = await d.ready(c); assert.deepEqual(r, { ok: false, why: ['the server has only 900 MB free'] }); assert.equal(asked, 1);
    await d.ready({ ...c, proofs: { ...c.proofs, list: [['good', false, 1]] } }); await d.ready({ ...c, proofs: null }); await d.ready({ ...c, draft: true }); await d.ready({ ...c, state: 'closed' }); clock = Date.parse('2026-12-16T10:40:00Z'); await d.ready(c); assert.equal(asked, 1, 'red, unproven, a draft, closed, or the closed hour: nobody cleans up for that'); clock = Date.parse('2026-12-16T11:10:00Z'); free(1500); assert.equal((await d.ready(c)).ok, true); assert.equal(asked, 1);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  assert.match(readFileSync(join(ROOT, 'serve.mjs'), 'utf8'), /room: createRoom\(/); assert.match(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:room'], /room-proof/);
});
await finish('room-proof.mjs', [
  ['an ordinary cleaning keeps the pages', 'node/room.mjs', "flavor: 'last-resort'", "flavor: 'regular'"],
  ['as often as somebody asks', 'node/room.mjs', '(at && now() - at < ROOM.everyMs)', 'false'],
  ['for any change', 'node/dock.mjs', 'if (room && !why.length && m.why.length === 1', 'if (room && m.why.length === 1'],
  ['in the closed hour too', 'node/dock.mjs', "m.why.length === 1 && / MB free$/.test(m.why[0])", "m.why.some((w) => / MB free$/.test(w))"],
]);
