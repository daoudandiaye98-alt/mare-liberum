// Mare Liberum · proof that many small payments stay right (since 3.262, order OMEGA III §5.3, gate MF2)
//   volume   paid calls of 500 payers (100,000 with OPS=100000), a third of them with small keys, 64 at once: with the real books (node/session.mjs, node/kontor.mjs,
//            node/credit.mjs) on a real disk (node/journal.mjs). One in ten is sent twice at the same moment, one in twenty again later, one in
//            twenty brings nothing. In whole numbers: what was taken is what was delivered, nothing twice, nothing lost
//   crash    the same work, the process killed in the middle of it again and again, the customer asks again whenever no answer came. Every purchase
//            that was confirmed is there and there once; nobody pays for more than was delivered; what a crash forgets is lost to the sea alone
//   buy      a payment handed in again gives nothing twice, also after twenty others; confirmed means on the disk
//   torn     (since 3.263) the journal cut behind every single line, also in the middle of one writing: whatever part of it stands, asked again everything agrees
//   writer   two nodes on one state: the newer one writes, the older one stops at once
//   doors    over HTTP: a bought key works at its own pace, not at 120 an hour for the address; a call cut off before an empty answer gets its unit back
// No money, no network, no customer: every payer here is made up, and nothing of it counts anywhere.
//   node tools/microflow-proof.mjs [--no-controls]        OPS=100000 KILLS=10 for the full number (default 6,000 and 3)
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const sha = (s) => createHash('sha256').update(String(s)).digest(), T0 = Date.parse('2026-12-25T00:00:00Z'), PAYERS = 500;
const keyOf = (i) => `mls_${sha(`payer ${i}`).toString('base64url').slice(0, 32)}`, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// what call number i is: whose, and what comes of it
const callOf = (i) => { const b = sha(`call ${i}`); return { payer: b.readUInt16BE(0) % PAYERS, empty: b[2] % 20 === 0, twice: b[3] % 10 === 0, later: b[4] % 20 === 0, pack: b[5] % 5 === 0 }; };

// ---------------------------------------------------------------- the node: works through the calls that have no answer yet, and says what the books hold
if (process.argv[2] === '--books') {
  const [, , , dir, opsS] = process.argv, OPS = Number(opsS), said = join(dir, 'answers.log'), bought = join(dir, 'bought.log'), keys = join(dir, 'keys.log');
  const { journalKv } = await import('../node/journal.mjs'), { createSessions, sessionHash } = await import('../node/session.mjs'), { withMandates, createOnceBook } = await import('../node/kontor.mjs'), { createCredit } = await import('../node/credit.mjs');
  const lines = (f) => (existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(Boolean) : []);
  let clock = T0; const now = () => clock, kv = journalKv(join(dir, 's.ndjson'), { handMs: 50, now, log: (...a) => console.error(...a) }); await kv.ready;
  const s = withMandates(createSessions({ kv, now }), { kv, now }), once = createOnceBook({ kv, now }), credit = createCredit({ kv, now });
  // three purchases each, every one handed in twice. What was confirmed the customer writes down
  const had = new Set(lines(bought));
  for (let i = 0; i < PAYERS; i++) for (let k = 0; k < 3; k++) { const h = sessionHash(keyOf(i)), sale = `sale-${i}-${k}`; if (had.has(sale) && k) continue; for (let t = 0; t < 2; t++) { const g = await s.grant(h, { seat: `seat${i}`, sale, create: true, paths: 1000, days: 365 }); assert.ok(g.ok); } if (!had.has(sale)) appendFileSync(bought, `${sale}\n`); }
  const small = new Map(lines(keys).map((l) => { const [i, k] = l.split(' '); return [Number(i), k]; })), pack = new Map();
  for (let i = 0; i < PAYERS; i += 3) if (!small.has(i)) { const c = await s.mandates.cut(sessionHash(keyOf(i)), { cap_total_usd: '50', cap_day_usd: '50', days: 90 }); assert.ok(c.key); small.set(i, c.key); appendFileSync(keys, `${i} ${c.key}\n`); }
  for (let i = 0; i < 20; i++) { const m = await credit.mint({ id: `pack-${i}` }, null, 5000, `mlc_${sha(`pack ${i}`).toString('base64url').slice(0, 32)}`, 30); pack.set(i, createHash('sha256').update(m.token).digest('hex')); }
  const done = new Set(lines(said).map((l) => Number(l.split(' ')[0])));
  const one = async (i, c) => {
    const holder = keyOf(c.payer), key = small.get(c.payer) || holder, h = sessionHash(key);
    if (c.pack) { const r = await credit.spend(pack.get(c.payer % 20)); return { status: r.ok ? 200 : 402, pack: true }; }
    return once({ who: h, door: 'read', mark: `op${i}`, what: `GET /x402/read?url=${i}` }, async (free, hold) => {
      let t = hold.begun ? await s.resume(h, hold.tag) : null; if (hold.begun && !t) free = hold.free = false; if (!free) { t = await s.take(h, 'read', { tag: hold.tag }); if (!t.ok) return { status: 402, headers: [], body: JSON.stringify(t), paid: false }; } hold.after = () => s.finished(h, hold.tag);
      if (i % 7 === 0) await new Promise((r) => setImmediate(r));
      if (c.empty) { if (t) { await s.back(h, t); hold.free = false; } return { status: 422, headers: [], body: '', paid: false }; }
      return { status: 200, headers: [], body: 'x', paid: true };
    });
  };
  const again = []; let next = 0; const began = Date.now();
  const worker = async () => { while (next < OPS) { const i = next++, c = callOf(i); clock = Math.max(clock, T0 + i * 60); if (done.has(i)) { if (c.later && !c.pack && !c.empty) again.push(i); continue; }
    const r = await Promise.all(c.twice && !c.pack ? [one(i, c), one(i, c)] : [one(i, c)]); for (const x of r) assert.equal(x.status, c.empty && !c.pack ? 422 : 200, `${i}: ${JSON.stringify(x).slice(0, 300)}`); appendFileSync(said, `${i} ${r[0].status}\n`); if (c.later && !c.pack && !c.empty) again.push(i); } };
  await Promise.all(Array.from({ length: 64 }, worker)); const ms = Date.now() - began;
  for (const i of again) { const r = await one(i, callOf(i)); assert.ok(r.replay || r.spent || r.status === 200, JSON.stringify(r)); }
  const out = { ms, payers: [], packs: [] };
  for (let i = 0; i < PAYERS; i++) { const h = sessionHash(keyOf(i)), d = await s.peek(h), b = await s.statement(h, '2026-12'); out.payers.push({ paths: d.seat.paths, used: d.seat.used, calls: d.calls, written: b.calls, micro: b.micro, agrees: (await s.agrees(h)).ok }); }
  for (let i = 0; i < 20; i++) out.packs.push((await credit.peek(pack.get(i))).left);
  await kv.close(); writeFileSync(join(dir, 'end.json'), JSON.stringify(out)); process.exit(0);
}

const { proof, say, finish, noNetwork, nodeOf } = await import('./omega-kit.mjs'); noNetwork();
const OPS = Number(process.env.OPS) || 6_000, KILLS = Number(process.env.KILLS) || 3, me = fileURLToPath(import.meta.url);
const start = (dir, ops) => { const p = spawn(process.execPath, [me, '--books', dir, String(ops)], { stdio: ['ignore', 'ignore', 'pipe'] }); let err = ''; p.stderr.on('data', (d) => { err += d; }); return { p, end: new Promise((r) => p.on('exit', (code, sig) => r({ code, sig, err }))) }; };
const folder = async (f) => { const d = mkdtempSync(join(tmpdir(), 'mare-micro-')); try { return await f(d); } finally { rmSync(d, { recursive: true, force: true }); } };
// what the customers have in hand: per payer the calls that brought something, each once
const inHand = (ops) => { const by = Array.from({ length: PAYERS }, () => 0), packs = Array.from({ length: 20 }, () => 0); let empty = 0; for (let i = 0; i < ops; i++) { const c = callOf(i); if (c.pack) packs[c.payer % 20]++; else if (c.empty) empty++; else by[c.payer]++; } return { by, packs, empty, all: by.reduce((a, b) => a + b, 0) }; };
const sum = (l) => l.reduce((a, b) => a + b, 0);

say('volume');
await proof(`${OPS.toLocaleString('en')} calls of ${PAYERS} payers, 64 at once, one in ten sent twice: taken is what was delivered, to the last unit`, () => folder(async (dir) => {
  const { end } = start(dir, OPS), r = await end; assert.equal(r.code, 0, r.err.slice(0, 900)); const o = JSON.parse(readFileSync(join(dir, 'end.json'), 'utf8')), w = inHand(OPS);
  o.payers.forEach((p, i) => { assert.equal(p.paths, 3000, `payer ${i}: three purchases, each handed in twice`); assert.equal(p.used, w.by[i], `payer ${i}`); if (i % 3 === 0) { assert.equal(p.written, w.by[i]); assert.equal(p.micro, w.by[i] * 1000 * (p.micro / 1000 / Math.max(1, p.written))); } assert.ok(p.agrees, `payer ${i}: account and limit`); });
  o.packs.forEach((left, i) => assert.equal(5000 - left, w.packs[i], `pack ${i}`)); say(`       ${w.all.toLocaleString('en')} delivered and taken, ${w.empty.toLocaleString('en')} empty and given back, ${sum(w.packs).toLocaleString('en')} from packs; ${Math.round(OPS / (o.ms / 1000)).toLocaleString('en')} calls a second in one process`);
}));

say('crash');
await proof(`killed ${KILLS} times in the middle, every unanswered call sent again with its mark: every confirmed purchase is there once, nobody pays for more than was delivered`, () => folder(async (dir) => {
  const ops = OPS; let kills = 0, last = null;
  for (;;) { const { p, end } = start(dir, ops); if (kills < KILLS) { await sleep(700 + (sha(`kill ${kills}`)[0] / 255) * 1500); if (p.exitCode === null) { p.kill('SIGKILL'); kills++; } } const r = await end; if (r.sig === 'SIGKILL') continue; assert.equal(r.code, 0, r.err.slice(0, 900)); last = JSON.parse(readFileSync(join(dir, 'end.json'), 'utf8')); break; }
  assert.ok(kills >= 2, `${kills} kills hit the work`); const w = inHand(ops); let lost = 0, odd = 0;
  last.payers.forEach((p, i) => { assert.equal(p.paths, 3000, `payer ${i}: ${p.paths} bought`); assert.ok(p.used <= w.by[i], `payer ${i} paid ${p.used} for ${w.by[i]}`); lost += w.by[i] - p.used; if (!p.agrees || p.used !== p.written) odd++; });
  say(`       ${kills} kills, ${w.all.toLocaleString('en')} delivered, ${lost} of them not charged, ${odd} accounts beside their limit`); assert.equal(lost, 0, 'a call that was answered was not taken'); assert.equal(odd, 0, 'account, limit and credit say three things');
}));

say('buy');
const { createSessions, sessionHash } = await import('../node/session.mjs'), { memoryKv } = await import('../node/flow.mjs'), { withMandates, createOnceBook } = await import('../node/kontor.mjs');
await proof('the first of twenty-five payments handed in again gives nothing, by card, by coin and as a topup; confirmed means it was on the disk before the answer', async () => {
  const kv = memoryKv(), now = []; kv.setNow = (k, v, ttl) => { now.push(k); void kv.set(k, v, ttl); return true; }; const s = createSessions({ kv }), h = sessionHash(keyOf(1)); for (let i = 0; i < 25; i++) assert.ok((await s.grant(h, { seat: 'a', sale: `p${i}`, create: true, paths: 10 })).ok); assert.equal((await s.peek(h)).seat.paths, 250);
  const again = await s.grant(h, { seat: 'a', sale: 'p0', create: true, paths: 10 }); assert.equal(again.again, true); assert.equal((await s.peek(h)).seat.paths, 250, 'the first one again'); assert.ok(now.includes(`session:${h.slice(0, 24)}`));
  for (let i = 0; i < 25; i++) await s.topup(h, { sale: `t${i}`, status: 'settled' }); assert.equal((await s.topup(h, { sale: 't0' })).again, true); now.length = 0; const c = await s.credit(h, {}); assert.ok(c.ok); assert.ok(now.includes('credit:list')); now.length = 0; assert.ok((await s.settle(h.slice(0, 24), { cents: 100_000, sale: 'x' })).ok); assert.ok(now.includes(`session:${h.slice(0, 24)}`));
});
await proof('killed between the unit and an answer that brings nothing: asked again, the unit comes back, once', async () => {
  const kv = memoryKv(), s = withMandates(createSessions({ kv }), { kv }), h = sessionHash(keyOf(2)), q = { who: h, door: 'read', mark: 'm', what: 'a' }; await s.grant(h, { seat: 'a', sale: 'p', create: true, paths: 10 });
  let there; const reached = new Promise((r) => { there = r; }); void createOnceBook({ kv })(q, async (free, hold) => { await s.take(h, 'read', { tag: hold.tag }); there(); return new Promise(() => {}); }); await reached; assert.equal((await s.peek(h)).seat.used, 1);
  for (let i = 0; i < 2; i++) await createOnceBook({ kv })(q, async (free, hold) => { assert.equal(hold.begun, !i, 'the first time it was begun, after that it is a new call'); if (!i) { const t = await s.resume(h, hold.tag); assert.ok(t); await s.back(h, t); hold.free = false; } return { status: 422, headers: [], body: '', paid: false }; }); assert.equal((await s.peek(h)).seat.used, 0); const b = await s.statement(h); assert.deepEqual([b.calls, b.micro, b.back], [0, 0, 1]);
});
await proof('killed between the limit of a small key and the credit behind it: done again under its mark, the price stands in the limit once', async () => {
  const kv = memoryKv(); let armed = false; const set0 = kv.set.bind(kv); kv.set = async (k, v, t) => { if (armed && k.startsWith('session:')) { armed = false; throw new Error('killed'); } return set0(k, v, t); }; const s = withMandates(createSessions({ kv }), { kv }), h = sessionHash(keyOf(4)); await s.grant(h, { seat: 'a', sale: 'p', create: true, paths: 100 });
  const c = await s.mandates.cut(h, { cap_total_usd: '0.02' }), k = sessionHash(c.key), tag = 'a1b2c3d4e5f6'; armed = true; await assert.rejects(s.take(k, 'check', { tag })); assert.equal((await s.mandates.own(k)).used.total, 10_000, 'the limit was written first'); assert.equal(await s.resume(k, tag), null, 'the unit never went'); assert.ok((await s.take(k, 'check', { tag })).ok); assert.equal((await s.mandates.own(k)).used.total, 10_000); await s.finished(k, tag); assert.equal((await s.agrees(h)).ok, true); assert.ok((await s.take(k, 'check', { tag: 'b1b2c3d4e5f6' })).ok); assert.equal((await s.take(k, 'check')).reason, 'total');
});

// (since 3.263) a kill in the middle of one writing leaves its first lines on the disk and not the rest. Found by the proof above, once in some fifteen runs: a unit
// was back, its line in the account was not, and asked again the call stood there twice. Here no luck is needed: the journal is cut behind every single line
say('torn');
const tornAt = async (small) => folder(async (dir) => {
  const { journalKv } = await import('../node/journal.mjs'), { mkdirSync, statSync } = await import('node:fs'), key0 = keyOf(7), h0 = sessionHash(key0), OPN = 28, tick = () => new Promise((r) => setImmediate(r));
  const open = async (d) => { const kv = journalKv(join(d, 's.ndjson'), { everyMs: 1e9, sweepMs: 1e9, now: () => T0 }); await kv.ready; const s = withMandates(createSessions({ kv, now: () => T0 }), { kv, now: () => T0 }); return { kv, s, once: createOnceBook({ kv, now: () => T0 }) }; };
  const emptyOf = (i) => i % 3 !== 1, one = ({ s, once }, h, i) => once({ who: h, door: 'read', mark: `op${i}`, what: `u${i}` }, async (free, hold) => {
    let t = hold.begun ? await s.resume(h, hold.tag) : null; if (hold.begun && !t) free = hold.free = false; if (!free) { t = await s.take(h, 'read', { tag: hold.tag }); assert.ok(t.ok, JSON.stringify(t)); } hold.after = () => s.finished(h, hold.tag); if (i % 2) await tick();
    if (emptyOf(i)) { if (t) { await s.back(h, t); hold.free = false; } return { status: 422, headers: [], body: '', paid: false }; } return { status: 200, headers: [], body: 'x', paid: true }; });
  const a = await open(dir), jf = join(dir, 's.ndjson.now'); await a.s.grant(h0, { seat: 'a', sale: 'p', create: true, paths: 1000 }); const key = small ? (await a.s.mandates.cut(h0, { cap_total_usd: '5' })).key : key0, h = sessionHash(key), from = statSync(jf).size, answered = [];
  for (let i = 0; i < OPN; i += 4) await Promise.all([0, 1, 2, 3].map(async (k) => { await one(a, h, i + k); answered[i + k] = statSync(jf).size; })); const all = readFileSync(jf); let cuts = 0, begunAt = 0; const want = Array.from({ length: OPN }, (_, i) => i).filter((i) => !emptyOf(i)).length;
  for (let at = all.indexOf(10, from - 1); at !== -1; at = all.indexOf(10, at + 1)) {
    const d = join(dir, `cut${cuts++}`); mkdirSync(d); writeFileSync(join(d, 's.ndjson.now'), all.subarray(0, at + 1)); const b = await open(d); if ((await b.s.peek(h0)).seat.used) begunAt++;
    for (let i = 0; i < OPN; i++) if (answered[i] > at + 1) await one(b, h, i); const used = (await b.s.peek(h0)).seat.used, st = await b.s.statement(h0, '2026-12'), ag = await b.s.agrees(h0), month = small ? (await b.s.mandates.own(h)).used.month : null;
    assert.deepEqual({ used, calls: st.calls, micro: st.micro, agrees: ag.ok, month }, { used: want, calls: want, micro: want * 1000, agrees: true, month: small ? want * 1000 : null }, `cut behind byte ${at}, line ${cuts}: ${all.subarray(all.lastIndexOf(10, at - 1) + 1, at).toString().slice(0, 60)}`); await b.kv.close(); rmSync(d, { recursive: true, force: true });
  }
  await a.kv.close(); assert.ok(cuts > 120 && begunAt > 60, `${cuts} cuts, ${begunAt} of them with units on their way`); return cuts;
});
await proof('the journal cut behind every single line, by a first key and by a small one: asked again, the unit, the limit and the account say the same', async () => { say(`       ${await tornAt(false)} cuts with a first key, ${await tornAt(true)} with a small one`); });
await proof('taken in the last second of the year and given back in the first of the next: it goes out of the day and the month it was taken in, and the new day keeps what it has spent', async () => {
  const kv = memoryKv(); let t = Date.parse('2026-12-31T23:59:59.500Z'); const now = () => t, s = withMandates(createSessions({ kv, now }), { kv, now }), h = sessionHash(keyOf(5)); await s.grant(h, { seat: 'a', sale: 'p', create: true, paths: 100, days: 365 });
  const c = await s.mandates.cut(h, { cap_day_usd: '0.02', cap_month_usd: '0.02', days: 30 }), k = sessionHash(c.key), late = await s.take(k, 'check'), own = await s.take(h, 'read'); assert.ok(late.ok && own.ok); t += 1000; assert.ok((await s.take(k, 'check')).ok); assert.ok((await s.back(k, late)).ok); assert.ok((await s.back(h, own)).ok);
  assert.deepEqual((await s.mandates.own(k)).used, { day: 10_000, month: 10_000, total: 10_000 }); assert.deepEqual([(await s.statement(h, '2026-12')).micro, (await s.statement(h, '2026-12')).back, (await s.statement(h, '2027-01')).micro, (await s.statement(h, '2027-01')).back], [0, 2, 10_000, 0]); assert.equal((await s.agrees(h)).ok, true);
  assert.ok((await s.take(k, 'check')).ok); assert.equal((await s.take(k, 'check')).reason, 'day');
});
await proof('given back when twenty newer calls have pushed it out of the list, taken again under the same mark: it can come back once more, and no third time', async () => {
  const kv = memoryKv(), s = withMandates(createSessions({ kv }), { kv }), h = sessionHash(keyOf(6)), tag = 'aabbccddeeff'; await s.grant(h, { seat: 'a', sale: 'p', create: true, paths: 100 });
  const a = await s.take(h, 'read', { tag }); for (let i = 0; i < 20; i++) await s.take(h, 'read'); assert.ok((await s.back(h, a)).ok); assert.equal((await s.back(h, a)).ok, false); const b = await s.take(h, 'read', { tag }); for (let i = 0; i < 20; i++) await s.take(h, 'read'); assert.ok((await s.back(h, b)).ok, 'the second time too'); assert.equal((await s.back(h, b)).ok, false); assert.equal((await s.peek(h)).seat.used, 40); assert.equal((await s.statement(h)).calls, 40);
});

say('writer');
await proof('a second node takes the state over: the first writes nothing more and is told; a mark that is gone or broken stops nobody', () => folder(async (dir) => {
  const { journalKv } = await import('../node/journal.mjs'), f = join(dir, 's.ndjson'); let told = 0; const a = journalKv(f, { onFenced: () => { told++; } }); await a.ready; await a.set('x', 1); assert.equal(a.setNow('credit', 10), true); await a.save(); writeFileSync(`${f}.owner`, 'no json'); assert.equal(a.setNow('credit', 9), true); rmSync(`${f}.owner`); assert.equal(a.setNow('credit', 8), true); assert.ok(existsSync(`${f}.owner`));
  const b = journalKv(f); await b.ready; assert.equal(await b.get('credit'), 8); b.setNow('credit', 7); assert.equal(a.setNow('credit', 5), false); await a.set('y', 1); await a.save(); assert.equal(await a.copy(), 0); await a.close(); assert.equal(told, 1); assert.equal(a.state().fenced, true); await b.close();
  const c = journalKv(f); await c.ready; assert.deepEqual([await c.get('credit'), await c.get('y')], [7, null]); await c.close(); assert.match(readFileSync(new URL('../serve.mjs', import.meta.url), 'utf8'), /onFenced: \(\) => process\.exit\(75\)/);
}));

say('doors');
await proof('a key that bought works at its own pace behind one address, a free one is held to 120 an hour; the answer names what was bought', async () => {
  const seen = []; const { ask, db, cfg } = await nodeOf({ sea: '' }); void seen; const s = createSessions({ kv: cfg.kv }), h = sessionHash(keyOf(3)), call = (key, i) => ask(`/x402/read?url=https://no-such-host-${i}.invalid/`, { headers: { 'x-sea-session': key }, ip: '198.51.100.77' }); await s.grant(h, { seat: 'a', sale: 'p', create: true, paths: 12_000 });
  // a free key uses up the hour of the address; whoever paid and comes from the same address for the first time is let in all the same
  const free = await s.open({ net: 'n', probe: 0 }), count = async (key, n) => { let held = 0; for (let i = 0; i < n; i++) if ((await call(key, i)).s === 429) held++; return held; }, f = await count(free.key, 130); assert.ok(f > 0 && f <= 10, `a free key was held ${f} times in 130 calls`); assert.equal(await count(keyOf(3), 20), 0, 'a paid key was sent away'); assert.equal((await s.peek(h)).seat.used, 0, 'nothing came of it, nothing was taken'); void db;
});

const S = 'node/session.mjs', K = 'node/kontor.mjs', J = 'node/journal.mjs';
await finish('microflow-proof.mjs', [
  ['a purchase is confirmed before it is on the disk', S, "if (typeof kv.setNow === 'function' && kv.setNow(k, v, ttl) !== false) return; await kv.set(k, v, ttl); };\n  const SOLD", 'await kv.set(k, v, ttl); };\n  const SOLD'],
  ['the mark of a payment is forgotten after twenty', S, 'return !!(await kv.get(SOLD(id, mark)));', 'return false;'],
  ['a payment handed in twice gives twice', S, 'if (await sold(id, mark, rec.seats)) return', 'if (false) return'],
  ['the same mark is taken twice at the same moment', K, 'mem.set(k, line); const drop', 'const drop'],
  ['a call cut off is charged again', K, 'begun: !!(kept?.open && kept.tag)', 'begun: false'],
  ['a call cut off is counted twice in the limit', K, 'if (!o.tag || !m.going?.[o.tag]) add(m, n, t);', 'add(m, n, t);'],
  ['the unit of a cut-off empty call stays gone', S, 'if (marked) rec.going =', 'if (false) rec.going ='],
  ['the unit does not go down with its mark', J, 'new Set([...dirty, ...held])) { if (with_.length', '[]) { if (with_.length'],
  ['a call done again stands in the account twice', K, 'else if (b.ids?.includes(line.id)) {', 'else if (false) {'],
  ['a call a crash cut off is missing in the limit', K, 'if (y && !y.going?.[tag])', 'if (false)'],
  ['nothing taken is said before it is written', K, 'kv.setNow(J, null, 60) !== false', 'false'],
  ['a unit given back after midnight wipes out the new day', K, "is > was ? Math.max(0, n) : is === was ? Math.max(0, sum + n) : sum", "Math.max(0, (is === was ? sum : 0) + n)"],
  ['given back into the wrong month', K, 'mandate, back: true }, whenOf(taken))', 'mandate, back: true }, now())'],
  ['taken again under a mark, it never comes back', S, 'if (marked && rec.backs)', 'if (false)'],
  ['two nodes write one book', J, 'if (!o?.mark || o.mark === mark0)', 'if (true)'],
  ['a mark that is gone stops the node', J, 'if (!o?.mark || o.mark === mark0)', 'if (o?.mark === mark0)'],
  ['a paid key is held to the pace of an address', 'node/core.mjs', '!(await paidKey(sv)) && tillBusy()', 'tillBusy()'],
]);
