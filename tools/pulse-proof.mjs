// Mare Liberum · proof of the node's own pulse (3.162.1, Lotse-Werft 1: the node hung nine times in one night and nothing told
// why). It proves, without the network and with a clock of its own:
//   loop     a beat that comes late by 5 s or more is a stall; one that comes late by less is not, but the longest lateness of
//            the day is kept either way; the counts begin again when the UTC day turns
//   heap     the heap used, its limit and the highest use of the day are read in whole megabytes; a heap that cannot be read
//            reads as nothing and breaks nothing
//   keep     once a minute, and at once after a stall, one small file holds whole numbers and a day, nothing else; the next node
//            reads it: the heap and the longest stall the last node saw before it ended, one more start of the same day
//   shape    a file that is not the pulse's own (not JSON, another version, words for numbers) reads as nothing
//   leaf     it imports nothing of the sea; its timer does not hold the node open
//   outside  (since 3.162.2) the memory outside the heap: rss, external, array buffers and the highest rss of the day in whole
//            megabytes; the state on disk: its names, the size of its last copy and how long that copy took (node/disk.mjs
//            measures each copy); what cannot be read reads as nothing; the next node reads the rss the last one saw
//   holders  (since 3.162.3) who holds the buffers: the sea's text, the table of countries and the shelf as their caller sizes
//            them, the rest beyond them (never below nothing), the buffers right after the start and those the last node
//            held; a file kept as gzip is sized from its last four bytes, exactly, without reading it
//   end      (since 3.162.3) a node asked to stop says so in its file, every later write keeps the word; the next node reads 1
//            after such a node, 0 after one that was killed without a word, nothing after a file older than the word
//   why      (since 3.197) a node that ends says why as a number: 1 a SIGTERM, 2 a SIGINT, 3 an error nobody caught; the
//            first cause stays; a running node and one that was not told write none; the next node reads it, 0 after a node
//            that said it was ending but not why, nothing after one killed without a word; the promises that failed unheard
//            are counted since the start; serve.mjs names the cause before the end and counts each failed promise
//   pace     (since 3.197) node/disk.mjs times the reading at the start and counts the copies of one UTC day with the
//            longest of them; the pulse shows them only for its own day (none today: 0 copies, no longest), nothing without a
//            state on disk, and the minute of the UTC day at which the longest wait of the loop began (not when it ended); a
//            new day begins without one
//   day      (since 3.208) the file also carries what the nodes of the same UTC day saw together (today_all): the next node
//            goes on from it (stalls and copies added up; the longest wait with its minute, the highest heap and rss and the
//            longest copy as the highest), its own numbers stay its own; a file of another day carries nothing and the day of
//            all nodes begins again when the day turns in a running node; a file older than 3.208 carries its own node; words
//            and broken numbers read as nothing
//   families (since 3.163.1) each copy of the state counts the names it holds by family (the part before the first colon),
//            also those it leaves to another memory or does not write, never those that have ended; the pulse shows the six
//            largest by a plain word of the code (never one that reads like money or an address), how many families there are,
//            how large the largest is, and how many answers the shelf holds; nothing before the first copy
//   node     /status.json counts gain the pulse of a node that has one, as whole numbers and no address; a node without one
//            answers exactly as before; serve.mjs gives the node that serves its pulse, kept beside the state on disk, and
//            what that state holds
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/pulse-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const { createPulse, parsePulse, PULSE, textBytes, familiesOf, whyOf, END_WHY, allOf, DAY_ALL } = await imp('pulse.mjs');

const MB = 1048576;
const dir = mkdtempSync(join(tmpdir(), 'mare-pulse-'));
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
// a clock of the proof's own and a heap it sets
const clock = (iso) => { let t = Date.parse(iso); return { now: () => t, go: (ms) => { t += ms; return t; }, at: (s) => { t = Date.parse(s); return t; } }; };
// memory outside the heap that the proof sets (rss, external, array buffers in megabytes)
const usageOf = (rss, external = 40, buffers = 12) => { const u = { rss: rss * MB, external: external * MB, arrayBuffers: buffers * MB }; return { set: (r) => { u.rss = r * MB; }, usage: () => ({ ...u, heapUsed: 1, heapTotal: 1 }) }; };
const heapOf = (used, limit = 2048) => { const h = { used: used * MB, limit: limit * MB }; return { set: (u) => { h.used = u * MB; }, heap: () => ({ used_heap_size: h.used, heap_size_limit: h.limit }) }; };
const wholeOrNull = (c) => { for (const [k, v] of Object.entries(c)) assert.ok(v === null || Number.isInteger(v), `${k}: ${v}`); };

console.log('loop');
await proof('a beat late by 5 s or more is a stall; one late by less is not, but the longest lateness is kept', async () => {
  const c = clock('2026-12-09T05:00:00Z'), h = heapOf(1500), p = createPulse({ now: c.now, heap: h.heap, timers: false });
  for (let i = 0; i < 5; i++) { c.go(1000); assert.equal(p.beat(), 0); }
  assert.equal(p.counts().loop_stalls_today, 0); assert.equal(p.counts().loop_longest_ms_today, 0);
  c.go(1000 + 4999); assert.equal(p.beat(), 4999); assert.equal(p.counts().loop_stalls_today, 0, '4.999 s late is not a stall'); assert.equal(p.counts().loop_longest_ms_today, 4999);
  c.go(1000 + 5000); p.beat(); assert.equal(p.counts().loop_stalls_today, 1, '5 s late is a stall');
  c.go(1000 + 73_000); p.beat(); assert.equal(p.counts().loop_stalls_today, 2); assert.equal(p.counts().loop_longest_ms_today, 73_000);
  c.go(1000 + 6000); p.beat(); assert.equal(p.counts().loop_stalls_today, 3); assert.equal(p.counts().loop_longest_ms_today, 73_000, 'the longest stays the longest');
  assert.equal(PULSE.stallMs, 5000); assert.equal(PULSE.everyMs, 1000); assert.equal(PULSE.keepMs, 60_000);
});
await proof('the counts of the day begin again when the UTC day turns; the start of this node lies on the day before', async () => {
  const c = clock('2026-12-08T23:59:00Z'), h = heapOf(1500), p = createPulse({ now: c.now, heap: h.heap, timers: false });
  c.go(1000 + 9000); p.beat(); h.set(1900); c.go(1000); p.beat();
  assert.deepEqual([p.counts().loop_stalls_today, p.counts().loop_longest_ms_today, p.counts().node_heap_peak_mb_today, p.counts().node_starts_today], [1, 9000, 1900, 1]);
  h.set(1600); while (c.now() < Date.parse('2026-12-09T00:00:02Z')) { c.go(1000); p.beat(); }
  const n = p.counts(); assert.equal(n.loop_stalls_today, 0); assert.equal(n.node_starts_today, 0); assert.equal(n.node_heap_peak_mb_today, 1600);
  assert.equal(n.loop_longest_ms_today, 0, 'the longest of the new day begins at nothing');
});

console.log('heap');
await proof('the heap used, its limit and the highest use of the day, in whole megabytes', async () => {
  const c = clock('2026-12-09T05:00:00Z'), h = heapOf(1400, 2096), p = createPulse({ now: c.now, heap: h.heap, timers: false });
  h.set(1987.4); c.go(1000); p.beat(); h.set(1700.6); c.go(1000); p.beat();
  const n = p.counts(); assert.equal(n.node_heap_used_mb, 1701); assert.equal(n.node_heap_limit_mb, 2096); assert.equal(n.node_heap_peak_mb_today, 1987); wholeOrNull(n);
  c.go(5 * 60_000 + 30_000); assert.equal(p.counts().node_up_minutes, 5);
});
await proof('a heap that cannot be read reads as nothing and breaks nothing', async () => {
  const c = clock('2026-12-09T05:00:00Z'), p = createPulse({ now: c.now, heap: () => { throw new Error('no heap'); }, timers: false });
  c.go(1000); assert.equal(p.beat(), 0); const n = p.counts(); assert.equal(n.node_heap_used_mb, null); assert.equal(n.node_heap_limit_mb, null); wholeOrNull(n);
});
await proof('without a heap given, the real one of this process is read (a limit above the use)', async () => {
  const p = createPulse({ timers: false }); const n = p.counts(); assert.ok(n.node_heap_used_mb > 0 && n.node_heap_limit_mb > n.node_heap_used_mb, JSON.stringify(n));
});

console.log('keep');
await proof('once a minute one small file: whole numbers and a day, nothing else', async () => {
  const file = join(dir, 'a.json'), c = clock('2026-12-09T05:00:00Z'), h = heapOf(1500), p = createPulse({ file, now: c.now, heap: h.heap, usage: usageOf(2310).usage, timers: false });
  for (let i = 0; i < 59; i++) { c.go(1000); p.beat(); }
  assert.ok(!existsSync(file), 'not before a minute');
  h.set(1950); c.go(1000); p.beat(); assert.ok(existsSync(file), 'after a minute');
  const j = JSON.parse(readFileSync(file, 'utf8'));
  assert.deepEqual(Object.keys(j), ['v', 'at', 'day', 'heap_used_mb', 'heap_limit_mb', 'stalls', 'longest_ms', 'starts', 'rss_mb', 'buffers_mb', 'ended', 'today_all']);
  assert.deepEqual({ ...j, at: '<at>' }, { v: 1, at: '<at>', day: '2026-12-09', heap_used_mb: 1950, heap_limit_mb: 2048, stalls: 0, longest_ms: 0, starts: 1, rss_mb: 2310, buffers_mb: 12, ended: 0, today_all: { stalls: 0, longest_ms: 0, longest_minute: null, heap_peak_mb: 1950, rss_peak_mb: 2310, saves: null, save_ms_max: null } });
  assert.deepEqual(Object.keys(j.today_all), [...DAY_ALL]);
  assert.ok(readFileSync(file).length < 400, 'small');
});
await proof('a stall is written down at once, without waiting for the minute', async () => {
  const file = join(dir, 'b.json'), c = clock('2026-12-09T05:00:00Z'), h = heapOf(2010), p = createPulse({ file, now: c.now, heap: h.heap, timers: false });
  c.go(1000 + 12_000); p.beat(); const j = JSON.parse(readFileSync(file, 'utf8')); assert.equal(j.stalls, 1); assert.equal(j.longest_ms, 12_000); assert.equal(j.heap_used_mb, 2010);
});
await proof('the next node reads what the last one saw before it ended, and counts one more start of the same day', async () => {
  const file = join(dir, 'c.json'), c = clock('2026-12-09T05:00:00Z'), h = heapOf(1500);
  const a = createPulse({ file, now: c.now, heap: h.heap, timers: false });
  h.set(2031); c.go(1000 + 20_000); a.beat(); // a stall, then the node hangs and is started again
  c.go(90_000); h.set(1300);
  const b = createPulse({ file, now: c.now, heap: h.heap, timers: false }), n = b.counts();
  assert.equal(n.node_heap_before_start_mb, 2031); assert.equal(n.loop_longest_ms_before_start, 20_000); assert.equal(n.node_starts_today, 2);
  assert.equal(n.loop_stalls_today, 0, 'the new node counts its own stalls'); assert.equal(n.node_heap_used_mb, 1300);
  c.go(60_000); b.beat(); const c2 = createPulse({ file, now: c.now, heap: h.heap, timers: false }); assert.equal(c2.counts().node_starts_today, 3);
});
await proof('a file of another day: the first start of today, and still what the last node saw', async () => {
  const file = join(dir, 'd.json');
  writeFileSync(file, JSON.stringify({ v: 1, at: '2026-12-08T23:58:00.000Z', day: '2026-12-08', heap_used_mb: 1999, heap_limit_mb: 2048, stalls: 4, longest_ms: 81_000, starts: 7 }));
  const c = clock('2026-12-09T00:01:00Z'), p = createPulse({ file, now: c.now, heap: heapOf(1200).heap, timers: false }), n = p.counts();
  assert.equal(n.node_starts_today, 1); assert.equal(n.node_heap_before_start_mb, 1999); assert.equal(n.loop_longest_ms_before_start, 81_000);
});
await proof('without a file nothing is kept and nothing is read; a file that cannot be written breaks nothing', async () => {
  const c = clock('2026-12-09T05:00:00Z'), p = createPulse({ now: c.now, heap: heapOf(1500).heap, timers: false });
  c.go(70_000); p.beat(); assert.equal(p.keep(), false); assert.equal(p.counts().node_heap_before_start_mb, null); assert.equal(p.counts().node_starts_today, 1);
  const q = createPulse({ file: join(dir, 'no', 'such', 'folder', 'p.json'), now: c.now, heap: heapOf(1500).heap, timers: false });
  c.go(70_000); assert.equal(q.beat(), 69_000); assert.equal(q.keep(), false);
});

console.log('shape');
await proof('a file that is not the pulse\'s own reads as nothing', async () => {
  const good = { v: 1, at: '2026-12-09T04:00:00.000Z', day: '2026-12-09', heap_used_mb: 1900, heap_limit_mb: 2048, stalls: 2, longest_ms: 9000, starts: 3 };
  assert.deepEqual(parsePulse(JSON.stringify(good)), { at: good.at, day: good.day, heap_used_mb: 1900, heap_limit_mb: 2048, stalls: 2, longest_ms: 9000, starts: 3, rss_mb: null, buffers_mb: null, ended: null }, 'a file of 3.162.1 (no rss) still reads');
  assert.equal(parsePulse(JSON.stringify({ ...good, rss_mb: 2480 })).rss_mb, 2480); assert.equal(parsePulse(JSON.stringify({ ...good, rss_mb: '2.4 GB' })).rss_mb, null);
  for (const bad of ['', 'not json', '[]', 'null', JSON.stringify({ ...good, v: 2 }), JSON.stringify({ ...good, day: 'today' }), JSON.stringify({ ...good, at: 'soon' })]) assert.equal(parsePulse(bad), null, bad);
  const words = parsePulse(JSON.stringify({ ...good, heap_used_mb: '1900 MB', stalls: -1, longest_ms: 1.5, starts: 'many' }));
  assert.deepEqual([words.heap_used_mb, words.stalls, words.longest_ms, words.starts], [null, 0, 0, 0]);
  const file = join(dir, 'e.json'); writeFileSync(file, '{"v":1,"day":"2026-12-09"'); const p = createPulse({ file, now: () => Date.parse('2026-12-09T05:00:00Z'), heap: heapOf(1500).heap, timers: false });
  assert.equal(p.counts().node_heap_before_start_mb, null); assert.equal(p.counts().node_starts_today, 1);
});

console.log('outside');
await proof('outside the heap: rss, external and array buffers in whole megabytes, and the highest rss of the day', async () => {
  const c = clock('2026-12-09T05:00:00Z'), u = usageOf(1824.4, 61.6, 30.2), p = createPulse({ now: c.now, heap: heapOf(700).heap, usage: u.usage, timers: false });
  u.set(2507.2); c.go(1000); p.beat(); u.set(2141); c.go(1000); p.beat();
  const n = p.counts(); assert.equal(n.node_rss_mb, 2141); assert.equal(n.node_rss_peak_mb_today, 2507); assert.equal(n.node_external_mb, 62); assert.equal(n.node_array_buffers_mb, 30); wholeOrNull(n);
  assert.equal(n.node_heap_used_mb, 700, 'the heap stays apart from the rss');
  u.set(1900); while (c.now() < Date.parse('2026-12-09T23:59:59Z')) c.go(3_600_000);
  c.go(2000); p.beat(); assert.equal(p.counts().node_rss_peak_mb_today, 1900, 'the highest rss of a new day begins again');
});
await proof('memory that cannot be read reads as nothing and breaks nothing; without usage given the real rss of this process is read', async () => {
  const c = clock('2026-12-09T05:00:00Z'), p = createPulse({ now: c.now, heap: heapOf(700).heap, usage: () => { throw new Error('no usage'); }, timers: false });
  c.go(1000); assert.equal(p.beat(), 0); const n = p.counts(); assert.equal(n.node_rss_mb, null); assert.equal(n.node_external_mb, null); assert.equal(n.node_array_buffers_mb, null); wholeOrNull(n);
  const r = createPulse({ timers: false }).counts(); assert.ok(r.node_rss_mb > 0 && r.node_rss_mb >= r.node_heap_used_mb, JSON.stringify(r));
});
await proof('the state on disk: its names, the size of its last copy in megabytes and how long that copy took; none without one', async () => {
  const c = clock('2026-12-09T05:00:00Z'); let st = { names: 812_345, bytes: 734.6 * MB, ms: 41_250 };
  const p = createPulse({ now: c.now, heap: heapOf(700).heap, usage: usageOf(2300).usage, state: () => st, timers: false });
  let n = p.counts(); assert.deepEqual([n.state_names, n.state_file_mb, n.state_save_ms], [812_345, 735, 41_250]);
  st = { names: 900_000 }; n = p.counts(); assert.deepEqual([n.state_names, n.state_file_mb, n.state_save_ms], [900_000, null, null], 'before the first copy: names only');
  st = { names: 'many', bytes: -1, ms: 1.5 }; n = p.counts(); assert.deepEqual([n.state_names, n.state_file_mb, n.state_save_ms], [null, null, null], 'words and broken numbers read as nothing');
  const q = createPulse({ now: c.now, heap: heapOf(700).heap, state: () => { throw new Error('no state'); }, timers: false }).counts(); assert.deepEqual([q.state_names, q.state_file_mb, q.state_save_ms], [null, null, null]);
  const r = createPulse({ now: c.now, heap: heapOf(700).heap, timers: false }).counts(); assert.deepEqual([r.state_names, r.state_file_mb, r.state_save_ms], [null, null, null], 'no state on disk');
});
await proof('the next node reads the rss the last one saw before it ended', async () => {
  const file = join(dir, 'f.json'), c = clock('2026-12-09T05:00:00Z'), u = usageOf(2507);
  const a = createPulse({ file, now: c.now, heap: heapOf(700).heap, usage: u.usage, timers: false }); c.go(1000 + 30_000); a.beat();
  u.set(1824); c.go(90_000); const b = createPulse({ file, now: c.now, heap: heapOf(650).heap, usage: u.usage, timers: false }).counts();
  assert.equal(b.node_rss_before_start_mb, 2507); assert.equal(b.node_rss_mb, 1824); assert.equal(b.node_heap_before_start_mb, 700);
});
await proof('node/disk.mjs: each copy of the state says how long it took and how large it is', async () => {
  const { diskKv } = await imp('disk.mjs'), f = join(dir, 'state', 'sea.ndjson'), d = diskKv(f, { everyMs: 3_600_000 }); await d.ready;
  for (let i = 0; i < 600; i++) await d.set(`k:${i}`, { i, s: 'x'.repeat(100) }, 3600);
  assert.equal(d.state().lastSave, null, 'no copy yet'); assert.equal(d.state().names, 600);
  await d.save(); const s = d.state().lastSave;
  assert.equal(s.names, 600); assert.ok(Number.isInteger(s.ms) && s.ms >= 0, `ms ${s.ms}`); assert.equal(s.bytes, readFileSync(f).length, 'the size of the copy on disk');
  await d.close();
});

console.log('pace');
await proof('node/disk.mjs: the reading at the start is timed; the copies of one UTC day are counted with the longest, a new day begins again', async () => {
  const { diskKv } = await imp('disk.mjs'), f = join(dir, 'pace', 'sea.ndjson');
  const c = clock('2026-12-11T23:50:00Z');
  const a = diskKv(f, { everyMs: 3_600_000, now: c.now }); assert.equal(a.state().pace, null, 'no copy yet');
  await a.ready; assert.ok(Number.isInteger(a.state().loadMs) && a.state().loadMs >= 0, `loadMs ${a.state().loadMs}`);
  // a large first copy (names that end in 200 s) and a small second one after they ended: the second is faster
  for (let i = 0; i < 40_000; i++) await a.set(`big:${i}`, { i, s: 'x'.repeat(1000) }, 200);
  for (let i = 0; i < 300; i++) await a.set(`k:${i}`, { i, s: 'x'.repeat(200) }, 86_400);
  await a.save(); const first = a.state().lastSave.ms; let pc = a.state().pace;
  assert.deepEqual([pc.day, pc.saves, pc.slowest], ['2026-12-11', 1, first]);
  c.go(300_000); await a.save(); pc = a.state().pace; assert.equal(a.state().lastSave.names, 300);
  assert.ok(a.state().lastSave.ms < first, `the second copy is faster (${a.state().lastSave.ms} < ${first} ms)`);
  assert.equal(pc.saves, 2, 'each copy of the day counts'); assert.equal(pc.slowest, first, 'the longest stays the longest');
  c.go(300_000); await a.save(); pc = a.state().pace; assert.deepEqual([pc.day, pc.saves, pc.slowest], ['2026-12-12', 1, a.state().lastSave.ms], 'a new UTC day begins at its first copy');
  await a.close();
  const b = diskKv(f, { everyMs: 3_600_000, now: c.now }); assert.equal(await b.ready, 300); assert.ok(Number.isInteger(b.state().loadMs), 'the next node times its reading as well'); await b.close();
});
await proof('the pulse shows the copies of its own day and their longest, the reading at the start; none today reads 0 and nothing', async () => {
  const c = clock('2026-12-11T09:00:00Z'); let st = { names: 170_000, loadMs: 8123, pace: { day: '2026-12-11', saves: 41, slowest: 10_346 } };
  const p = createPulse({ now: c.now, heap: heapOf(700).heap, state: () => st, timers: false });
  let k = p.counts(); assert.deepEqual([k.state_saves_today, k.state_save_ms_max_today, k.state_load_ms], [41, 10_346, 8123]); wholeOrNull(k);
  st = { ...st, pace: { day: '2026-12-10', saves: 900, slowest: 99_000 } }; k = p.counts();
  assert.deepEqual([k.state_saves_today, k.state_save_ms_max_today], [0, null], 'the copies of yesterday are not today');
  st = { names: 1 }; k = p.counts(); assert.deepEqual([k.state_saves_today, k.state_save_ms_max_today, k.state_load_ms], [0, null, null], 'before the first copy');
  st = { names: 1, loadMs: 'slow', pace: { day: '2026-12-11', saves: -3, slowest: 2.5 } }; k = p.counts(); assert.deepEqual([k.state_saves_today, k.state_save_ms_max_today, k.state_load_ms], [0, null, null], 'words and broken numbers read as nothing');
  c.go(15 * 3_600_000); st = { names: 1, pace: { day: '2026-12-11', saves: 41, slowest: 10_346 } }; k = p.counts(); assert.deepEqual([k.state_saves_today, k.state_save_ms_max_today], [0, null], 'the day turned for the pulse');
  const q = createPulse({ now: c.now, heap: heapOf(700).heap, timers: false }).counts(); assert.deepEqual([q.state_saves_today, q.state_save_ms_max_today, q.state_load_ms], [null, null, null], 'no state on disk');
  const r = createPulse({ now: c.now, heap: heapOf(700).heap, state: () => { throw new Error('no state'); }, timers: false }).counts(); assert.deepEqual([r.state_saves_today, r.state_save_ms_max_today, r.state_load_ms], [0, null, null]);
});
await proof('the minute of the UTC day at which the longest wait of the loop began, not when it ended; a new day begins without one', async () => {
  // beats on time, once a second, up to a moment
  const run = (p, c, iso) => { while (c.now() + 1000 <= Date.parse(iso)) { c.go(1000); p.beat(); } };
  const c = clock('2026-12-11T00:00:00Z'), p = createPulse({ now: c.now, heap: heapOf(700).heap, timers: false });
  run(p, c, '2026-12-11T00:03:00Z'); assert.equal(p.counts().loop_longest_minute_today, null, 'no late beat yet');
  c.go(1000 + 71_000); assert.equal(p.beat(), 71_000);
  assert.equal(p.counts().loop_longest_minute_today, 3, 'the wait from 00:03:01 to 00:04:12 began in minute 3, not 4');
  run(p, c, '2026-12-11T01:00:00Z'); c.go(1000 + 30_000); p.beat(); assert.equal(p.counts().loop_longest_minute_today, 3, 'a shorter one does not take its place');
  run(p, c, '2026-12-11T03:00:00Z'); c.go(1000 + 120_000); p.beat(); assert.equal(p.counts().loop_longest_minute_today, 180, 'a longer wait later takes its place');
  wholeOrNull(p.counts());
  const d = clock('2026-12-11T23:50:00Z'), r = createPulse({ now: d.now, heap: heapOf(700).heap, timers: false });
  run(r, d, '2026-12-11T23:58:00Z'); d.go(1000 + 9000); r.beat(); assert.equal(r.counts().loop_longest_minute_today, 1438);
  run(r, d, '2026-12-12T00:00:30Z'); assert.equal(r.counts().loop_longest_minute_today, null, 'a new day begins without one');
  run(r, d, '2026-12-12T00:01:10Z'); d.go(1000 + 6000); r.beat(); assert.equal(r.counts().loop_longest_minute_today, 1);
});

console.log('day');
// beats on time, once a second, up to a moment
const onTime = (p, c, iso) => { while (c.now() + 1000 <= Date.parse(iso)) { c.go(1000); p.beat(); } };
const allNow = (k) => [k.loop_stalls_today_all, k.loop_longest_ms_today_all, k.loop_longest_minute_today_all, k.node_heap_peak_mb_today_all, k.node_rss_peak_mb_today_all, k.state_saves_today_all, k.state_save_ms_max_today_all];
await proof('a node goes on from the day of the nodes before it on the same UTC day; its own numbers stay its own', async () => {
  const file = join(dir, 'day-a.json'), c = clock('2026-12-11T09:00:00Z');
  const a = createPulse({ file, now: c.now, heap: heapOf(1900).heap, usage: usageOf(2400).usage, state: () => ({ names: 1, pace: { day: '2026-12-11', saves: 41, slowest: 10_346 } }), timers: false });
  c.go(1000 + 9000); a.beat(); // a stall of 9 s that began at 09:00:01, minute 540; a stall is written at once
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')).today_all, { stalls: 1, longest_ms: 9000, longest_minute: 540, heap_peak_mb: 1900, rss_peak_mb: 2400, saves: 41, save_ms_max: 10_346 });
  c.go(30_000); let sb = { names: 1, pace: { day: '2026-12-11', saves: 5, slowest: 4000 } };
  const b = createPulse({ file, now: c.now, heap: heapOf(800).heap, usage: usageOf(1500).usage, state: () => sb, timers: false });
  c.go(1000 + 3000); b.beat(); let k = b.counts();
  assert.deepEqual([k.loop_stalls_today, k.loop_longest_ms_today, k.node_heap_peak_mb_today, k.node_rss_peak_mb_today, k.state_saves_today, k.state_save_ms_max_today], [0, 3000, 800, 1500, 5, 4000], 'its own numbers stay its own');
  assert.deepEqual(allNow(k), [1, 9000, 540, 1900, 2400, 46, 10_346], 'the day of all nodes'); wholeOrNull(k);
  sb = { names: 1, pace: { day: '2026-12-11', saves: 7, slowest: 4000 } }; onTime(b, c, '2026-12-11T09:02:00Z');
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).today_all.saves, 48, 'the file of the second node carries both');
  c.go(10_000); k = createPulse({ file, now: c.now, heap: heapOf(700).heap, usage: usageOf(1400).usage, state: () => ({ names: 1, pace: { day: '2026-12-11', saves: 2, slowest: 3000 } }), timers: false }).counts();
  assert.deepEqual([...allNow(k), k.node_starts_today], [1, 9000, 540, 1900, 2400, 50, 10_346, 3], 'a third node goes on from both');
});
await proof('a longer wait in a later node takes the place with its own minute; a shorter one does not', async () => {
  const file = join(dir, 'day-b.json'), c = clock('2026-12-11T10:00:00Z');
  const a = createPulse({ file, now: c.now, heap: heapOf(900).heap, timers: false }); c.go(1000 + 7000); a.beat(); // minute 600
  c.go(5000); const b = createPulse({ file, now: c.now, heap: heapOf(900).heap, timers: false });
  onTime(b, c, '2026-12-11T10:10:00Z'); c.go(1000 + 6000); b.beat(); let k = b.counts(); // a shorter wait in minute 610
  assert.deepEqual([k.loop_longest_ms_today_all, k.loop_longest_minute_today_all, k.loop_stalls_today_all, k.loop_longest_minute_today], [7000, 600, 2, 610], 'a shorter wait does not take the place');
  onTime(b, c, '2026-12-11T10:30:00Z'); c.go(1000 + 20_000); b.beat(); k = b.counts();
  assert.deepEqual([k.loop_longest_ms_today_all, k.loop_longest_minute_today_all, k.loop_stalls_today_all], [20_000, 630, 3], 'a longer one does, with its minute');
});
await proof('a file of another day carries nothing; when the day turns in a running node the day of all nodes begins again', async () => {
  const file = join(dir, 'day-c.json'), c = clock('2026-12-10T23:58:00Z');
  const a = createPulse({ file, now: c.now, heap: heapOf(900).heap, state: () => ({ names: 1, pace: { day: '2026-12-10', saves: 30, slowest: 9000 } }), timers: false });
  c.go(1000 + 8000); a.beat();
  c.at('2026-12-11T00:05:00Z'); let k = createPulse({ file, now: c.now, heap: heapOf(700).heap, usage: usageOf(1300).usage, state: () => ({ names: 1, pace: { day: '2026-12-11', saves: 1, slowest: 2000 } }), timers: false }).counts();
  assert.deepEqual(allNow(k), [0, 0, null, 700, 1300, 1, 2000], 'yesterday is not carried');
  k = createPulse({ now: c.now, heap: heapOf(700).heap, usage: usageOf(1300).usage, state: () => ({ names: 1, pace: { day: '2026-12-10', saves: 900, slowest: 99_000 } }), timers: false }).counts();
  assert.deepEqual([k.state_saves_today_all, k.state_save_ms_max_today_all], [0, null], 'the copies of yesterday are not today');
  const f2 = join(dir, 'day-d.json'), d = clock('2026-12-11T23:59:00Z');
  const a2 = createPulse({ file: f2, now: d.now, heap: heapOf(900).heap, timers: false }); d.go(1000 + 6000); a2.beat();
  d.go(1000); const b2 = createPulse({ file: f2, now: d.now, heap: heapOf(600).heap, timers: false });
  assert.equal(b2.counts().loop_stalls_today_all, 1, 'the same day is carried');
  onTime(b2, d, '2026-12-12T00:00:30Z'); k = b2.counts();
  assert.deepEqual([k.loop_stalls_today_all, k.loop_longest_ms_today_all, k.loop_longest_minute_today_all], [0, 0, null], 'the day turned: the nodes before lay on the day before');
});
await proof('a file older than 3.208 carries its own node: its stalls, its longest wait without a minute, its heap and rss as last written', async () => {
  const file = join(dir, 'day-old.json'), c = clock('2026-12-11T12:00:00Z');
  writeFileSync(file, JSON.stringify({ v: 1, at: '2026-12-11T11:59:30.000Z', day: '2026-12-11', heap_used_mb: 1950, heap_limit_mb: 2048, stalls: 2, longest_ms: 7000, starts: 4, rss_mb: 2300, buffers_mb: 500, ended: 1, why: 1 }));
  const k = createPulse({ file, now: c.now, heap: heapOf(700).heap, usage: usageOf(1600).usage, state: () => ({ names: 1, pace: { day: '2026-12-11', saves: 3, slowest: 5000 } }), timers: false }).counts();
  assert.deepEqual([...allNow(k), k.node_starts_today], [2, 7000, null, 1950, 2300, 3, 5000, 5]);
});
await proof('words and broken numbers in the day of the nodes before read as nothing; a minute past the day is no minute', async () => {
  const file = join(dir, 'day-bad.json'), c = clock('2026-12-11T13:00:00Z'), head = { v: 1, at: '2026-12-11T12:59:30.000Z', day: '2026-12-11', heap_used_mb: 900, heap_limit_mb: 2048, stalls: 0, longest_ms: 0, starts: 1, rss_mb: 1000, buffers_mb: 1, ended: 0 };
  writeFileSync(file, JSON.stringify({ ...head, today_all: { stalls: 'many', longest_ms: 8000, longest_minute: 5000, heap_peak_mb: 1.5, rss_peak_mb: null, saves: '41', save_ms_max: 3000 } }));
  const k = createPulse({ file, now: c.now, heap: heapOf(700).heap, usage: usageOf(1600).usage, state: () => ({ names: 1, pace: { day: '2026-12-11', saves: 2, slowest: 1000 } }), timers: false }).counts();
  assert.deepEqual(allNow(k), [0, 8000, null, 700, 1600, 2, 3000]); wholeOrNull(k);
  assert.deepEqual(allOf(JSON.stringify({ ...head, today_all: { stalls: 3, longest_ms: -5, longest_minute: 12, heap_peak_mb: 900, rss_peak_mb: 1000, saves: 4, save_ms_max: 2.5 } })), { day: '2026-12-11', stalls: 3, longest_ms: null, longest_minute: 12, heap_peak_mb: 900, rss_peak_mb: 1000, saves: 4, save_ms_max: null });
  assert.equal(allOf('not json'), null); assert.equal(allOf(JSON.stringify({ ...head, v: 2, today_all: {} })), null, 'not the pulse\'s own');
  assert.deepEqual(DAY_ALL, ['stalls', 'longest_ms', 'longest_minute', 'heap_peak_mb', 'rss_peak_mb', 'saves', 'save_ms_max']);
});

console.log('holders');
await proof('the known holders of buffers in whole megabytes, and the rest beyond them', async () => {
  const c = clock('2026-12-09T09:00:00Z'), u = usageOf(1973, 578, 560), w = { sea: 487 * MB, geo: 31 * MB, shelf: 12 * MB };
  const p = createPulse({ now: c.now, heap: heapOf(803).heap, usage: u.usage, owners: () => w, timers: false }), k = p.counts();
  assert.deepEqual([k.buffers_sea_mb, k.buffers_geo_mb, k.buffers_shelf_mb, k.buffers_rest_mb], [487, 31, 12, 30]);
  w.shelf = 40 * MB; assert.equal(p.counts().buffers_rest_mb, 2, 'the shelf is read at each reading');
  w.sea = 900 * MB; assert.equal(p.counts().buffers_rest_mb, 0, 'the rest is never below nothing');
  w.geo = undefined; w.sea = 487 * MB; w.shelf = 12 * MB; const g = p.counts(); assert.equal(g.buffers_geo_mb, null, 'a holder that is not there reads as nothing'); assert.equal(g.buffers_rest_mb, 61);
  wholeOrNull(k); wholeOrNull(g);
});
await proof('a pulse without holders, or with holders that cannot be read, says nothing about them', async () => {
  const c = clock('2026-12-09T09:00:00Z'), u = usageOf(1973, 578, 560);
  const a = createPulse({ now: c.now, heap: heapOf(803).heap, usage: u.usage, timers: false }).counts();
  assert.deepEqual([a.buffers_sea_mb, a.buffers_geo_mb, a.buffers_shelf_mb, a.buffers_rest_mb], [null, null, null, null]);
  const b = createPulse({ now: c.now, heap: heapOf(803).heap, usage: u.usage, owners: () => { throw new Error('no holders'); }, timers: false }).counts();
  assert.deepEqual([b.buffers_sea_mb, b.buffers_geo_mb, b.buffers_shelf_mb], [null, null, null]); assert.equal(b.buffers_rest_mb, 560, 'unknown holders hold nothing known');
});
await proof('the buffers right after the start are kept; the next node reads the buffers the last one held', async () => {
  const file = join(dir, 'b.json'), c = clock('2026-12-09T09:00:00Z'), u = usageOf(1816, 550, 531);
  const a = createPulse({ file, now: c.now, heap: heapOf(666).heap, usage: u.usage, timers: false });
  const u2 = { rss: 1973 * MB, external: 578 * MB, arrayBuffers: 560 * MB }; u.usage = () => ({ ...u2 }); // the same pulse cannot see it; a new one can
  assert.equal(a.counts().node_array_buffers_start_mb, 531); assert.equal(a.counts().node_array_buffers_mb, 531);
  const a2 = createPulse({ file, now: c.now, heap: heapOf(666).heap, usage: () => ({ ...u2 }), timers: false }); c.go(1000 + 60_000); a2.beat();
  assert.equal(a2.counts().node_array_buffers_start_mb, 560);
  const kept = JSON.parse(readFileSync(file, 'utf8')); assert.equal(kept.buffers_mb, 560); assert.deepEqual(Object.keys(kept).sort(), ['at', 'buffers_mb', 'day', 'ended', 'heap_limit_mb', 'heap_used_mb', 'longest_ms', 'rss_mb', 'stalls', 'starts', 'today_all', 'v']);
  c.go(30_000); const b = createPulse({ file, now: c.now, heap: heapOf(640).heap, usage: usageOf(1700, 540, 524).usage, timers: false }).counts();
  assert.equal(b.node_array_buffers_before_start_mb, 560); assert.equal(b.node_array_buffers_start_mb, 524);
});
await proof('textBytes: the size of a file, or of a gzip file once read, from its last four bytes; nothing when there is none', async () => {
  const plain = join(dir, 'plain.tsv'), body = Buffer.alloc(300_000, 97); writeFileSync(plain, body); assert.equal(textBytes(plain), 300_000);
  const gz = join(dir, 'table.bin.gz'); writeFileSync(gz, gzipSync(Buffer.alloc(1_234_567, 7))); assert.equal(textBytes(gz), 1_234_567, 'a file named .gz');
  const only = join(dir, 'sea2.tsv'); writeFileSync(`${only}.gz`, gzipSync(Buffer.from('a\tb\tc\n'.repeat(50_000)))); assert.equal(textBytes(only), 'a\tb\tc\n'.length * 50_000, 'only <file>.gz is there');
  assert.equal(textBytes(join(dir, 'nothing.tsv')), null); assert.equal(textBytes(''), null); assert.equal(textBytes(null), null);
  const short = join(dir, 'short.gz'); writeFileSync(short, Buffer.from('xx')); assert.equal(textBytes(short), null, 'too short to be gzip');
});
console.log('end');
await proof('a node asked to stop says so; the next node reads 1, and every later write keeps the word', async () => {
  const file = join(dir, 'e.json'), c = clock('2026-12-09T09:00:00Z');
  const a = createPulse({ file, now: c.now, heap: heapOf(700).heap, timers: false }); c.go(1000 + 60_000); a.beat();
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).ended, 0, 'a running node has not ended');
  assert.equal(a.end(), true); assert.equal(JSON.parse(readFileSync(file, 'utf8')).ended, 1);
  c.go(1000 + 60_000); a.beat(); assert.equal(JSON.parse(readFileSync(file, 'utf8')).ended, 1, 'a write after the word keeps it');
  c.go(5000); const b = createPulse({ file, now: c.now, heap: heapOf(650).heap, timers: false }).counts(); assert.equal(b.node_end_said_before_start, 1);
});
await proof('after a node killed without a word the next reads 0; after a file older than the word, nothing; with no file, nothing', async () => {
  const file = join(dir, 'k.json'), c = clock('2026-12-09T09:00:00Z');
  const a = createPulse({ file, now: c.now, heap: heapOf(700).heap, timers: false }); c.go(1000 + 60_000); a.beat();
  c.go(5000); assert.equal(createPulse({ file, now: c.now, heap: heapOf(650).heap, timers: false }).counts().node_end_said_before_start, 0);
  const old = join(dir, 'old.json'); writeFileSync(old, JSON.stringify({ v: 1, at: '2026-12-09T08:10:00.000Z', day: '2026-12-09', heap_used_mb: 767, heap_limit_mb: 2096, stalls: 0, longest_ms: 1920, starts: 2, rss_mb: null }));
  const o = createPulse({ file: old, now: c.now, heap: heapOf(650).heap, timers: false }).counts(); assert.equal(o.node_end_said_before_start, null); assert.equal(o.node_array_buffers_before_start_mb, null); assert.equal(o.node_heap_before_start_mb, 767);
  assert.equal(createPulse({ now: c.now, heap: heapOf(650).heap, timers: false }).counts().node_end_said_before_start, null);
  assert.equal(parsePulse(JSON.stringify({ v: 1, at: '2026-12-09T08:10:00.000Z', day: '2026-12-09', ended: 'yes' })).ended, null, 'a word for the number reads as nothing');
});

console.log('why');
await proof('a node that ends says why: the signal, or the error nobody caught; the next node reads it; the first cause stays', async () => {
  for (const [sig, n] of [['SIGTERM', 1], ['SIGINT', 2], ['uncaughtException', 3]]) {
    const file = join(dir, `w-${sig}.json`), c = clock('2026-12-11T06:58:00Z');
    const a = createPulse({ file, now: c.now, heap: heapOf(900).heap, timers: false }); c.go(1000 + 60_000); a.beat();
    assert.equal(a.cause(sig), n); assert.equal(a.end(), true);
    assert.equal(JSON.parse(readFileSync(file, 'utf8')).why, n, `${sig} is kept as ${n}`);
    c.go(5000); const b = createPulse({ file, now: c.now, heap: heapOf(650).heap, timers: false }).counts();
    assert.equal(b.node_end_said_before_start, 1); assert.equal(b.node_end_why_before_start, n, `the next node reads ${n} after ${sig}`);
  }
  const file = join(dir, 'w-first.json'), c = clock('2026-12-11T06:58:00Z'), a = createPulse({ file, now: c.now, heap: heapOf(900).heap, timers: false });
  a.cause('SIGTERM'); assert.equal(a.cause('uncaughtException'), 1, 'an error while stopping does not hide the signal'); a.end();
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).why, 1); assert.equal(a.cause('SIGHUP'), 1);
  const u = createPulse({ file: join(dir, 'w-none.json'), now: c.now, heap: heapOf(900).heap, timers: false }); assert.equal(u.cause('SIGHUP'), 0, 'a name END_WHY does not know is no cause');
  assert.deepEqual(END_WHY, { SIGTERM: 1, SIGINT: 2, uncaughtException: 3 });
});
await proof('a running node and one that was not told write no why; a cause waits for the end before it is written', async () => {
  const file = join(dir, 'w-run.json'), c = clock('2026-12-11T07:00:00Z'), a = createPulse({ file, now: c.now, heap: heapOf(900).heap, timers: false });
  a.cause('SIGTERM'); c.go(1000 + 60_000); a.beat();
  const j = JSON.parse(readFileSync(file, 'utf8')); assert.equal(j.ended, 0); assert.ok(!('why' in j), 'a running node says no why');
  assert.deepEqual(Object.keys(j), ['v', 'at', 'day', 'heap_used_mb', 'heap_limit_mb', 'stalls', 'longest_ms', 'starts', 'rss_mb', 'buffers_mb', 'ended', 'today_all']);
  const f2 = join(dir, 'w-untold.json'), b = createPulse({ file: f2, now: c.now, heap: heapOf(900).heap, timers: false }); b.end();
  const k = JSON.parse(readFileSync(f2, 'utf8')); assert.equal(k.ended, 1); assert.ok(!('why' in k), 'an end with no cause says no why');
  c.go(5000); assert.equal(createPulse({ file: f2, now: c.now, heap: heapOf(650).heap, timers: false }).counts().node_end_why_before_start, 0, 'said it was ending, not why: 0');
});
await proof('a killed node, an old file, no file read no why; a why the code does not know reads 0', async () => {
  const c = clock('2026-12-11T07:00:00Z'), file = join(dir, 'w-killed.json'), a = createPulse({ file, now: c.now, heap: heapOf(900).heap, timers: false });
  a.cause('SIGTERM'); c.go(1000 + 60_000); a.beat();
  c.go(5000); assert.equal(createPulse({ file, now: c.now, heap: heapOf(650).heap, timers: false }).counts().node_end_why_before_start, null, 'killed without a word: nothing');
  assert.equal(createPulse({ now: c.now, heap: heapOf(650).heap, timers: false }).counts().node_end_why_before_start, null, 'no file: nothing');
  const base = { v: 1, at: '2026-12-11T06:59:00.000Z', day: '2026-12-11', heap_used_mb: 893, heap_limit_mb: 2096, stalls: 0, longest_ms: 3492, starts: 1, rss_mb: 2106, buffers_mb: 540 };
  assert.equal(whyOf(JSON.stringify(base)), null, 'a file older than the word');
  assert.equal(whyOf(JSON.stringify({ ...base, ended: 0, why: 1 })), null, 'a why from a node that did not say it was ending');
  assert.equal(whyOf(JSON.stringify({ ...base, ended: 1 })), 0);
  assert.equal(whyOf(JSON.stringify({ ...base, ended: 1, why: 9 })), 0, 'a number END_WHY does not know');
  assert.equal(whyOf(JSON.stringify({ ...base, ended: 1, why: 'SIGTERM' })), 0, 'a word for the number');
  assert.equal(whyOf(JSON.stringify({ ...base, ended: 1, why: 3 })), 3);
  assert.equal(whyOf('not json'), null); assert.equal(whyOf(JSON.stringify({ ...base, v: 2, ended: 1, why: 1 })), null);
});
await proof('the promises that failed unheard are counted since the start; a new node begins at nothing', async () => {
  const file = join(dir, 'w-unh.json'), c = clock('2026-12-11T07:00:00Z'), a = createPulse({ file, now: c.now, heap: heapOf(900).heap, timers: false });
  assert.equal(a.counts().unhandled_since_start, 0); a.unhandled(); a.unhandled(); assert.equal(a.unhandled(), 3); assert.equal(a.counts().unhandled_since_start, 3);
  c.go(1000 + 60_000); a.beat(); c.go(5000); assert.equal(createPulse({ file, now: c.now, heap: heapOf(650).heap, timers: false }).counts().unhandled_since_start, 0);
});

console.log('families');
await proof('node/disk.mjs: each copy counts the names it holds by family: also skipped and short-lived ones, never ended ones', async () => {
  const { diskKv } = await imp('disk.mjs'), c = clock('2026-12-09T12:00:00Z'), f = join(dir, 'fam', 'sea.ndjson');
  const d = diskKv(f, { everyMs: 3_600_000, now: c.now, skip: (k) => k.startsWith('brain:p:') }); await d.ready;
  for (let i = 0; i < 300; i++) await d.set(`buy402:2026-12-09:${i}`, 1, 2 * 86_400);
  for (let i = 0; i < 120; i++) await d.set(`brain:p:${i}`, { i });
  for (let i = 0; i < 40; i++) await d.set(`lock:${i}`, 1, 30);
  for (let i = 0; i < 25; i++) await d.set(`gone:${i}`, 1, 5);
  await d.set('agents', ['a']);
  assert.equal(d.state().families, null, 'before the first copy nothing is counted');
  c.go(10_000); await d.save();
  assert.deepEqual(d.state().families, { buy402: 300, brain: 120, lock: 40, agents: 1 });
  assert.equal(d.state().lastSave.names, 301, 'the copy itself still leaves out what another memory keeps and what ends soon');
  await d.set('contact:x', 1); await d.save(); assert.equal(d.state().families.contact, 1, 'each copy counts anew');
  await d.close();
});
await proof('the pulse shows the six largest families by their word, how many there are and the largest; nothing before a copy', async () => {
  const c = clock('2026-12-09T12:00:00Z'); let fam = null;
  const p = createPulse({ now: c.now, heap: heapOf(700).heap, usage: usageOf(2000).usage, state: () => ({ names: 260_000, families: fam }), timers: false });
  let k = p.counts(); assert.equal(k.state_families, null); assert.equal(k.state_names_largest, null); assert.ok(!Object.keys(k).some((x) => /^state_names_(?!largest$)/.test(x)), 'no family before the first copy');
  fam = { buy402: 61_000, atlasd: 90_210, contact: 12, brain: 40_000, install: 9_000, census: 700, seen: 650, tide: 30, beat: 7 };
  k = p.counts();
  assert.deepEqual(Object.keys(k).filter((x) => /^state_names_(?!largest$)/.test(x)), ['state_names_atlasd', 'state_names_buy402', 'state_names_brain', 'state_names_install', 'state_names_census', 'state_names_seen'], 'the six largest, largest first');
  assert.equal(k.state_names_atlasd, 90_210); assert.equal(k.state_names_seen, 650); assert.equal(k.state_families, 9); assert.equal(k.state_names_largest, 90_210);
  assert.ok(!('state_names_contact' in k) && !('state_names_beat' in k), 'the smaller ones only in the number of families');
  wholeOrNull(k); assert.equal(PULSE.families, 6);
});
await proof('a family is shown only by a plain word that reads like no money and no address; the rest still counts', async () => {
  const r = familiesOf({ 'wallet': 9_000, 'tx': 8_000, 'Big': 7_000, 'a-b': 6_500, 'https': 6_000, ['x'.repeat(30)]: 5_500, 'largest': 5_200, '0day': 5_100, '': 5_050, ok: 5, sumup: 4 });
  assert.deepEqual(r.shown, { state_names_https: 6000, state_names_ok: 5 }, JSON.stringify(r.shown));
  assert.equal(r.families, 11); assert.equal(r.largest, 9_000, 'the largest is counted even when its word is not shown');
  assert.deepEqual(familiesOf({ a: 'many', b: -3, c: 1.5, d: 2 }), { shown: { state_names_d: 2 }, families: 1, largest: 2 }, 'words and broken numbers count as nothing');
  assert.deepEqual(familiesOf({}), { shown: {}, families: 0, largest: 0 }); assert.deepEqual(familiesOf(null), { shown: {}, families: null, largest: null });
  const q = createPulse({ heap: heapOf(700).heap, state: () => { throw new Error('no state'); }, timers: false }).counts(); assert.equal(q.state_families, null);
});
await proof('how many answers the shelf holds, read at each reading; nothing without holders or with a word for it', async () => {
  const w = { sea: 506 * MB, shelf: 54 * MB, entries: 4_210 }, p = createPulse({ heap: heapOf(700).heap, usage: usageOf(2000, 590, 575).usage, owners: () => w, timers: false });
  assert.equal(p.counts().shelf_entries, 4_210); w.entries = 4_399; assert.equal(p.counts().shelf_entries, 4_399);
  w.entries = 'lots'; assert.equal(p.counts().shelf_entries, null);
  assert.equal(createPulse({ heap: heapOf(700).heap, timers: false }).counts().shelf_entries, null);
  const { createShelf } = await imp('shelf.mjs'), sh = createShelf(); assert.equal(sh.state().answers, 0, 'the shelf says how many answers it holds');
});
await proof('how many answers the shelf let go since this node started, read at each reading; nothing without holders or with a word for it', async () => {
  const w = { sea: 506 * MB, shelf: 30 * MB, entries: 2_000, evicted: 8_767 }, p = createPulse({ heap: heapOf(700).heap, usage: usageOf(2000, 590, 575).usage, owners: () => w, timers: false });
  assert.equal(p.counts().shelf_evicted_since_start, 8_767); w.evicted = 9_001; assert.equal(p.counts().shelf_evicted_since_start, 9_001); assert.equal(p.counts().shelf_entries, 2_000);
  w.evicted = -1; assert.equal(p.counts().shelf_evicted_since_start, null); w.evicted = 'many'; assert.equal(p.counts().shelf_evicted_since_start, null);
  assert.equal(createPulse({ heap: heapOf(700).heap, timers: false }).counts().shelf_evicted_since_start, null);
  assert.equal(createPulse({ heap: heapOf(700).heap, owners: () => { throw new Error('no holders'); }, timers: false }).counts().shelf_evicted_since_start, null);
  const { createShelf } = await imp('shelf.mjs'), t = Date.parse('2026-12-11T06:00:00Z'), sh = createShelf({ maxAnswers: 2, now: () => t });
  const res = () => new Response('x', { status: 200, headers: { 'cache-control': 'public, s-maxage=60' } });
  for (const q of ['a', 'b', 'c', 'd']) await sh.keep(new Request(`https://mare.test/${q}`), `/${q}`, 'x', res());
  const q = createPulse({ heap: heapOf(700).heap, owners: () => { const s = sh.state(); return { shelf: s.bytes, entries: s.answers, evicted: s.evicted }; }, timers: false }).counts();
  assert.equal(q.shelf_entries, 2); assert.equal(q.shelf_evicted_since_start, 2, 'a real shelf that let two answers go says two');
});

console.log('leaf');
await proof('the leaf imports nothing of the sea and names no caller, path or address', async () => {
  const src = readFileSync(join(ROOT, 'node/pulse.mjs'), 'utf8'), imports = [...src.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
  assert.deepEqual(imports.sort(), ['node:fs', 'node:v8']);
  assert.ok(!/x-forwarded-for|req\.|url\.pathname|headers/.test(src));
});
await proof('its timer beats by itself and does not hold the node open', async () => {
  const p = createPulse({ heap: heapOf(1500).heap, everyMs: 20 }); try { assert.ok(p.timer); assert.equal(p.timer.hasRef(), false); await new Promise((r) => setTimeout(r, 120)); assert.equal(p.counts().loop_stalls_today, 0); } finally { p.stop(); }
  assert.equal(p.timer, null);
});

console.log('node');
const { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const core = await imp('core.mjs');
const BASE = 'https://mare.test', file = join(dir, 'sea.tsv');
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE });
const cfgOf = (extra = {}) => ({ base: BASE, kv: memoryKv(), ledger: createLedger({}), pay: payConfig({}), openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0, ...extra });
let net = 0; const call = async (cfg, path) => { const r = await core.handle(new Request(BASE + path, { headers: { 'x-forwarded-for': `198.51.100.${++net % 250 + 1}`, 'user-agent': 'pulse-proof/1.0' } }), db, cfg); return { status: r.status, h: Object.fromEntries(r.headers), j: await r.json() }; };
await proof('/status.json counts gain the pulse of a node that has one: whole numbers, no address, the books\' counts unchanged', async () => {
  const c = clock('2026-12-09T05:00:00Z'), h = heapOf(1777, 2096), pulse = createPulse({ now: c.now, heap: h.heap, timers: false });
  c.go(1000 + 7000); pulse.beat();
  const [a, b] = [await call(cfgOf({ pulse }), '/status.json'), await call(cfgOf(), '/status.json')];
  assert.equal(a.status, 200); assert.equal(a.h['cache-control'], b.h['cache-control']);
  const k = a.j.counts; assert.equal(k.node_heap_used_mb, 1777); assert.equal(k.node_heap_limit_mb, 2096); assert.equal(k.loop_stalls_today, 1); assert.equal(k.loop_longest_ms_today, 7000); assert.equal(k.node_starts_today, 1);
  for (const [key, v] of Object.entries(k)) { if (key === 'day') continue; assert.ok(v === null || Number.isInteger(v), `${key}: ${v}`); assert.ok(!/usd|wallet|payer|from|tx|address|sum|amount/i.test(key), key); }
  const books = Object.fromEntries(Object.entries(k).filter(([key]) => !(key in pulse.counts())));
  assert.deepEqual(books, b.j.counts, 'the counts of the books are those of a node without a pulse');
  assert.deepEqual(Object.keys(a.j), Object.keys(b.j), 'nothing outside the counts');
});
await proof('a node without a pulse answers /status.json exactly as before: no pulse in its counts', async () => {
  const b = await call(cfgOf(), '/status.json'); assert.equal(b.status, 200);
  for (const key of ['node_heap_used_mb', 'loop_stalls_today', 'node_starts_today', 'node_heap_before_start_mb']) assert.ok(!(key in (b.j.counts || {})), key);
});
await proof('a pulse that throws leaves the counts of the books as they are', async () => {
  const b = await call(cfgOf(), '/status.json'), a = await call(cfgOf({ pulse: { counts() { throw new Error('no pulse'); } } }), '/status.json');
  assert.equal(a.status, 200); assert.deepEqual(a.j.counts, b.j.counts);
});
await proof('serve.mjs gives the node that serves its pulse, kept beside the state on disk', async () => {
  const sv = readFileSync(join(ROOT, 'serve.mjs'), 'utf8');
  assert.ok(sv.includes("const pulse = createPulse({ file: process.env.MARE_STATE ? join(process.env.MARE_STATE, 'pulse.json') : null, log, state: disk ? () => { const s = disk.state(); return { loadMs: s.loadMs, pace: s.pace, names: s.names, bytes: s.lastSave?.bytes, ms: s.lastSave?.ms, families: s.families, journal: s.journal }; } : null, owners: () => { const s = shelf.state(); return { ...holds, shelf: s.bytes, entries: s.answers, evicted: s.evicted }; } });"));
  assert.ok(sv.includes("import { createPulse, textBytes } from './node/pulse.mjs';"));
  assert.ok(sv.includes("const holds = { sea: ((t) => (t === null ? null : t + 17 * db.size()))(textBytes(join(root, 'data', 'sea.tsv'))), geo: geoOf ? ((t) => (t === null ? null : t + 8 * geoOf.rows))(textBytes(join(root, 'data', 'geo-ip.bin.gz'))) : 0 };"), 'the sea and the country table are sized from their files');
  assert.ok(sv.indexOf('const shelf = createShelf();') < sv.indexOf('const pulse = createPulse(') && sv.indexOf('const geoOf = ') < sv.indexOf('const holds = '), 'the holders exist before the pulse asks them');
  const stopAt = sv.indexOf('async function stop(sig) {'), endAt = sv.indexOf('try { pulse.end(); } catch {}', stopAt), saveAt = sv.indexOf('try { await disk?.save(); } catch {}', stopAt);
  assert.ok(stopAt > 0 && endAt > stopAt && endAt < saveAt, 'a node asked to stop says so before anything that can wait');
  // (since 3.197) the stop names its cause before the end writes it; each promise that failed unheard is counted
  const causeAt = sv.indexOf('try { pulse.cause(sig); } catch {}', stopAt); assert.ok(causeAt > stopAt && causeAt < endAt, 'the cause comes before the end');
  assert.ok(sv.includes("process.on('unhandledRejection', (e) => { try { pulse.unhandled(); } catch {} log('mare_unhandled', e?.message || String(e)); });"), 'a promise that failed unheard is counted');
  assert.ok(sv.includes("process.on('uncaughtException', (e) => { log('mare_uncaught', e?.stack || String(e)); stop('uncaughtException'); });") && sv.includes("process.on('SIGTERM', () => stop('SIGTERM')); process.on('SIGINT', () => stop('SIGINT'));"), 'the stops name the causes END_WHY knows');
  assert.ok(sv.indexOf('const disk = ') > 0 && sv.indexOf('const disk = ') < sv.indexOf('const pulse = createPulse('), 'the state on disk exists before the pulse reads it');
  assert.ok(/const out = await handle\(request, db, \{[^}]*\bledger, pulse, /.test(sv), 'handle gets the pulse');
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')); assert.equal(pkg.scripts['proof:pulse'], 'node tools/pulse-proof.mjs');
  const llms = readFileSync(join(ROOT, 'site/llms.txt'), 'utf8').split('\n').find((l) => l.startsWith("The node's own pulse (since 3.162.1): "));
  assert.ok(llms, 'llms.txt names the pulse'); for (const k of Object.keys(createPulse({ timers: false }).counts())) assert.ok(llms.includes(k), `llms.txt names ${k}`);
  assert.ok(llms.includes('state_names_<family>'), 'llms.txt names the families of the state');
});

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
await proof('the relief (3.246): only when the machine is short and the process large, in the first minutes of an hour, not in the first twenty minutes of a node, at most every three hours; a failure is told and the node goes on', async () => {
  const { createRelief, RELIEF } = await import('../node/relief.mjs'); let t = Date.parse('2026-12-19T00:00:30Z'), free = 600, rss = 2600, calls = 0; const said = [], r = createRelief({ now: () => t, free: () => free, rss: () => rss, gc: (o) => { assert.equal(o.flavor, 'last-resort'); calls++; rss = 1700; }, log: (...a) => said.push(a.join(' ')) });
  assert.equal(r.turn(), null, 'a fresh node'); t += 30 * 60_000; assert.equal(r.turn(), null, 'half past'); t += 30 * 60_000; assert.deepEqual([r.turn()?.was_mb, r.times(), calls], [2600, 1, 1]); assert.match(said[0], /2600 MB to 1700 MB/); rss = 2600; t += 3600e3; assert.equal(r.turn(), null, 'an hour later'); t += 2 * 3600e3; free = 1500; assert.equal(r.turn(), null, 'room enough'); free = 600; rss = 900; assert.equal(r.turn(), null, 'a small process'); rss = 2600; assert.equal(r.turn()?.now_mb, 1700); free = null; t += 4 * 3600e3; rss = 2600; assert.equal(r.turn(), null, 'a machine that does not say');
  const bad = createRelief({ now: () => t, free: () => 1, rss: () => 9999, gc: () => { throw new Error('no'); }, log: (...a) => said.push(a.join(' ')) }); t += 3600e3; assert.equal(bad.turn(), null); assert.match(said.at(-1), /no$/); const real = createRelief({ now: () => t, free: () => 1, rss: () => 9999 }); t += 3600e3; assert.ok(real.turn()?.ms >= 0, 'the real collection of this process'); assert.ok(RELIEF.minutes[1] < 5, 'done before a release is due'); assert.match(readFileSync(join(ROOT, 'serve.mjs'), 'utf8'), /MARE_RELIEF !== 'off'\) createRelief\(\{ log \}\)\.start\(\)/);
});
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['a stall only from 10 s', 'node/pulse.mjs', 'everyMs: 1000, stallMs: 5000, keepMs: 60_000', 'everyMs: 1000, stallMs: 10_000, keepMs: 60_000'],
    ['the longest lateness not kept', 'node/pulse.mjs', 'if (late > longest) longest = late;', ''],
    ['the day never turns', 'node/pulse.mjs', 'if (d !== day) { day = d;', 'if (false) { day = d;'],
    ['a stall waits for the minute', 'node/pulse.mjs', 'if (stalled || t - kept >= c.keepMs) keep(t);', 'if (t - kept >= c.keepMs) keep(t);'],
    ['the file holds a path', 'node/pulse.mjs', 'starts, rss_mb: x.rss, buffers_mb: x.buffers, ended });', 'starts, rss_mb: x.rss, buffers_mb: x.buffers, ended, path: \'/robots.txt\' });'],
    ['the last node\'s file not read', 'node/pulse.mjs', "if (file) { try { before = parsePulse(readFileSync(file, 'utf8')); } catch {} }", ''],
    ['every start is the first', 'node/pulse.mjs', 'let starts = before && before.day === day ? before.starts + 1 : 1;', 'let starts = 1;'],
    ['the timer holds the node open', 'node/pulse.mjs', 'timer.unref?.();', ''],
    ['heap in bytes', 'node/pulse.mjs', 'Math.round(bytes / 1048576)', 'Math.round(bytes)'],
    ['the status without the pulse', 'node/core.mjs', 'return p ? { ...st, counts: { ...(st.counts || {}), ...p } } : st;', 'return st;'],
    ['the pulse beside the counts', 'node/core.mjs', 'return p ? { ...st, counts: { ...(st.counts || {}), ...p } } : st;', 'return p ? { ...st, pulse: p } : st;'],
    ['the rss not read', 'node/pulse.mjs', 'node_rss_mb: x.rss,', 'node_rss_mb: null,'],
    ['the highest rss of the day not kept', 'node/pulse.mjs', 'if (r !== null && r > rssPeak) rssPeak = r;', ''],
    ['the rss of the last node not read', 'node/pulse.mjs', 'node_rss_before_start_mb: before ? before.rss_mb : null,', 'node_rss_before_start_mb: null,'],
    ['the state\'s names left out', 'node/pulse.mjs', 'return { names: whole(x.names), bytes: mb(x.bytes), ms: whole(x.ms) };', 'return { names: null, bytes: mb(x.bytes), ms: whole(x.ms) };'],
    ['a copy of the state not timed', 'node/disk.mjs', 'ms: Date.now() - began, bytes: sizeOf(file) };', 'bytes: sizeOf(file) };'],
    ['serve.mjs gives no state', 'serve.mjs', 'log, state: disk ? () =>', 'log, stateOff: disk ? () =>'],
    ['the rest counts the holders as nothing', 'node/pulse.mjs', 'Math.max(0, x.buffers - known)', 'x.buffers'],
    ['the buffers at the start not kept', 'node/pulse.mjs', 'const buffersAtStart = outside().buffers;', 'const buffersAtStart = null;'],
    ['the buffers of the last node not read', 'node/pulse.mjs', 'node_array_buffers_before_start_mb: before ? before.buffers_mb : null,', 'node_array_buffers_before_start_mb: null,'],
    ['gzip sized from its first bytes', 'node/pulse.mjs', 'readSync(fd, b, 0, 4, size - 4)', 'readSync(fd, b, 0, 4, 0)'],
    ['the end never said', 'node/pulse.mjs', 'function end(t = now()) { ended = 1; return keep(t); }', 'function end(t = now()) { return keep(t); }'],
    ['a later write forgets the end', 'node/pulse.mjs', 'buffers_mb: x.buffers, ended });', 'buffers_mb: x.buffers, ended: 0 });'],
    ['an old file reads as killed', 'node/pulse.mjs', "ended: j.ended === 1 ? 1 : j.ended === 0 ? 0 : null };", "ended: j.ended === 1 ? 1 : 0 };"],
    ['serve.mjs: the stop says nothing', 'serve.mjs', 'try { pulse.end(); } catch {}', ''],
    ['serve.mjs: the shelf not asked', 'serve.mjs', 'return { ...holds, shelf: s.bytes, entries: s.answers, evicted: s.evicted };', 'return { ...holds, entries: s.answers, evicted: s.evicted };'],
    ['serve.mjs: the families not passed on', 'serve.mjs', 'ms: s.lastSave?.ms, families: s.families, journal: s.journal };', 'ms: s.lastSave?.ms };'],
    ['serve.mjs: the shelf\'s answers not passed on', 'serve.mjs', 'return { ...holds, shelf: s.bytes, entries: s.answers, evicted: s.evicted };', 'return { ...holds, shelf: s.bytes, evicted: s.evicted };'],
    ['serve.mjs: the answers the shelf let go not passed on', 'serve.mjs', 'entries: s.answers, evicted: s.evicted };', 'entries: s.answers };'],
    ['a copy counts no families', 'node/disk.mjs', 'fam.set(f, (fam.get(f) || 0) + 1);', ''],
    ['a copy counts only what it writes', 'node/disk.mjs', "{ const c = k.indexOf(':'), f = c < 0 ? k : k.slice(0, c); fam.set(f, (fam.get(f) || 0) + 1); }\n", ''],
    ['a copy keeps no families', 'node/disk.mjs', 'families = Object.fromEntries(fam);', ''],
    ['a family is the whole name', 'node/disk.mjs', 'f = c < 0 ? k : k.slice(0, c);', 'f = k;'],
    ['only the largest family shown', 'node/pulse.mjs', 'keepMs: 60_000, families: 6 });', 'keepMs: 60_000, families: 1 });'],
    ['a word like money shown', 'node/pulse.mjs', 'SHOWN.test(f) && !UNSAID.test(f)', 'SHOWN.test(f)'],
    ['any word shown', 'node/pulse.mjs', "const shownFamily = (f) => SHOWN.test(f) && !UNSAID.test(f) && f !== 'largest';", 'const shownFamily = () => true;'],
    ['the number of families not said', 'node/pulse.mjs', 'state_families: fam.families,', 'state_families: null,'],
    ['the largest counts only shown words', 'node/pulse.mjs', "largest: all.length ? all[0][1] : 0 };", "largest: Math.max(0, ...Object.values(shown)) };"],
    ['the shelf\'s answers not read', 'node/pulse.mjs', 'return whole((owners() || {}).entries);', 'return null;'],
    ['the answers the shelf let go not read', 'node/pulse.mjs', 'return whole((owners() || {}).evicted);', 'return null;'],
    ['the answers the shelf let go read as the answers it holds', 'node/pulse.mjs', 'return whole((owners() || {}).evicted);', 'return whole((owners() || {}).entries);'],
    ['the cause never written', 'node/pulse.mjs', 'const text = ended && why ? JSON.stringify({ ...JSON.parse(line), why }) : line;', 'const text = line;'],
    ['a running node writes its cause', 'node/pulse.mjs', 'const text = ended && why ?', 'const text = why ?'],
    ['a later cause hides the first', 'node/pulse.mjs', 'if (n && !why) why = n;', 'if (n) why = n;'],
    ['an error reads as a signal', 'node/pulse.mjs', 'uncaughtException: 3 });', 'uncaughtException: 1 });'],
    ['the why of the last node not read', 'node/pulse.mjs', 'node_end_why_before_start: beforeWhy,', 'node_end_why_before_start: null,'],
    ['a killed node reads as untold', 'node/pulse.mjs', 'if (!p || p.ended !== 1) return null;', 'if (!p) return null;'],
    ['any number reads as a why', 'node/pulse.mjs', 'return Object.values(END_WHY).includes(j.why) ? j.why : 0;', 'return Number.isInteger(j.why) ? j.why : 0;'],
    ['a failed promise not counted', 'node/pulse.mjs', 'unhandled() { rejections++; return rejections; },', 'unhandled() { return rejections; },'],
    ['serve.mjs: the stop names no cause', 'serve.mjs', '  try { pulse.cause(sig); } catch {}\n', ''],
    ['serve.mjs: a failed promise not counted', 'serve.mjs', 'try { pulse.unhandled(); } catch {} ', ''],
    ['a copy of the day not counted', 'node/disk.mjs', "pace = pace && pace.day === d ? { day: d, saves: pace.saves + 1,", "pace = pace && pace.day === d ? { day: d, saves: pace.saves,"],
    ['the longest copy not kept', 'node/disk.mjs', 'slowest: Math.max(pace.slowest, lastSave.ms) }', 'slowest: lastSave.ms }'],
    ['the copies never begin a new day', 'node/disk.mjs', "pace = pace && pace.day === d ?", "pace = pace ?"],
    ['the reading not timed', 'node/disk.mjs', '    loadMs = Date.now() - began;\n', ''],
    ['the copies of another day shown', 'node/pulse.mjs', 'state_saves_today: state ? (pc.day === day ? pc.saves ?? 0 : 0) : null,', 'state_saves_today: state ? pc.saves ?? 0 : null,'],
    ['the longest copy of another day shown', 'node/pulse.mjs', 'state_save_ms_max_today: pc.day === day ? pc.slowest : null,', 'state_save_ms_max_today: pc.slowest,'],
    ['the reading at the start not shown', 'node/pulse.mjs', 'state_load_ms: pc.loadMs,', 'state_load_ms: null,'],
    ['the minute of the longest not kept', 'node/pulse.mjs', '    if (late > longest) longestAt = t - late;\n', ''],
    ['the minute is when the wait ended', 'node/pulse.mjs', 'longestAt = t - late;', 'longestAt = t;'],
    ['the minute of yesterday stays', 'node/pulse.mjs', 'starts = 0; longestAt = null; }', 'starts = 0; }'],
    ['serve.mjs: the pace not passed on', 'serve.mjs', 'return { loadMs: s.loadMs, pace: s.pace, names: s.names,', 'return { loadMs: s.loadMs, names: s.names,'],
    ['serve.mjs keeps no file', 'serve.mjs', "file: process.env.MARE_STATE ? join(process.env.MARE_STATE, 'pulse.json') : null", 'file: null'],
    ['the day of the nodes before not read', 'node/pulse.mjs', "  if (file) { try { earlier = allOf(readFileSync(file, 'utf8')); } catch {} }\n", ''],
    ['the file keeps only this node', 'node/pulse.mjs', 'const body = JSON.stringify({ ...JSON.parse(text), today_all: todayAll() });', 'const body = text;'],
    ['the day of another day carried', 'node/pulse.mjs', 'const e = earlier && earlier.day === day ? earlier : null,', 'const e = earlier,'],
    ['the stalls of the day not added', 'node/pulse.mjs', 'stalls: (e?.stalls ?? 0) + stalls,', 'stalls,'],
    ['the copies of the day not added', 'node/pulse.mjs', 'saves: state ? (e?.saves ?? 0) + saves : null,', 'saves: state ? saves : null,'],
    ['the copies of another day added', 'node/pulse.mjs', 'const saves = pc.day === day ? pc.saves ?? 0 : 0,', 'const saves = pc.saves ?? 0,'],
    ['the longest wait only this node\'s', 'node/pulse.mjs', 'longest_ms: higher(e?.longest_ms, longest),', 'longest_ms: longest,'],
    ['the minute of a shorter wait', 'node/pulse.mjs', 'longest_minute: theirs ? e.longest_minute :', 'longest_minute: false ? e.longest_minute :'],
    ['the highest heap only this node\'s', 'node/pulse.mjs', 'heap_peak_mb: higher(e?.heap_peak_mb, whole(peak)),', 'heap_peak_mb: whole(peak),'],
    ['a relief at any minute', 'node/relief.mjs', ' && m >= c.minutes[0] && m <= c.minutes[1]', ''],
    ['a relief every minute', 'node/relief.mjs', ' && t - last >= c.gapMs', ''],
    ['a relief though there is room', 'node/relief.mjs', 'f < c.freeMB && ', ''],
    ['the highest rss only this node\'s', 'node/pulse.mjs', 'rss_peak_mb: higher(e?.rss_peak_mb, whole(rssPeak)),', 'rss_peak_mb: whole(rssPeak),'],
    ['the longest copy only this node\'s', 'node/pulse.mjs', 'save_ms_max: higher(e?.save_ms_max, slowest),', 'save_ms_max: slowest,'],
    ['a broken number carried', 'node/pulse.mjs', 'for (const k of DAY_ALL) out[k] = whole(a[k]);', 'for (const k of DAY_ALL) out[k] = a[k] ?? null;'],
    ['a minute past the day carried', 'node/pulse.mjs', '  if (out.longest_minute !== null && out.longest_minute > 1439) out.longest_minute = null;\n', ''],
    ['an old file carries nothing', 'node/pulse.mjs', "if (!a || typeof a !== 'object') return { day: p.day,", "if (!a || typeof a !== 'object') return null; if (0) return { day: p.day,"],
    ['the counts do not show the day of all nodes', 'node/pulse.mjs', 'loop_stalls_today_all: a.stalls,', 'loop_stalls_all: a.stalls,'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-pulse-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/pulse-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
