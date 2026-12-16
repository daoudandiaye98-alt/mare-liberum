// The load of a million pulls (since 3.231): 100 contracts, 10,000 pulls each, 30 days, the way Ghost's plan counts them
// (33,333 a day). Everything runs here, on a store of its own with a clock of its own: no public number is touched.
//   node tools/pull-load.mjs            the whole million through the leaf, then 6,000 pulls over HTTP at a node on this machine
//   node tools/pull-load.mjs --small    a tenth of both
// It ends red when one unit is lost or counted twice, one item is lost or comes twice, the 10,001st pull is covered, or the sum of the
// contracts is not the number of the open books.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { pullAnswer, pullStats, noteWay, PULL } from '../node/pull.mjs';
import { createPlans, planHash, PLAN } from '../node/pullplan.mjs';

const SMALL = process.argv.includes('--small'), N = 100, EACH = SMALL ? 1_000 : PLAN.pulls, DAY = 86400e3, T0 = Date.parse('2026-12-17T00:00:00Z');
const store = () => { const m = new Map(); return { m, async get(k) { const v = m.get(k); return v === undefined ? null : JSON.parse(v); }, async set(k, v) { m.set(k, JSON.stringify(v)); } }; };
const kv = store(); let t = T0; const now = () => t, plans = createPlans({ kv, now }), ids = Array.from({ length: N }, (_, i) => `load-agent-${String(i).padStart(3, '0')}-abcdefghij`);
for (const [i, as] of ids.entries()) await plans.activate(planHash(as), { sale: `s${i}`, usd: 99, method: 'load', role: 'customer' });
const step = (PLAN.days * DAY) / PLAN.pulls, seen = ids.map(() => new Map()), started = Date.now(); let ways = 0, ok = 0, quiet = 0;
for (let k = 0; k < EACH; k++) {
  t = T0 + Math.round(k * step);
  // an agent confirms a way every 25th round, two of them in the same millisecond every 50th
  if (k % 25 === 7) for (let w = 0; w < (k % 50 === 7 ? 2 : 1); w++) { const id = (++ways).toString(16).padStart(14, '0'); await kv.set(`brain:p:${id}`, { id, task: `task ${ways}`, to: 'https://place.example/x', worked: 1, failed: 0 }); await noteWay(kv, { id, at: new Date(t - 1000).toISOString() }); }
  const rs = await Promise.all(ids.map((as) => pullAnswer('/pull', new URLSearchParams({ feed: 'ways', as, limit: 1 }), { kv, base: 'https://load.test', net: 'one-shared-cloud', now, plans })));
  for (const [i, r] of rs.entries()) { assert.equal(r.status, 200); ok++; const j = await r.json(); if (!j.new) quiet++; for (const x of j.items) seen[i].set(x.go, (seen[i].get(x.go) || 0) + 1); }
}
const secs = (Date.now() - started) / 1000, s = await pullStats(kv, t, { plans });
console.log(`leaf: ${ok.toLocaleString('en-US')} pulls of ${N} contracts behind one address in ${secs.toFixed(0)} s (${Math.round(ok / secs).toLocaleString('en-US')} a second; the plan needs ${(N * PLAN.pulls / PLAN.days / 86400).toFixed(2)} a second), ${quiet.toLocaleString('en-US')} of them NO_REPLY`);
assert.equal(s.billed, N * EACH, 'every unit counted once'); assert.equal(s.contracts.pulls_used, N * EACH, 'the contracts and the books say the same'); assert.equal(s.contracts.customers.running, EACH === PLAN.pulls ? 0 : N);
for (const [i, m] of seen.entries()) { assert.ok([...m.values()].every((n) => n === 1), `${ids[i]}: an item came twice`); assert.equal(m.size, ways, `${ids[i]}: ${ways - m.size} items lost`); }
console.log(`leaf: billed ${s.billed.toLocaleString('en-US')}, the contracts say ${s.contracts.pulls_used.toLocaleString('en-US')}; ${ways} items reached each of the ${N} agents once`);
if (EACH === PLAN.pulls) { t += 90_000; const z = await Promise.all(ids.map((as) => pullAnswer('/pull', new URLSearchParams({ feed: 'ways', as }), { kv, base: '', net: 'x', now, plans }))); assert.ok(z.every((r) => r.status === 402)); console.log('leaf: the 10,001st pull of every contract is 402'); }

// over HTTP: many agents at the same moment, in real time, each contract with fifty lanes
const kv2 = store(), plans2 = createPlans({ kv: kv2 }), M = SMALL ? 600 : 6_000; for (const as of ids) await plans2.activate(planHash(as), { sale: `h${as}`, usd: 99, method: 'load', role: 'customer' });
const srv = createServer(async (q, a) => { const u = new URL(q.url, 'http://x'), r = await pullAnswer(u.pathname, u.searchParams, { kv: kv2, base: 'http://x', net: 'one-shared-cloud', plans: plans2 }); a.writeHead(r.status, Object.fromEntries(r.headers)); a.end(await r.text()); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port, took = [], b0 = Date.now(); let next = 0, good = 0;
await Promise.all(Array.from({ length: 200 }, async () => { for (;;) { const i = next++; if (i >= M) return; const c = Date.now(), r = await fetch(`http://127.0.0.1:${port}/pull?feed=sea&as=${ids[i % N]}&lane=l${Math.floor(i / N)}&fmt=line`); await r.text(); if (r.status === 200) good++; took.push(Date.now() - c); } }));
srv.close(); took.sort((x, y) => x - y); const s2 = await pullStats(kv2, Date.now(), { plans: plans2 });
assert.equal(good, M); assert.equal(s2.billed, M); assert.equal(s2.contracts.pulls_used, M);
console.log(`http: ${M.toLocaleString('en-US')} pulls at 200 at a time in ${((Date.now() - b0) / 1000).toFixed(1)} s, half under ${took[M >> 1]} ms, 99 % under ${took[Math.floor(M * 0.99)]} ms; every one counted once, no limit of the network in the way (free: ${PULL.perNetDay} a day)`);
