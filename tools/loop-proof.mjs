// Mare Liberum · proof of the loop (since 3.135, "Der Kreislauf"): /loop names five steps, each number links to its source and a
// step at zero says it is open; /loop/search.json runs the fixed list of questions and judges by the rule it states; a decision
// carries its report call only for a store that stands in the sea; the stores people chose lift the search a little, and never
// past a store agents confirmed.
// Runs without the network: node tools/loop-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { handle } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';
import { memoryKv, createFlow, chosenLift, reportOf, CHOSEN } from '../node/flow.mjs';
import { createLedger } from '../node/ledger.mjs';
import { payConfig } from '../node/pay.mjs';
import { LOOP, judge, loopData, searchCheck } from '../node/loop.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url || u).slice(0, 80)}`); };

const BASE = 'https://mare.test', UCP = { protocol: 'ucp', handlers: ['dev.shopify.card'] }, EP = [{ url: 'https://x.myshopify.com/api/ucp/mcp', transport: 'mcp' }];
const store = (host, name, wares) => ({ id: `urn:air:${host}:ucp:store`, display_name: name, type: 'application/ucp-profile+json', kind: 'merchant', publisher: host, source: 'ucp-stores',
  attested_by: 'domain', quality: 3, pay: UCP, endpoints: EP, capabilities: ['checkout'], tags: ['ucp', 'merchant'], description: `Sells ${wares}. · Online store open to shopping agents over UCP 2026-08-25.` });
const db = createMem({ file: '/nonexistent/sea.tsv', base: BASE });
await db('mare_upsert', { rows: [store('kettlebellclub.shop', 'Kettlebell Club', 'kettlebell'), store('48e.co', '48 East Coffee Roasters', 'kettle'), store('brew.example', 'Brew Corner', 'electric kettles'), store('stove.example', 'Stove & Co', 'stovetop kettles')] });
const later = [], cfg = { base: BASE, kv: memoryKv(), ledger: createLedger({}), pay: payConfig({}), site: {}, waitUntil: (p) => later.push(p) };
let ip = 1;
const call = async (path, accept = 'application/json') => {
  const res = await handle(new Request(BASE + path, { headers: { accept, 'user-agent': 'Mozilla/5.0 (proof)', 'x-forwarded-for': `198.18.9.${(ip++ % 250) + 1}` } }), db, cfg);
  return { status: res.status, text: await res.text(), type: res.headers.get('content-type') || '' };
};

await proof('/loop.json names the five steps in order, each number with a source of the sea', async () => {
  const r = await call('/loop.json'); assert.equal(r.status, 200);
  const d = JSON.parse(r.text);
  assert.deepEqual(d.steps.map((s) => s.name), ['Discover', 'Evaluate', 'Transact', 'Report', 'Improve']);
  for (const s of d.steps) for (const x of s.numbers) assert.ok(x.source.startsWith(BASE), `${s.name}: ${x.source}`);
  assert.match(d.lift, /log2/);
});
await proof('a step at zero is open, and the page says so in its first sentence', async () => {
  const d = loopData(BASE, { pulse: { last24h: { asks: 214, seals: 372, marks: 0 } }, stats: { entries: 465299 }, funnel: { paid: {} }, toStore: { clicks: 0 }, learning: { traced: 0, chosenStores: 0 }, check: { passed: 12, of: 14, rows: [] } });
  assert.deepEqual(d.open, ['Transact', 'Report', 'Improve']);
  assert.match(d.honest, /^Open today: Transact, Report, Improve/);
  const ok = loopData(BASE, { pulse: { last24h: { asks: 1, seals: 1, marks: 1 } }, stats: { entries: 1 }, funnel: { paid: { route: 1 } }, toStore: { clicks: 1 }, learning: { traced: 1, chosenStores: 0 }, check: { passed: 1, of: 1, rows: [] } });
  assert.deepEqual(ok.open, []);
});
await proof('/loop answers a person with a page that holds the search check', async () => {
  const r = await call('/loop', 'text/html'); assert.equal(r.status, 200); assert.match(r.type, /text\/html/);
  assert.match(r.text, /The loop/); assert.match(r.text, /Search check: \d+ of \d+ held/);
});
await proof('/loop/search.json: kettle holds on the new ranking; the rule and every question stand in the answer', async () => {
  const d = JSON.parse((await call(LOOP.searchPath)).text);
  assert.equal(d.of, LOOP.checks.length);
  const k = d.rows.find((x) => x.q === 'kettle' && x.kind === 'merchant');
  assert.ok(k.ok, k.why); assert.notEqual(k.top[0].name, 'Kettlebell Club');
  assert.match(d.rule, /kettlebell/);
});
await proof('the judge: a kettlebell store first fails "kettle", a kettle store first holds', async () => {
  const bell = { displayName: 'Kettlebell Club', description: 'Sells kettlebell. · x', metadata: { kind: 'merchant' } }, pot = { displayName: '48 East', description: 'Sells kettle. · x', metadata: { kind: 'merchant' } };
  const c = LOOP.checks[0];
  assert.equal(judge(c, [bell, pot]).ok, false);
  assert.equal(judge(c, [pot, bell]).ok, false, 'a kettlebell store among the first three still fails');
  assert.equal(judge(c, [pot]).ok, true);
  assert.equal(judge(c, []).ok, false);
});
await proof('the search check is held ten minutes and runs again when asked fresh', async () => {
  let n = 0, t = 0; const find = async () => { n++; return []; }, now = () => t;
  await searchCheck(find, { fresh: true, now }); const a = n; t += 60_000;
  await searchCheck(find, { now }); assert.equal(n, a);
  t += LOOP.ttlMs; await searchCheck(find, { now }); assert.equal(n, 2 * a);
});
await proof('a decision carries its report call only for a store that stands in the sea', async () => {
  const r = reportOf(BASE, 'abc', { price: 20, currency: 'EUR' }, 'urn:air:48e.co:ucp:store');
  assert.equal(r.mcp.tool, 'mark'); assert.equal(r.http.url, `${BASE}/mark`); assert.equal(r.http.body.entry, 'urn:air:48e.co:ucp:store'); assert.equal(r.http.body.paid, 20);
  assert.equal(reportOf(BASE, 'abc', { price: 20 }, null), undefined);
});
await proof('the stores people chose lift the search, at most six points, below what agents confirmed', async () => {
  assert.equal(chosenLift(0), 0); assert.equal(chosenLift(1), CHOSEN.per); assert.equal(chosenLift(1e6), CHOSEN.max);
  const kv = memoryKv(), flow = createFlow({ kv, route: async () => [], entryOf: async () => null, chosen: async () => ({ '48e.co': 3, 'gone.example': 0 }) });
  const l = await flow.lifts();
  assert.equal(l['urn:air:48e.co:ucp:store'], chosenLift(3)); assert.ok(!('urn:air:gone.example:ucp:store' in l));
  const s = await flow.learning(); assert.equal(s.chosenStores, 1); assert.equal(s.chosenClicks, 3);
});
await proof('a flow without the choices of people lifts as before', async () => {
  const flow = createFlow({ kv: memoryKv(), route: async () => [], entryOf: async () => null });
  assert.deepEqual(await flow.lifts(), {});
  const bad = createFlow({ kv: memoryKv(), route: async () => [], entryOf: async () => null, chosen: () => { throw new Error('down'); } });
  assert.deepEqual(await bad.lifts(), {});
});

await Promise.allSettled(later);
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
