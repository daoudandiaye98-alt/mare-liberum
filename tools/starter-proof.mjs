#!/usr/bin/env node
// Mare Liberum · proof of the small process that starts git (node/starter.mjs), of the look into the running node (node/xray.mjs) and of the kept size of the
// atlas (node/atlas-store.mjs), since change 379
//   the same       what a program says, how it ends, what it is told, that it can be stopped and that it is not there: as with a child of its own
//   much of it     megabytes both ways, a reader who takes his time, twenty at once: nothing lost, nothing mixed up
//   quick          a node that holds a lot is held up less than half as long when the helper starts the program
//   without it     a helper that cannot be started or dies takes nothing with it but what it had started itself
//   the look       says who had the time and what held everybody up; only one at a time, only with a valid key, and never a word of a pattern
//   the atlas      counted once in ten minutes; the last number is said while a new one is on its way or cannot be had
// Negative controls at the end. No network. node tools/starter-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, finish, noNetwork, ROOT } from './omega-kit.mjs';
const home = globalThis.fetch; noNetwork((u, o) => (/^http:\/\/127\.0\.0\.1:/.test(u) ? home(u, o) : null));
const { createStarter, frames } = await import('../node/starter.mjs'), { xray, readProfile, XRAY, hunt, caught } = await import('../node/xray.mjs'), { takeApi, apiMessage, DOCK } = await import('../node/dock.mjs'), { createAtlasStore, COUNT_MS, COUNT_REST_MS } = await import('../node/atlas-store.mjs');
const N = process.execPath, all = (c, input) => new Promise((ok) => { const o = [], e = []; let err = null, ends = 0; c.stdout?.on('data', (d) => o.push(d)); c.stderr?.on('data', (d) => e.push(d)); c.on('error', (x) => { err = x; }); c.on('close', (code, signal) => { ends++; setImmediate(() => ok({ code, signal, out: Buffer.concat(o), err: Buffer.concat(e).toString(), error: err?.code || null, ends })); }); if (input !== undefined) c.stdin.end(input); });
const s = createStarter();
await proof('a program says, ends and hears the same as a child of its own', async () => {
  const cases = [['-e', 'process.stdout.write("a b"); process.stderr.write("c"); process.exit(3)'], ['-e', 'process.stdin.on("data",d=>process.stdout.write(String(d).toUpperCase()))'], ['-e', 'console.log(process.env.X, process.cwd(), process.env.HOME)'], ['-e', 'process.kill(process.pid,"SIGKILL")']];
  for (const args of cases) { const o = { env: { X: 'mäh "1"', PATH: '/usr/bin:/bin' }, cwd: '/tmp' }, [a, b] = await Promise.all([all(s.spawn(N, args, o), 'hallo'), all(spawn(N, args, o), 'hallo')]); assert.deepEqual({ ...a, out: a.out.toString() }, { ...b, out: b.out.toString() }, args[1]); }
  const none = await all(s.spawn('no-such-program', [], {})); assert.equal(none.error, 'ENOENT'); assert.equal(none.ends, 1);
  const quiet = s.spawn(N, ['-e', 'console.log(1)'], { stdio: ['ignore', 'ignore', 'ignore'] }); assert.deepEqual([quiet.stdin, quiet.stdout, quiet.stderr], [null, null, null]); assert.equal((await all(quiet)).code, 0);
  const long = s.spawn(N, ['-e', 'setInterval(()=>{},1e3)'], {}); setTimeout(() => assert.equal(long.kill('SIGKILL'), true), 150); const k = await all(long); assert.deepEqual([k.code, k.signal], [null, 'SIGKILL']); assert.equal(long.kill(), false, 'who has ended cannot be stopped');
  assert.equal(s.state().open, 0); assert.equal(s.state().itself, 0, 'nothing was started by the node itself');
});
await proof('megabytes both ways, a slow reader and twenty at once: nothing is lost and nothing mixed up', async () => {
  const big = randomBytes(9_000_000), sha = (b) => createHash('sha256').update(b).digest('hex'), r = await all(s.spawn('cat', [], {}), big); assert.equal(sha(r.out), sha(big));
  const c = s.spawn(N, ['-e', 'const b=Buffer.alloc(65536,7);let n=0;const w=()=>{while(n<200){n++;if(!process.stdout.write(b))return process.stdout.once("drain",w)}};w()'], {}); let n = 0; const end = new Promise((ok) => { c.on('close', ok); }); await new Promise((ok) => { setTimeout(ok, 400); }); for await (const d of c.stdout) { n += d.length; if (n < 4_000_000) await new Promise((ok) => { setTimeout(ok, 3); }); } await end; assert.equal(n, 200 * 65536);
  const many = await Promise.all(Array.from({ length: 20 }, (_, i) => all(s.spawn(N, ['-e', `for(let i=0;i<300;i++)console.log(${i})`], {})))); many.forEach((x, i) => assert.equal(x.out.toString(), `${i}\n`.repeat(300)));
  const got = [], f = frames((id, type, b) => got.push([id, type, b.toString()])), w = Buffer.concat([[1, 2, 'ab'], [7, 9, ''], [2, 3, 'xyz']].map(([id, t, x]) => { const h = Buffer.alloc(9); h.writeUInt32LE(x.length, 0); h.writeUInt32LE(id, 4); h[8] = t; return Buffer.concat([h, Buffer.from(x)]); })); for (const b of w) f(Buffer.from([b])); f(w); assert.deepEqual(got, [[1, 2, 'ab'], [7, 9, ''], [2, 3, 'xyz'], [1, 2, 'ab'], [7, 9, ''], [2, 3, 'xyz']], 'cut anywhere, the frames are the same');
});
await proof('a node that holds a lot is held up much less', async () => {
  const code = `const { createStarter } = await import(${JSON.stringify(`file://${ROOT}/node/starter.mjs`)}); const { spawn } = await import('node:child_process'); const s = createStarter(), end = (c) => new Promise((ok) => c.on('close', ok)); await end(s.spawn('true', [], {})); const hold = Array.from({ length: 90 }, () => Buffer.alloc(1e7, 1));
    const half = async (f) => { const L = []; for (let i = 0; i < 9; i++) { const t = performance.now(), c = f('true', [], {}); L.push(performance.now() - t); await end(c); } return L.sort((a, b) => a - b)[4]; }; const own = await half(spawn), by = await half(s.spawn); console.log(JSON.stringify({ own, by, held: hold.length, there: s.state().there }));`, a = spawnSync(N, ['--input-type=module', '-e', code], { encoding: 'utf8', timeout: 60_000 });
  assert.equal(a.status, 0, `${a.stderr.slice(-300)} (it ends by itself, the helper with it)`); const r = JSON.parse(a.stdout.trim()); assert.equal(r.there, true); assert.ok(r.by < r.own / 2, `${r.own.toFixed(1)} ms by the node itself, ${r.by.toFixed(1)} ms with the helper`); console.log(`       held up for ${r.own.toFixed(1)} ms by the node itself, ${r.by.toFixed(1)} ms with the helper, at 900 MB`);
});
await proof('a helper that cannot be started or that dies takes nothing with it but what it had started', async () => {
  let t = 1e6; const lame = createStarter({ node: '/no/such/node', now: () => t }), first = await all(lame.spawn('echo', ['x'], {})); assert.notEqual(first.ends, 0, 'it ends, whatever became of it'); const second = await all(lame.spawn('echo', ['y'], {})); assert.equal(second.out.toString(), 'y\n', 'started the old way'); assert.equal(lame.state().itself, 1);
  t = 1e6; const d = createStarter({ now: () => t }), c = d.spawn(N, ['-e', 'setInterval(()=>{},1e3)'], {}), over = all(c); await new Promise((ok) => { setTimeout(ok, 200); }); process.kill(d.state().pid, 'SIGKILL'); assert.equal((await over).code, null); assert.equal(d.state().open, 0); assert.equal((await all(d.spawn('echo', ['z'], {}))).out.toString(), 'z\n'); assert.equal(d.state().itself, 1, 'the next one does not wait for a new helper'); t += 60_000; assert.equal((await all(d.spawn('echo', ['w'], {}))).out.toString(), 'w\n'); assert.deepEqual([d.state().itself, d.state().there], [1, true], 'later there is a new one'); d.stop();
  for (const f of ['gitkit', 'dock', 'projects']) { const src = readFileSync(join(ROOT, `node/${f}.mjs`), 'utf8'); assert.match(src, /spawnGit = beside\.spawn/); assert.doesNotMatch(src, /[^.\w]spawn\(/, `${f} starts nothing by itself`); }
});
await proof('the look says who had the time and what held everybody up, and no word of a pattern', async () => {
  function heavyWork() { const t = performance.now(); while (performance.now() - t < 80); } const every = setInterval(heavyWork, 200), a = xray({ ms: 900 }); await assert.rejects(() => xray({ ms: 300 }), (e) => e.status === 409); const r = await a; clearInterval(every);
  assert.ok(r.pieces.length >= 2 && r.pieces.every((x) => x.ms >= XRAY.pieceMs)); assert.ok(r.pieces[0].who.some((w) => /heavyWork starter-proof\.mjs/.test(w)), JSON.stringify(r.pieces[0])); assert.ok(r.under.some((x) => /^heavyWork /.test(x.who))); assert.ok(r.busy_percent > 15 && r.busy_percent < 95); assert.ok(r.loop_late_ms.longest >= 60); assert.ok(r.machine.cores > 0 && r.memory_mb.rss > 0);
  const node = (id, functionName, url, children = []) => ({ id, callFrame: { functionName, url, lineNumber: 4 }, children }), p = readProfile({ nodes: [node(1, '(root)', '', [2, 3, 4]), node(2, 'f', 'file:///srv/x/a.mjs?secret=1'), node(3, '(idle)', ''), node(4, 'RegExp: my private word', '')], samples: [2, 2, 3, 4, 3], timeDeltas: [0, 50_000, 50_000, 10_000, 60_000] });
  assert.deepEqual(p.own, [{ who: 'f a.mjs:5', ms: 100 }, { who: 'a pattern', ms: 60 }]); assert.deepEqual(p.pieces.map((x) => x.ms), [100, 60]); assert.doesNotMatch(JSON.stringify(p), /private|secret|srv/); assert.equal((await xray({ ms: 1 })).looked_ms < 2000, true);
});
await proof('the hunt lies in wait, keeps only what held everybody up for long, and ends by itself', async () => {
  function longWork(ms) { const t = performance.now(); while (performance.now() - t < ms); } function wholeTask(ms) { longWork(ms); } assert.equal(caught(), null); const started = hunt({ ms: 1500, over: 300 }); assert.equal(started.going, true); assert.throws(() => hunt(), (e) => e.status === 409); await assert.rejects(() => xray({ ms: 200 }), (e) => e.status === 409);
  setTimeout(wholeTask, 100, 100); setTimeout(wholeTask, 700, 420); await new Promise((ok) => { setTimeout(ok, 2600); }); const r = caught(); assert.equal(r.going, false); assert.equal(r.pieces.length, 1, JSON.stringify(r)); assert.ok(r.pieces[0].ms >= 380); assert.ok(r.pieces[0].who.some((w) => /^wholeTask starter-proof\.mjs/.test(w)), JSON.stringify(r.pieces[0])); assert.ok(Math.abs(Date.parse(r.pieces[0].at) - Date.parse(r.since) - 700) < 400); assert.ok((await xray({ ms: 200 })).looked_ms >= 200, 'then others may look again');
});
await proof('only a key that is valid now may look', async () => {
  const pair = () => { const { publicKey, privateKey } = generateKeyPairSync('ed25519'); return { pub: publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64'), privateKey }; }, A = pair(), B = pair(), keys = async () => [{ pub: A.pub, expires_at: new Date(Date.now() + 3600e3).toISOString() }];
  const server = createServer((req, res) => { takeApi(req, res, { dock: {}, keys }); }); await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); }); const ask = async (k, body = '{"op":"look","ms":200}', at = String(Math.floor(Date.now() / 1000))) => { const r = await fetch(`http://127.0.0.1:${server.address().port}${DOCK.api}`, { method: 'POST', headers: { 'x-mare-dock-at': at, 'x-mare-dock-key': k.pub, 'x-mare-dock-sig': sign(null, Buffer.from(apiMessage(Buffer.from(body), at)), k.privateKey).toString('base64') }, body }); return { status: r.status, j: await r.json() }; };
  try { assert.equal((await ask(B)).status, 401); assert.equal((await fetch(`http://127.0.0.1:${server.address().port}${DOCK.api}`, { method: 'POST', body: '{"op":"look"}' })).status, 400); const r = await ask(A); assert.equal(r.status, 200); assert.ok(r.j.look.looked_ms >= 200 && Array.isArray(r.j.look.own)); } finally { server.close(); server.closeAllConnections(); }
});
await proof('the atlas is counted once in ten minutes, and the last number is said meanwhile', async () => {
  let t = 1e12, calls = 0, answer = async () => 61_524; const was = globalThis.fetch; globalThis.fetch = async (u) => { assert.match(String(u), /mare_atlas_count$/); calls++; const n = await answer(); return { ok: n !== null, status: n === null ? 500 : 200, json: async () => n }; };
  try {
    const st = createAtlasStore({ url: 'https://db.example', key: 'k', now: () => t }); assert.deepEqual(await Promise.all([st.count(), st.count(), st.count()]), [61_524, 61_524, 61_524]); assert.equal(calls, 1, 'three at once ask once'); t += COUNT_MS - 1; await st.count(); assert.equal(calls, 1); t += 2; let open; answer = () => new Promise((ok) => { open = ok; });
    assert.equal(await st.count(), 61_524, 'nobody waits for the new number'); assert.equal(await st.count(), 61_524); assert.equal(calls, 2); open(61_600); await new Promise((ok) => { setTimeout(ok, 5); }); assert.equal(await st.count(), 61_600); t += COUNT_MS + 1; answer = async () => null; assert.equal(await st.count(), 61_600); await new Promise((ok) => { setTimeout(ok, 5); }); assert.equal(await st.count(), 61_600); assert.equal(calls, 3, 'a database that fails gets a rest'); t += COUNT_REST_MS + 1; await st.count(); assert.equal(calls, 4);
    const none = createAtlasStore({ url: 'https://db.example', key: 'k' }); await assert.rejects(() => none.count(), 'without any number the failure is said');
  } finally { globalThis.fetch = was; }
});
s.stop();
await finish('starter-proof.mjs', [
  ['the helper forgets how a program ended', 'node/starter.mjs', 'JSON.stringify([code, signal])', 'JSON.stringify([0, null])'],
  ['a slow reader loses what he did not take', 'node/starter.mjs', "if (s && !s.destroyed && !s.push(Buffer.from(body)))", "if (s && !s.destroyed && !s.held && !s.push(Buffer.from(body)))"],
  ['the dock starts git by itself again', 'node/gitkit.mjs', 'spawnGit = beside.spawn', 'spawnGit = null'],
  ['a dead helper leaves its programs open for ever', 'node/starter.mjs', "for (const p of all) p.over(null, 'SIGKILL');", ''],
  ['the word of a pattern is said', 'node/xray.mjs', "/^RegExp/.test(f.functionName) ? 'a pattern'", "/^NoExp/.test(f.functionName) ? 'a pattern'"],
  ['two look at once', 'node/xray.mjs', "if (looking) throw Object.assign(new Error('someone is looking already; ask again in a moment'), { status: 409, code: 'CONFLICT' }); looking = true;\n  const span", "looking = true;\n  const span"],
  ['the hunt keeps every small thing', 'node/xray.mjs', '{ pieceMs: over, ', '{ pieceMs: 20, '],
  ['everybody waits for the count', 'node/atlas-store.mjs', 'asking.catch(() => {}); return size.n;', 'return asking;'],
]);
