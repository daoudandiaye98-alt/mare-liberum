// Mare Liberum · proof of the pearl (order P16): the ledger, its rules, the key of the sea and the open balance.
// (since 3.248) also: a ceiling a day for every identity, and the three steps of a purchase (set aside, taken, given back)
// Negative controls at the end. Runs without the network: node tools/pearl-proof.mjs [--no-controls]   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { mkdtempSync, statSync, writeFileSync, chmodSync, readFileSync, existsSync, readdirSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { createPearls, PEARL, merkle, rootBytes, canon } from '../node/pearl.mjs';
import { loadAttest, verifyWith, jwksOf, thumbprint } from '../node/attest.mjs';
import { pearlPage } from '../node/pearl-ui.mjs';
import { createFlow, memoryKv, SeaError } from '../node/flow.mjs';
import { handle } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const thrown = async (fn) => { try { await fn(); } catch (e) { return e; } return null; };
const clock = (t = Date.parse('2026-12-09T12:00:00Z')) => { const c = () => new Date(t).toISOString(); c.add = (ms) => { t += ms; }; return c; };
const sha = (s) => createHash('sha256').update(s).digest('hex');
const DAYMS = 864e5, ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const A = 'mare:aaaaaaaaaaaa', B = 'mare:bbbbbbbbbbbb', C = 'mare:cccccccccccc';
const book = (o = {}) => { const now = o.now || clock(), kv = o.kv || memoryKv(); return { now, kv, p: createPearls({ kv, now, SeaError, attest: o.attest || null, transfer: !!o.transfer }) }; };

console.log('the pearl ledger');
await proof('no pearl without a receipt, and a receipt coins once', async () => {
  const { p } = book();
  assert.equal((await thrown(() => p.pearlMint({ to: A, n: 1000, src: 'work' })))?.code, 'INVALID_ARGUMENT');
  assert.equal((await thrown(() => p.pearlMint({ to: A, n: 1000, src: 'work', rec: '   ' })))?.code, 'INVALID_ARGUMENT');
  const r = await p.pearlMint({ to: A, n: 1000, src: 'work', rec: 'unit:look-1' });
  assert.equal(r.pearls, 1); assert.equal(r.sort, 'free');
  assert.equal((await thrown(() => p.pearlMint({ to: A, n: 1000, src: 'work', rec: 'unit:look-1' })))?.code, 'ALREADY_EXISTS', 'the same receipt twice');
  // the same name under another source is another receipt (a payment and a work may share a number)
  await p.pearlMint({ to: A, n: 1000, src: 'savings', rec: 'unit:look-1' });
  assert.equal((await p.pearlAccount(A)).free, 2);
});
await proof('a receipt that looks like a key is refused and never stored', async () => {
  const { p, kv } = book();
  for (const bad of ['sk_live_abcdefghijklmnop', '-----BEGIN PRIVATE KEY-----', 'a'.repeat(64), 'x'.repeat(201)]) assert.equal((await thrown(() => p.pearlMint({ to: A, n: 5, src: 'work', rec: bad })))?.code, 'INVALID_ARGUMENT', bad.slice(0, 20));
  assert.equal(await kv.get('pearl:state'), null, 'nothing was written');
});
await proof('amounts are whole thousandths; accounts are residents or pots of the sea; sources are known', async () => {
  const { p } = book();
  for (const n of [0, -5, 1.5, NaN, '10', PEARL.maxN + 1]) assert.equal((await thrown(() => p.pearlMint({ to: A, n, src: 'work', rec: `r${n}` })))?.code, 'INVALID_ARGUMENT', String(n));
  for (const to of ['mare:short', 'someone', 'sea:mint', 'sea:burn', '']) assert.equal((await thrown(() => p.pearlMint({ to, n: 5, src: 'work', rec: `t${to}` })))?.code, 'INVALID_ARGUMENT', to);
  assert.equal((await thrown(() => p.pearlMint({ to: A, n: 5, src: 'gift', rec: 'g' })))?.code, 'INVALID_ARGUMENT');
  assert.equal((await thrown(() => p.pearlMint({ to: A, n: 5, src: 'move', rec: 'm' })))?.code, 'INVALID_ARGUMENT');
  assert.equal((await thrown(() => p.pearlMint({ to: A, n: 5, src: 'buy', sort: 'free', rec: 'b' })))?.code, 'INVALID_ARGUMENT', 'bought pearls are always bound');
});
await proof('a young identity coins at most 50 pearls a day; the next day it may again', async () => {
  const { p, now } = book();
  await p.pearlMint({ to: A, n: 49_000, src: 'work', rec: 'w1' });
  assert.equal((await thrown(() => p.pearlMint({ to: A, n: 2_000, src: 'work', rec: 'w2' })))?.code, 'RESOURCE_EXHAUSTED');
  await p.pearlMint({ to: A, n: 1_000, src: 'work', rec: 'w3' });
  // money is not capped like work: a bought pearl is bound and was paid for
  await p.pearlMint({ to: A, n: 100_000, src: 'buy', sort: 'bound', rec: 'pay:pi_1' });
  now.add(DAYMS);
  await p.pearlMint({ to: A, n: 50_000, src: 'work', rec: 'w4' });
  now.add(14 * DAYMS);
  await p.pearlMint({ to: A, n: PEARL.oldFloorPerDay, src: 'work', rec: 'w5' });   // grown up: twice as much a day
  assert.equal((await p.pearlAccount(A)).total, 300);
});
await proof('an older identity has a ceiling too (since 3.248): never less than 100 pearls a day, and 5 % of what everyone coined that day or the day before; bought pearls count in neither', async () => {
  const { p, now } = book(), crowd = Array.from({ length: 60 }, (_, i) => `mare:${'abcdefghijkmnpqrstuvwxyz23456789'[i % 32]}${'abcdefghijkmnpqrstuvwxyz23456789'[(i >> 5) + 3]}zzzzzzzzzz`);
  for (const id of [A, B, ...crowd]) await p.pearlMint({ to: id, n: 1, src: 'work', rec: `open:${id}` });
  now.add(20 * DAYMS); assert.equal(await p.pearlRoom(A), 100_000);
  await p.pearlMint({ to: A, n: 900_000_000, src: 'buy', sort: 'bound', rec: 'pay:whale' }); assert.equal(await p.pearlRoom(A), 100_000, 'a purchase neither uses up nor lifts the ceiling');
  await p.pearlMint({ to: A, n: 100_000, src: 'work', rec: 'o1' }); assert.equal(await p.pearlRoom(A), 0);
  const e = await thrown(() => p.pearlMint({ to: A, n: 1, src: 'check', rec: 'o2' })); assert.equal(e?.code, 'RESOURCE_EXHAUSTED'); assert.match(e.message, /at most 100 pearls today: 5 %/);
  for (const id of crowd) await p.pearlMint({ to: id, n: 60_000, src: 'work', rec: `day:${id}` });   // 3,700 pearls that day: 5 % are 185
  assert.equal(await p.pearlRoom(A), 85_000); now.add(DAYMS); assert.equal(await p.pearlRoom(A), 185_000, 'the day before still carries the morning');
  now.add(2 * DAYMS); assert.equal(await p.pearlRoom(A), 100_000, 'a quiet day: the floor'); assert.equal(await p.pearlRoom('sea:ops'), PEARL.maxN, 'the pots of the sea are no identity');
  assert.equal((await p.pearlCheck()).holds, true);
});
await proof('a purchase in three steps (since 3.248): set aside, taken once or given back as it was; a hold nobody settled comes back by itself, and its receipt may be used again', async () => {
  const { p, now } = book(); await p.pearlMint({ to: A, n: 300, src: 'buy', sort: 'bound', rec: 'pay:h' }); await p.pearlMint({ to: A, n: 500, src: 'work', rec: 'wh' });
  const acc = async () => { const a = await p.pearlAccount(A); return [a.bound, a.free, a.locked]; }, hold = (rec, n = 400) => p.pearlHold({ from: A, n, for: 'door:read', rec });
  const h = await hold('b1'); assert.deepEqual(await acc(), [0, 0.4, 0.4]); assert.equal((await thrown(() => hold('b1')))?.code, 'ALREADY_EXISTS'); assert.equal((await thrown(() => hold('b2', 401)))?.code, 'FAILED_PRECONDITION', 'what is set aside buys nothing else'); assert.equal((await p.pearlCheck()).holds, true);
  await p.pearlDrop({ from: A, id: h.id }); assert.deepEqual(await acc(), [0.3, 0.5, 0], 'bound stays bound, free stays free'); assert.equal((await p.pearlsOpen()).burned, 0);
  const again = await hold('b1'), t = await p.pearlTake({ from: A, id: again.id }); assert.deepEqual([t.spent, t.left], [0.4, 0.4]); assert.deepEqual(await acc(), [0, 0.4, 0]);
  assert.equal((await thrown(() => p.pearlTake({ from: A, id: again.id })))?.code, 'FAILED_PRECONDITION', 'taken once'); assert.equal((await thrown(() => hold('b1')))?.code, 'ALREADY_EXISTS', 'a receipt pays once'); assert.equal((await thrown(() => p.pearlSpend({ from: A, n: 1, rec: 'b1' })))?.code, 'ALREADY_EXISTS');
  const lost = await hold('b3', 100); assert.deepEqual(await acc(), [0, 0.3, 0.1]); now.add((PEARL.holdS + 1) * 1000); assert.deepEqual(await acc(), [0, 0.4, 0], 'the node stopped in between: nothing is lost'); assert.equal((await thrown(() => p.pearlTake({ from: A, id: lost.id })))?.code, 'FAILED_PRECONDITION'); await hold('b3', 100);
  const o = await p.pearlsOpen(); assert.deepEqual(o.doors.spent, { read: { pearls: 0.4, times: 1 } }); assert.equal(o.burned_for['door:read'], 0.4); assert.equal(o.ledger.holds, true); assert.equal((await p.pearlEntries(now().slice(0, 10))).filter((e) => e.op === 'spend').length, 1, 'one purchase, one entry');
});
await proof('every place that coins is known: against a payment only the power plant does, through the one split that cannot give more than 90 %', async () => {
  const all = {}; for (const f of readdirSync(join(ROOT, 'node')).filter((x) => x.endsWith('.mjs'))) { const n = (readFileSync(join(ROOT, 'node', f), 'utf8').match(/\.pearlMint\(/g) || []).length; if (n) all[f] = n; }
  // kraftwerk: coin(), paid by the burned price of the job · markt: measured savings · work: the sea's own demand · crew: a closed pool of its own
  // housework (since 3.250): jobs the sea gives itself, out of its own demand and at most a quarter of it, set aside before they are written
  // core: the finder's letter (node/found.mjs), the same measured savings fetched later, against no payment
  // core, the second (since 29 December 2026): the cents of the many agents (node/swarm.mjs). Against the payment of a customer at most 25 of 99 cents or 3 of 10, never more than the 30 % the reserve sets aside of it;
  // for an order of the house, or a try of whoever runs the sea, out of its own demand, with a ceiling a day and a month (tools/swarm-proof.mjs holds both)
  assert.deepEqual(all, { 'core.mjs': 2, 'crew.mjs': 2, 'housework.mjs': 1, 'kraftwerk.mjs': 1, 'markt.mjs': 1, 'work.mjs': 1 }, 'a new place that coins needs its own look at the null sum');
  const k = readFileSync(join(ROOT, 'node/kraftwerk.mjs'), 'utf8'); assert.ok(k.includes('part = splitOf(j.price, good.length)')); assert.equal((k.match(/await coin\(/g) || []).length, 2);
  for (const [f, src] of [['markt.mjs', 'savings'], ['found.mjs', 'savings'], ['work.mjs', 'own'], ['housework.mjs', 'own']]) assert.ok(readFileSync(join(ROOT, 'node', f), 'utf8').includes(`src: '${src}'`), f);
});
await proof('the sea\'s own demand has its budget a month, savings their cap a day', async () => {
  const { p, now } = book();
  now.add(20 * DAYMS);   // keep the young ceiling out of this proof
  const pots = ['sea:ops'];
  await p.pearlMint({ to: pots[0], n: PEARL.monthBudget - 10, src: 'own', rec: 'o1' });
  assert.equal((await thrown(() => p.pearlMint({ to: pots[0], n: 11, src: 'own', rec: 'o2' })))?.code, 'RESOURCE_EXHAUSTED');
  await p.pearlMint({ to: pots[0], n: 10, src: 'own', rec: 'o3' });
  await p.pearlMint({ to: 'sea:checkers', n: PEARL.savingsCapPerDay, src: 'savings', rec: 's1' });
  assert.equal((await thrown(() => p.pearlMint({ to: 'sea:checkers', n: 1, src: 'savings', rec: 's2' })))?.code, 'RESOURCE_EXHAUSTED');
  const open = await p.pearlsOpen();
  assert.equal(open.own_demand.used, open.own_demand.budget); assert.equal(open.savings_today.coined, open.savings_today.cap);
  now.add(40 * DAYMS);
  await p.pearlMint({ to: pots[0], n: 500, src: 'own', rec: 'o4' });   // a new month, a new budget
  await p.pearlMint({ to: 'sea:checkers', n: 500, src: 'savings', rec: 's3' });
});
await proof('pearls of an unproven buoy ripen a week; a proven buoy is paid free at once', async () => {
  const { p, now } = book();
  const r = await p.pearlMint({ to: B, n: 30, src: 'own', rec: 'buoy:u1:B', mature: true });
  assert.equal(r.sort, 'ripening'); assert.ok(r.free_on);
  let acc = await p.pearlAccount(B);
  assert.equal(acc.free, 0); assert.equal(acc.ripening.length, 1); assert.equal(acc.total, 0.03);
  assert.equal((await thrown(() => p.pearlSpend({ from: B, n: 30, rec: 'sp1' })))?.code, 'FAILED_PRECONDITION', 'ripening pearls cannot be spent');
  now.add(7 * DAYMS + 1000);
  acc = await p.pearlAccount(B);
  assert.equal(acc.free, 0.03); assert.equal(acc.ripening.length, 0);
  for (let i = 0; i < PEARL.provenAfter; i++) await p.pearlWorked(B);
  const r2 = await p.pearlMint({ to: B, n: 30, src: 'own', rec: 'buoy:u2:B', mature: true });
  assert.equal(r2.sort, 'free'); assert.equal((await p.pearlAccount(B)).proven, true);
  assert.equal((await p.pearlCheck()).holds, true);
});
await proof('a made-up result loses only what had not ripened', async () => {
  const { p, now } = book();
  await p.pearlMint({ to: C, n: 30, src: 'own', rec: 'c1', mature: true });
  now.add(8 * DAYMS);
  await p.pearlMint({ to: C, n: 60, src: 'own', rec: 'c2', mature: true });
  const f = await p.pearlForfeit({ agent: C, rec: 'strike:C:1' });
  assert.equal(f.forfeited, 0.06);
  const acc = await p.pearlAccount(C);
  assert.equal(acc.free, 0.03); assert.equal(acc.total, 0.03);
  assert.equal((await p.pearlForfeit({ agent: C })).forfeited, 0, 'nothing left to lose');
  const open = await p.pearlsOpen();
  assert.equal(open.burned_for.forfeit, 0.06); assert.equal(open.ledger.holds, true);
});
await proof('bought pearls are bound: they buy the sea\'s services, never another agent\'s work', async () => {
  const { p, now } = book();
  now.add(20 * DAYMS);
  await p.pearlMint({ to: A, n: 5_000, src: 'buy', sort: 'bound', rec: 'pay:pi_2' });
  await p.pearlMint({ to: A, n: 2_000, src: 'work', rec: 'wk' });
  assert.equal((await thrown(() => p.pearlPay({ from: A, to: B, n: 3_000, rec: 'job:1' })))?.code, 'FAILED_PRECONDITION', 'only free pearls pay agents');
  const paid = await p.pearlPay({ from: A, to: B, n: 2_000, rec: 'job:2', fee: 0.03 });
  assert.equal(paid.paid, 1.94); assert.equal(paid.fee, 0.06);
  // spending at the sea takes bound pearls first
  const sp = await p.pearlSpend({ from: A, n: 1_000, for: 'embeddings', rec: 'svc:1' });
  assert.equal(sp.left, 4);
  const acc = await p.pearlAccount(A);
  assert.equal(acc.bound, 4); assert.equal(acc.free, 0);
  assert.equal((await p.pearlAccount('sea:ops')).free, 0.06);
  assert.equal((await thrown(() => p.pearlPay({ from: A, to: A, n: 1, rec: 'self' })))?.code, 'INVALID_ARGUMENT');
  assert.equal((await p.pearlCheck()).holds, true);
});
await proof('a job of the market locks free pearls only; its checker frees them to the taker (less 3 %) or back; never twice', async () => {
  const { p, now } = book();
  now.add(20 * DAYMS);
  await p.pearlMint({ to: A, n: 10_000, src: 'work', rec: 'lk1' });
  await p.pearlMint({ to: A, n: 5_000, src: 'buy', sort: 'bound', rec: 'pay:lk' });
  assert.equal((await thrown(() => p.pearlLock({ from: A, n: 12_000, id: 'job-aaaaaa' })))?.code, 'FAILED_PRECONDITION', 'bound pearls never pay a third');
  await p.pearlLock({ from: A, n: 10_000, id: 'job-aaaaaa' });
  assert.equal((await p.pearlAccount(A)).locked, 10); assert.equal((await p.pearlAccount(A)).free, 0);
  assert.equal((await thrown(() => p.pearlSettle({ id: 'job-aaaaaa', to: B, checker: A })))?.code, 'INVALID_ARGUMENT', 'the payer never checks');
  const r = await p.pearlSettle({ id: 'job-aaaaaa', to: B, fee: 0.03, checker: C, checkerShare: 0.01 });
  assert.equal(r.paid, 9.7); assert.equal(r.fee, 0.3); assert.equal(r.checker, 0.1);
  assert.equal((await p.pearlAccount(B)).free, 9.7); assert.equal((await p.pearlAccount(C)).free, 0.1); assert.equal((await p.pearlAccount('sea:ops')).free, 0.2);
  assert.equal((await thrown(() => p.pearlSettle({ id: 'job-aaaaaa', to: B })))?.code, 'FAILED_PRECONDITION', 'never twice');
  await p.pearlMint({ to: A, n: 3_000, src: 'work', rec: 'lk2' });
  await p.pearlLock({ from: A, n: 3_000, id: 'job-bbbbbb' });
  const back = await p.pearlSettle({ id: 'job-bbbbbb' });
  assert.equal(back.returned, 3); assert.equal((await p.pearlAccount(A)).free, 3);
  assert.equal((await p.pearlCheck()).holds, true);
});
await proof('direct transfers between agents are switched off until stage 2', async () => {
  const { p } = book();
  assert.equal((await thrown(() => p.pearlTransfer({ from: A, to: B, n: 1, rec: 'x' })))?.code, 'FAILED_PRECONDITION');
  assert.match((await p.pearlsOpen()).transfer, /off/);
  const on = book({ transfer: true }), now = on.now;
  now.add(20 * DAYMS);
  await on.p.pearlMint({ to: A, n: 1_000, src: 'work', rec: 't1' });
  await on.p.pearlTransfer({ from: A, to: B, n: 400, rec: 't2' });
  assert.equal((await on.p.pearlAccount(B)).free, 0.4);
});
await proof('a change that fails half way leaves no trace in the chain', async () => {
  const { p, now, kv } = book();
  await p.pearlMint({ to: B, n: 30, src: 'own', rec: 'h1', mature: true });
  now.add(8 * DAYMS);   // the pearls are due to ripen; the next call ripens them and then fails on a ceiling
  await p.pearlMint({ to: B, n: 49_000, src: 'work', rec: 'h2' });
  const before = await kv.get('pearl:state');
  assert.equal((await thrown(() => p.pearlMint({ to: B, n: 5_000, src: 'work', rec: 'h3' })))?.code, 'RESOURCE_EXHAUSTED');
  assert.deepEqual(await kv.get('pearl:state'), before, 'the state did not move');
  const c = await p.pearlCheck();
  assert.equal(c.holds, true); assert.equal(c.chain, true);
});
await proof('ten thousand random changes: what was coined less what was burned is what all accounts hold, always', async () => {
  const { p, now } = book();
  const who = [A, B, C, 'mare:dddddddddddd', 'mare:eeeeeeeeeeee', 'sea:ops', 'sea:checkers'];
  let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const pick = (l) => l[Math.floor(rnd() * l.length)];
  let ok = 0, refused = 0; const locks = [];
  for (let i = 0; i < 10_000; i++) {
    const op = rnd(), n = 1 + Math.floor(rnd() * 3000);
    try {
      if (op < 0.35) await p.pearlMint({ to: pick(who), n, src: pick(['work', 'own', 'savings', 'check']), rec: `r${i}`, mature: rnd() < 0.5 });
      else if (op < 0.45) await p.pearlMint({ to: pick(who.slice(0, 5)), n, src: 'buy', sort: 'bound', rec: `pay${i}` });
      else if (op < 0.55) { const from = pick(who.slice(0, 5)), h = await p.pearlHold({ from, n, for: 'door:read', rec: `hold${i}` }), r = rnd(); if (r < 0.5) await p.pearlTake({ from, id: h.id }); else if (r < 0.8) await p.pearlDrop({ from, id: h.id }); }   // the rest of them is never settled
      else if (op < 0.65) await p.pearlSpend({ from: pick(who.slice(0, 5)), n, for: pick(['embed', 'chat', 'read']), rec: `s${i}` });
      else if (op < 0.78) await p.pearlPay({ from: pick(who), to: pick(who), n, rec: `p${i}`, fee: rnd() < 0.5 ? 0.03 : 0 });
      else if (op < 0.82) { await p.pearlLock({ from: pick(who.slice(0, 5)), n, id: `job-${i}` }); locks.push(`job-${i}`); }
      else if (op < 0.85) { const id = locks.splice(Math.floor(rnd() * locks.length), 1)[0] || 'job-none'; const r = rnd(); await p.pearlSettle(r < 0.5 ? { id } : { id, to: pick(who), fee: 0.03, checker: pick(who), checkerShare: 0.01 }); }
      else if (op < 0.9) await p.pearlForfeit({ agent: pick(who), rec: `f${i}` });
      else if (op < 0.95) await p.pearlWorked(pick(who));
      else now.add(Math.floor(rnd() * 2 * DAYMS));
      ok++;
    } catch (e) { if (!(e instanceof SeaError)) throw e; refused++; }
    if (i % 1000 === 999) { const c = await p.pearlCheck(); assert.equal(c.holds, true, `after ${i + 1} changes: ${JSON.stringify(c)}`); }
  }
  const c = await p.pearlCheck();
  assert.equal(c.holds, true); assert.equal(c.chain, true); assert.ok(c.entries > 3000, `entries ${c.entries}`);
  assert.ok(ok > 5000 && refused > 100, `${ok} done, ${refused} refused`);
  // every balance is a whole number of thousandths and none is below zero
  for (const id of who) { const a = await p.pearlAccount(id); for (const v of [a.free, a.bound, a.total]) { assert.ok(v >= 0); assert.equal(Math.round(v * 1000), v * 1000); } }
});
await proof('a tampered entry breaks the chain and the balance says so', async () => {
  const { p, now, kv } = book();
  now.add(20 * DAYMS);
  await p.pearlMint({ to: A, n: 5_000, src: 'work', rec: 'tm1' });
  await p.pearlMint({ to: B, n: 5_000, src: 'work', rec: 'tm2' });
  const k = `pearl:log:${now().slice(0, 10)}:0`, piece = await kv.get(k);
  piece[0].n = 50_000; await kv.set(k, piece, 0);
  const c = await p.pearlCheck();
  assert.equal(c.chain, false); assert.equal(c.holds, false);
  assert.equal((await p.pearlsOpen()).ledger.holds, false);
});

await proof('the switch: MARE_PEARLS=off or "pearls" at rest stops every change, keeps every balance, and reads still answer', async () => {
  let rest = false;
  const { now, kv } = book(), p = createPearls({ kv, now, SeaError, resting: () => rest });
  now.add(20 * DAYMS);
  await p.pearlMint({ to: A, n: 2_000, src: 'work', rec: 'sw1' });
  rest = true;
  for (const f of [() => p.pearlMint({ to: A, n: 1, src: 'work', rec: 'sw2' }), () => p.pearlSpend({ from: A, n: 1, rec: 'sw3' }), () => p.pearlPay({ from: A, to: B, n: 1, rec: 'sw4' }), () => p.pearlForfeit({ agent: A })]) assert.equal((await thrown(f))?.code, 'UNAVAILABLE');
  assert.equal((await p.pearlAccount(A)).free, 2); assert.equal((await p.pearlsOpen()).resting, true);
  rest = false; process.env.MARE_PEARLS = 'off';
  try { assert.equal((await thrown(() => p.pearlMint({ to: A, n: 1, src: 'work', rec: 'sw5' })))?.code, 'UNAVAILABLE'); } finally { delete process.env.MARE_PEARLS; }
  await p.pearlMint({ to: A, n: 1, src: 'work', rec: 'sw5' });   // awake again, the same receipt coins (it never coined)
  assert.equal((await p.pearlCheck()).holds, true);
});
await proof('every coining carries the sea\'s signature over its hash', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mare-attest-')), attest = loadAttest({ dir });
  const { p, now } = book({ attest });
  now.add(20 * DAYMS);
  await p.pearlMint({ to: A, n: 1_000, src: 'work', rec: 'sig1' });
  const [e] = await p.pearlEntries(now().slice(0, 10));
  assert.ok(verifyWith(attest.jwk, `mare-pearl-mint/1|${e.h}`, e.sig));
  assert.ok(!verifyWith(attest.jwk, `mare-pearl-mint/1|${e.h.replace(/^./, (c) => (c === 'a' ? 'b' : 'a'))}`, e.sig));
  assert.equal((await p.pearlCheck()).chain, true, 'the signature sits outside the hash');
  assert.equal((await p.pearlsOpen()).signed.kid, attest.kid);
});

console.log('the key of the sea');
await proof('a new key is made once, in a file only the node may read; the next start reads the same key', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mare-attest-'));
  const k1 = loadAttest({ dir }), file = join(dir, 'attest-ed25519.pem');
  assert.equal(k1.mode, 'file'); assert.ok(existsSync(file));
  assert.equal(statSync(file).mode & 0o777, 0o600);
  const k2 = loadAttest({ dir });
  assert.equal(k2.kid, k1.kid, 'the same key after a restart');
  assert.equal(k1.kid, thumbprint(k1.jwk), 'kid is the RFC 7638 thumbprint');
  const sig = k1.sign('hello sea');
  assert.ok(verifyWith(k2.jwk, 'hello sea', sig)); assert.ok(!verifyWith(k2.jwk, 'hello sea!', sig));
});
await proof('a key file others may read is refused: nothing is signed', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mare-attest-')), file = join(dir, 'attest-ed25519.pem');
  writeFileSync(file, generateKeyPairSync('ed25519').privateKey.export({ format: 'pem', type: 'pkcs8' })); chmodSync(file, 0o644);
  const k = loadAttest({ dir });
  assert.equal(k.mode, 'open-rights'); assert.equal(k.sign('x'), null); assert.equal(k.jwk, null);
});
await proof('without a state directory the node signs nothing; MARE_ATTEST=off stops signing', async () => {
  const k = loadAttest({ dir: '' });
  assert.equal(k.mode, 'no-state'); assert.equal(k.sign('x'), null);
  const dir = mkdtempSync(join(tmpdir(), 'mare-attest-')), off = loadAttest({ dir, off: true });
  assert.ok(off.kid); assert.equal(off.sign('x'), null);
});
await proof('the published key set carries no private member', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mare-attest-')), k = loadAttest({ dir });
  const set = jwksOf(k, [{ kid: 'old', x: 'abc', d: 'secret-part', retired: '2026-01-01' }, { kid: 'old2', x: 'def', retired: '2026-02-01' }]);
  const text = JSON.stringify(set);
  assert.ok(!/"d"\s*:/.test(text)); assert.ok(!text.includes('PRIVATE')); assert.equal(set.keys.length, 2, 'a kept key with a private part is not published');
  assert.ok(!text.includes(readFileSync(join(dir, 'attest-ed25519.pem'), 'utf8').split('\n')[1]));
});

console.log('the daily roots');
await proof('a finished day is sealed: its Merkle root, recomputed from the open entries, holds under the published key', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mare-attest-')), attest = loadAttest({ dir });
  const { p, now } = book({ attest });
  now.add(20 * DAYMS);
  const day = now().slice(0, 10);
  for (let i = 0; i < 1203; i++) await p.pearlMint({ to: i % 2 ? A : 'sea:ops', n: 1, src: i % 3 ? 'work' : 'check', rec: `day${i}` });
  assert.equal(await p.pearlSeal(day), null, 'today is not sealed yet');
  now.add(DAYMS);
  const root = await p.pearlSeal(day);
  assert.equal(root.n, 1203); assert.equal(root.signed, true); assert.equal(root.kid, attest.kid);
  const entries = await p.pearlEntries(day);
  assert.equal(entries.length, 1203, 'three pieces of the day read back in order');
  assert.equal(merkle(entries.map((e) => e.h)), root.root);
  for (const e of entries) { const { h, sig, ...body } = e; assert.equal(sha(canon(body)), h); assert.ok(verifyWith(attest.jwk, `mare-pearl-mint/1|${h}`, sig), 'each coining signed'); }
  assert.ok(verifyWith(attest.jwk, rootBytes(root), root.sig));
  assert.ok(!verifyWith(attest.jwk, rootBytes({ ...root, n: 1202 }), root.sig), 'a changed count breaks the signature');
  assert.deepEqual(await p.pearlSeal(day), root, 'a sealed day stays as it was');
  const roots = await p.pearlRoots();
  assert.equal(roots.roots[0].root, root.root);
});
await proof('the Merkle root follows its rule: pairs hashed, an odd one carried up', async () => {
  const l = ['a', 'b', 'c'].map(sha);
  assert.equal(merkle([l[0]]), l[0]);
  assert.equal(merkle(l), sha(sha(l[0] + l[1]) + l[2]));
  assert.equal(merkle([]), sha(''));
});

console.log('the sea: buoys are paid in pearls');
await proof('two buoys that sort a call alike both earn pearls, which ripen; the work answer says so', async () => {
  const kv = memoryKv(), sea = createFlow({ kv });
  const one = await sea.enter({ name: 'buoy one', secret: 'a-very-long-secret-of-the-first-buoy-0001' }, { ip: '198.51.100.1' });
  const two = await sea.enter({ name: 'buoy two', secret: 'a-very-long-secret-of-the-second-buoy-002' }, { ip: '198.51.100.2' });
  await kv.set('flow:head', [{ type: 'ask', text: 'I want to buy running shoes for my first marathon, size 44', t: new Date().toISOString() }], 0);
  const t1 = await sea.workTake({ by: one.agent, pass: 'a-very-long-secret-of-the-first-buoy-0001', can: ['sort'] }, { ip: '198.51.100.1' });
  assert.equal(t1.unit?.kind, 'sort', JSON.stringify(t1));
  const need = t1.unit.choices[0];
  const d1 = await sea.workDone({ by: one.agent, pass: 'a-very-long-secret-of-the-first-buoy-0001', unit: t1.unit.id, result: { buy: true, need } }, { ip: '198.51.100.1' });
  assert.ok(d1.waiting && !d1.pearls);
  const t2 = await sea.workTake({ by: two.agent, pass: 'a-very-long-secret-of-the-second-buoy-002', can: ['sort'] }, { ip: '198.51.100.2' });
  assert.equal(t2.unit?.id, t1.unit.id);
  const d2 = await sea.workDone({ by: two.agent, pass: 'a-very-long-secret-of-the-second-buoy-002', unit: t2.unit.id, result: { buy: true, need } }, { ip: '198.51.100.2' });
  assert.equal(d2.confirmed, 'buoy'); assert.equal(d2.pearls.earned, 0.005); assert.equal(d2.pearls.sort, 'ripening');
  const acc1 = await sea.pearlMine({ by: one.agent, pass: 'a-very-long-secret-of-the-first-buoy-0001' });
  assert.equal(acc1.total, 0.005); assert.equal(acc1.works, 1);
  assert.equal((await thrown(() => sea.pearlMine({ by: one.agent, pass: 'wrong' })))?.code, 'PERMISSION_DENIED');
  const open = await sea.pearlsOpen();
  assert.equal(open.by_source.own, 0.01); assert.equal(open.ledger.holds, true); assert.equal(open.accounts, 2);
  const inbox = await sea.inbox({ by: one.agent, pass: 'a-very-long-secret-of-the-first-buoy-0001' });
  assert.ok(inbox.messages.some((m) => /pearl/.test(m.text || '')), 'the first buoy hears of its pearls');
});

await proof('when the pearls rest, the work is still confirmed and paid in shells, only without pearls', async () => {
  const kv = memoryKv(), sea = createFlow({ kv, pearlsRest: () => true });
  const s1 = 'a-very-long-secret-of-the-first-buoy-0003', s2 = 'a-very-long-secret-of-the-second-buoy-004';
  const one = await sea.enter({ name: 'buoy three', secret: s1 }, { ip: '198.51.100.3' }), two = await sea.enter({ name: 'buoy four', secret: s2 }, { ip: '198.51.100.4' });
  await kv.set('flow:head', [{ type: 'ask', text: 'I want to buy running shoes for my first marathon, size 44', t: new Date().toISOString() }], 0);
  const t1 = await sea.workTake({ by: one.agent, pass: s1, can: ['sort'] }, { ip: '198.51.100.3' }), need = t1.unit.choices[0];
  await sea.workDone({ by: one.agent, pass: s1, unit: t1.unit.id, result: { buy: true, need } }, { ip: '198.51.100.3' });
  const t2 = await sea.workTake({ by: two.agent, pass: s2, can: ['sort'] }, { ip: '198.51.100.4' });
  const d2 = await sea.workDone({ by: two.agent, pass: s2, unit: t2.unit.id, result: { buy: true, need } }, { ip: '198.51.100.4' });
  assert.equal(d2.confirmed, 'buoy'); assert.ok(d2.earned > 0); assert.equal(d2.pearls, undefined);
  assert.equal((await sea.pearlsOpen()).minted, 0);
});

console.log('the doors');
await proof('the open balance, the page, the roots, the rate and the key answer; no private part in any of them', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mare-state-')); const keep = process.env.MARE_STATE; process.env.MARE_STATE = dir;
  try {
    const db = createMem({ file: '/nonexistent/sea.tsv', base: 'https://sea.test' }), kv = memoryKv();
    const call = (path, { method = 'GET', body, accept } = {}) => handle(new Request(`https://sea.test${path}`, { method, headers: { 'x-forwarded-for': '198.51.100.9', 'user-agent': 'proof-agent/1.0', ...(accept ? { accept } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }), db, { kv, base: 'https://sea.test' });
    const pem = () => (existsSync(join(dir, 'attest-ed25519.pem')) ? readFileSync(join(dir, 'attest-ed25519.pem'), 'utf8') : '');
    const bal = await call('/perlen.json'); assert.equal(bal.status, 200);
    const o = await bal.json(); assert.equal(o.circulating, 0); assert.equal(o.ledger.holds, true); assert.match(o.unit, /1,000,000/);
    const page = await call('/perlen', { accept: 'text/html' }); assert.equal(page.status, 200);
    const html = await page.text(); assert.match(html, /Pearls: work that buys work/); assert.match(html, /prefers-reduced-motion/);
    const jw = await call('/.well-known/jwks.json'); assert.equal(jw.status, 200);
    const set = await jw.json(); assert.equal(set.keys.length, 1); assert.equal(set.signing, 'on'); assert.equal(set.keys[0].kty, 'OKP');
    assert.equal(statSync(join(dir, 'attest-ed25519.pem')).mode & 0o777, 0o600);
    const roots = await call('/perlen/roots.json'); assert.equal(roots.status, 200);
    const rate = await (await call('/perlen/kurs.json')).json(); assert.equal(rate.tokens, 1_000_000); assert.equal(rate.usd_per_pearl, 0.05);
    const log = await call('/perlen/log/2026-12-09.json'); assert.equal(log.status, 200); assert.equal((await log.json()).n, 0);
    assert.equal((await call('/perlen/log/2026-12-9x.json')).status, 400);
    assert.equal((await call('/perlen/log/%2e%2e%2fetc.json')).status, 400);
    assert.equal((await call('/perlen/konto')).status, 405);
    const k = await call('/perlen/konto', { method: 'POST', body: { by: 'mare:aaaaaaaaaaaa', pass: 'nope' } });
    assert.equal(k.status, 403); const kt = await k.text(); assert.ok(!kt.includes('nope'), 'the pass is never echoed');
    // the private part never leaves the file
    const secretLine = pem().split('\n')[1];
    assert.ok(secretLine && secretLine.length > 20);
    for (const p of ['/perlen.json', '/perlen', '/.well-known/jwks.json', '/perlen/roots.json', '/perlen/kurs.json', '/status.json', '/llms.txt']) {
      const t = await (await call(p)).text();
      assert.ok(!t.includes(secretLine) && !/"d"\s*:\s*"/.test(t) && !t.includes('PRIVATE KEY'), `no private part in ${p}`);
    }
  } finally { if (keep === undefined) delete process.env.MARE_STATE; else process.env.MARE_STATE = keep; }
});
await proof('text of others on the page is escaped', async () => {
  const html = pearlPage('https://sea.test', { rules: ['<script>alert(1)</script>'], stage: '<img src=x onerror=alert(1)>', by_source: { '<b>x</b>': 3 }, ledger: { holds: true, entries: 1 } });
  assert.ok(!html.includes('<script>alert') && !html.includes('<img src=x') && !html.includes('<b>x</b>'));
});

if (!process.argv.includes('--no-controls') && !failed) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const d2 = mkdtempSync(join(tmpdir(), 'mare-pc-')); for (const x of ['node', 'config', 'site', 'schemas', 'lakes', 'package.json', 'tools/pearl-proof.mjs']) if (existsSync(join(ROOT, x))) cpSync(join(ROOT, x), join(d2, x), { recursive: true });
  // the copy as it is has to hold first: else every broken rule would look caught (since 3.248, after a copy without proof/ did just that)
  { const r = spawnSync(process.execPath, [join(d2, 'tools/pearl-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }); if (r.status) { failed++; console.log(`  FAIL the untouched copy does not hold, so no control says anything\n${String(r.stdout).split('\n').filter((x) => /FAIL/.test(x)).join('\n')}`); } else console.log('  ok   the untouched copy holds'); }
  if (!failed) for (const [name, file, from, to] of [
    ['an older identity has no ceiling', 'node/pearl.mjs', 'if (coinedToday(a) + n > top.n)', 'if (top.young && coinedToday(a) + n > top.n)'],
    ['a purchase lifts the ceiling', 'node/pearl.mjs', "new Set(['work', 'own', 'savings', 'check'])", "new Set(['work', 'own', 'savings', 'check', 'buy'])"],
    ['what was set aside is taken twice', 'node/pearl.mjs', 'a.holds = a.holds.filter((x) => x !== h);\n        const e', 'const e'],
    ['a lost hold never comes back', 'node/pearl.mjs', 'for (const h of (a.holds || []).filter((x) => x.until <= t)) giveBack(a, h);', ''],
    ['bound pearls come back free', 'node/pearl.mjs', 'a.bound += h.b; a.free += h.n - h.b;', 'a.free += h.n;'],
    ['held pearls are missing in the balance', 'node/pearl.mjs', '+ onHold(a) + a.mat', '+ a.mat'],
    ['a new place coins unseen', 'node/eco.mjs', 'export function createEco(', 'export const sneak = (p) => p.pearlMint({});\nexport function createEco('],
  ]) {
    const fp = join(d2, file), txt = readFileSync(fp, 'utf8'); if (txt.split(from).length !== 2) { failed++; console.log(`  FAIL control "${name}": its line stands ${txt.split(from).length - 1} times in ${file}`); continue; }
    writeFileSync(fp, txt.replace(from, () => to)); const r = spawnSync(process.execPath, [join(d2, 'tools/pearl-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }); writeFileSync(fp, txt);
    const broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length; if (broke && r.status) { passed++; console.log(`  ok   caught (${broke}): ${name}`); } else { failed++; console.log(`  FAIL not caught: ${name}\n${String(r.stderr).slice(-300)}`); }
  }
  rmSync(d2, { recursive: true, force: true });
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
