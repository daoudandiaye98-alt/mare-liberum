// Mare Liberum · proof of the report at the end of a session (node/done.mjs), since 3.248: one call takes every slip, for each yes or no
//   read       a slip is known by its form, also as the address an answer carried; what is no slip is said, not guessed
//   counted    ten slips are ten results and one session; the same slip twice is one, said both ways none; own calls, crawlers and checkers never
//   at home    each slip moves the book of its kind (the ways of the sonar, the paths, the doors), under the rules that hold there
//   nothing    but the ticket and the yes or no is taken; words sent along are not kept
// Negative controls at the end. No network. node tools/done-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const log0 = console.log.bind(console); for (const k of ['log', 'error', 'warn']) console[k] = (...a) => { const s = a.map(String).join(' '); if (!/^mare_/.test(s)) log0(...a); };
globalThis.fetch = async (u) => { throw new Error(`no network in this proof: ${String(u?.url ?? u).slice(0, 80)}`); };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), BASE = 'https://mare.test';
const { DONE, slipOf, slipsOf, doneAnswer } = await import('../node/done.mjs');
let passed = 0, failed = 0; const proof = async (name, f) => { try { await f(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const R = 'sonar_0123456789abcdef0123', P = '0123456789abcd';

console.log('read');
await proof('a slip is known by its form, also as the address an answer carried; anything else is none', () => {
  for (const [raw, kind, id, more] of [[R, 'sonar', R], [`${R}:2`, 'sonar', R, { step: 2 }], [`${BASE}/api/v1/sonar/${R}/worked`, 'sonar', R, { ok: true }], [`${BASE}/api/v1/sonar/${R}/failed`, 'sonar', R, { ok: false }], [P, 'path', P], [`${BASE}/rate/${P}?worked=0`, 'path', P, { ok: false }], [`${BASE}/go/${P}`, 'path', P], ['d/exact-npm', 'door', 'exact-npm'], [`${BASE}/d/exact-npm/worked`, 'door', 'exact-npm', { ok: true }], ['a/rembg', 'tool', 'a/rembg'], [`${BASE}/repos/a/rembg/failed`, 'tool', 'a/rembg', { ok: false }], ['course/0123456789abcdef', 'course', '0123456789abcdef']]) { const s = slipOf(raw); assert.deepEqual([s?.kind, s?.id], [kind, id], raw); for (const [k, v] of Object.entries(more || {})) assert.equal(s[k], v, raw); }
  for (const x of ['', null, 'it helped me a lot', 'sonar_12', '<script>', 'https://', 'a b']) assert.equal(slipOf(x), null, String(x));
});
await proof('lists, single values and rows are taken alike; twice is once, both ways is none, the fifty-first stays out', () => {
  const of = (a) => slipsOf(a).slips.map((s) => [s.id, s.both ? 'both' : s.ok]); assert.deepEqual(of({ worked: [R, R], failed: P }), [[R, true], [P, false]]); assert.deepEqual(of({ worked: `${R},${P}` }), [[R, true], [P, true]]); assert.deepEqual(of({ worked: [R], failed: [R] }), [[R, 'both']]); assert.deepEqual(of({ reports: [{ id: R, ok: 'yes' }, { id: P, worked: 0 }, `${BASE}/d/hn/failed`] }), [[R, true], [P, false], ['hn', false]]); assert.deepEqual(of({ reports: [{ id: R }] }), [], 'a slip without a word is no report'); const many = slipsOf({ worked: Array.from({ length: 60 }, (_, i) => `d/door-${i}`) }); assert.equal(many.slips.length, DONE.most); assert.equal(many.more, 10);
});

console.log('the node');
const { handle, VERSION } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), { memoryKv } = await import('../node/flow.mjs'), dir = mkdtempSync(join(tmpdir(), 'mare-done-')); writeFileSync(join(dir, 'sea.tsv'), '');
const fresh = (KV = memoryKv()) => { const db = createMem({ file: join(dir, 'sea.tsv'), base: BASE }), cfg = { base: BASE, kv: KV, openMemoMs: 0 }; const node = async (path, { method = 'GET', body, ip = '203.0.113.9', ua = 'some-agent/1.0', accept = 'application/json', head = false } = {}) => { const r = await handle(new Request(BASE + path, { method, headers: { accept, 'user-agent': ua, 'x-forwarded-for': ip, 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, { ...cfg, ...(head ? { head: true } : {}) }), x = await r.text(); let j = null; try { j = JSON.parse(x); } catch {} return { s: r.status, x, j, h: r.headers }; }; return { node, KV, book: async () => { const a = (await node('/adoption.json', { ua: 'MareLiberum-session/1.0' })).j; return { worked: a.reports.worked.today, failed: a.reports.failed.today, helped: a.steps.find((x) => x.step === 'first_benefit').today }; }, post: (body, o = {}) => node('/done', { method: 'POST', body, ...o }) }; };
const GOALS = ['latest version of react', 'latest version of vue', 'latest version of zod', 'latest version of express', 'latest version of lodash', 'latest version of chalk', 'latest version of axios'];
const ask = async (W, g, o) => (await W.node(`/api/v1/sonar?goal=${encodeURIComponent(g)}&fmt=compact`, o)).j.route_id;
await proof('ten slips in one call are ten results and one session; a second call from there adds nothing', async () => {
  const W = fresh(), ids = []; for (const g of GOALS) ids.push(await ask(W, g)); const lay = async (q, to) => (await W.node(`/lay?q=${encodeURIComponent(q)}&to=${encodeURIComponent(to)}`, { ip: '198.51.100.9' })).j.path.id, a = await lay('parse a scanned invoice', 'https://example.com/ocr'), b = await lay('find a train to rome', 'https://example.org/train'); const r = await W.post({ worked: [...ids, a], failed: [b, 'd/hn'] }); assert.equal(r.s, 200, r.x); assert.equal(r.j.taken, 10); assert.equal(r.j.counted, 10, r.x); let n = await W.book(); assert.deepEqual(n, { worked: 8, failed: 2, helped: 1 });
  const again = await W.post({ worked: [...ids, a], failed: [b, 'd/hn'] }); assert.equal(again.j.counted, 0); assert.match(again.j.reports[0].note, /already/); n = await W.book(); assert.deepEqual(n, { worked: 8, failed: 2, helped: 1 }); assert.equal((await W.node('/sonar/stats.json')).j.today.worked, 7); assert.equal((await W.node('/stay.json')).j.today.reports_at_the_end, 10);
});
await proof('each slip moves the book of its kind: the path grows and shrinks, the door carries the report, the one who laid a path does not confirm it', async () => {
  const W = fresh(); await ask(W, GOALS[0]); const p = (await W.node('/lay?q=parse+a+scanned+invoice&to=https://example.com/ocr', { ip: '198.51.100.9' })).j.path; const own = await W.post({ worked: [p.id] }, { ip: '198.51.100.9' }); assert.equal(own.j.counted, 0); assert.match(own.j.reports[0].note, /another agent has to confirm/); assert.equal((await W.post({ worked: [p.id] })).j.counted, 1); const q = (await W.node('/brain?q=parse+a+scanned+invoice')).j; assert.equal(q.paths[0].worked, 1); assert.equal((await W.post({ failed: [`${BASE}/rate/${p.id}?worked=0`] }, { ip: '192.0.2.44' })).j.counted, 1); assert.equal((await W.node('/brain?q=parse+a+scanned+invoice')).j.paths[0].failed, 1);
  const g = await W.node('/done?worked=d/exact-npm&failed=d/hn', { ip: '192.0.2.45' }); assert.equal(g.j.counted, 2, g.x); const none = await W.post({ worked: ['sonar_ffffffffffffffffffff', 'ffffffffffffff', 'no/such-tool'] }); assert.equal(none.j.counted, 0); assert.equal(none.j.reports.length, 3); for (const x of none.j.reports) assert.ok(x.note);
});
await proof('a ticket of this morning counts for its session also after the node was started again', async () => { const KV = memoryKv(), A = fresh(KV), id = await ask(A, GOALS[0]); const B = fresh(KV); const r = await B.post({ worked: [id] }); assert.equal(r.j.counted, 1); assert.equal((await B.book()).worked, 1); assert.equal((await B.book()).helped, 1); });
await proof('the sea itself, its house agent, crawlers, checkers, a browser and a HEAD are read and counted nowhere; both ways counts not at all', async () => {
  const W = fresh(), id = await ask(W, GOALS[0]); for (const ua of ['MareLiberum-session/1.0', 'Angel/1.0', 'GPTBot/1.2', 'mcp-directory-check/1.0', 'Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0']) { const r = await W.post({ worked: [id] }, { ua }); assert.equal(r.j.counted, 0, ua); } assert.equal((await W.node(`/done?worked=${id}`, { head: true })).j.counted, 0); assert.equal((await W.post({ worked: [id], failed: [id] })).j.counted, 0); assert.deepEqual(await W.book(), { worked: 0, failed: 0, helped: 0 }); assert.equal((await W.post({ worked: [id] })).j.counted, 1, 'the ticket is still good for who asked');
});
await proof('words sent along are not kept; no slip at all explains itself; the door stands beside the other free ways, with nothing to sell', async () => {
  const W = fresh(), id = await ask(W, GOALS[0]); const r = await W.post({ worked: [id], note: 'the secret plan of anna', reports: [{ id: 'd/hn', ok: true, note: 'anna likes it' }] }); assert.equal(r.j.counted, 2); assert.ok(!r.x.includes('anna')); for (const k of W.KV.keys()) assert.ok(!JSON.stringify(await W.KV.get(k)).includes('anna'), k); const h = await W.node('/done'); assert.equal(h.j.format, DONE.format); assert.match(h.j.sends, /nothing else/); assert.equal((await W.post({ worked: ['what a nice day'] })).s, 400); assert.equal((await W.node('/done', { method: 'DELETE' })).s, 405); assert.ok(!r.h.get('x-mare-next')); assert.equal((await doneAnswer('/other', new URLSearchParams(), {})), null); assert.ok(VERSION);
});
rmSync(dir, { recursive: true, force: true });

console.log(`\n${passed} proofs held, ${failed} failed`);
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['said both ways and counted', 'node/done.mjs', 'if (had.ok !== v) had.both = true;', ''],
    ['no end to the slips', 'node/done.mjs', 'if (got.size >= DONE.most) { more++; return; }', ''],
    ['own calls counted', 'node/done.mjs', 'if (!o.counts || o.crawler || o.head)', 'if (false)'],
    ['the crowd under browser names counted', 'node/core.mjs', 'counts = working && who.name !== SCRIPT.name', 'counts = !!ctx.work || who.name === SCRIPT.name'],
    ['a ticket lost over a restart', 'node/core.mjs', 'if (sure && key && !book.asked(key)) book.call(key, null, false);', ''],
    ['the session not told', 'node/core.mjs', "book.outcome(ok ? 'worked' : 'failed', key); };", '};'],
    ['a no that counts as yes', 'node/done.mjs', 'for (const x of list(a.failed)) put(x, false);', 'for (const x of list(a.failed)) put(x, true);'],
    ['a door that is not told', 'node/core.mjs', 'const r = await sea.doorRate(id, ok, {}, ctx); return', 'const r = null; return'],
  ];
  const d2 = mkdtempSync(join(tmpdir(), 'mare-done-ctl-')); cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|goldmine|film)([\\/]|$)/.test(src) });
  for (const [name, f, from, to] of CONTROLS) {
    const fp = join(d2, f), txt = readFileSync(fp, 'utf8'); if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
    writeFileSync(fp, txt.replace(from, () => to)); const r = spawnSync(process.execPath, [join(d2, 'tools/done-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }), broke = (`${r.stdout}${r.stderr}`.match(/(?:^|\n) {2}FAIL /g) || []).length; writeFileSync(fp, txt);
    if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); } else { missed++; console.log(`  FAIL not caught: ${name}`); }
  }
  rmSync(d2, { recursive: true, force: true }); console.log(`\n${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
