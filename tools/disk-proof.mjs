// Mare Liberum · proof of the memory on disk that is written as it changes (node/journal.mjs), since 3.248
// Credit, pearls and receipts lie in these files. So the proof breaks them, again and again, and looks at what a node reads afterwards.
//   old       a state written before 3.248 is read as it is; node/disk.mjs, the way until 3.247, reads what the journal writes, and back
//   newest    the newest line of a name wins whatever its place; what was taken away stays away; a torn line costs itself alone
//   crash     a node killed at any moment (forty times, in the middle of writings, copies and cuts) has every payment that was confirmed,
//             everything a save confirmed, and everything older than three seconds; no value is there that was never set
//   whole     a new copy replaces the old one only when it is whole: every state the files can be in between reads the same
//   calm      with 200,000 names (150 MB), a thousand changes a second and a copy under way the loop never waits 200 ms; a stop takes one writing
//   refused   a disk that refuses loses nothing: setNow says no, and the names are written as soon as it takes them again
//   server    the node itself: killed two seconds after a change, started again, it knows it; MARE_DISK=copy is the old way on the same files
// Negative controls at the end. No network. node tools/disk-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, cpSync, rmSync, existsSync, rmdirSync, readdirSync, createWriteStream, renameSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), { journalKv, JOURNAL } = await import('../node/journal.mjs'), { diskKv } = await import('../node/disk.mjs'), { durableKv } = await import('../node/durable.mjs');
let passed = 0, failed = 0; const ONLY = process.argv.find((a) => a.startsWith('--only='))?.slice(7), proof = async (name, f) => { if (ONLY && !name.includes(ONLY)) return; try { await f(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const top = mkdtempSync(join(tmpdir(), 'mare-disk-')), sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let nth = 0;
const place = () => { const d = join(top, `s${nth++}`); mkdirSync(d); return join(d, 'sea.ndjson'); };
const still = { everyMs: 1e9, sweepMs: 1e9 }, reader = async (f, o = {}) => { const k = journalKv(f, { ...still, ...o }); await k.ready; return k; }, older = async (f) => { const k = diskKv(f, { everyMs: 1e9 }); await k.ready; return k; };
const all = async (k) => { const o = {}; for (const x of k.keys('').sort()) o[x] = await k.get(x); return o; };
// two large states, name by name: only the first few that differ are shown
const same = (a, b) => assert.deepEqual([...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).slice(0, 4).map((k) => [k, a[k], b[k]]), []);
// the files as they lie there now, as a crash would leave them
const crash = (f) => { const g = place(); for (const e of ['', '.now', '.tmp', '.now.tmp']) if (existsSync(f + e)) cpSync(f + e, g + e); return g; };

console.log('the old files, the way back');
await proof('a state written before 3.248 is read as it is: the copy, the lines written at once behind it, what ended, a torn line', async () => {
  const f = place(), far = Date.now() + 1e8; writeFileSync(f, `${JSON.stringify(['pearl:a', 0, { n: 5 }])}\n${JSON.stringify(['credit:b', far, { left: 900 }])}\n${JSON.stringify(['gone:c', 5, 1])}\n{torn\n${JSON.stringify(['toll:d', 0, 'old'])}\n`); writeFileSync(`${f}.now`, `${JSON.stringify(['toll:d', 0, 'new'])}\n${JSON.stringify(['toll:e', 0, 1])}\n${JSON.stringify(['toll:e', 0, 2])}\n${JSON.stringify(['pearl:z', 5, null])}\n["torn:f",0,{"x":`);
  const a = await reader(f); assert.equal(await a.ready, 4); assert.deepEqual(await all(a), { 'credit:b': { left: 900 }, 'pearl:a': { n: 5 }, 'toll:d': 'new', 'toll:e': 2 }); assert.equal(a.state().journal.torn, 2);
  await a.set('pearl:a', { n: 6 }); await a.close(); assert.equal((await (await reader(f)).get('pearl:a')).n, 6); assert.equal(readFileSync(f, 'utf8').split('\n')[0], JSON.stringify(['pearl:a', 0, { n: 5 }]), 'the old copy stays untouched until a new one is whole');
});
await proof('the way until 3.247 reads what the journal wrote, changed, taken away and paid; what it writes itself is read here as the newest', async () => {
  const f = place(), a = await reader(f); for (let i = 0; i < 50; i++) await a.set(`n:${i}`, { i }); await a.save(); await a.copy(); await a.set('n:1', { i: 'changed' }); await a.del('n:2'); a.setNow('pay:1', { paid: true }); await a.set('text', 'Grüße · 海 \u2028 \n x'); await a.close();
  const b = await older(f); assert.deepEqual(await all(b), await all(await reader(f))); assert.equal(await b.get('n:2'), null); b.setNow('pay:1', { paid: 'twice' }); b.setNow('n:3', 'theirs');
  const g = crash(f), c = await reader(g); assert.deepEqual(await c.get('pay:1'), { paid: 'twice' }); assert.equal(await c.get('n:3'), 'theirs'); await c.set('n:3', 'ours'); await c.close(); assert.equal(await (await reader(g)).get('n:3'), 'ours'); assert.equal(await (await older(g)).get('n:3'), 'ours');
  await b.close(); assert.equal((await all(await reader(f)))['n:3'], 'theirs', 'and after its own whole copy');
});

console.log('the newest line');
await proof('a payment written at once while an older value of the same name is on its way to the disk: the payment is read, though its line stands first', async () => {
  let met = 0;
  for (let i = 0; i < 12; i++) {
    const f = place(), a = await reader(f); await a.set('pay:x', { v: 'old', pad: 'p'.repeat(200_000) }); const p = a.save(); for (let t = 0; t < i % 4; t++) await new Promise((r) => setImmediate(r)); assert.equal(a.setNow('pay:x', { v: 'paid' }), true); await p;
    const g = crash(f), raw = readFileSync(`${g}.now`, 'utf8'); if (raw.includes('"old"') && raw.lastIndexOf('"old"') > raw.lastIndexOf('"paid"')) met++;
    assert.equal((await (await reader(g)).get('pay:x')).v, 'paid'); await a.save(); assert.equal((await (await older(crash(f))).get('pay:x')).v, 'paid', 'after the next writing the place is the last one too'); await a.close();
  }
  assert.ok(met > 0, 'the case came up');
});
await proof('what was taken away stays away, from the copy and from the journal; taken away and set again it is there; a value that ends soon replaces one that never ended', async () => {
  const f = place(); let t = Date.now(); const a = journalKv(f, { ...still, now: () => t }); await a.ready; for (const k of ['a', 'b', 'c', 'd']) await a.set(k, 1); await a.copy(); await a.del('a'); await a.del('b'); await a.set('b', 2); await a.set('c', 3, 30); await a.set('new', 1); await a.del('new'); await a.set('lock', 1, 60); await a.save(); for (const k of ['a', 'b']) await a.set(k, 1); await a.save(); await a.del('a'); await a.set('a', 2); await a.del('a'); await a.del('b'); await a.set('b', 1, 60); await a.set('b', 2); await a.close();
  assert.deepEqual(await all(await reader(crash(f), { now: () => t })), { b: 2, c: 3, d: 1 }); t += 31_000; assert.deepEqual(await all(await reader(crash(f), { now: () => t })), { b: 2, d: 1 }); assert.deepEqual(await all(await older(f)), { b: 2, c: 3, d: 1 }); assert.ok(!readFileSync(`${f}.now`, 'utf8').includes('"lock"'), 'a lock is not written');
});
await proof('names another memory keeps are never written; a value handed out or in cannot change the stored one; a name is let go when it ended', async () => {
  const f = place(); let t = Date.now(); const a = journalKv(f, { ...still, sweepMs: 20, now: () => t, skip: (k) => k.startsWith('brain:') }); await a.ready; const v = { n: 1 }; await a.set('x', v); v.n = 9; (await a.get('x')).n = 7; assert.deepEqual(await a.get('x'), { n: 1 });
  await a.set('brain:p:1', 'elsewhere'); await a.set('ends:1', 1, 200); await a.copy(); t += 201_000; await sleep(80); assert.equal(a.state().names, 2, 'it left the memory without anyone asking for it'); assert.deepEqual(a.state().families, { x: 1, brain: 1 }); await a.close(); for (const e of ['', '.now']) assert.ok(!readFileSync(f + e, 'utf8').includes('brain:'));
  const kv = durableKv(await reader(place()), { get: async () => ({}), put: async () => 1 }, {}); await kv.set('y:1', 1); await kv.del('y:1'); assert.equal(await kv.get('y:1'), null);
});
await proof('cut off at any byte, the journal reads as it stood before that line; the next node writes on behind the torn line and both are read', async () => {
  const f = place(), a = await reader(f), log = []; for (let i = 0; i < 40; i++) { const k = `k:${i % 7}`; if (i % 9 === 8) { await a.del(k); log.push([k, null]); } else { await a.set(k, { i, t: 'ü'.repeat(i % 5) }); log.push([k, i]); } if (i % 5 === 4) { a.setNow('pay', { i }); log.push(['pay', i]); } await a.save(); }
  const raw = readFileSync(`${f}.now`); await a.close(); let checked = 0;
  for (let cut = 0; cut <= raw.length; cut += 1 + (cut * 7) % 5) {
    const part = raw.subarray(0, cut), want = {}; for (const l of part.toString('latin1').split('\n')) { if (!l) continue; let x; try { x = JSON.parse(l); } catch { continue; } if (x[1] === 1) delete want[x[0]]; else want[x[0]] = x[2].i; }
    const g = place(); writeFileSync(`${g}.now`, part); const b = await reader(g); assert.deepEqual(Object.fromEntries(Object.entries(await all(b)).map(([k, v]) => [k, v.i])), want, `cut at ${cut}`); b.setNow('pay', { i: 'after' }); await b.set('more', 1); await b.save();
    const h = await all(await reader(crash(g))); assert.deepEqual([h.pay.i, h.more], ['after', 1], `written on behind ${cut}`); checked++; rmSync(dirname(g), { recursive: true });
  }
  assert.ok(checked > 200, `${checked} places`); const g = place(); writeFileSync(`${g}.now`, Buffer.concat([raw, Buffer.alloc(4096)])); const z = await reader(g); z.setNow('pay', { i: 'zeros' }); assert.equal((await (await reader(crash(g))).get('pay')).i, 'zeros', 'a tail of zeros, as a file system leaves it after a power cut');
});

console.log('the whole copy');
await proof('every state the two files can be in while a copy is made reads the same: a half copy beside the old one, the new copy with the uncut journal, a half journal beside the old one', async () => {
  const f = place(), a = await reader(f); for (let i = 0; i < 300; i++) await a.set(`n:${i}`, { i }); await a.save(); await a.copy(); for (let i = 0; i < 100; i++) await a.set(`n:${i}`, { i: i + 1000 }); for (let i = 100; i < 120; i++) await a.del(`n:${i}`); await a.save(); const before = crash(f), want = await all(a); assert.equal(Object.keys(want).length, 280);
  await a.copy(); const after = crash(f); assert.deepEqual(await all(await reader(after)), want); assert.equal(readFileSync(`${after}.now`, 'utf8').trim(), '', 'what the copy holds left the journal'); assert.ok(readFileSync(`${before}.now`, 'utf8').length > 1000); assert.ok(!existsSync(`${f}.tmp`) && !existsSync(`${f}.now.tmp`));
  const half = readFileSync(after), mix = (copy, now, o = {}) => { const g = place(); writeFileSync(g, readFileSync(copy)); writeFileSync(`${g}.now`, readFileSync(`${now}.now`)); for (const [e, b] of Object.entries(o)) writeFileSync(g + e, b); return g; };
  for (const g of [mix(before, before, { '.tmp': half.subarray(0, half.length / 2) }), mix(after, before), mix(after, before, { '.now.tmp': '\n["n:5",0,{"i":"half"' }), mix(after, after)]) { assert.deepEqual(await all(await reader(g)), want); assert.deepEqual(await all(await older(g)), want); const k = await reader(g); await k.copy(); await k.close(); assert.deepEqual(await all(await reader(g)), want, 'and the copy after it'); }
  await a.close();
});
await proof('a name set, copied and taken away before its first line was written stays away after the next start', async () => {
  const f = place(), a = journalKv(f, { ...still, restMs: 1, piece: 4096 }); await a.ready; await a.set('late', { i: 1 }); for (let i = 0; i < 20_000; i++) await a.set(`n:${i}`, { i, pad: 'x'.repeat(100) }); const c = a.copy(); await sleep(25); assert.equal(a.state().journal.copying, true, 'the copy is still under way'); await a.del('late'); await c;
  assert.match(readFileSync(f, 'utf8').slice(0, 200), /"late"/, 'the copy had already passed it'); const b = await reader(crash(f)); assert.equal(await b.get('late'), null); assert.equal((await b.get('n:7')).i, 7); await a.close();
});
await proof('changes, payments and things taken away while a copy is made are all there after it, and the journal holds nothing from before it', async () => {
  const f = place(), a = journalKv(f, { ...still, everyMs: 5, restMs: 0, piece: 4096 }); await a.ready; for (let i = 0; i < 20_000; i++) await a.set(`n:${i}`, { i, pad: 'x'.repeat(100) }); await a.save(); const c = a.copy(); let n = 0, on = true; c.then(() => { on = false; });
  while (on) { await a.set(`n:${(n * 37) % 20_000}`, { c: n }); if (n % 3 === 0) a.setNow(`pay:${n}`, { n }); if (n % 5 === 0) await a.del(`n:${(n * 91) % 20_000}`); n++; if (n % 20 === 0) await sleep(1); } assert.ok(n > 100, `${n} changes`);
  assert.equal(a.state().lastSave.names >= 15_000, true); await a.save(); const want = await all(a); same(await all(await reader(crash(f))), want); assert.ok(a.state().journal.bytes < 20_000 * 60, `${a.state().journal.bytes} bytes left`); await a.close();
});
await proof('a copy is made by itself when the journal has grown, or after some hours with a change, and not while nothing changed', async () => {
  const o = { everyMs: 5, sweepMs: 15, calmMs: 0, againMs: 0 }, until = async (g) => { for (let i = 0; i < 200 && !g(); i++) await sleep(10); return g(); };
  const a = journalKv(place(), { ...o, copyBytes: 5000, copyMs: 1e9 }); await a.ready; await a.set('a', 'x'.repeat(1000)); await sleep(80); assert.equal(a.state().pace, null); for (let i = 0; i < 8; i++) await a.set(`b:${i}`, 'x'.repeat(1000)); assert.ok(await until(() => a.state().pace?.saves >= 1)); assert.ok(await until(() => a.state().journal.bytes < 5000)); await a.close();
  const b = journalKv(place(), { ...o, copyMs: 100 }); await b.ready; await sleep(200); assert.equal(b.state().pace, null, 'nothing changed'); await b.set('a', 1); assert.ok(await until(() => b.state().pace?.saves >= 1)); await b.close(); assert.ok(JOURNAL.copyMs <= 6 * 3600e3 && JOURNAL.everyMs <= 1000 && JOURNAL.bigMs <= 5000);
});

const KILLS = Number(process.env.KILLS) || 40;
console.log('a node killed at any moment');
// the child changes, pays, saves and copies as fast as it can and says each step before and after it, through a pipe that outlives it
const CHILD = join(top, 'child.mjs'); writeFileSync(CHILD, `import { writeSync } from 'node:fs'; const { journalKv } = await import(process.argv[3]); const say = (...a) => writeSync(1, a.join(' ') + '\\n'), f = process.argv[2]; let n = Number(process.argv[4]);
const k = journalKv(f, { everyMs: 10, bigMs: 60, bigBytes: 3000, sweepMs: 25, calmMs: 0, againMs: 0, restMs: 0, copyBytes: 40_000, piece: 3000 }); await k.ready; say('up'); const R = (x) => (Math.random() * x) | 0;
(async () => { for (;;) { await new Promise((r) => setTimeout(r, R(12))); const i = n++; say('save?', i); await k.save(); say('saved', i); } })();
for (;;) { for (let j = 0; j < 25; j++) { const key = 'k' + R(60), i = n++, r = R(20); if (r < 2) { say('del', key, i); await k.del(key); } else if (r < 5) { say('pay?', key, i); if (k.setNow(key, { n: i, pad: 'p'.repeat(R(300)) })) say('paid', key, i); } else { say('set', key, i); await k.set(key, { n: i, pad: 's'.repeat(r === 19 ? 9000 : R(400)) }); } } await new Promise((r) => setTimeout(r, R(3))); }`);
await proof('killed again and again (forty times, KILLS=300 for more) in the middle of its work and started on the same files: every confirmed payment, everything a save confirmed and everything older than three seconds is there, and nothing that was never set', async () => {
  const f = place(), ops = new Map(); let n = 1, copies = 0, pays = 0, late = 0; const seen = new Set();
  for (let round = 0; round < KILLS; round++) {
    const p = spawn(process.execPath, [CHILD, f, join(ROOT, 'node/journal.mjs'), String(n)], { stdio: ['ignore', 'pipe', 'inherit'] }); let text = ''; const at = []; p.stdout.on('data', (d) => { text += d; at.push([text.length, Date.now()]); }); const life = 150 + Math.random() * 350; const t0 = Date.now(); while (!text.startsWith('up') && Date.now() - t0 < 10_000) await sleep(5); await sleep(life); const killed = Date.now(); p.kill('SIGKILL'); await once(p, 'close');
    const lines = text.split('\n').slice(0, -1), open = new Map(); let floor = 0, pos = 0; const sure = new Map();
    for (const l of lines) { pos += l.length + 1; const [w, a, b] = l.split(' '), i = Number(b ?? a); if (Number.isFinite(i)) n = Math.max(n, i + 1); if (w === 'set' || w === 'pay?' || w === 'del') { if (!ops.has(a)) ops.set(a, []); ops.get(a).push({ i, del: w === 'del' }); const when = at.find(([len]) => len >= pos)?.[1] ?? killed; if (killed - when > 3000) sure.set(a, i); } else if (w === 'paid') { sure.set(a, i); pays++; } else if (w === 'save?') open.set(i, i); else if (w === 'saved') floor = Math.max(floor, i); }
    const back = await reader(crash(f)), got = await all(back); for (const x of readdirSync(dirname(f))) seen.add(x); if (back.state().lastSave?.bytes) copies++;
    for (const [k, list] of ops) { const must = Math.max(sure.get(k) || 0, list.filter((o) => o.i < floor).at(-1)?.i || 0, ops.kept?.[k] || 0), v = got[k], hit = v ? list.find((o) => o.i === v.n && !o.del) : null; if (v) assert.ok(hit, `round ${round}: ${k} holds ${v.n}, which nobody set`); const is = v ? v.n : list.filter((o) => o.del).at(-1)?.i || 0; assert.ok(is >= must, `round ${round}: ${k} holds ${is}, ${must} was confirmed`); if (v && v.n < list.at(-1).i) late++; }
    ops.kept = Object.fromEntries([...ops].map(([k, list]) => [k, got[k]?.n || 0])); for (const [k, list] of ops) ops.set(k, got[k] ? list.filter((o) => o.i <= got[k].n) : list.filter((o) => o.del).length ? list.filter((o) => o.del).slice(-1) : []);
  }
  assert.ok(copies > 20, `${copies} rounds stood on a copy`); assert.ok(pays > 200, `${pays} payments`); assert.ok(late > 0, 'and some of the last changes were lost, so the kills did hit the work'); assert.ok(seen.has('sea.ndjson.tmp') || seen.has('sea.ndjson.now.tmp'), `a kill hit a copy: ${[...seen]}`);
});
await proof('two seconds after a change nobody saved it is on the disk, a list of 300 KB that changes all the time after eight; each writing takes only what changed', async () => {
  const f = place(), a = journalKv(f); await a.ready; for (let i = 0; i < 3000; i++) await a.set(`n:${i}`, { i, pad: 'x'.repeat(500) }); await a.save(); const was = a.state().journal.written; await a.set('n:7', { i: 'seven' }); const big = (n) => ({ n, l: 'y'.repeat(300_000) }); let n = 0; const t0 = Date.now(), iv = setInterval(() => { a.set('census', big(++n)); }, 50);
  await sleep(2000); assert.equal((await (await reader(crash(f))).get('n:7')).i, 'seven'); const first = (await (await reader(crash(f))).get('census')).n; assert.ok(a.state().journal.written - was < 700_000, `${a.state().journal.written - was} bytes for one small and one large name`); await sleep(8000 - (Date.now() - t0)); assert.ok((await (await reader(crash(f))).get('census')).n > first, 'the large list went out again'); clearInterval(iv); await a.close(); assert.equal((await (await reader(f)).get('census')).n, n, 'a stop leaves nothing behind');
});

console.log('a large state');
await proof('200,000 names, a thousand changes a second, payments, a copy under way: the loop never waits 200 ms, a stop takes one writing, and both ways read the same', async () => {
  const f = place(), out = createWriteStream(f); for (let i = 0; i < 200_000; i++) if (!out.write(`${JSON.stringify([`fam${i % 90}:${i}`, 0, { i, t: 'x'.repeat(690) }])}\n`)) await once(out, 'drain'); out.end(); await once(out, 'close');
  const a = journalKv(f); assert.equal(await a.ready, 200_000); await sleep(50); let late = 0, t = performance.now(), n = 0, pay = 0; const iv = setInterval(() => { const x = performance.now(); late = Math.max(late, x - t); t = x; }, 4), churn = setInterval(() => { for (let j = 0; j < 50; j++) { n++; a.set(`fam${n % 90}:${n % 200_000}`, { n, t: 'z'.repeat(690) }); } if (n % 500 === 0) { const x = performance.now(); a.setNow(`pay:${n}`, { n }); pay = Math.max(pay, performance.now() - x); } }, 50);
  await sleep(3000); const c = performance.now(); assert.ok(await a.copy() >= 200_000); const copied = performance.now() - c; clearInterval(churn); clearInterval(iv); const s = performance.now(); await a.close(); const stop = performance.now() - s;
  console.log(`       longest wait ${late.toFixed(0)} ms, copy ${(copied / 1000).toFixed(1)} s, a payment ${pay.toFixed(1)} ms at most, stop ${stop.toFixed(0)} ms, longest writing ${a.state().journal.slowest} ms`); assert.ok(late < 200, `${late.toFixed(0)} ms`); assert.ok(stop < 2000, `${stop.toFixed(0)} ms`);
  const b = await reader(f), o = await older(f); assert.equal(b.state().names, a.state().names); assert.equal(o.state().names, a.state().names); for (let i = 0; i < 200_000; i += 173) { const k = `fam${i % 90}:${i}`; assert.deepEqual(await b.get(k), await a.get(k)); assert.deepEqual(await o.get(k), await a.get(k)); }
});

console.log('a disk that refuses');
await proof('setNow says no, the value stays in memory and is written as soon as the disk takes it; a copy that fails leaves the old one', async () => {
  const f = place(), said = [], a = await reader(f, { log: (tag, m) => said.push(m) }); await a.set('a', 1); await a.save(); await a.copy(); const was = readFileSync(f, 'utf8'); await a.close(); const b = await reader(f, { log: (tag, m) => said.push(m) }); renameSync(`${f}.now`, `${f}.aside`); mkdirSync(`${f}.now`); mkdirSync(`${f}.tmp`);
  assert.equal(b.setNow('pay', 5), false); await b.set('b', 2); assert.equal(await b.save(), 0); assert.equal(await b.copy(), 0); assert.ok(said.length); assert.equal(await b.get('pay'), 5); assert.equal(b.state().waiting, true); assert.equal(readFileSync(f, 'utf8'), was);
  rmdirSync(`${f}.now`); rmdirSync(`${f}.tmp`); assert.equal(await b.save(), 2); assert.deepEqual(await all(await reader(crash(f))), { a: 1, b: 2, pay: 5 }); await b.close();
});

console.log('the server');
const port = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
// (since change 383 the front opens the door in a thread of its own: on a busy machine the line in the log stands there a moment before the door does)
const opens = async (p) => { for (let i = 0; i < 200; i++) { if (await new Promise((r) => { const s = connect(p, '127.0.0.1', () => { s.destroy(); r(true); }); s.on('error', () => r(false)); })) return; await sleep(50); } };
const running = new Set(); process.on('exit', () => { for (const c of running) c.kill('SIGKILL'); });
async function up(dir, env = {}) { const p = await port(), c = spawn(process.execPath, [join(ROOT, 'serve.mjs'), String(p)], { cwd: ROOT, env: { PATH: process.env.PATH, HOME: process.env.HOME, MARE_STATE: dir, MARE_BOOKS: 'off', MARE_CREW: 'off', MARE_BRIDGE: 'off', MARE_RECEIPTS: 'off', MARE_DOCK: 'off', MARE_PAYOUT: 'off', MARE_SONAR_BENCH: 'off', MARE_WAYS: 'off', MARE_POSEIDON_BEAT: 'off', MARE_ECHO: 'off', ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); running.add(c); c.on('exit', () => running.delete(c)); let log = ''; c.stdout.on('data', (d) => { log += d; }); c.stderr.on('data', (d) => { log += d; }); for (let i = 0; i < 200 && !/Mare Liberum on/.test(log); i++) await sleep(100); await opens(p); const get = async (path, o = {}) => (await fetch(`http://127.0.0.1:${p}${path}`, { ...o, headers: { 'user-agent': 'proof-agent/1.0', 'content-type': 'application/json', ...(o.headers || {}) } })).json(); const raw = (path) => fetch(`http://127.0.0.1:${p}${path}`, { headers: { 'user-agent': 'proof-agent/1.0' } }); return { get, raw, log: () => log, end: async (sig) => { c.kill(sig); if (c.exitCode === null && c.signalCode === null) await once(c, 'exit'); } }; }
await proof('killed two seconds after a resident left a note, the next node has the resident and the note; asked to stop it ends at once; the old way reads the same files and goes on', async () => {
  const dir = join(top, 'node'); mkdirSync(dir); const SECRET = 'a-secret-of-more-than-thirty-two-letters'; let s = await up(dir); const me = await s.get('/enter', { method: 'POST', body: JSON.stringify({ name: 'Proof', offers: 'proofs', secret: SECRET }) }); assert.ok(me.agent, JSON.stringify(me).slice(0, 200)); const note = (text, who = s) => who.get('/note', { method: 'POST', body: JSON.stringify({ by: me.agent, pass: SECRET, about: 'shop.example', text }) }); { const r = await note('the first note of the proof'); assert.ok(r.note, JSON.stringify(r).slice(0, 300)); }
  await sleep(2200); await s.end('SIGKILL'); assert.ok(!existsSync(join(dir, 'sea.ndjson')), 'no whole copy was needed'); s = await up(dir); const texts = async () => (await s.get('/notes?about=shop.example')).notes.map((x) => x.text).sort(); assert.deepEqual(await texts(), ['the first note of the proof']); assert.ok((await note('the second note of the proof')).note, 'the resident is known'); const t = Date.now(); await s.end('SIGTERM'); assert.ok(Date.now() - t < 8000); assert.ok(existsSync(join(dir, 'sea.ndjson')), 'a small state gets its first copy at its first stop');
  s = await up(dir, { MARE_DISK: 'copy' }); assert.equal((await texts()).length, 2); assert.ok((await note('the third note of the proof')).note); await s.end('SIGTERM'); s = await up(dir); assert.equal((await texts()).length, 3); const c = (await s.get('/status.json')).counts; assert.ok(Number.isInteger(c.state_journal_mb) && 'state_write_ms_max_today' in c);
  const q = await s.raw('/heartbeat?fmt=line'), full = await s.raw('/heartbeat'); assert.equal(await q.text(), 'NO_REPLY'); assert.equal(q.headers.get('link'), null, 'the server hangs nothing on a short answer'); assert.equal(q.headers.get('x-agent-hint'), 'see /via/howto'); assert.match(full.headers.get('link'), /llms\.txt/); await full.text(); await s.end('SIGTERM');
});
await proof('asked to stop minutes after the last tide: the work sessions of these minutes stand in the count of the next node, once and not twice', async () => {
  const dir = join(top, 'sessions'); mkdirSync(dir, { recursive: true }); const open = { MARE_PROXY: '1', MARE_BASE: 'https://mare.test', MARE_LABOUR: 'off' }, visit = (s, i) => s.get('/brain?q=parse+a+csv+file&fmt=compact', { headers: { 'user-agent': 'some-agent/2.0', 'x-forwarded-for': `198.51.100.${10 + i}` } }), count = async (s) => Number((await s.get('/sessions.json', { headers: { 'user-agent': 'MareLiberum-proof/1.0' } })).today);
  let s = await up(dir, open); for (let i = 0; i < 3; i++) await visit(s, i); await sleep(300); const was = await count(s); assert.equal(was, 3, 'three callers, three sessions'); await s.end('SIGTERM');
  // (the count is kept for a while once it was asked for, so each node is asked once)
  s = await up(dir, open); assert.equal(await count(s), 3, 'they are there after the stop'); await visit(s, 7); await visit(s, 0); await sleep(300); await s.end('SIGTERM');
  s = await up(dir, open); assert.equal(await count(s), 4, 'one more, and nobody counted twice'); await s.end('SIGTERM');
});
for (const c of running) { c.kill('SIGKILL'); await once(c, 'exit'); } rmSync(top, { recursive: true, force: true });

console.log(`\n${passed} proofs held, ${failed} failed`);
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const J = 'node/journal.mjs', CONTROLS = [
    ['the last place wins instead of the highest number', J, 'if (s < (at.get(k) ?? -1)) continue;', '', 'a payment written at once while'],
    ['no line for what was taken away', J, 'if (x.d) { ghosts.add(k); dirty.add(k); } else dirty.delete(k); },', 'dirty.delete(k); },', 'what was taken away stays away'],
    ['a writing that does not start on a line of its own', J, "Buffer.from(`\\n${more}${lineOf(k, x.e, x.v)}\\n`)", "Buffer.from(`${more}${lineOf(k, x.e, x.v)}\\n`)", 'cut off at any byte'],
    ['the journal cut before the copy took its place', J, 'await rename(tmp, file); await flushDir();\n      await cut(from);', 'await cut(from); await sleepy(); await rename(tmp, file);', 'killed again'],
    ['the journal cut where it ends now, not where the copy began', J, 'const from = await alone(async () => sizeOf(jfile));', 'let from = 0; setTimeout(() => { from = 1e12; }, 0);', 'changes, payments and things'],
    ['a payment that only says it is written', J, 'while (at < b.length) at += writeSync(f, b, at, b.length - at); fsyncSync(f);', '', 'killed again'],
    ['a save that does not wait', J, 'async save() { await ready; return writeOut(true).catch(() => 0); }', 'async save() { await ready; writeOut(true).catch(() => 0); return 0; }', 'killed again'],
    ['large lists never written again', J, 'Date.now() - x.w < c.bigMs) continue;', 'true) continue;', 'two seconds after a change'],
    ['a change forgotten when the disk refused', J, 'catch (e) { for (const k of held) dirty.add(k); complain(e); throw e; }', 'catch (e) { complain(e); throw e; }', 'setNow says no'],
    ['the server writes the whole again every minute', 'serve.mjs', "(process.env.MARE_DISK === 'copy' ? diskKv : journalKv)", 'diskKv', 'killed two seconds after'],
    ['the sessions since the last tide dropped at a stop', 'serve.mjs', 'db.flow?.flushOpen?.()', 'null', 'asked to stop minutes after'],
    ['what the copy holds is not known to stand on the disk', J, 'x.d = 1; lines.push(line); size += line.length; n++; if (size >= c.piece) await out();', 'lines.push(line); size += line.length; n++; if (size >= c.piece) await out();', 'a name set, copied'],
    ['a name set again forgets what stands on the disk', J, "|| ghosts.has(k) ? { d: 1 }", "? { d: 1 }", 'what was taken away stays away'],
    ['names of another memory written down', J, "if (skip(k) || (!x.d", "if ((!x.d", 'names another memory keeps'],
  ];
  for (const [name, f, from, to, only] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-disk-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|goldmine|film|data)([\\/]|$)/.test(src) }); const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, () => to).replace("const GONE = 1;", 'const GONE = 1, sleepy = () => new Promise((r) => setTimeout(r, 15));')); const r = spawnSync(process.execPath, [join(d2, 'tools/disk-proof.mjs'), '--no-controls', `--only=${only}`], { encoding: 'utf8', timeout: 300_000, cwd: d2 }), broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); } else { missed++; console.log(`  FAIL not caught: ${name}`); }
    } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`\n${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
