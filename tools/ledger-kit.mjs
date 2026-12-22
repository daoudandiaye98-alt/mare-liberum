// Mare Liberum · what the proofs of the ledger and of the work paid by it share (since 3.250): a node that can die at any write, a clock, seeded
// chance, and an accountant who reckons the pearls again from the raw store and shares no line of code with node/pearl.mjs. No proof of its own.
import assert from 'node:assert/strict';

export const A = 'mare:aaaaaaaaaaaa', B = 'mare:bbbbbbbbbbbb', C = 'mare:cccccccccccc', D = 'mare:dddddddddddd', OPS = 'sea:ops', CK = 'sea:checkers', PEOPLE = [A, B, C, D], DAYMS = 864e5;
export const clock = (t = Date.parse('2026-12-22T12:00:00Z')) => { const c = () => new Date(t).toISOString(); c.add = (ms) => { t += ms; }; return c; };
export const random = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
export class Died extends Error {}
// a node that can die. disk holds what survives: setNow writes there at once; set reaches it only when the journal's next second comes
// (node/journal.mjs), so a death loses it (or not: late = true). It dies instead of its (k + 1)-th write, and nothing answers after that
export function node(disk = new Map(), { dieAt = Infinity, late = false } = {}) {
  const mem = new Map([...disk].map(([k, v]) => [k, structuredClone(v)])); let n = 0, dead = false;
  const w = (k, v, now) => { if (dead) throw new Died('dead'); if (n++ >= dieAt) { dead = true; throw new Died('the node died'); } mem.set(k, structuredClone(v)); if (now || late) disk.set(k, structuredClone(v)); };
  return { disk, writes: () => n, kill: () => { dead = true; }, async get(k) { if (dead) throw new Died('dead'); return structuredClone(mem.get(k) ?? null); }, async set(k, v) { w(k, v, false); }, setNow(k, v) { w(k, v, true); return true; }, keys: (p = '') => [...mem.keys()].filter((k) => k.startsWith(p) && mem.get(k) != null) };
}

// ---- the accountant: reads the raw store, reckons from the open entries alone, and knows nothing of node/pearl.mjs
export const partsOf = (a) => { const holds = a.holds || []; return { free: a.free, bound: a.bound, locked: a.locked || 0, held: holds.reduce((s, h) => s + h.n, 0), heldBound: holds.reduce((s, h) => s + h.b, 0), ripening: a.mat.reduce((s, m) => s + m.n, 0) }; };
export function audit(disk) {
  const st = disk.get('pearl:state'); if (!st) return { sum: 0, st: null, by: {}, entries: [] };
  const raw = [...disk.entries()].filter(([k]) => k.startsWith('pearl:log:')).sort(([x], [y]) => { const [, , d1, i1] = x.split(':'), [, , d2, i2] = y.split(':'); return d1 < d2 ? -1 : d1 > d2 ? 1 : i1 - i2; }).flatMap(([, l]) => l);
  raw.forEach((e, i) => { assert.equal(e.seq, i + 1, `the chain has a gap or a twin at ${i + 1}: ${e.seq}`); if (i) assert.equal(e.prev, raw[i - 1].h, `the chain tears at ${e.seq}`); });
  assert.equal(raw.length, st.seq, 'entries of the log and the number the state names'); if (raw.length) assert.equal(raw.at(-1).h, st.head);
  const by = {}, add = (id, n) => { by[id] = (by[id] || 0) + n; }, bought = {}, boundGone = {}; let coined = 0, gone = 0; const recs = new Set();
  for (const e of raw) {
    if (e.op === 'mint') { add(e.to, e.n); coined += e.n; const r = `mint|${e.src}|${e.rec}`; assert.ok(!recs.has(r), `coined twice: ${r}`); recs.add(r); if (e.src === 'buy') bought[e.to] = (bought[e.to] || 0) + e.n; }
    else if (e.op === 'spend') { add(e.from, -e.n); gone += e.n; if (e.sort !== 'free') boundGone[e.from] = (boundGone[e.from] || 0) + (e.b ?? e.n); const r = `spend|${e.rec}`; assert.ok(!recs.has(r), `spent twice: ${r}`); recs.add(r); }
    else if (e.op === 'forfeit') { add(e.from, -e.n); gone += e.n; }
    else if (e.op === 'payout') { add(e.from, -e.n); gone += e.n; const r = `payout|${e.rec}`; assert.ok(!recs.has(r), `paid out twice: ${r}`); recs.add(r); }
    else if (e.op === 'pay') { add(e.from, -e.n); add(e.to, e.n - (e.fee || 0)); if (e.fee) add(OPS, e.fee); const r = `pay|${e.rec}`; assert.ok(!recs.has(r), `paid twice: ${r}`); recs.add(r); }
    else if (e.op === 'release') { const r = `release|${e.rec}`; assert.ok(!recs.has(r), `released twice: ${r}`); recs.add(r); const ck = e.checker ? (e.cs ?? Math.min(e.fee, Math.round(e.n * 0.01))) : 0, c2 = e.cs2 || 0; add(e.from, -e.n); add(e.to, e.n - (e.fee || 0)); if (ck) add(e.checker, ck); if (c2) add(e.also, c2); if ((e.fee || 0) - ck - c2) add(OPS, e.fee - ck - c2); }
    else if (e.op === 'unlock' || e.op === 'rejoin') { if (e.cs) { add(e.from, -e.cs); add(e.checker, e.cs); } if (e.cs2) { add(e.from, -e.cs2); add(e.also, e.cs2); } }
    else assert.ok(['lock', 'ripen', 'carve'].includes(e.op), e.op);
  }
  assert.equal(coined, st.minted, 'coined'); assert.equal(gone, st.burned, 'burned');
  let sum = 0; const locks = {}; for (const [k, L] of disk) if (k.startsWith('pearl:lock:') && L?.state === 'locked') locks[L.from] = (locks[L.from] || 0) + L.n;
  for (const [k, a] of disk) if (k.startsWith('pearl:acct:') && a) {
    const id = k.slice(11), p = partsOf(a), total = p.free + p.bound + p.locked + p.held + p.ripening; sum += total;
    for (const [part, v] of Object.entries(p)) assert.ok(Number.isInteger(v) && v >= 0, `${id} has ${v} ${part}`);
    assert.equal(total, by[id] || 0, `${id}: the account says ${total}, its entries say ${by[id] || 0}`);
    assert.equal(p.locked, locks[id] || 0, `${id}: ${p.locked} locked in the account, ${locks[id] || 0} in its locks`);
    assert.equal(p.bound + p.heldBound, (bought[id] || 0) - (boundGone[id] || 0), `${id}: bound pearls are what it bought less what it spent of them`);
  }
  assert.equal(sum, st.minted - st.burned, 'coined less burned is what all accounts hold');
  return { sum, st, by, entries: raw };
}
