// Mare Liberum · proof that the purchase counts everywhere (Plan D of the Werft, prepared 3 Dec 2026; the leaf node/tillday.mjs).
// /status.json said 0 sales today while /open.json and /funnel.json, read from the database, said 1: the count came from the
// memory of one node. It proves, without the network:
//   day      the sales of the day are the larger of memory and database, never their sum; the database's amount is shown
//   calm     a database that throws, hangs or is missing leaves the memory's number, in time
//   door     each answer of POST /api/buy counts by its status only, per UTC day; another day starts at zero
//   kept     the day kept holds counts only: no key, order, address or amount
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/tillday-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
// the timers of the leaf do not hold a process open (a server holds it); this proof holds it while it waits
const hold = setInterval(() => {}, 1000);
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const { tillDay, treasuryWithin, buyKind, createBuyStatus, TILL_DAY } = await imp('tillday.mjs');
const { memoryKv } = await imp('flow.mjs');

console.log('the purchase counts everywhere (node/tillday.mjs)');
await proof('day: memory 0, database 1 sale for 0.99 USD → 1 sale, 0.99 USD, from the database', () => {
  assert.deepEqual(tillDay(0, { today_paid: 1, today_usd: 0.99 }), { sales: 1, usd: 0.99, source: 'database' });
});
await proof('day: the larger of the two, never the sum', () => {
  assert.equal(tillDay(2, { today_paid: 1, today_usd: 0.99 }).sales, 2);
  assert.equal(tillDay(1, { today_paid: 3, today_usd: 2 }).sales, 3);
  assert.equal(tillDay(1, { today_paid: 1, today_usd: 0.99 }).sales, 1);
});
await proof('day: without the database the memory answers, and says so', () => {
  assert.deepEqual(tillDay(1, null), { sales: 1, usd: null, source: 'memory' });
  assert.deepEqual(tillDay('x', undefined), { sales: 0, usd: null, source: 'memory' });
  assert.equal(tillDay(0, { today_paid: -4, today_usd: 'NaN' }).sales, 0);
});
await proof('calm: a database that throws or is missing leaves null', async () => {
  assert.equal(await treasuryWithin({ treasury: () => { throw new Error('down'); } }), null);
  assert.equal(await treasuryWithin({ treasury: async () => { throw new Error('down'); } }), null);
  assert.equal(await treasuryWithin(null), null);
  assert.equal(await treasuryWithin({}), null);
});
await proof(`calm: a database that hangs is left after ${TILL_DAY.waitMs} ms`, async () => {
  const t = Date.now(), late = new Promise((_, no) => setTimeout(() => no(new Error('still waiting after 2 s')), 2000).unref());
  const r = await Promise.race([treasuryWithin({ treasury: () => new Promise(() => {}) }), late]);
  assert.equal(r, null); assert.ok(Date.now() - t < TILL_DAY.waitMs + 300, `took ${Date.now() - t} ms`);
});
await proof('calm: a database in time answers', async () => {
  assert.deepEqual(await treasuryWithin({ treasury: async () => ({ today_paid: 1, today_usd: 0.99 }) }), { today_paid: 1, today_usd: 0.99 });
});
await proof('door: the kind of an answer by its status only', () => {
  assert.deepEqual([200, 201, 402, 409, 429, 400, 403, 404, 500, 503, 302, 0].map(buyKind), ['paid', 'opened', 'asked', 'again', 'again', 'refused', 'refused', 'refused', 'failed', 'failed', null, null]);
});
await proof('door: counted per UTC day; the next day starts at zero', async () => {
  let at = '2026-12-03T23:59:00.000Z';
  const kv = memoryKv(), b = createBuyStatus(kv, { now: () => at });
  for (const s of [402, 402, 201, 200, 429, 400, 500, 302]) b.count(s);
  let t = await b.today();
  assert.equal(t.day, '2026-12-03');
  assert.deepEqual([t.paid, t.opened, t.asked, t.again, t.refused, t.failed], [1, 1, 2, 1, 1, 1]);
  assert.match(t.line, /^7 answers of \/api\/buy today: 1 paid, 1 opened, 2 asked/);
  at = '2026-12-04T00:01:00.000Z'; b.count(402); t = await b.today();
  assert.equal(t.day, '2026-12-04'); assert.equal(t.asked, 1); assert.equal(t.paid, 0);
  assert.equal(t.opened, 0);
});
await proof('door: a write that fails is kept and goes with the next one', async () => {
  let down = true; const m = memoryKv(), kv = { get: (k) => m.get(k), set: (k, v, s) => (down ? Promise.reject(new Error('down')) : m.set(k, v, s)) };
  const b = createBuyStatus(kv, { now: () => '2026-12-03T10:00:00.000Z' });
  b.count(402); await b.settle(); down = false; b.count(402); await b.settle();
  assert.equal((await m.get('buy:status:2026-12-03')).asked, 2);
});
await proof('kept: counts only, for three days', async () => {
  const seen = []; const m = memoryKv(), kv = { get: (k) => m.get(k), set: (k, v, s) => { seen.push({ k, v, s }); return m.set(k, v, s); } };
  const b = createBuyStatus(kv, { now: () => '2026-12-03T10:00:00.000Z' });
  b.count(201); await b.settle();
  assert.ok(seen.length >= 1);
  for (const { k, v, s } of seen) {
    assert.equal(k, 'buy:status:2026-12-03'); assert.equal(s, 3 * 86400);
    assert.deepEqual(Object.keys(v).sort(), [...TILL_DAY.kinds].sort());
    for (const x of Object.values(v)) assert.equal(typeof x, 'number');
  }
});
console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['the sum of memory and database', 'node/tillday.mjs', 'sales: Math.max(mem, whole(treasury.today_paid))', 'sales: mem + whole(treasury.today_paid)'],
    ['the memory only', 'node/tillday.mjs', "  if (!treasury || typeof treasury !== 'object') return", '  if (true) return'],
    ['no time limit for the database', 'node/tillday.mjs', 'new Promise((r) => { tm = setTimeout(() => r(null), ms); tm.unref?.(); })', 'new Promise(() => {})'],
    ['a database that throws throws on', 'node/tillday.mjs', '  } catch { return null; } finally', '  } catch (e) { throw e; } finally'],
    ['a payment link counted as paid', 'node/tillday.mjs', "  if (s === 201) return 'opened';", "  if (s === 201) return 'paid';"],
    ['one count for every day', 'node/tillday.mjs', 'const dayKey = (d) => `buy:status:${d}`;', 'const dayKey = (d) => `buy:status:all`;'],
    ['a failed write lost', 'node/tillday.mjs', '} catch { pend[d] = merge(pend[d], b); }', '} catch {}'],
    ['kept for ever', 'node/tillday.mjs', '  keepSeconds: 3 * 86400,', '  keepSeconds: 0,'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-tillday-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/tillday-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 120_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
clearInterval(hold);
process.exit(failed || missed ? 1 : 0);
