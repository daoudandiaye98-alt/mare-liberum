// Mare Liberum · proof of the ranking (since 3.135): a word of the question that only begins a longer word (kettle → kettlebell)
// weighs less than the whole word; a store is found by what it sells before what it is called; endings (kettles, postgresql)
// still count. The live twin of this proof is /proof/search (node/searchcheck.mjs), which asks the same of the real sea.
// Runs without the network: node tools/rank-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { createMem, weigh, hayOf, FIT, FIELD } from '../node/mem.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url || u).slice(0, 80)}`); };

const UCP = { protocol: 'ucp', handlers: ['dev.shopify.card'] }, EP = [{ url: 'https://x.myshopify.com/api/ucp/mcp', transport: 'mcp' }];
const CAPS = ['checkout', 'cart', 'catalog.search'], TAGS = ['ucp', 'merchant', 'shopping', 'mcp'];
const store = (host, name, wares) => ({ id: `urn:air:${host}:ucp:store`, display_name: name, type: 'application/ucp-profile+json', kind: 'merchant', publisher: host,
  source: 'ucp-stores', attested_by: 'domain', quality: 3, pay: UCP, endpoints: EP, capabilities: CAPS, tags: TAGS,
  description: `Sells ${wares}. · Online store open to shopping agents over UCP 2026-08-25: checkout, catalog search, cart, orders.` });
const tool = (host, name, description, tags = []) => ({ id: `urn:air:${host}:mcp:server`, display_name: name, type: 'application/mcp-server+json', kind: 'mcp', publisher: host,
  source: 'mcp-registry', quality: 2, endpoints: EP, capabilities: [], tags, description });
// the live case of 3 Dec 2026 (search "kettle" on mareliberum.dev): five kettlebell stores and three name-alikes stood at 93, the
// store that sells kettles at 27
const ROWS = [
  store('kettlebellclub.shop', 'Kettlebell Club', 'kettlebell'),
  store('kettlebellsusa.com', 'Kettlebells USA', 'kettlebell'),
  store('prokettlebell.com', 'Pro Kettlebell', 'kettlebell'),
  store('kettlecare.com', 'Kettle Care Botanicals', 'natural deodorant'),
  store('kettlewell.example', 'Kettlewell', 'scarf'),
  store('306fitness.com', '306 Fitness Repair & Sales', 'dumbbells, kettlebell'),
  store('48e.co', '48 East Coffee Roasters', 'kettle'),
  store('brew.example', 'Brew Corner', 'electric kettles, teapots'),
  tool('pg.example', 'Postgres Helper', 'Run SQL against PostgreSQL databases.', ['postgresql', 'database']),
  tool('paygate.example', 'Paygate', 'Accept payments over x402.', ['payments']),
];
const db = createMem({ file: '/nonexistent/sea.tsv', base: 'https://mare.test' });
await db('mare_upsert', { rows: ROWS });
const find = async (q, kinds = []) => (await db('mare_search', { tsq: q.split(/\s+/).map((t) => `${t}:*`).join(' | '), limit: 10, kinds })).results;
const host = (r) => r.metadata.publisher;

await proof('kettle: the stores that sell kettles stand first, kettlebell stores behind every one of them', async () => {
  const r = await find('kettle', ['merchant']), at = (h) => r.findIndex((x) => host(x) === h);
  assert.deepEqual(r.slice(0, 2).map(host).sort(), ['48e.co', 'brew.example']);
  for (const k of ['kettlebellclub.shop', 'kettlebellsusa.com', 'prokettlebell.com', '306fitness.com']) assert.ok(at(k) > at('brew.example'), `${k} before a kettle store`);
});
await proof('kettle: a store whose name holds the word but sells something else stays below the stores that sell it', async () => {
  const r = await find('kettle', ['merchant']), at = (h) => r.findIndex((x) => host(x) === h);
  assert.ok(at('kettlecare.com') > at('48e.co') && at('kettlecare.com') > at('brew.example'));
  assert.ok(r[0].score >= 85, `the kettle store scores ${r[0].score}`);
});
await proof('kettlebell: the kettlebell stores still answer their own word first', async () => {
  const r = await find('kettlebell', ['merchant']);
  assert.ok(r.slice(0, 4).every((x) => /kettlebell/.test(x.description.toLowerCase())), r.slice(0, 4).map(host).join(', '));
  assert.ok(!r.slice(0, 4).some((x) => host(x) === '48e.co'));
});
await proof('an ending still counts as the word: kettles, postgresql', async () => {
  assert.equal(weigh(hayOf(ROWS[7]), ['kettle'], true), 5 * FIT.plural, '(since 3.259) one thing or several of it: nearly the whole word'); assert.ok(FIT.plural > FIT.ending && FIT.plural < FIT.whole);
  const r = await find('postgres', ['mcp']); assert.equal(host(r[0]), 'pg.example');
});
await proof('the head of a compound counts a little, not nothing: pay → payments, kettle → kettlebell', async () => {
  assert.ok(weigh(hayOf(ROWS[9]), ['pay']) > 0);
  assert.equal(weigh(hayOf(ROWS[0]), ['kettle'], true), 5 * FIT.compound);
});
await proof('an entry that is not a store weighs its name first; its words and its text count four fifths of it (since 3.252, until then three and one)', async () => {
  assert.equal(weigh(hayOf(ROWS[8]), ['postgres']), 5);
  assert.equal(weigh(hayOf(ROWS[8]), ['postgresql']), FIELD.tags);
  assert.equal(weigh(hayOf(ROWS[8]), ['helper']), 5);
  assert.equal(weigh(hayOf(ROWS[8]), ['sql']), FIELD.text); assert.deepEqual([FIELD.name, FIELD.tags, FIELD.text], [5, 4, 4]);
});
await proof('a store without a line of wares weighs as every other entry', async () => {
  const r = { ...ROWS[6], description: 'Coffee roasters in Michigan.' };
  assert.equal(weigh(hayOf(r), ['east'], true), 5);
});
await proof('a word inside a word is no hit (kettle in "teakettle" is not a word start)', async () => {
  assert.equal(weigh(hayOf(store('tea.example', 'Tea House', 'teakettle sets')), ['kettle'], true), 0);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
