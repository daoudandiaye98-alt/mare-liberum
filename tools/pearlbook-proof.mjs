// Mare Liberum · proof of the pearl ledger by its properties (order OMEGA-20, since 3.250). tools/pearl-proof.mjs tries the rules one by one;
// here nobody chooses the case: the store dies at every single write of every kind of change, two ledgers stand on one store, changes run
// side by side, calls come twice, the clock jumps, and after every step an accountant who shares no line of code with the ledger reckons again.
//   whole      a change that a crash cut off has happened completely or not at all; the chain never tears
//   once       no receipt coins, pays, releases or pays out twice, whatever is repeated and whenever the node stopped
//   nobody     no account has less than nothing, in no part of it (free, bound, held, locked, ripening)
//   origin     pearls bought with money never become free ones: they are never paid to another agent, locked for a job or paid out
//   two books  the balances reckoned from the open entries alone are the balances of the accounts, account by account
//   second     the sea's own second book (node/pearlaudit.mjs) finds nothing where nothing is wrong, and names what somebody changed
//   funded     what a job coins was burned for it before; a pot that is empty coins nothing
// Negative controls at the end. No network. node tools/pearlbook-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { proof, say, finish, noNetwork } from './omega-kit.mjs';
noNetwork();
const { createPearls } = await import('../node/pearl.mjs'), { SeaError } = await import('../node/flow.mjs'), { reckon, createAudit } = await import('../node/pearlaudit.mjs');

const { A, B, C, D, OPS, CK, PEOPLE, DAYMS, clock, random, Died, node, audit, partsOf } = await import('./ledger-kit.mjs');
const code = async (f) => { try { await f(); return null; } catch (e) { if (!(e instanceof SeaError)) throw e; return e.code; } };
const ledger = (kv, now, o = {}) => createPearls({ kv, now, SeaError, ...o });

say('a crash at every single write');
// each kind of change, on a ledger that already holds something; the change is repeated after the restart, as an agent whose line broke would
const seeded = async (p) => { await p.pearlMint({ to: A, n: 9_000, src: 'work', rec: 'seed-a' }); await p.pearlMint({ to: A, n: 4_000, src: 'buy', sort: 'bound', rec: 'seed-b' }); await p.pearlMint({ to: B, n: 2_000, src: 'own', rec: 'seed-c', mature: true }); await p.pearlLock({ from: A, n: 3_000, id: 'job-seed' }); await p.pearlLock({ from: A, n: 1_000, id: 'po-seed0001' }); await p.pearlHold({ from: A, n: 4_500, for: 'door:read', rec: 'seed-h' }); };
const KINDS = {
  mint: { do: (p) => p.pearlMint({ to: C, n: 700, src: 'work', rec: 'w1' }), again: 'ALREADY_EXISTS', moved: (x, y) => (y.by[C] || 0) - (x.by[C] || 0), whole: 700 },
  'mint that ripens': { do: (p) => p.pearlMint({ to: D, n: 300, src: 'own', rec: 'w2', mature: true }), again: 'ALREADY_EXISTS', moved: (x, y) => (y.by[D] || 0) - (x.by[D] || 0), whole: 300 },
  spend: { do: (p) => p.pearlSpend({ from: A, n: 800, for: 'chat', rec: 's1' }), again: 'ALREADY_EXISTS', moved: (x, y) => x.by[A] - y.by[A], whole: 800 },
  pay: { do: (p) => p.pearlPay({ from: A, to: B, n: 1_000, rec: 'p1', fee: 0.03 }), again: 'ALREADY_EXISTS', moved: (x, y) => (y.by[B] || 0) - x.by[B], whole: 970 },
  lock: { do: (p) => p.pearlLock({ from: A, n: 500, id: 'job-new' }), again: 'ALREADY_EXISTS', moved: (x, y) => (y.locked[A] || 0) - x.locked[A], whole: 500 },
  'take what was held': { do: (p) => p.pearlTake({ from: A, id: SEED_HOLD, rec: 'seed-h' }), again: null, moved: (x, y) => x.by[A] - y.by[A], whole: 4_500 },
  'give back what was held': { do: (p) => p.pearlDrop({ from: A, id: SEED_HOLD }), again: null, moved: (x, y) => x.held[A] - y.held[A], whole: 4_500 },
  'release a job': { do: (p) => p.pearlSettle({ id: 'job-seed', to: B, fee: 0.03, checker: C, checkerShare: 0.01 }), again: 'FAILED_PRECONDITION', moved: (x, y) => (y.by[B] || 0) - x.by[B], whole: 2_910 },
  'give a job back': { do: (p) => p.pearlSettle({ id: 'job-seed' }), again: 'any', moved: (x, y) => x.locked[A] - (y.locked[A] || 0), whole: 3_000 },
  'a payout that left': { do: (p) => p.pearlSettle({ id: 'po-seed0001', burn: true, rec: 'payout:0xabc' }), again: null, moved: (x, y) => x.by[A] - y.by[A], whole: 1_000 },
  forfeit: { do: (p) => p.pearlForfeit({ agent: B, rec: 'f1' }), again: null, moved: (x, y) => x.by[B] - (y.by[B] || 0), whole: 2_000 },
};
let SEED_HOLD = null; { const n = node(), now = clock(); await seeded(ledger(n, now)); SEED_HOLD = n.disk.get(`pearl:acct:${A}`).holds[0].id; }
const look = (disk) => { const a = audit(disk), parts = Object.fromEntries([...disk].filter(([k, v]) => k.startsWith('pearl:acct:') && v).map(([k, v]) => [k.slice(11), partsOf(v)])); return { ...a, locked: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v.locked])), held: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v.held])) }; };
for (const [name, k] of Object.entries(KINDS)) await proof(`${name}: whichever write the node dies at, it happened completely or not at all, and asking again does not do it twice`, async () => {
  for (const late of [false, true]) {
    const probe = node(new Map(), { late }), now = clock(), p0 = ledger(probe, now); await seeded(p0); const before = probe.writes(), base = new Map([...probe.disk].map(([x, v]) => [x, structuredClone(v)])); await k.do(p0); const n = probe.writes() - before; assert.ok(n >= 1);
    for (let at = 0; at < n; at++) {
      const disk = new Map([...base].map(([x, v]) => [x, structuredClone(v)])), was = look(disk), dying = node(disk, { dieAt: at, late }); let answered = false; try { await k.do(ledger(dying, now)); answered = true; } catch (e) { if (!(e instanceof Died)) throw e; } dying.kill();
      const up = node(disk, { late }), p = ledger(up, now); await p.pearlAccount(A); assert.equal((await p.pearlCheck()).holds, true, `${name}, dead at write ${at + 1} of ${n}: the ledger does not hold`);
      const is = look(disk), d = k.moved(was, is); assert.ok(d === 0 || d === k.whole, `${name}, dead at write ${at + 1} of ${n}: ${d} of ${k.whole}`); if (answered) assert.equal(d, k.whole, `${name}: answered, and lost`);
      const again = await code(() => k.do(p)), end = look(disk); assert.equal(k.moved(was, end), k.whole, `${name}, dead at write ${at + 1} of ${n}, asked again (${again}): ${k.moved(was, end)} of ${k.whole}`);
      if (d === 0) assert.equal(again, null); else if (k.again && k.again !== 'any') assert.equal(again, k.again); else if (k.again === null) assert.equal(again, null, `${name}: ${again}`);
    }
  }
});

say('many at once');
await proof('two ledgers on one store (the gateway\'s sea and the main one) never write over each other', async () => {
  const n = node(), now = clock(), p = ledger(n, now), q = ledger(n, now); await p.pearlMint({ to: A, n: 10_000, src: 'work', rec: 'x0' });
  const out = await Promise.allSettled(Array.from({ length: 30 }, (_, i) => (i % 2 ? p : q).pearlSpend({ from: A, n: 1_000, for: 'chat', rec: `x${i + 1}` })));
  assert.equal(out.filter((x) => x.status === 'fulfilled').length, 10, 'ten pearls pay ten times one'); audit(n.disk); assert.equal((await p.pearlAccount(A)).total, 0);
});
await proof('one receipt sent twenty times at once coins once, spends once, locks once', async () => {
  const n = node(), now = clock(), p = ledger(n, now), q = ledger(n, now), all = (f) => Promise.allSettled(Array.from({ length: 20 }, (_, i) => f(i % 2 ? p : q)));
  assert.equal((await all((x) => x.pearlMint({ to: A, n: 900, src: 'work', rec: 'one' }))).filter((x) => x.status === 'fulfilled').length, 1);
  assert.equal((await all((x) => x.pearlSpend({ from: A, n: 10, for: 'chat', rec: 'one' }))).filter((x) => x.status === 'fulfilled').length, 1);
  assert.equal((await all((x) => x.pearlHold({ from: A, n: 10, for: 'chat', rec: 'two' }))).filter((x) => x.status === 'fulfilled').length, 1);
  assert.equal((await all((x) => x.pearlLock({ from: A, n: 10, id: 'job-one' }))).filter((x) => x.status === 'fulfilled').length, 1);
  assert.equal((await all((x) => x.pearlSettle({ id: 'job-one', to: B }))).filter((x) => x.status === 'fulfilled' && !x.value.again).length, 1);
  audit(n.disk); assert.equal((await p.pearlAccount(B)).total, 0.01);
});

await proof('who reads the open balance while others write never sees a hole that is none', async () => {
  const n = node(), now = clock(), p = ledger(n, now); await p.pearlMint({ to: A, n: 20_000, src: 'work', rec: 'l0' }); const seen = [], wrote = [];
  for (let i = 0; i < 60; i++) { wrote.push(p.pearlPay({ from: A, to: B, n: 100, rec: `l${i + 1}` })); if (i % 3 === 0) seen.push(p.pearlCheck()); } await Promise.all(wrote); for (const c of await Promise.all(seen)) assert.equal(c.holds, true, JSON.stringify(c));
});

say('funded, and what older versions left behind');
await proof('a pot gives only what was burned into it, across restarts, and an unknown pot gives nothing', async () => {
  const n = node(), now = clock(); let p = ledger(n, now); const mint = (m, rec) => code(() => p.pearlMint({ to: B, n: m, src: 'work', rec, from: 'kraftwerk' }));
  assert.equal(await mint(1, 'k0'), 'RESOURCE_EXHAUSTED'); await p.pearlMint({ to: A, n: 5_000, src: 'buy', sort: 'bound', rec: 'b' }); await p.pearlSpend({ from: A, n: 1_000, for: 'kraftwerk', rec: 'j1' }); await p.pearlSpend({ from: A, n: 1_000, for: 'chat', rec: 'j2' });
  assert.equal(await mint(850, 'k1'), null); assert.equal(await mint(151, 'k2'), 'RESOURCE_EXHAUSTED', 'what was spent on a chat pays no job'); p = ledger(node(n.disk), now); assert.equal(await mint(151, 'k3'), 'RESOURCE_EXHAUSTED'); assert.equal(await mint(150, 'k4'), null); assert.equal(await mint(1, 'k5'), 'RESOURCE_EXHAUSTED');
  assert.equal(await code(() => p.pearlMint({ to: B, n: 1, src: 'work', rec: 'k6', from: 'thin-air' })), 'INVALID_ARGUMENT'); assert.equal(await code(() => p.pearlMint({ to: B, n: 1, src: 'work', rec: 'k6' })), null, 'a refused receipt was not used up');
  audit(n.disk); assert.ok((await p.pearlCheck()).holds);
});
await proof('an entry a crash of an older version left in the log goes with the next change, and the chain holds', async () => {
  const n = node(), now = clock(), p = ledger(n, now); await p.pearlMint({ to: A, n: 5_000, src: 'work', rec: 'o1' }); const k = `pearl:log:${now().slice(0, 10)}:0`, piece = structuredClone(n.disk.get(k)); piece.push({ ...piece[0], seq: 2, h: 'f'.repeat(64) }); n.setNow(k, piece); n.disk.delete('pearl:wal');
  const q = ledger(node(n.disk), now); await q.pearlSpend({ from: A, n: 10, for: 'chat', rec: 'o2' }); audit(n.disk); assert.equal((await q.pearlCheck()).holds, true); assert.equal((await q.pearlEntries(now().slice(0, 10))).length, 2);
});
await proof('nothing of the ledger ends by itself: no account, no day of the chain, no receipt', async () => {
  const n = node(), now = clock(), ends = []; const set = n.setNow.bind(n); n.setNow = (k, v, ttl) => { if (ttl && v != null) ends.push(k); return set(k, v, ttl); }; const p = ledger(n, now); await seeded(p); await p.pearlSettle({ id: 'job-seed', to: B, fee: 0.03 }); now.add(DAYMS); await p.pearlSeal('2026-12-22'); assert.deepEqual(ends, []);
});

say('the second book (node/pearlaudit.mjs)');
const rawOf = (disk) => ({ state: disk.get('pearl:state'), entries: [...disk].filter(([k]) => k.startsWith('pearl:log:')).sort(([x], [y]) => (x < y ? -1 : 1)).flatMap(([, l]) => l), accounts: [...disk].filter(([k, v]) => k.startsWith('pearl:acct:') && v).map(([k, v]) => [k.slice(11), v]), locks: [...disk].filter(([k]) => k.startsWith('pearl:lock:')).map(([k, v]) => [k.slice(11), v]) });
await proof('it names what does not agree: a changed entry, a balance out of nothing, a lost lock, bound pearls made free, a payout nobody wrote down', async () => {
  const made = async () => { const n = node(), now = clock(), p = ledger(n, now); await seeded(p); await p.pearlPay({ from: A, to: B, n: 500, rec: 'q' }); return n.disk; }, tell = async (f, o = {}) => { const d = await made(); f(d); return reckon({ ...rawOf(d), ...o }).findings.map((x) => x.check); }, acct = (d, id) => d.get(`pearl:acct:${id}`), log = (d) => d.get('pearl:log:2026-12-22:0');
  assert.deepEqual(await tell(() => {}), []); assert.deepEqual(await tell((d) => { log(d)[1].n = 9; }), ['chain', 'accounts', 'origin', 'sums']); assert.deepEqual(await tell((d) => { acct(d, B).free += 1; }), ['accounts', 'sums']); assert.deepEqual(await tell((d) => { d.get('pearl:lock:job-seed').state = 'released'; }), ['locks']);
  assert.deepEqual(await tell((d) => { acct(d, A).holds[0].b -= 100; }), ['origin']); assert.deepEqual(await tell((d) => { acct(d, A).free -= 6_000; acct(d, B).free += 6_000; }), ['negative', 'accounts']); assert.deepEqual(await tell(() => {}, { paidOut: 5 }), ['payouts']); assert.deepEqual(await tell((d) => { log(d).pop(); }), ['accounts', 'chain']); assert.deepEqual(await tell((d) => { d.delete(`pearl:acct:${B}`); }), ['accounts', 'sums']);
  assert.doesNotMatch(readFileSync(new URL('../node/pearlaudit.mjs', import.meta.url), 'utf8'), /from '\.\//, 'it shares no code with the ledger');
});
await proof('its door: kinds, who paid for them, and what could be asked back as money against what is there; no account is named', async () => {
  const { nodeOf } = await import('./omega-kit.mjs'), sea = await nodeOf(); const empty = await sea.ask('/perlen/abgleich.json'); assert.equal(empty.s, 200); assert.equal(empty.j.holds, true); assert.equal(empty.j.circulating, 0);
  const n = node(), now = clock(), p = ledger(n, now); await seeded(p); const a = createAudit({ kv: n, now, reserve: { reserveOpen: async () => ({ reserve_usd: 0.1, wallet: { usdc: 0.2, read_at: now() } }) } }), out = await a.pearlAudit();
  assert.equal(out.holds, true); assert.deepEqual(out.kinds, { bought_and_bound: 0, earned_and_free: 4.5, earned_and_ripening: 2, set_aside_for_purchases: 4.5, locked_for_jobs: 3, locked_for_payouts: 1 }); assert.deepEqual(out.paid_for_by, { money_of_others: 4, pearls_burned_for_the_work: 9, the_sea_itself: 2, what_the_sea_itself_coined_costs_at_most_usd: 0.1 });
  assert.equal(out.claims.could_be_asked_as_money, 11); assert.equal(out.claims.never_as_money, 4); assert.equal(out.claims.at_par_usd, 0.55); assert.equal(out.claims.not_covered_usd, 0.35); assert.doesNotMatch(JSON.stringify(out), /mare:[a-z2-9]{12}/); assert.equal((await createAudit({ kv: { get: n.get } }).pearlAudit()).holds, null, 'what cannot be reckoned is not called sound');
});

say('anything, in any order');
await proof('forty random lives of the ledger: 6,000 changes, side by side, repeated, with jumps of the clock, restarts and crashes in the middle', async () => {
  let done = 0, refused = 0, crashes = 0, restarts = 0;
  for (let life = 1; life <= 40; life++) {
    const r = random(life * 7919), pick = (l) => l[Math.floor(r() * l.length)], now = clock(); let n = node(new Map(), { late: r() < 0.5 }), p = ledger(n, now), q = ledger(n, now), told = 0; const recs = [], locks = [], holds = [];
    const act = () => {
      const x = r(), m = 1 + Math.floor(r() * 4000), rec = recs.length && r() < 0.15 ? pick(recs) : `r${life}-${recs.length}`, L = r() < 0.5 ? p : q; recs.push(rec);
      if (x < 0.3) return () => L.pearlMint({ to: pick([...PEOPLE, OPS, CK]), n: m, src: pick(['work', 'own', 'savings', 'check']), rec, mature: r() < 0.4 });
      if (x < 0.42) return () => L.pearlMint({ to: pick(PEOPLE), n: m, src: 'buy', sort: 'bound', rec });
      if (x < 0.52) return () => L.pearlSpend({ from: pick(PEOPLE), n: m, for: 'chat', rec });
      if (x < 0.62) { const from = pick(PEOPLE); return () => L.pearlHold({ from, n: m, for: 'door:read', rec }).then((h) => { holds.push([from, h.id, rec]); }); }
      if (x < 0.7 && holds.length) { const [from, id, hr] = pick(holds); return () => (r() < 0.6 ? L.pearlTake({ from, id, rec: hr }) : L.pearlDrop({ from, id })); }
      if (x < 0.8) return () => L.pearlPay({ from: pick([...PEOPLE, OPS]), to: pick([...PEOPLE, OPS]), n: m, rec, fee: pick([0, 0.03, 0.2]) });
      if (x < 0.87) { const id = `job-${life}-${locks.length}`; return () => L.pearlLock({ from: pick(PEOPLE), n: m, id }).then(() => { locks.push(id); }); }
      if (x < 0.94 && locks.length) { const id = pick(locks); return () => L.pearlSettle(pick([{ id }, { id, to: pick(PEOPLE), fee: 0.03, checker: pick(PEOPLE), checkerShare: 0.01 }, { id, burn: true, rec: `payout:${id}` }])); }
      if (x < 0.97) return () => L.pearlForfeit({ agent: pick(PEOPLE), rec });
      return () => L.pearlWorked(pick(PEOPLE));
    };
    for (let i = 0; i < 150;) {
      const batch = Array.from({ length: 1 + Math.floor(r() * 5) }, act); i += batch.length;
      const crash = r() < 0.06; if (crash) { const disk = n.disk, late = r() < 0.5; n.kill(); n = node(disk, { late, dieAt: Math.floor(r() * 14) }); p = ledger(n, now); q = ledger(n, now); }
      for (const o of await Promise.allSettled(batch.map((f) => f()))) { if (o.status === 'fulfilled') done++; else if (o.reason instanceof SeaError) refused++; else if (!(o.reason instanceof Died)) throw o.reason; }
      if (crash || r() < 0.04) { if (crash) crashes++; else restarts++; const disk = n.disk; n.kill(); n = node(disk, { late: r() < 0.5 }); p = ledger(n, now); q = ledger(n, now); await p.pearlAccount(A); }
      if (r() < 0.1) now.add(Math.floor(r() * 9 * DAYMS));
      audit(n.disk); const st = n.disk.get('pearl:state'); if (st) { assert.ok(st.minted >= told, 'what was coined never becomes less'); told = st.minted; }
    }
    assert.equal((await p.pearlCheck()).holds, true, `life ${life}`); const two = reckon(rawOf(n.disk)); assert.deepEqual(two.findings, [], `life ${life}: the second book of the sea says the same`); assert.equal(two.circulating, audit(n.disk).sum);
  }
  say(`       ${done} changes done, ${refused} refused, ${crashes} crashes, ${restarts} restarts`); assert.ok(done > 2000 && refused > 500 && crashes > 30);
});

await finish('pearlbook-proof.mjs', [
  ['what a crash cut off stays cut off', 'node/pearl.mjs', "if (w && w.op > ((await kv.get('pearl:state'))?.ops || 0))", 'if (w === 1)'],
  ['the change is not written down first', 'node/pearl.mjs', "await put('pearl:wal', w, 0); line.whole = false;", ''],
  ['every ledger waits in a line of its own', 'node/pearl.mjs', 'const line = lineOf(kv);', 'const line = { last: Promise.resolve(), whole: false };'],
  ['an entry nobody counted stays in the log', 'node/pearl.mjs', '.filter((e) => e.seq < list[0].seq)', ''],
  ['a pot gives more than was paid in', 'node/pearl.mjs', 'if (p.out + n > p.in) throw', 'if (p.out + n > p.in * 1.2) throw'],
  ['the same payout twice is refused, and the queue stands', 'node/pearl.mjs', "if (lid.startsWith('po-') && !to", 'if (false && !to'],
  ['bought pearls come back free', 'node/pearl.mjs', 'a.bound += h.b; a.free += h.n - h.b;', 'a.free += h.n;'],
  ['a job is released with the pearls still locked', 'node/pearl.mjs', 'a.locked = (a.locked || 0) - L.n;', ''],
  ['an account ends after a while', 'node/pearl.mjs', 'const KEEP_S = 0;', 'const KEEP_S = 800 * 86400;'],
]);
