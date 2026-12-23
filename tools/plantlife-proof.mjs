// Mare Liberum · proof of the power plant by its properties (order OMEGA-17, since 3.250). tools/kraftwerk-proof.mjs tries its rules one by
// one; here buoys that are honest, lying, lazy or gone, payers with too little, jumps of the clock and crashes of the node come in any
// order, and after every step the accountant of tools/ledger-kit.mjs reckons the pearls again.
//   funded    no job of the door is ever given out before its price was set aside; what it coins for all buoys and the checkers together
//             is never more than 90 % of what was burned for it, whatever is computed twice, disputed, repeated or cut off
//   once      a job is charged once and pays each of its buoys once, also when the node dies while it is settled
//   back      a job that ends without a result gives its price back; at the end nothing stays set aside
//   budget    the sea's own demand never costs more than its part of the month, the jobs still out there counted in
//   lease     nobody holds a job for longer than its lease, who lets jobs lie waits, and a job nobody finishes ends
// Negative controls at the end. No network. node tools/plantlife-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { proof, say, finish, noNetwork } from './omega-kit.mjs';
import { clock, random, Died, node, audit } from './ledger-kit.mjs';
noNetwork();
const { createPearls } = await import('../node/pearl.mjs'), { SeaError } = await import('../node/flow.mjs'), { createKraftwerk, encodeRows, KW, PEARL_OWN_SHARE } = await import('../node/kraftwerk.mjs');
const sha = (s) => createHash('sha256').update(s).digest('hex'), DIMS = 8, MODELS = { models: [{ id: 'mini-embed-1', kind: 'embed', name: 'x', revision: 'a'.repeat(40), file: 'f', sha256: 'b'.repeat(64), dims: DIMS, factor: 1 }], runtime: null };
const code = async (f) => { try { await f(); return null; } catch (e) { if (!(e instanceof SeaError)) throw e; return e.code; } };
const embed = (text) => { const r = random(parseInt(sha(text).slice(0, 8), 16)); return Array.from({ length: DIMS }, () => r() * 2 - 1); };
const key = generateKeyPairSync('ed25519'), attest = { kid: 'k', sign: (m) => sign(null, Buffer.from(m), key.privateKey).toString('base64url') };
// the plant on a node that can die: up(disk) is the same plant after a restart
function plant({ now = clock(), rand = random(5), rows = 4, words = 40 } = {}) {
  const w = { now, disk: new Map(), buoys: [], people: new Map() }; let fed = 0;
  w.up = (o = {}) => { w.n?.kill(); w.n = node(w.disk, o); w.pearls = createPearls({ kv: w.n, now, SeaError });
    w.kw = createKraftwerk({ kv: w.n, now, attest, pearls: w.pearls, resident: async (by, pass) => (w.people.get(by) === pass ? { agent: by } : null), SeaError, models: MODELS, rand, feed: async (_, limit) => Array.from({ length: Math.min(limit, rows) }, () => ({ id: `e${++fed}`, text: `public entry ${fed} ${'word '.repeat(words)}` })) }); return w; };
  w.person = (i) => { const agent = `mare:${'abcdefghijkmnpqrstuvwxyz'[i % 24].repeat(11)}${'abcdefghijkmnpqrstuvwxyz'[Math.floor(i / 24)]}`; w.people.set(agent, `pass${i}`); return agent; };
  w.buoy = async (i, kind) => { const agent = w.person(i), k = generateKeyPairSync('ed25519'), x = k.publicKey.export({ format: 'jwk' }).x, ip = `10.${i}.1.1`, sg = (m) => sign(null, Buffer.from(m), k.privateKey).toString('base64url'), auth = { by: agent, pass: w.people.get(agent) };
    const b = { agent, kind, holding: null, join: () => w.kw.kwJoin({ ...auth, key: { x }, models: ['mini-embed-1'], sig: sg(`mare-kraftwerk-join/1|${agent}|${x}|${now().slice(0, 10)}`) }, { ip }), take: async () => { const t = await w.kw.kwTake(auth, { ip }); if (t.job) b.holding = t.job; return t; },
      done: (job = b.holding) => { const v = encodeRows(job.texts.map((t) => (kind === 'liar' && rand() < 0.5 ? embed(`${t}!`) : embed(t)))); return w.kw.kwDone({ ...auth, job: job.id, vectors: v, sig: sg(`mare-kraftwerk-result/1|${job.id}|${sha(v)}`) }, { ip }); } }; await b.join(); w.buoys.push(b); return b; };
  w.ask = (agent, texts, o = {}) => w.kw.kwEmbed({ by: agent, pass: w.people.get(agent), input: texts, waitMs: 0, ...o }, { ip: '192.0.2.9' });
  return w.up();
}
// what the raw store says about every job of the door: burned and coined for it, from the entries alone; the box of fractions is counted in
async function reckon(w) {
  await w.pearls.pearlCheck();   // the first look after a start finishes what a crash cut off
  const { entries } = audit(w.disk), burned = {}, coined = {}, paid = new Set(); let rests = 0, own = 0, all = 0, allCoined = 0;
  for (const e of entries) {
    const m = /^kraftwerk(?:-check)?:(kw-[0-9a-f]{16})(?::(.*))?$/.exec(e.rec || '');
    if (e.op === 'spend' && e.for === 'kraftwerk') { assert.ok(!(m[1] in burned), `charged twice: ${m[1]}`); burned[m[1]] = e.n; all += e.n; }
    if (e.op !== 'mint' || !/^kraftwerk/.test(e.rec)) continue; if (e.src === 'own') { own += e.n; continue; } allCoined += e.n; assert.equal(e.pot, 'kraftwerk', 'what a job of the door coins comes out of the pot');
    if (!m) { rests += e.n; continue; } const k = `${m[1]}|${e.to}`; assert.ok(!paid.has(k), `paid twice: ${k}`); paid.add(k); coined[m[1]] = (coined[m[1]] || 0) + e.n;
  }
  for (const [id, n] of Object.entries(coined)) { assert.ok(id in burned, `${id} coined ${n} and nobody paid for it`); assert.ok(n <= burned[id] * 0.9, `${id} coined ${n} for ${burned[id]} burned`); }
  assert.ok(allCoined <= all * 0.9 + 1e-9, `coined ${allCoined} for ${all} burned`); return { burned, coined, rests, own, all, allCoined };
}

say('the price first');
await proof('a payer without enough gets no job, two calls at once never share one balance, and a private text goes to nobody', async () => {
  const w = plant(), b = await w.buoy(1, 'honest'), p = w.person(9); await b.take(); await w.pearls.pearlMint({ to: p, n: 3, src: 'buy', sort: 'bound', rec: 'x' }); const big = ['x'.repeat(2000), 'y'.repeat(2000), 'z'.repeat(2000)];   // 1,500 tokens: 2 thousandths
  const all = await Promise.all([0, 1, 2, 3].map((i) => code(() => w.ask(p, big.map((t) => t + i).map((t) => t.slice(0, 1990) + i))))); assert.deepEqual(all.sort(), ['PAYMENT_REQUIRED', 'PAYMENT_REQUIRED', 'PAYMENT_REQUIRED', null]); assert.equal(await code(() => w.ask(p, ['a'], { data_class: 'private' })), 'FAILED_PRECONDITION'); await reckon(w);
});
await proof('the same call with its own name (pay_id) sent five times at once is one job, charged once; the same name for other texts is refused', async () => {
  const w = plant(), a = await w.buoy(1, 'honest'), b = await w.buoy(2, 'honest'), p = w.person(9); await w.pearls.pearlMint({ to: p, n: 100, src: 'buy', sort: 'bound', rec: 'x' }); await a.take(); await b.take(); a.holding = b.holding = null;
  const five = await Promise.all([0, 1, 2, 3, 4].map(() => w.ask(p, ['one text'], { pay_id: 'my-job-1' }))); assert.equal(new Set(five.map((x) => x.id)).size, 1); assert.equal(await code(() => w.ask(p, ['another text'], { pay_id: 'my-job-1' })), 'ALREADY_EXISTS'); assert.equal(await code(() => w.ask(p, ['t'], { pay_id: 'x' })), 'INVALID_ARGUMENT');
  for (const x of [a, b]) { await x.take(); assert.equal(x.holding.id, five[0].id); await x.done(); } const r = await w.ask(p, ['one text'], { pay_id: 'my-job-1' }); assert.equal(r.object, 'list'); assert.equal(Object.keys((await reckon(w)).burned).length, 1); assert.equal((await w.pearls.pearlAccount(p)).total, 0.099);
});

say('leases');
await proof('a buoy that let a job run out does not get it again; five of them end the job and the price is back; three within an hour and the buoy waits', async () => {
  const w = plant({ rows: 0 }), p = w.person(23), bs = []; for (let i = 1; i <= 6; i++) bs.push(await w.buoy(i, 'lazy')); await w.pearls.pearlMint({ to: p, n: 100, src: 'buy', sort: 'bound', rec: 'x' });
  const { id } = await w.ask(p, ['a text nobody finishes']); assert.equal((await w.pearls.pearlAccount(p)).locked, 0.001);
  for (let i = 0; i < KW.tries; i++) { const t = await bs[i].take(); assert.equal(t.job?.id, id, `buoy ${i + 1}`); w.now.add((KW.leaseS + 1) * 1000); assert.equal((await bs[i].take()).job, null, 'not the same job again'); }
  assert.equal((await bs[5].take()).job, null); assert.equal(await code(() => w.kw.kwJob({ by: p, pass: w.people.get(p), id })), 'ABORTED'); const acc = await w.pearls.pearlAccount(p); assert.equal(acc.locked, 0); assert.equal(acc.bound, 0.1);
  const l = bs[5]; for (let i = 0; i < 3; i++) { await w.ask(p, [`t${i}`]); assert.ok((await l.take()).job); w.now.add((KW.leaseS + 1) * 1000); await bs[0].take(); } const no = await l.take(); assert.equal(no.job, null); assert.equal(no.waitS, 600); w.now.add(3600e3); assert.equal((await l.take()).waitS, 30); await w.ask(p, ['later']); assert.ok((await l.take()).job, 'an hour later it may again');
});
await proof('a result sent twice, because the line broke, is one result', async () => {
  const w = plant({ rows: 0 }), a = await w.buoy(1, 'honest'), b = await w.buoy(2, 'honest'), p = w.person(9); await w.pearls.pearlMint({ to: p, n: 9_000, src: 'buy', sort: 'bound', rec: 'x' }); await w.ask(p, Array.from({ length: 12 }, (_, i) => `${i} ${'w '.repeat(900)}`));
  await a.take(); await a.done(); const again = await a.done(); assert.equal(again.again, true); await b.take(); await b.done(); assert.equal((await b.done()).again, true); assert.equal((await a.done()).again, true); const r = (await reckon(w)); assert.equal(Object.keys(r.burned).length, 1); assert.ok(r.allCoined > 0);
});

say('a crash while a job is settled');
await proof('whichever write the node dies at, the job is charged once, each buoy paid at most once, and nothing is coined that was not burned', async () => {
  let tried = 0; const base = async () => { const w = plant({ rows: 0 }), a = await w.buoy(1, 'honest'), b = await w.buoy(2, 'honest'), p = w.person(9); await w.pearls.pearlMint({ to: p, n: 9_000, src: 'buy', sort: 'bound', rec: 'x' }); const { id } = await w.ask(p, Array.from({ length: 20 }, (_, i) => `${i} ${'w '.repeat(900)}`)); await a.take(); await a.done(); await b.take(); return { w, a, b, p, id }; };
  for (const late of [false, true]) for (let at = 0; ; at++) {
    const x = await base(); for (const [k, v] of await Promise.all(x.w.n.keys('kw:').map(async (k) => [k, await x.w.n.get(k)]))) x.w.disk.set(k, v);   // what the plant wrote a second ago is on the disk
    x.w.up({ dieAt: at, late }); let died = false; try { await x.b.done(); } catch (e) { if (!(e instanceof Died)) throw e; died = true; } if (!died) { assert.ok(at > 5, `${at} writes`); break; } tried++;
    x.w.up(); await reckon(x.w); for (const y of [x.b, x.a]) { await code(() => y.done()); if (y.holding) { y.holding = null; await y.take(); if (y.holding) await code(() => y.done()); } }
    const r = (await reckon(x.w)); assert.equal(Object.keys(r.burned).length, 1, `dead at write ${at + 1}: ${JSON.stringify(r.burned)}`); const j = await x.w.n.get(`kw:job:${x.id}`); assert.equal(j.state, 'done', `dead at write ${at + 1}`); assert.ok(j.charged && !j.unpaid, `dead at write ${at + 1}: the payer paid and gets its result`); assert.equal((await x.w.pearls.pearlAccount(x.p)).locked, 0);
    for (const y of [x.a, x.b]) { const { n, jobs, ...waits } = (await x.w.n.get(`kw:due:${y.agent}`)) || {}; assert.ok(Object.values(waits).every((m) => m >= 0 && m < 1000), `dead at write ${at + 1}: what was paid already waits to be paid again (${JSON.stringify(waits)})`); }
  }
  say(`       ${tried} places to die, all of them tried`);
});

say('the budget of the sea\'s own demand');
await proof('jobs given out count before they are paid: a month never costs more than its part, and an ended job gives its share back', async () => {
  const w = plant({ rows: 200, words: 390 }), cap = PEARL_OWN_SHARE * 1_000_000, open = async () => Object.values((await w.n.get('kw:ownopen')) || {}).reduce((a, n) => a + n, 0), ym = `kw:own:${w.now().slice(0, 7)}`; await w.n.set(ym, cap - 700);   // a month that is almost used up: seven jobs of 98 fit
  const bs = []; let none = 0; for (let i = 1; i <= 24; i++) { bs.push(await w.buoy(i, 'honest')); const t = await bs.at(-1).take(); if (!t.job) none++; assert.ok(await open() <= 700, `${await open()} promised of 700`); } assert.ok(none >= 8 && await open() > 600, `${none} buoys without a job, ${await open()} promised`);
  for (const b of bs) if (b.holding) await b.done(); assert.equal(await open(), 0); assert.ok((await w.n.get(ym)) <= cap && (await w.n.get(ym)) > cap - 700); const r = (await reckon(w)); assert.ok(r.own <= 700 * 0.9 && r.own > 400, `${r.own} coined`);
});

say('any order');
await proof('sixty lives of the plant: honest, lying and lazy buoys, thin payers, repeated calls, jumps of the clock and crashes', async () => {
  let jobs = 0, crashes = 0, done = 0, all = 0, coined = 0;
  for (let life = 1; life <= 60; life++) {
    const r = random(life * 104729), pick = (l) => l[Math.floor(r() * l.length)], w = plant({ rand: random(life), rows: r() < 0.5 ? 0 : 3 }), kinds = ['honest', 'honest', 'honest', 'honest', 'liar', 'lazy']; for (let i = 1; i <= 8; i++) await w.buoy(i, pick(kinds));
    const payers = [w.person(20), w.person(21), w.buoys[0].agent]; for (const [i, p] of payers.entries()) await w.pearls.pearlMint({ to: p, n: pick([1, 5, 40, 4000]), src: 'buy', sort: 'bound', rec: `b${i}` }); const names = [];
    const act = () => { const x = r(); if (x < 0.25) { const name = names.length && r() < 0.2 ? pick(names) : `call-${life}-${names.length}`, texts = Array.from({ length: 1 + Math.floor(r() * 12) }, (_, i) => `${name} ${i} ${'w '.repeat(Math.floor(r() * 900))}`); names.push(name); return w.ask(pick(payers), texts, r() < 0.5 ? { pay_id: name } : {}).then(() => { jobs++; }); }
      const b = pick(w.buoys); if (!b.holding) return b.take(); if (b.kind === 'lazy' && r() < 0.6) { b.holding = null; return null; } const h = b.holding; if (r() < 0.9) b.holding = null; return b.done(h).then((x2) => { if (x2.state === 'done' && !x2.again) done++; }); };
    for (let i = 0; i < 120; i++) {
      const crash = r() < 0.03; if (crash) { crashes++; w.up({ late: r() < 0.5, dieAt: Math.floor(r() * 25) }); }
      for (const o of await Promise.allSettled(Array.from({ length: 1 + Math.floor(r() * 3) }, async () => act()))) if (o.status === 'rejected' && !(o.reason instanceof SeaError) && !(o.reason instanceof Died)) throw o.reason;
      if (crash) w.up({ late: r() < 0.5 }); if (r() < 0.15) w.now.add(Math.floor(r() * 200_000)); if (i % 10 === 9 || crash) (await reckon(w));
    }
    // the end: an hour later every hold is settled, and what every payer has left and spent is what it had
    w.now.add(2 * 3600e3); for (const p of payers) assert.equal((await w.pearls.pearlAccount(p)).locked, 0, `life ${life}: something stays set aside`); const x = (await reckon(w)); all += x.all; coined += x.allCoined; assert.ok(x.own <= PEARL_OWN_SHARE * 1_000_000); assert.ok((await w.pearls.pearlCheck()).holds);
  }
  say(`       ${jobs} calls at the door, ${done} jobs done, ${crashes} crashes; burned ${all / 1000}, coined ${coined / 1000} pearls (${(100 * coined / all).toFixed(1)} %)`); assert.ok(jobs > 500 && done > 150 && crashes > 100 && coined > 0.5 * all);
});

await finish('plantlife-proof.mjs', [
  ['what was paid before the crash comes again out of the box for fractions', 'node/kraftwerk.mjs', "if (e?.code === 'ALREADY_EXISTS') due[src] -= whole * 1000; log(", 'log('],
  ['the payer pays and gets nothing after a crash', 'node/kraftwerk.mjs', 'id: j.hold, rec })', 'id: j.hold })'],
  ['the plant coins without a pot', 'node/kraftwerk.mjs', "from: src === 'own' ? null : 'kraftwerk'", 'from: null'],
  ['every buoy is paid the whole share', 'node/kraftwerk.mjs', '/ Math.max(1, buoys))', '/ 1)'],
  ['the price is not set aside', 'node/kraftwerk.mjs', "n: price, for: 'kraftwerk', rec: `kraftwerk:${id}`", "n: 1, for: 'kraftwerk', rec: `kraftwerk:${id}`"],
  ['who let a job lie gets it again', 'node/kraftwerk.mjs', ' || (j.ran || []).includes(r.agent)) continue;', ') continue;'],
  ['a job nobody finishes never ends', 'node/kraftwerk.mjs', "const spent = (j) => j.state === 'open' &&", 'const spent = (j) => false &&'],
  ['jobs still out there do not count into the budget', 'node/kraftwerk.mjs', ' - Object.values(open).reduce((a, n) => a + n, 0);', ';'],
  ['a name for a call says nothing', 'node/kraftwerk.mjs', "const id = named == null ? newId(input.length)", 'const id = true ? newId(input.length)'],
]);
