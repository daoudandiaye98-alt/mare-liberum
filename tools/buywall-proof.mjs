// Mare Liberum · proof of the count at the buy wall (3.167.1, Lotse 14:41 Werft 1: the family buy402 held 94,986 of 244,822
// names in the state, 39 %, and every copy of the state on disk grew slower in each wave of unpaid asks at the shop).
// It proves, without the network:
//   leaf   the name of a caller's count carries its UTC day; it lives until the end of that day plus two minutes, never less
//          than three minutes, never two days; the copy on disk leaves out exactly the names of this family
//   wall   the first unpaid ask of a caller at the shop names the x402 terms, the second on the same day the card link (as
//          since 3.131); the count is written with the life of its day; a count of yesterday is not read today
//   disk   the copy on disk, with the very rule serve.mjs gives it (read from serve.mjs), keeps the census and leaves out the
//          counts of the wall, with and without a database; the families of the state still count them
//   serve  serve.mjs imports the rule from the leaf
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/buywall-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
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
const { BUYWALL, buyWallDay, buyWallKey, buyWallTtl, notCopied } = await imp('buywall.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-buywall-'));
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
const T = (iso) => Date.parse(iso);

console.log('leaf');
await proof('the name carries the UTC day and the caller', async () => {
  assert.equal(buyWallDay(T('2026-12-09T23:59:59Z')), '2026-12-09');
  assert.equal(buyWallDay(T('2026-12-10T00:00:00Z')), '2026-12-10', 'the day turns at 00:00 UTC (01:00 in Berlin)');
  assert.equal(buyWallKey('2026-12-09', 'abc'), 'buy402:2026-12-09:abc');
});
await proof('it lives until the end of its UTC day plus two minutes, never less than three minutes, never two days', async () => {
  assert.equal(buyWallTtl(T('2026-12-09T14:00:00Z')), 10 * 3600 + 120);
  assert.equal(buyWallTtl(T('2026-12-09T00:00:00Z')), 86_400 + 120, 'the longest life: a whole day and two minutes');
  assert.equal(buyWallTtl(T('2026-12-09T23:59:30Z')), 180, 'at the end of a day: three minutes');
  assert.equal(buyWallTtl(T('2026-12-09T23:58:00.500Z')), 240, 'a part of a second counts as a whole one');
  for (let h = 0; h < 24; h++) { const t = T(`2026-12-09T${String(h).padStart(2, '0')}:17:00Z`), s = buyWallTtl(t); assert.ok(s < 2 * 86_400 && s <= 86_400 + 120 && s >= 180, `${h}: ${s}`); assert.equal(buyWallDay(t + (s - 121) * 1000), '2026-12-09', 'it does not end before its day'); }
  assert.deepEqual({ ...BUYWALL }, { prefix: 'buy402:', graceS: 120, minS: 180 });
});
await proof('the copy on disk leaves out exactly the names of this family', async () => {
  assert.equal(notCopied('buy402:2026-12-09:abc'), true);
  for (const k of ['buy402', 'buy:shoes:de', 'brain:p:1', 'census:2026-12-09', 'atlas:x', 'xbuy402:1', null, undefined, 7]) assert.equal(notCopied(k), false, String(k));
});

console.log('wall');
const { handle } = await import(pathToFileURL(join(ROOT, 'node', 'core.mjs')).href);
const { createMem } = await imp('mem.mjs');
const { memoryKv } = await imp('flow.mjs');
const { createLedger } = await imp('ledger.mjs');
const { payConfig } = await imp('pay.mjs');
const { setViaKey } = await imp('via.mjs');
setViaKey(Buffer.alloc(32, 7));
const BASE = 'https://mare.test';
const inner = memoryKv(), writes = [];
// the memory of the sea as the node has it, which notes the life each count of the wall is written with
const kv = { ...inner, async set(k, v, ttl) { if (notCopied(k)) writes.push({ k, v, ttl, at: Date.now() }); return inner.set(k, v, ttl); } };
const db = createMem({ file: 'data/none.tsv', base: BASE }), ledger = createLedger({});
const cfg = () => ({ base: BASE, kv, ledger, pay: payConfig({}), waitUntil: () => {}, creditSweepMs: 0, checkout: { secret: 'q'.repeat(48), url: 'https://db.test', anon: 'anon-test', fetch: async () => new Response('{}', { status: 404 }) } });
const ask = async (ip = '198.51.100.7') => {
  const res = await handle(new Request(`${BASE}/api/buy`, { method: 'POST', headers: { 'user-agent': 'Mozilla/5.0 (compatible; ChatGPT-User/1.0)', 'x-forwarded-for': ip, accept: 'application/json', 'content-type': 'application/json' }, body: JSON.stringify({ sku: 'micro_pack_1000', method: 'x402' }) }), db, cfg());
  await res.text(); return { status: res.status, next: JSON.parse(res.headers.get('x-mare-next') || 'null') };
};
const card = (n) => n?.url === `${BASE}/api/buy?via=card`;
await proof('the first unpaid ask names the x402 terms; its count is written with the life of its day, not two days', async () => {
  const r = await ask(); assert.equal(r.status, 402); assert.equal(card(r.next), false); assert.ok(r.next.headers['payment-signature'], 'paid over x402');
  assert.equal(writes.length, 1); const w = writes[0];
  assert.match(w.k, new RegExp(`^buy402:${buyWallDay(w.at)}:[^:]+$`)); assert.equal(w.v, 1);
  assert.ok(Math.abs(w.ttl - buyWallTtl(w.at)) <= 2, `life ${w.ttl}, expected ${buyWallTtl(w.at)}`); assert.ok(w.ttl < 2 * 86_400);
});
await proof('the second unpaid ask of the same caller on the same day names the card link', async () => {
  const r = await ask(); assert.equal(r.status, 402); assert.ok(card(r.next), JSON.stringify(r.next)); assert.equal(writes.at(-1).v, 2);
  const o = await ask('203.0.113.44'); assert.equal(card(o.next), false, 'another caller asks for the first time');
});
await proof('a count of yesterday is not read today: the caller asks for the first time again', async () => {
  const k = writes[0].k, who = k.slice(k.lastIndexOf(':') + 1), y = buyWallKey(buyWallDay(Date.now() - 86_400_000), who);
  await inner.set(k, 0, 60);
  await inner.set(y, 5, 3600); writes.length = 0;
  const r = await ask(); assert.equal(card(r.next), false, 'yesterday\'s five asks do not make this the second'); assert.equal(writes.at(-1).k, k); assert.equal(writes.at(-1).v, 1);
});

console.log('disk');
const SERVE = readFileSync(join(ROOT, 'serve.mjs'), 'utf8');
const { KEPT } = await imp('durable.mjs');
const { diskKv } = await imp('disk.mjs');
// the rule serve.mjs gives the copy on disk, read from serve.mjs itself
const ruleOf = (store) => { const m = SERVE.match(/sea\.ndjson'\), \{ skip: (.+?), log(?:, onFenced: [^}]+)? \}\)/); assert.ok(m, 'serve.mjs gives the copy a rule'); return new Function('notCopied', 'KEPT', 'store', `return ${m[1]};`)(notCopied, KEPT, store); };
const copyWith = async (name, store) => {
  const f = join(dir, name, 'sea.ndjson'), d = diskKv(f, { everyMs: 3_600_000, skip: ruleOf(store) || (() => false) }); await d.ready;
  for (let i = 0; i < 50; i++) await d.set(buyWallKey('2026-12-09', `c${i}`), 1, 86_400);
  await d.set('census:2026-12-09', { n: 1 }, 86_400 * 30); await d.set('brain:p:1', { p: 1 });
  await d.save(); const text = readFileSync(f, 'utf8'), fam = d.state().families; await d.close(); return { text, fam };
};
await proof('with a database: the census is copied; the counts of the wall and what the database keeps are not', async () => {
  const { text, fam } = await copyWith('db', {});
  assert.match(text, /"census:2026-12-09"/); assert.doesNotMatch(text, /buy402:/); assert.doesNotMatch(text, /brain:p:1/);
  assert.equal(fam.buy402, 50, 'the families of the state still count them');
});
await proof('without a database: the census and the brain are copied; the counts of the wall are not', async () => {
  const { text } = await copyWith('nodb', null);
  assert.match(text, /"census:2026-12-09"/); assert.match(text, /"brain:p:1"/); assert.doesNotMatch(text, /buy402:/);
});

console.log('serve');
await proof('serve.mjs takes the rule from the leaf', async () => {
  assert.ok(SERVE.includes("import { notCopied } from './node/buywall.mjs';"));
  const core = readFileSync(join(ROOT, 'node', 'core.mjs'), 'utf8'); assert.ok(core.includes("import { buyWallKey, buyWallDay, buyWallTtl } from './buywall.mjs';"));
  const leaf = readFileSync(join(ROOT, 'node', 'buywall.mjs'), 'utf8'); assert.doesNotMatch(leaf, /^import /m, 'a leaf imports nothing');
});

let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('negative controls');
  const CONTROLS = [
    ['two days again', 'node/core.mjs', 'await kv.set(k, n, buyWallTtl(t));', 'await kv.set(k, n, 2 * 86_400);'],
    ['the grace forgotten', 'node/buywall.mjs', 'Math.ceil((end - t) / 1000) + BUYWALL.graceS', 'Math.ceil((end - t) / 1000)'],
    ['no floor', 'node/buywall.mjs', 'return Math.max(BUYWALL.minS, ', 'return Math.max(0, '],
    ['the day of the time, not its end', 'node/buywall.mjs', '+ 86_400_000;', ';'],
    ['the name without its day', 'node/core.mjs', 'k = buyWallKey(buyWallDay(t), w)', "k = buyWallKey('day', w)"],
    ['every ask the second', 'node/core.mjs', 'again = n >= 2; } catch {}', 'again = n >= 1; } catch {}'],
    ['never the second', 'node/core.mjs', 'again = n >= 2; } catch {}', 'again = false; } catch {}'],
    ['the copy keeps the wall', 'serve.mjs', 'skip: (k) => notCopied(k) || (store ? KEPT.test(k) : false)', 'skip: (k) => (store ? KEPT.test(k) : false)'],
    ['the copy keeps what the database keeps', 'serve.mjs', 'skip: (k) => notCopied(k) || (store ? KEPT.test(k) : false)', 'skip: (k) => notCopied(k)'],
    ['the copy drops the brain without a database', 'serve.mjs', 'skip: (k) => notCopied(k) || (store ? KEPT.test(k) : false)', 'skip: (k) => notCopied(k) || KEPT.test(k)'],
    ['the leaf leaves out too much', 'node/buywall.mjs', "typeof k === 'string' && k.startsWith(BUYWALL.prefix)", "typeof k === 'string' && k.startsWith('buy')"],
    ['the leaf leaves out nothing', 'node/buywall.mjs', "typeof k === 'string' && k.startsWith(BUYWALL.prefix)", 'false'],
    ['serve.mjs without the leaf', 'serve.mjs', "import { notCopied } from './node/buywall.mjs';", "const notCopied = (k) => String(k).startsWith('buy402:');"],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-buywall-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|data)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      if (existsSync(join(ROOT, 'data'))) symlinkSync(join(ROOT, 'data'), join(d2, 'data'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/buywall-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
