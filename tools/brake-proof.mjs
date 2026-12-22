// Mare Liberum · proof of the brake of the till (node/brake.mjs), since 3.250
//   states   open, next year above 25,000, near from 80,000, stop where the dearest offer could cross 100,000, off after the change to regular VAT
//   year     what was earned before the year does not count; a new year begins at zero
//   safe     books that do not answer change nothing; a look never makes a sale wait
//   node     a till that rests sells nothing over HTTP, and everything free stays open
// Negative controls at the end. No network. node tools/brake-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
noNetwork(); const { createBrake } = await import('../node/brake.mjs'), { memoryKv } = await import('../node/flow.mjs');
let t = Date.parse('2026-12-22T10:00:00Z'); const make = (o = {}) => { let sum = 0; const kv = memoryKv(), said = [], b = createBrake({ kv, now: () => t, total: async () => sum, log: (...a) => said.push(a.join(' ')), ...o }); return { b, said, set: (n) => { sum = n; t += 61_000; } }; };
say('the brake');
await proof('every state at its line, and none before', async () => {
  const x = make(); for (const [n, w] of [[0, 'open'], [25_000, 'open'], [25_000.01, 'next year'], [79_999, 'next year'], [80_000, 'near'], [90_100, 'near'], [90_100.01, 'stop'], [120_000, 'stop']]) { x.set(n); assert.equal((await x.b.look()).state, w, String(n)); assert.equal(x.b.rests(), w === 'stop'); } assert.match(x.b.say().what, /MARE_VAT=regular/); assert.equal(x.said.length, 3, 'said once for each state');
  const r = make({ vat: 'regular' }); r.set(400_000); assert.equal((await r.b.look()).state, 'regular'); assert.equal(r.b.rests(), false);
});
await proof('a new year begins at zero, and what was earned before stays before', async () => {
  const x = make(); x.set(60_000); await x.b.look(); t = Date.parse('2027-01-01T00:05:00Z'); assert.equal((await x.b.look()).sum, 0); x.set(75_000); assert.equal((await x.b.look()).sum, 15_000); t = Date.parse('2026-12-22T10:00:00Z');
});
await proof('books that fail change nothing, and a sale never waits for a look', async () => {
  let ok = true, n = 95_000; const b = createBrake({ kv: memoryKv(), now: () => t, total: async () => { if (!ok) throw new Error('down'); await new Promise((r) => setTimeout(r, 30)); return n; } }); const a = Date.now(); assert.equal(b.rests(), false); assert.ok(Date.now() - a < 20); await b.look(); assert.equal(b.rests(), true); ok = false; t += 120_000; await b.look(); assert.equal(b.rests(), true, 'the last word stands');
});
say('the node');
await proof('a till that rests takes no order and no payment; brain, chart and prices stay open', async () => {
  const N = await nodeOf({ cfg: { brake: { rests: () => true, say: () => null, look: async () => null } } }); const r = await N.ask('/api/buy', { method: 'POST', body: { sku: 'micro_pack_1000', method: 'link' } }); assert.equal(r.s, 503, r.x.slice(0, 200)); assert.match(r.x, /rests/); assert.equal((await N.ask('/route?q=exchange+rate', { method: 'POST' })).s, 503); assert.equal((await N.ask('/c/fleet?b2b=1&go=1')).s, 503, 'the card door'); for (const p of ['/brain?q=exchange+rate', '/reef?e=ERESOLVE', '/prices.json']) assert.equal((await N.ask(p)).s, 200, p);
});
await finish('brake-proof.mjs', [['the line is seen after it was crossed', 'node/brake.mjs', 'sum + law.dearest > law.year', 'sum > law.year * 1.1'], ['old income counts for the new year', 'node/brake.mjs', 'Math.max(0, all - before)', 'all'], ['the till does not ask', 'node/core.mjs', "immune.atRest?.('till') || brakeOf(db, cfg).rests()", "immune.atRest?.('till')"]]);
