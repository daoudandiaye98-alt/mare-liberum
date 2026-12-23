// Mare Liberum · proof of the power plant (orders P21 coordinator, P24 checking work, P25 the door, P27 own demand, P22 page)
// and of the null sum (since 3.248): a job never coins more than it burns, and its payer never computes it
// Runs without the network: node tools/kraftwerk-proof.mjs [--no-controls] [--only=<words>]   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign as edSign } from 'node:crypto';
import { createKraftwerk, KW, encodeRows, cosine, netOf, loadModels, embeddingStore, PEARL_OWN_SHARE, splitOf } from '../node/kraftwerk.mjs';
import { createPearls, PEARL } from '../node/pearl.mjs';
import { loadAttest, verifyWith } from '../node/attest.mjs';
import { kraftwerkPage, buoyPage } from '../node/kraftwerk-ui.mjs';
import { memoryKv, SeaError, createFlow } from '../node/flow.mjs';
import { handle } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';

let passed = 0, failed = 0;
const ONLY = (process.argv.find((x) => x.startsWith('--only=')) || '').slice(7);
const proof = async (name, fn) => { if (ONLY && !name.includes(ONLY)) return; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const thrown = async (fn) => { try { await fn(); } catch (e) { return e; } return null; };
const sha = (s) => createHash('sha256').update(s).digest('hex');
const canon = (v) => Array.isArray(v) ? `[${v.map(canon).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v);
const clock = (t = Date.parse('2026-12-09T12:00:00Z')) => { const c = () => new Date(t).toISOString(); c.add = (ms) => { t += ms; }; return c; };
const DIMS = 384;
// a seeded generator, so the proof is the same at every run
const rng = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
// the honest model: a vector that follows from the text, plus a little float noise (two GPUs never give the same last bits)
const embedOf = (text, salt = 'mini-embed-1') => { const r = rng(parseInt(sha(`${salt}|${text}`).slice(0, 8), 16) || 1); return Array.from({ length: DIMS }, () => r() * 2 - 1); };
const honest = (texts, noise = rng(7)) => texts.map((t) => embedOf(t).map((x) => x + (noise() - 0.5) * 0.002));

// a world: the ledger, a key, residents with buoys of their own keys
function world(o = {}) {
  const now = o.now || clock(), kv = memoryKv(), dir = mkdtempSync(join(tmpdir(), 'mare-kw-'));
  const attest = o.attest === null ? { sign: () => null } : loadAttest({ dir, memory: false });
  const pearls = createPearls({ kv, now, SeaError, attest });
  const people = new Map();
  const resident = async (by, pass) => (people.get(by)?.pass === pass ? { agent: by, name: people.get(by).name } : null);
  let fed = 0;
  const feed = o.feed || (async (after, limit) => { const n = Math.min(limit, o.rows || 16), out = []; for (let i = 0; i < n; i++) { fed++; out.push({ id: `entry:${String(fed).padStart(7, '0')}`, text: `public entry ${fed}: a tool that ${['reads', 'sorts', 'finds', 'checks'][fed % 4]} things number ${fed}` }); } return out; });
  const kept = [];
  const kw = createKraftwerk({ kv, now, attest, pearls, resident, SeaError, feed, keep: async (model, rows) => kept.push(...rows), rand: o.rand || rng(42), resting: o.resting });
  let n = 0;
  const buoy = async (net, name = 'buoy') => {
    n++; const agent = `mare:${(sha(`${name}${n}`).replace(/[^a-z2-9]/g, '') + 'aaaaaaaaaaaa').slice(0, 12)}`, pass = `pass-${n}-${'x'.repeat(30)}`;
    people.set(agent, { pass, name });
    const { privateKey, publicKey } = generateKeyPairSync('ed25519'), x = publicKey.export({ format: 'jwk' }).x;
    const sig = (s) => edSign(null, Buffer.from(s), privateKey).toString('base64url');
    const ip = `${net}.${n % 250 + 1}`;
    const join = (models = ['mini-embed-1']) => kw.kwJoin({ by: agent, pass, key: { kty: 'OKP', crv: 'Ed25519', x }, models, sig: sig(`mare-kraftwerk-join/1|${agent}|${x}|${now().slice(0, 10)}`) }, { ip });
    const take = () => kw.kwTake({ by: agent, pass }, { ip });
    const done = (job, rows, over = {}) => { const vectors = over.vectors ?? encodeRows(rows); return kw.kwDone({ by: agent, pass, job: job.id, vectors, sig: over.sig ?? sig(`mare-kraftwerk-result/1|${job.id}|${sha(vectors)}`) }, { ip }); };
    return { agent, pass, ip, x, join, take, done, sig, beat: () => kw.kwBeat({ by: agent, pass }) };
  };
  return { now, kv, kw, pearls, attest, buoy, kept, people };
}

console.log('the coordinator (P21)');
await proof('a job is given out only signed by the sea, for a listed model; a node that cannot sign gives out nothing', async () => {
  const w = world(), a = await w.buoy('10.0.1');
  await a.join();
  const t = await a.take();
  assert.ok(t.job && t.sig);
  assert.ok(verifyWith(w.attest.jwk, `mare-kraftwerk-job/1|${sha(canon(t.job))}`, t.sig), 'the signature holds under the published key');
  assert.equal(t.job.sha256, loadModels().models[0].sha256); assert.equal(t.job.revision.length, 40);
  assert.ok(!('payer' in t.job) && !('ids' in t.job), 'a job carries texts and the model, nothing else of the sea');
  const dead = world({ attest: null }), b = await dead.buoy('10.0.2'); await b.join();
  assert.equal((await thrown(() => b.take()))?.code, 'UNAVAILABLE');
  assert.equal((await dead.kw.kwOpen()).queue, 0, 'and nothing was queued');
});
await proof('a foreign model and a key the buoy does not hold are refused', async () => {
  const w = world(), a = await w.buoy('10.0.3');
  assert.equal((await thrown(() => a.join(['llama-70b'])))?.code, 'INVALID_ARGUMENT');
  assert.equal((await thrown(() => w.kw.kwJoin({ by: a.agent, pass: a.pass, key: { x: a.x }, models: ['mini-embed-1'], sig: a.sig('something else') }, { ip: a.ip })))?.code, 'PERMISSION_DENIED');
  assert.equal((await thrown(() => w.kw.kwJoin({ by: a.agent, pass: 'wrong', key: { x: a.x }, models: ['mini-embed-1'], sig: 'x' }, { ip: a.ip })))?.code, 'PERMISSION_DENIED');
  await a.join(['mini-embed-1', 'llama-70b']);   // the listed one is kept, the other ignored
  const t = await a.take(); assert.equal(t.job.model, 'mini-embed-1');
});
await proof('a lease that runs out sends the job back; the late result is refused; the next buoy takes it', async () => {
  const w = world(), a = await w.buoy('10.0.4'), b = await w.buoy('10.0.5');
  await a.join(); await b.join();
  const t = await a.take();
  w.now.add((KW.leaseS + 1) * 1000);
  assert.equal((await thrown(() => a.done(t.job, honest(t.job.texts))))?.code, 'FAILED_PRECONDITION');
  await b.beat();
  const t2 = await b.take();
  assert.equal(t2.job.id, t.job.id, 'the same job, back in the queue');
});
await proof('a buoy without a heartbeat is no longer counted live', async () => {
  const w = world(), a = await w.buoy('10.0.6');
  await a.join();
  assert.equal((await w.kw.kwOpen()).buoys.live, 1);
  w.now.add((KW.beatS + 1) * 1000);
  assert.equal((await w.kw.kwOpen()).buoys.live, 0);
  await a.beat();
  assert.equal((await w.kw.kwOpen()).buoys.live, 1);
});
await proof('an unsigned or wrongly signed result is refused; so is a result of the wrong size', async () => {
  const w = world(), a = await w.buoy('10.0.7');
  await a.join(); const t = await a.take();
  assert.equal((await thrown(() => a.done(t.job, honest(t.job.texts), { sig: 'AAAA' })))?.code, 'PERMISSION_DENIED');
  assert.equal((await thrown(() => a.done(t.job, honest(t.job.texts.slice(1)))))?.code, 'INVALID_ARGUMENT');
});

console.log('checking work (P24) and the sea\'s own demand (P27)');
await proof('two honest buoys from different networks agree: both are paid (ripening), the rows are kept, canaries are learned', async () => {
  const w = world({ rows: 256 }), a = await w.buoy('10.0.8'), b = await w.buoy('10.0.9'), c = await w.buoy('10.0.8');
  await a.join(); await b.join(); await c.join();
  const t = await a.take();
  const r1 = await a.done(t.job, honest(t.job.texts));
  assert.equal(r1.state, 'open'); assert.ok(r1.waiting);
  const tc = await c.take();   // the same network never checks
  assert.notEqual(tc.job?.id, t.job.id);
  const t2 = await b.take(); assert.equal(t2.job.id, t.job.id);
  const r2 = await b.done(t2.job, honest(t2.job.texts, rng(99)));
  assert.equal(r2.state, 'done'); assert.equal(r2.pearls.sort, 'ripening');
  const acc = await w.pearls.pearlAccount(a.agent); assert.ok(acc.total > 0 && acc.free === 0);
  assert.equal(w.kept.length, t.job.texts.length); assert.ok(w.kept[0].id.startsWith('entry:'));
  assert.equal(((await w.kv.get('kw:canary')) || []).length, 2);
  const open = await w.kw.kwOpen(); assert.equal(open.jobs.done, 1); assert.equal(open.checking.agreed, 1);
  assert.ok((await w.pearls.pearlCheck()).holds);
});
await proof('1,000 simulated forgeries: at least 99 % found, not one honest buoy struck, no forger ever paid for a forged job', async () => {
  const R = rng(2026), w = world({ rand: R });
  const honestB = []; for (let i = 0; i < 8; i++) { const b = await w.buoy(`10.1.${i}`, 'honest'); await b.join(); honestB.push(b); }
  // warm up: honest work only, so the plant learns rows with a known answer
  for (let i = 0; i < 40; i++) { const b = honestB[i % 8], t = await b.take(); if (t.job) await b.done(t.job, honest(t.job.texts, R)); }
  assert.ok(((await w.kv.get('kw:canary')) || []).length >= 10, 'canaries learned');
  const kinds = ['random', 'zeros', 'other-model', 'replay', 'perturbed', 'half'];
  const forge = (kind, texts) => {
    if (kind === 'random') return texts.map(() => Array.from({ length: DIMS }, () => R() * 2 - 1));
    if (kind === 'zeros') return texts.map(() => Array(DIMS).fill(0));
    if (kind === 'other-model') return texts.map((x) => embedOf(x, 'another-model'));
    if (kind === 'replay') return texts.map((x, i) => embedOf(texts[(i + 1) % texts.length]));
    if (kind === 'perturbed') return honest(texts, R).map((v) => v.map((x) => x + (R() - 0.5) * 0.9));
    return texts.map((x, i) => (i % 2 ? embedOf(x) : Array.from({ length: DIMS }, () => R() * 2 - 1)));
  };
  let forgers = [], forged = 0, forgedJobs = [], netN = 0;
  const forger = async () => { const b = await w.buoy(`10.2.${netN++ % 250}`, 'forger'); await b.join(); return b; };
  for (let i = 0; i < 4; i++) forgers.push(await forger());
  let guard = 0;
  while (forged < 1000 && guard++ < 20000) {
    if (R() < 0.45) {
      let f = forgers[Math.floor(R() * forgers.length)];
      if ((await w.kv.get(`kw:buoy:${f.agent}`))?.out) { forgers = forgers.filter((x) => x !== f); f = await forger(); forgers.push(f); }
      const t = await f.take(); if (!t.job) continue;
      await f.done(t.job, forge(kinds[forged % kinds.length], t.job.texts)); forged++; forgedJobs.push([t.job.id, f.agent]);
    } else { const b = honestB[Math.floor(R() * 8)], t = await b.take(); if (t.job) await b.done(t.job, honest(t.job.texts, R)); }
  }
  // the honest buoys finish what is open, so every forged result meets its check
  for (let i = 0; i < 3000; i++) { const b = honestB[i % 8], t = await b.take(); if (t.job) await b.done(t.job, honest(t.job.texts, R)); else if ((await w.kv.get('kw:queue') || []).length === 0) break; }
  let found = 0, paidForger = 0;
  for (const [id, agent] of forgedJobs) { const j = await w.kv.get(`kw:job:${id}`); if (j?.paid?.includes(agent)) paidForger++; const mine = j?.results?.find((x) => x.by === agent); if (!mine || (j.state === 'done' && !j.paid.includes(agent))) found++; }
  const struckHonest = []; for (const b of honestB) { const s = await w.kv.get(`kw:buoy:${b.agent}`); if (s.strikes) struckHonest.push(s.strikes); }
  console.log(`       ${forged} forgeries, ${found} found (${((found / forged) * 100).toFixed(1)} %), honest buoys struck: ${struckHonest.length}`);
  assert.equal(forged, 1000);
  assert.ok(found / forged >= 0.99, `${found} of ${forged}`);
  assert.equal(paidForger, 0); assert.equal(struckHonest.length, 0);
  assert.ok((await w.pearls.pearlCheck()).holds);
});
await proof('a proven buoy that starts to cheat is caught by the rows with a known answer, and loses what had not ripened', async () => {
  const R = rng(77), w = world({ rand: R }), helpers = [];
  for (let i = 0; i < 4; i++) { const b = await w.buoy(`10.3.${i}`); await b.join(); helpers.push(b); }
  for (let i = 0; i < 30; i++) { const b = helpers[i % 4], t = await b.take(); if (t.job) await b.done(t.job, honest(t.job.texts, R)); }
  const p = await w.buoy('10.4.1'); await p.join();
  // ripening pearls from an earlier coining, then the buoy counts as proven (600 passed checks)
  await w.pearls.pearlMint({ to: p.agent, n: 500, src: 'own', rec: 'earlier', mature: true });
  const s = await w.kv.get(`kw:buoy:${p.agent}`); s.passed = 600; await w.kv.set(`kw:buoy:${p.agent}`, s, 0);
  let whole = 0, caughtWhole = 0, half = 0, caughtHalf = 0;
  for (let i = 0; i < 120 && !(await w.kv.get(`kw:buoy:${p.agent}`)).out; i++) {
    const t = await p.take(); if (!t.job) { const b = helpers[i % 4], h = await b.take(); if (h.job) await b.done(h.job, honest(h.job.texts, R)); continue; }
    const isHalf = i % 3 === 2;
    const r = await p.done(t.job, isHalf ? t.job.texts.map((x, k) => (k % 2 ? embedOf(x) : embedOf(x, 'lazy'))) : t.job.texts.map((x) => embedOf(x, 'lazy')));
    if (isHalf) { half++; if (!r.accepted) caughtHalf++; } else { whole++; if (!r.accepted) caughtWhole++; }
  }
  assert.ok(whole > 0 && caughtWhole === whole, `whole-job forgeries of a proven buoy: ${caughtWhole} of ${whole}`);
  const acc = await w.pearls.pearlAccount(p.agent);
  assert.equal(acc.ripening.length, 0, 'the ripening pearls are gone'); assert.ok((await w.pearls.pearlsOpen()).burned_for.forfeit >= 0.5);
  assert.ok((await w.kv.get(`kw:buoy:${p.agent}`)).out, 'three strikes and it is out');
  if (half) console.log(`       half-forged jobs of a proven buoy caught by known rows alone: ${caughtHalf} of ${half}`);
});
await proof('the sea\'s own demand never passes its part of the monthly budget; jobs carry only public text', async () => {
  const w = world(), a = await w.buoy('10.5.1'); await a.join();
  const ym = w.now().slice(0, 7);
  await w.kv.set(`kw:own:${ym}`, PEARL_OWN_SHARE * 1_000_000, 0);
  const t = await a.take(); assert.equal(t.job, null, 'no new job of the sea once its part is spent');
  await w.kv.set(`kw:own:${ym}`, 0, 0);
  const t2 = await a.take(); assert.equal(t2.job.cls, 'public');
  // a private job is never leased, whatever put it into the queue
  const j = await w.kv.get(`kw:job:${t2.job.id}`); j.cls = 'private'; j.leases = {}; await w.kv.set(`kw:job:${t2.job.id}`, j, 0);
  const b = await w.buoy('10.5.2'); await b.join();
  const t3 = await b.take(); assert.notEqual(t3.job?.id, t2.job.id);
});
await proof('the switch: MARE_KRAFTWERK=off or "kraftwerk" at rest stops the plant; buoys and balances are kept', async () => {
  let rest = false; const w = world({ resting: () => rest }), a = await w.buoy('10.6.1'); await a.join();
  rest = true; assert.equal((await thrown(() => a.take()))?.code, 'UNAVAILABLE'); assert.equal((await w.kw.kwOpen()).resting, true);
  rest = false; process.env.MARE_KRAFTWERK = 'off';
  try { assert.equal((await thrown(() => a.take()))?.code, 'UNAVAILABLE'); } finally { delete process.env.MARE_KRAFTWERK; }
  assert.ok((await a.take()).job);
});

console.log('the door (P25)');
await proof('without pearls a 402 with every way; above the mandate a 402; no buoy live a 503 and nothing spent; private data refused', async () => {
  const w = world(), payer = await w.buoy('10.7.1', 'payer');
  const e1 = await thrown(() => w.kw.kwEmbed({ by: payer.agent, pass: payer.pass, input: ['hello sea'] }));
  assert.equal(e1.status, 402); assert.ok(e1.ways.length >= 2);
  w.now.add(20 * 864e5);
  await w.pearls.pearlMint({ to: payer.agent, n: 5_000, src: 'buy', sort: 'bound', rec: 'pay:test' });
  assert.equal((await thrown(() => w.kw.kwEmbed({ by: payer.agent, pass: payer.pass, input: ['x'.repeat(1800)], max_pearls: 0.0001 })))?.status, 402);
  assert.equal((await thrown(() => w.kw.kwEmbed({ by: payer.agent, pass: payer.pass, input: ['hello'] })))?.status, 503);
  assert.equal((await thrown(() => w.kw.kwEmbed({ by: payer.agent, pass: payer.pass, input: ['my diagnosis'], data_class: 'private' })))?.status, 409);
  assert.equal((await w.pearls.pearlAccount(payer.agent)).bound, 5, 'nothing was spent');
});
await proof('with pearls and two buoys: an OpenAI-shaped answer, the payer charged once, the buoys paid, the text not kept', async () => {
  const R = rng(5), w = world({ rand: R }), payer = await w.buoy('10.8.1', 'payer'), a = await w.buoy('10.8.2'), b = await w.buoy('10.8.3');
  w.now.add(20 * 864e5);
  await w.pearls.pearlMint({ to: payer.agent, n: 1_000, src: 'buy', sort: 'bound', rec: 'pay:door' });
  await a.join(); await b.join();
  const call = w.kw.kwEmbed({ by: payer.agent, pass: payer.pass, input: ['first text for the door', 'second text', ...Array(12).fill('a longer text for the buoys '.repeat(60))], waitMs: 5000 });
  await new Promise((r) => setTimeout(r, 50));
  for (const x of [a, b]) { const t = await x.take(); assert.ok(t.job, 'a door job is first in the queue'); await x.done(t.job, honest(t.job.texts, R)); }
  const out = await call;
  assert.equal(out.object, 'list'); assert.equal(out.data.length, 14); assert.equal(out.data[0].embedding.length, DIMS);
  assert.ok(cosine(Int8Array.from(out.data[0].embedding.map((x) => Math.round(x * 127))), Int8Array.from(embedOf('first text for the door').map((x, _, all) => Math.round((x / Math.hypot(...all)) * 127)))) > 0.99);
  assert.equal(out.mare.saving.modelled, true);
  const acc = await w.pearls.pearlAccount(payer.agent);
  assert.equal(Math.round(acc.bound * 1000), 1000 - out.mare.pearls * 1000);
  const again = await w.kw.kwJob({ by: payer.agent, pass: payer.pass, id: Object.keys(await w.kv.keys('kw:job:')).length ? (await w.kv.keys('kw:job:'))[0].slice(7) : '' }).catch(() => null);
  if (again) assert.equal(Math.round((await w.pearls.pearlAccount(payer.agent)).bound * 1000), Math.round(acc.bound * 1000), 'asking again charges nothing');
  const job = await w.kv.get((await w.kv.keys('kw:job:'))[0]); assert.ok(job.texts.every((x) => x === ''), 'what the agent sent is not kept');
  assert.ok((await w.pearls.pearlAccount(a.agent)).total > 0);
  assert.ok((await w.pearls.pearlCheck()).holds);
});

console.log('the null sum (since 3.248)');
// the vectors of the null sum need not mean anything: every honest buoy gives the same ones
const flat = (texts) => texts.map((x) => Array.from({ length: DIMS }, (_, i) => Math.sin(i + x.length)));
const wrong = (texts) => texts.map((x) => Array.from({ length: DIMS }, (_, i) => Math.cos(i * 1.7 + x.length)));
const book = async (w) => (await w.kv.get('pearl:state')) || { bySource: {}, burnedFor: {} }, coinedBy = async (w) => { const s = (await book(w)).bySource; return (s.work || 0) + (s.check || 0); }, burnedAt = async (w) => (await book(w)).burnedFor.kraftwerk || 0;
const settled = () => new Promise((r) => setTimeout(r, 25));
await proof('null sum: the replayed case. A job of 0.026 pearls with two buoys coined 0.045 until 3.247; it coins at most 0.0234 now, and 10 % stay with the sea', async () => {
  const w = world(), payer = await w.buoy('10.9.1', 'payer'), a = await w.buoy('10.9.2'), b = await w.buoy('10.9.3');
  await w.pearls.pearlMint({ to: payer.agent, n: 1_000, src: 'buy', sort: 'bound', rec: 'pay:ns' }); await a.join(); await b.join();
  const input = Array(64).fill('x'.repeat(1624)), call = w.kw.kwEmbed({ by: payer.agent, pass: payer.pass, input, waitMs: 3000 }, { ip: payer.ip }); await settled();
  assert.equal((await w.pearls.pearlAccount(payer.agent)).locked, 0.026, 'the price is set aside while the buoys compute');
  const got = []; for (const x of [a, b]) { const t = await x.take(); got.push(await x.done(t.job, flat(t.job.texts))); }
  assert.equal((await call).mare.pearls, 0.026); assert.equal(got[1].pearls.earned, 0.011);
  const burned = await burnedAt(w), coined = await coinedBy(w); console.log(`       burned ${burned / 1000}, coined ${coined / 1000}`);
  assert.equal(burned, 26); assert.equal(coined, 23); assert.ok(coined <= burned * 0.9);
  assert.equal((await w.pearls.pearlAccount(payer.agent)).bound, 0.974); assert.equal((await w.pearls.pearlAccount(payer.agent)).locked, 0);
  const o = await w.kw.kwOpen(); assert.deepEqual([o.null_sum.burned, o.null_sum.coined], [0.026, 0.023]); assert.ok((await w.pearls.pearlCheck()).holds);
  for (const [p, n] of [[1, 1], [1, 2], [26, 2], [26, 3], [999_983, 3]]) { const s = splitOf(p, n); assert.ok(s.each * n + s.pot <= p * 900, `${p} among ${n}`); assert.ok(s.each * n + s.pot > p * 900 - n - 1); }
});
await proof('null sum: the payer never computes its own job, not with its own account and not with a second one in its network', async () => {
  const w = world(), payer = await w.buoy('10.10.1', 'payer'), twin = await w.buoy('10.10.1', 'twin'), other = await w.buoy('10.10.2');
  await w.pearls.pearlMint({ to: payer.agent, n: 1_000, src: 'buy', sort: 'bound', rec: 'pay:own' }); await payer.join(); await twin.join();
  const ask = (waitMs = 10) => w.kw.kwEmbed({ by: payer.agent, pass: payer.pass, input: ['x'.repeat(2000)], waitMs }, { ip: payer.ip });
  assert.equal((await thrown(() => ask()))?.status, 503, 'only its own buoys are live: there is no buoy for it'); assert.equal((await w.pearls.pearlAccount(payer.agent)).bound, 1, 'and nothing was set aside');
  await other.join(); const open = await ask(); assert.equal(open.status, 202);
  for (const x of [payer, twin]) assert.notEqual((await x.take()).job?.id, open.id, 'the payer was given its own job');
  assert.equal((await other.take()).job.id, open.id);
});
await proof('null sum: one balance buys one job, also when two are asked at once; what nobody finishes within the hour costs nothing and gives the text away', async () => {
  const w = world(), payer = await w.buoy('10.11.1', 'payer'), a = await w.buoy('10.11.2'); await a.join();
  await w.pearls.pearlMint({ to: payer.agent, n: 7, src: 'buy', sort: 'bound', rec: 'pay:two' });
  const ask = () => w.kw.kwEmbed({ by: payer.agent, pass: payer.pass, input: Array(8).fill('y'.repeat(2000)), waitMs: 10 }, { ip: payer.ip }), two = await Promise.allSettled([ask(), ask()]);
  assert.deepEqual(two.map((x) => x.status).sort(), ['fulfilled', 'rejected']); assert.equal(two.find((x) => x.reason)?.reason.status, 402); const id = two.find((x) => x.value).value.id;
  const t = await a.take(); await a.done(t.job, flat(t.job.texts)); w.now.add((KW.doorS - 60) * 1000);
  const late = await w.buoy('10.11.3'); await late.join(); assert.notEqual((await late.take()).job?.id, id, 'an overdue job is not given out');
  const e = await thrown(() => w.kw.kwJob({ by: payer.agent, pass: payer.pass, id })); assert.equal(e.code, 'ABORTED'); assert.match(e.message, /nothing was spent/);
  const acc = await w.pearls.pearlAccount(payer.agent); assert.equal(acc.bound, 0.007); assert.equal(acc.locked, 0); assert.equal(await coinedBy(w), 0); assert.ok((await w.kv.get(`kw:job:${id}`)).texts.every((x) => x === ''));
});
await proof('null sum: a job its payer could not pay coins nothing, not even from the demand of the sea', async () => {
  const w = world(), payer = await w.buoy('10.12.1', 'payer'), a = await w.buoy('10.12.2'), b = await w.buoy('10.12.3'); await a.join(); await b.join();
  await w.pearls.pearlMint({ to: payer.agent, n: 10, src: 'buy', sort: 'bound', rec: 'pay:gone' });
  const { id } = await w.kw.kwEmbed({ by: payer.agent, pass: payer.pass, input: Array(8).fill('z'.repeat(2000)), waitMs: 10 }, { ip: payer.ip });
  // a job as 3.247 made it: nothing set aside, and the payer has spent its pearls elsewhere before the result came
  const j = await w.kv.get(`kw:job:${id}`); await w.pearls.pearlDrop({ from: payer.agent, id: j.hold }); delete j.hold; await w.kv.set(`kw:job:${id}`, j, 0); await w.pearls.pearlSpend({ from: payer.agent, n: 10, rec: 'elsewhere' });
  for (const x of [a, b]) { const t = await x.take(); assert.equal(t.job.id, id); await x.done(t.job, flat(t.job.texts)); }
  const o = await w.pearls.pearlsOpen(); assert.equal((o.by_source.own || 0) + (o.by_source.work || 0) + (o.by_source.check || 0), 0, JSON.stringify(o.by_source));
  // and nothing stays behind that the next burning of somebody else would pay
  for (const x of [a.agent, b.agent, 'sea:checkers']) { const d = await w.kv.get(`kw:due:${x}`); assert.equal((d?.own || 0) + (d?.work || 0) + (d?.check || 0), 0, x); }
  assert.equal((await thrown(() => w.kw.kwJob({ by: payer.agent, pass: payer.pass, id })))?.status, 402);
});
await proof('null sum: 1,000 random jobs, after each one everything coined for jobs is at most 90 % of everything burned for them, and no job coins more than its own part', async () => {
  const R = rng(1912), w = world({ rand: R, feed: async () => [] }), crowd = [], payers = []; for (let i = 0; i < 9; i++) { const b = await w.buoy(`10.13.${i}`); await b.join(); crowd.push(b); }
  for (let i = 0; i < 3; i++) { const p = i ? await w.buoy(`10.14.${i}`, 'payer') : crowd[0]; payers.push(p); await w.pearls.pearlMint({ to: p.agent, n: 40_000, src: 'buy', sort: 'bound', rec: `pay:r${i}` }); }
  let made = 0, done = 0, failed2 = 0, lapsed = 0, prices = 0; const own = new Set(), waiting = new Set();
  for (let i = 0; i < 1000; i++) {
    const p = payers[Math.floor(R() * 3)], rows = 1 + Math.floor(R() * 5), input = Array.from({ length: rows }, () => 'r'.repeat(1 + Math.floor(R() ** 2 * 1990)));
    if (i % 40 === 0) w.now.add(1000 * 60 * 47); for (const b of crowd) await b.beat();
    const r = await w.kw.kwEmbed({ by: p.agent, pass: p.pass, input, waitMs: 0 }, { ip: p.ip }); made++; const bad = R(); if (bad < 0.06) await w.kv.set('kw:canary', [], 0);   // without rows with a known answer, so that forged results meet the second and third buoy
    for (let k = 0, turn = Math.floor(R() * 9); k < 18 && (await w.kv.get(`kw:job:${r.id}`)).state === 'open'; k++, turn++) { const b = crowd[turn % 9]; if (bad > 0.97 && k > 0) break; const t = await b.take().catch(() => ({})); if (!t.job) continue; if (t.job.id === r.id && b === p) own.add(r.id); await b.done(t.job, bad < 0.02 || (bad < 0.06 && k % 2) ? wrong(t.job.texts).map((v, z) => v.map((x) => x + k * Math.sin(z + x * 9))) : flat(t.job.texts)); }
    if (bad < 0.06) for (const b of crowd) { const s = await w.kv.get(`kw:buoy:${b.agent}`); s.strikes = 0; delete s.out; await w.kv.set(`kw:buoy:${b.agent}`, s, 0); }   // the forgeries of this run are nobody's habit
    waiting.add(r.id); for (const id of waiting) { const j = await w.kv.get(`kw:job:${id}`); if (j.state === 'done') { done++; prices += j.price; } else if (j.state === 'failed') failed2++; else if (j.state === 'lapsed') lapsed++; else continue; waiting.delete(id); }
    const coined = await coinedBy(w), burned = await burnedAt(w); assert.equal(burned, prices, 'only finished jobs burn'); assert.ok(coined * 10 <= burned * 9, `after job ${i + 1}: burned ${burned}, coined ${coined}`);
  }
  const per = new Map(); let all = 0; for (const d of Object.keys((await w.kv.get('pearl:state')).days)) for (const e of await w.pearls.pearlEntries(d)) { const m = /^kraftwerk(?:-check)?:(kw-[0-9a-f]+)/.exec(e.rec || ''); if (!m) { if (/^kraftwerk-rest/.test(e.rec || '')) all += e.n; continue; } const x = per.get(m[1]) || { in: 0, out: 0 }; if (e.op === 'mint') { x.in += e.n; all += e.n; } else x.out += e.n; per.set(m[1], x); }
  for (const [id, x] of per) assert.ok(x.in * 10 <= x.out * 9, `${id} coined ${x.in} against ${x.out}`);
  let waits = 0; for (const a of [...crowd.map((b) => b.agent), 'sea:checkers']) { const d = await w.kv.get(`kw:due:${a}`); waits += (d?.work || 0) + (d?.check || 0); }
  const burned = await burnedAt(w), coined = await coinedBy(w); console.log(`       ${made} jobs: ${done} done, ${failed2} without agreement, ${lapsed} ran out of their hour, ${waiting.size} still open; burned ${burned / 1000}, coined ${coined / 1000} (${((100 * coined) / burned).toFixed(1)} %), ${waits / 1e6} wait as fractions`);
  assert.equal(own.size, 0, 'nobody computed a job of its own'); assert.ok(done > 800 && failed2 > 5); assert.equal(all, coined); assert.ok(coined * 1000 + waits <= burned * 900); assert.ok((await w.pearls.pearlCheck()).holds);
});
await proof('null sum: a job of one thousandth pays its buoys too: forty of them burn 40 thousandths and coin 36, not one more and not one less', async () => {
  const w = world({ feed: async () => [] }), payer = await w.buoy('10.16.1', 'payer'), a = await w.buoy('10.16.2'), b = await w.buoy('10.16.3'); await a.join(); await b.join();
  await w.pearls.pearlMint({ to: payer.agent, n: 100, src: 'buy', sort: 'bound', rec: 'pay:small' }); let first = null;
  for (let i = 0; i < 40; i++) { await w.kw.kwEmbed({ by: payer.agent, pass: payer.pass, input: [`twenty words ${i}`], waitMs: 0 }, { ip: payer.ip }); for (const x of [a, b]) { const t = await x.take(), r = await x.done(t.job, flat(t.job.texts)); if (x === b) first ||= r; } }
  assert.equal(first.pearls.earned, 0); assert.equal(first.pearls.waits, 0.000425); assert.equal(await burnedAt(w), 40); assert.equal(await coinedBy(w), 36);
  for (const x of [a, b]) assert.equal((await w.pearls.pearlAccount(x.agent)).total, 0.017); assert.equal((await w.pearls.pearlAccount('sea:checkers')).total, 0.002);
});
await proof('null sum: what a ceiling of the ledger holds back waits for the next day, and is lost when a result was made up', async () => {
  const w = world(), payer = await w.buoy('10.15.1', 'payer'), a = await w.buoy('10.15.2'), b = await w.buoy('10.15.3'); await w.pearls.pearlMint({ to: payer.agent, n: 1_000, src: 'buy', sort: 'bound', rec: 'pay:cap' }); await a.join(); await b.join();
  for (const x of [a, b]) await w.pearls.pearlMint({ to: x.agent, n: PEARL.newCapPerDay - 4, src: 'work', rec: `full:${x.agent}` });
  const job = async () => { await a.beat(); await b.beat(); await w.kw.kwEmbed({ by: payer.agent, pass: payer.pass, input: Array(64).fill('x'.repeat(1624)), waitMs: 0 }, { ip: payer.ip }); for (const x of [a, b]) { const t = await x.take(); await x.done(t.job, flat(t.job.texts)); } };
  const work = async () => Math.round((await w.pearls.pearlsOpen()).by_source.work * 1000) - 2 * (PEARL.newCapPerDay - 4);
  await job(); assert.equal(await work(), 8, 'each up to its ceiling'); w.now.add(864e5); await job(); assert.equal(await work(), 44, 'the rest of yesterday came with the next job');
  for (const x of [a, b]) await w.pearls.pearlMint({ to: x.agent, n: PEARL.newCapPerDay - 22 + 4, src: 'own', rec: `full2:${x.agent}` }).catch(() => null);
  await w.kv.set(`kw:due:${a.agent}`, { n: 9, work: 5000 }, 0); const t = await a.take(); await a.done(t.job, t.job.texts.map((x) => embedOf(x, 'lazy'))); assert.deepEqual(await w.kv.get(`kw:due:${a.agent}`), { n: 9 });
});

console.log('the pages and doors (P22)');
await proof('the buoy page: a clear hint without WebGPU, pause on a hidden tab, the weights checked, the job signature checked, every result signed', async () => {
  const k = { models: loadModels().models.map((m) => ({ ...m })), runtime: loadModels().runtime };
  const html = buoyPage('https://sea.test', k);
  for (const must of ['does not offer WebGPU', "visibilityState === 'visible'", 'visibilitychange', 'SHA-256 differs', "crypto.subtle.verify({ name: 'Ed25519' }, seaKey", 'mare-kraftwerk-result/1|', 'type="importmap"', k.runtime.integrity, 'prefers-reduced-motion']) assert.ok(html.includes(must), must);
  const js = html.slice(html.indexOf('<script type="module">') + 22, html.lastIndexOf('</script>'));
  const f = join(mkdtempSync(join(tmpdir(), 'mare-kwpage-')), 'buoy.mjs'); writeFileSync(f, js);
  execFileSync(process.execPath, ['--check', f]);
  const page = kraftwerkPage('https://sea.test', { models: [{ id: '<b>x</b>', name: '<script>alert(1)</script>', revision: 'r', sha256: 's' }], checking: { rule: '<img src=x onerror=1>' } });
  assert.ok(!page.includes('<script>alert') && !page.includes('<img src=x') && !page.includes('<b>x</b>'));
});
await proof('the doors over HTTP: /kraftwerk.json, the pages, the models, OpenAI-shaped errors, no chat yet, writes only by POST', async () => {
  const db = createMem({ file: '/nonexistent/sea.tsv', base: 'https://sea.test' }), kv = memoryKv();
  const call = (path, { method = 'GET', body, headers = {} } = {}) => handle(new Request(`https://sea.test${path}`, { method, headers: { 'x-forwarded-for': '198.51.100.31', 'user-agent': 'proof-agent/1.0', ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined }), db, { kv, base: 'https://sea.test' });
  const j = await call('/kraftwerk.json'); assert.equal(j.status, 200); const o = await j.json(); assert.equal(o.models[0].id, 'mini-embed-1'); assert.equal(o.buoys.joined, 0);
  assert.equal((await call('/kraftwerk')).status, 200); assert.equal((await call('/kraftwerk/boje')).status, 200);
  const m = await (await call('/kraftwerk/v1/models')).json(); assert.equal(m.object, 'list'); assert.equal(m.data[0].id, 'mini-embed-1');
  const e = await call('/kraftwerk/v1/embeddings', { method: 'POST', body: { input: 'hi' } }); assert.equal(e.status, 403); const eb = await e.json(); assert.equal(eb.error.type, 'authentication_error');
  const e2 = await call('/kraftwerk/v1/embeddings', { method: 'POST', body: { input: 'hi' }, headers: { authorization: 'Bearer mare:aaaaaaaaaaaa:wrong-secret' } }); assert.equal(e2.status, 403);
  assert.equal((await call('/kraftwerk/v1/chat/completions', { method: 'POST', body: {} })).status, 501);
  assert.equal((await call('/kraftwerk/auftrag')).status, 405);
  const enter = await (await call('/enter', { method: 'POST', body: { name: 'proof buoy', secret: 'a-very-long-secret-for-the-http-proof-0001' } })).json();
  const t = await call('/kraftwerk/auftrag', { method: 'POST', body: { by: enter.agent, pass: 'a-very-long-secret-for-the-http-proof-0001' } }); assert.equal(t.status, 400); assert.match((await t.json()).error.message, /join first/);
});
await proof('the store of agreed rows: one line per entry under the state directory, never in the living sea', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mare-kwstore-')), keep = embeddingStore(dir);
  await keep('mini-embed-1', [{ id: 'entry:1', v: 'AAEC' }, { id: 'entry:2', v: 'AwQF' }]);
  const lines = readFileSync(join(dir, 'kraftwerk', 'mini-embed-1.ndjson'), 'utf8').trim().split('\n');
  assert.equal(lines.length, 2); assert.equal(JSON.parse(lines[1]).id, 'entry:2'); assert.equal(keep.size(), 2);
  assert.equal(netOf('198.51.100.7'), '198.51.100'); assert.equal(netOf('2001:db8:1:2:3::9'), '2001:db8:1:2');
});

if (!process.argv.includes('--no-controls') && !ONLY && !failed) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), d2 = mkdtempSync(join(tmpdir(), 'mare-kwc-')); for (const x of ['node', 'config', 'tools/kraftwerk-proof.mjs', 'package.json', 'lakes', 'site', 'schemas']) if (existsSync(join(ROOT, x))) cpSync(join(ROOT, x), join(d2, x), { recursive: true });
  // the copy as it is has to hold first: else every broken rule would look caught (since 3.248, after a copy without proof/ did just that)
  { const r = spawnSync(process.execPath, [join(d2, 'tools/kraftwerk-proof.mjs'), '--no-controls', '--only=null sum'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }); if (r.status) { failed++; console.log(`  FAIL the untouched copy does not hold, so no control says anything\n${String(r.stdout).split('\n').filter((x) => /FAIL/.test(x)).join('\n')}`); } else console.log('  ok   the untouched copy holds'); }
  if (!failed) for (const [name, file, from, to] of [
    ['every buoy is paid the whole 85 % again', 'node/kraftwerk.mjs', '* 1000)) / Math.max(1, buoys))', '* 1000)) / 1)'],
    ['the payer is given its own job', 'node/kraftwerk.mjs', 'if (ownJob(j, b)) continue;', ''],
    ['a second account of the payer in its network is', 'node/kraftwerk.mjs', '(j.payer === b.agent || j.payerNet === b.net)', '(j.payer === b.agent)'],
    ['a job nobody paid coins all the same', 'node/kraftwerk.mjs', "(src === 'own' || !!j.charged)", 'true'],
    ['a fraction is paid as a whole thousandth', 'node/kraftwerk.mjs', 'whole = Math.floor(micro / 1000)', 'whole = Math.max(1, Math.ceil(micro / 1000))'],
    ['a job without buoys keeps the pearls', 'node/kraftwerk.mjs', 'if (pearls && j.hold) await pearls.pearlDrop({ from: j.payer, id: j.hold }).catch(() => null);\n    await bump({ lapsed: 1 });', 'await bump({ lapsed: 1 });'],
    ['the price is not set aside', 'node/pearl.mjs', 'a.bound -= b; a.free -= n - b;\n', ''],
    ['what waits is kept after a made-up result', 'node/kraftwerk.mjs', 'if (due) await kv.set(`kw:due:${agent}`, { n: due.n }, 400 * 86400);', ''],
  ]) {
    const fp = join(d2, file), txt = readFileSync(fp, 'utf8'); if (txt.split(from).length !== 2) { failed++; console.log(`  FAIL control "${name}": its line stands ${txt.split(from).length - 1} times in ${file}`); continue; }
    writeFileSync(fp, txt.replace(from, () => to)); const r = spawnSync(process.execPath, [join(d2, 'tools/kraftwerk-proof.mjs'), '--no-controls', '--only=null sum'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }); writeFileSync(fp, txt);
    const broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length; if (broke && r.status) { passed++; console.log(`  ok   caught (${broke}): ${name}`); } else { failed++; console.log(`  FAIL not caught: ${name}\n${String(r.stderr).slice(-300)}`); }
  }
  rmSync(d2, { recursive: true, force: true });
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
