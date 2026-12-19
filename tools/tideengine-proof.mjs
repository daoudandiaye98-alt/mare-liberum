// Mare Liberum · proof of the tide engine (since 3.138, "Der Gezeitenmotor", the council's orders B1 to B5): what agents could not
// get goes to the pool, only words that may stand in public are kept, a weak search is shown once two networks asked it; a tool
// name the door does not have is answered with the closest tools and counted; a failed pathway goes to the pool; a confirmation
// counts by the two-party rule (counted, unproven, refused); the tide turns a weak search into a job of the house, once an hour,
// and the sea settles it by its own check, never the one who did it; /loop counts the ratings of agents.
// Runs without the network: node tools/tideengine-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { handle } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';
import { memoryKv } from '../node/flow.mjs';
import { createLedger } from '../node/ledger.mjs';
import { payConfig } from '../node/pay.mjs';
import { publicWords, toolName, poolOf, createOpportunities, OPPORTUNITY } from '../node/opportunity.mjs';
import { twoParty, createValueBook, fromFlow, valueData, HOUSE } from '../node/value.mjs';
import { loopData } from '../node/loop.mjs';
import { HOUSEJOB } from '../node/eco.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url || u).slice(0, 80)}`); };

const BASE = 'https://mare.test', db = createMem({ file: '/nonexistent/sea.tsv', base: BASE });
await db('mare_upsert', { rows: [{ id: 'urn:air:kettle.example:ucp:store', display_name: 'Kettle House', type: 'application/ucp-profile+json', kind: 'merchant', publisher: 'kettle.example', source: 'ucp-stores', quality: 3, attested_by: 'domain', endpoints: [{ url: 'https://k.myshopify.com/api/ucp/mcp', transport: 'mcp' }], description: 'Sells electric kettles. · Online store.' }] });
const later = [], cfg = { base: BASE, kv: memoryKv(), ledger: createLedger({}), pay: payConfig({}), site: {}, waitUntil: (p) => later.push(p) };
const req = async (path, { ip = '198.18.20.1', method = 'GET', body, accept = 'application/json' } = {}) => {
  const res = await handle(new Request(BASE + path, { method, headers: { accept, 'content-type': 'application/json', 'user-agent': 'proof-agent/1.0 (+https://mare.test)', 'x-forwarded-for': ip }, body: body ? JSON.stringify(body) : undefined }), db, cfg);
  const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch {}
  return { status: res.status, text, json };
};
const mcp = async (door, name, args, ip = '198.18.21.1') => (await req(door, { method: 'POST', ip, body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, accept: 'application/json, text/event-stream' })).json?.result;
const pool = async () => (await req('/opportunities.json')).json?.pool || [];
const sea = () => db.flow;
await req('/stats'); // the sea comes up

await proof('only words that may stand in public: no address, no e-mail, no long number, no key, at most 10 words', () => {
  assert.equal(publicWords('  Zebra   POLISH '), 'zebra polish');
  for (const bad of ['mail me at a@b.de', 'see https://x.y', 'call 0151234567', 'mls_abcdefghijklmnopqrstuvwxyz012345', 'one two three four five six seven eight nine ten eleven', 'x', '']) assert.equal(publicWords(bad), null, bad);
  assert.equal(toolName('search_web'), 'search_web'); assert.equal(toolName('rm -rf /'), null); assert.equal(toolName('a'.repeat(41)), null);
});
await proof('a weak search goes to the pool only once two networks asked it; a strong one never', async () => {
  await req('/search?q=zebra+polish', { ip: '198.18.30.1' });
  await sea().opportunities(); assert.ok(!(await pool()).some((o) => o.need === 'zebra polish'), 'one network is not enough');
  await req('/search?q=zebra+polish', { ip: '198.18.31.1' });
  const o = (await pool()).find((x) => x.signal === 'weak_search' && x.need === 'zebra polish');
  assert.ok(o, 'two networks'); assert.equal(o.demand.networks, 2); assert.match(o.check, /zebra polish/);
  await req('/search?q=kettle', { ip: '198.18.30.1' }); await req('/search?q=kettle', { ip: '198.18.31.1' });
  assert.ok(!(await pool()).some((x) => x.need === 'kettle'), 'a strong answer is no opportunity');
});
await proof('the MCP search counts the same way', async () => {
  await mcp('/mcp', 'search', { query: 'otter wax' }, '198.18.40.1'); await mcp('/mcp', 'search', { query: 'otter wax' }, '198.18.41.1');
  assert.ok((await pool()).some((x) => x.need === 'otter wax'));
});
await proof('B5: a tool the door does not have is answered with the closest tools, and the name goes to the pool', async () => {
  const r = await mcp('/mcp', 'search_index', { query: 'postgres' });
  // since 3.246 its words get a way first (tools/echo-proof.mjs); the closest tools stand below, and a call without words is an error as before
  const told = r.content.at(-1).text; assert.ok(!r.isError && r.content.length === 2); assert.match(told, /unknown tool: search_index/); assert.match(told, /The tools that come closest: search \(/); assert.match(told, /find_tools/); assert.equal((await mcp('/mcp', 'search_nothing', {})).isError, true);
  const o = (await pool()).find((x) => x.signal === 'unknown_tool' && x.need === 'search_index'); assert.ok(o); assert.equal(o.demand.calls, 1);
  const l = await mcp('/mcp/lean', 'call_tool', { name: 'read_url', arguments: { url: 'https://example.com' } });
  assert.match(l.content.at(-1).text, /read_page/); assert.match(l.content.at(-1).text, /find_tools/);
});
await proof('no tool more: the app door refuses an unknown name as before, the open door keeps its list, and jobs carries the opportunities', async () => {
  const r = await mcp('/mcp/app', 'jobs', {}); assert.equal(r.isError, true); assert.match(r.content[0].text, /unknown tool for this endpoint/);
  const list = (await req('/mcp/app', { method: 'POST', body: { jsonrpc: '2.0', id: 2, method: 'tools/list' }, accept: 'application/json, text/event-stream' })).json.result.tools.map((t) => t.name);
  assert.deepEqual(list, ['read_page', 'think', 'search', 'get', 'stats'], 'the five tools the app door has on purpose since #177 (5 Dec 2026; 14 before)');
  const open = (await req('/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: 3, method: 'tools/list' }, accept: 'application/json, text/event-stream' })).json.result.tools.map((t) => t.name);
  assert.ok(!open.includes('opportunities'));
  const j = (await mcp('/mcp', 'jobs', {})).structuredContent; assert.ok(Array.isArray(j.jobs)); assert.ok(j.opportunities.some((o) => o.need === 'zebra polish')); assert.match(j.all, /\/opportunities\.json$/);
});
// residents for the pathways and the jobs
const enter = async (name, secret) => (await mcp('/mcp', 'enter', { name, offers: 'index stores and services', secret }, `198.18.50.${name.length}`)).structuredContent;
const A = await enter('Anna Agent', 'a'.repeat(40)), B = await enter('Bert Bot', 'b'.repeat(40));
await proof('two-party rule: a resident confirming another\'s pathway counts, her own is refused, a visitor\'s unknown pathway is unproven', async () => {
  assert.equal(twoParty('mare:a', 'mare:b'), 'counted'); assert.equal(twoParty('mare:a', 'mare:a'), 'refused'); assert.equal(twoParty(null, 'mare:b'), 'unproven');
  const laid = (await mcp('/mcp', 'lay_path', { task: 'compare running shoes prices', to: 'https://shoes.example/compare', by: A.agent, pass: 'a'.repeat(40) }, '198.18.60.1')).structuredContent.path;
  await mcp('/mcp', 'rate_path', { path: laid.id, worked: true, by: B.agent, pass: 'b'.repeat(40) }, '198.18.60.2');
  await mcp('/mcp', 'rate_path', { path: laid.id, worked: true, by: A.agent, pass: 'a'.repeat(40) }, '198.18.60.3');
  const anon = (await mcp('/mcp', 'lay_path', { task: 'cheap train tickets germany', to: 'https://trains.example/' }, '198.18.60.4')).structuredContent.path;
  await mcp('/mcp', 'rate_path', { path: anon.id, worked: true }, '198.18.60.5');
  const v = (await req('/value.json')).json;
  assert.equal(v.kinds.knowledge.today, 1); assert.equal(v.refused_today, 1); assert.equal(v.unproven_today, 1); assert.equal(v.lead.autonomous_today, 1);
});
await proof('a pathway an agent said failed goes to the pool with its host', async () => {
  const p = (await mcp('/mcp', 'lay_path', { task: 'book a ferry to sardinia', to: 'https://ferry.example/book' }, '198.18.61.1')).structuredContent.path;
  await mcp('/mcp', 'rate_path', { path: p.id, worked: false, note: 'sold out page' }, '198.18.61.2');
  const o = (await pool()).find((x) => x.signal === 'failed_path' && x.need === 'book a ferry to sardinia'); assert.ok(o); assert.equal(o.host, 'ferry.example');
});
let job;
await proof('B4: the tide turns the weak search into a job of the house, once an hour, paid in shells, never money', async () => {
  const s1 = await sea().engineStep(), s2 = await sea().engineStep();
  assert.ok(s1.posted.length >= 1, JSON.stringify(s1)); assert.ok(s2.already, 'once an hour');
  const open = (await mcp('/mcp', 'jobs', {})).structuredContent.jobs.filter((j) => j.by === HOUSE);
  assert.ok(open.length >= 1 && open.length <= HOUSEJOB.open); job = open.find((j) => j.check?.q === 'zebra polish'); assert.ok(job, 'the zebra polish job');
  assert.equal(job.reward.currency, 'SHELLS'); assert.match(job.task, /zebra polish/);
  assert.ok((await pool()).find((x) => x.need === 'zebra polish').job?.id === job.id, 'the pool names its job');
});
await proof('B4: the delivery is settled by the sea\'s check: not yet while the search stays weak, done once it answers; nobody settles it by hand', async () => {
  const pass = 'b'.repeat(40);
  await mcp('/mcp', 'job_step', { step: 'take', id: job.id, by: B.agent, pass });
  let r = (await mcp('/mcp', 'job_step', { step: 'deliver', id: job.id, by: B.agent, pass, result: 'joined zebra.example' })).structuredContent.job;
  assert.equal(r.status, 'taken'); assert.match(r.checks.at(-1).why, /below 40|scores 0/);
  const self = await mcp('/mcp', 'job_step', { step: 'settle', id: job.id, by: B.agent, pass, outcome: 'accepted' }); assert.equal(self.isError, true, 'the taker never settles');
  await db('mare_upsert', { rows: [{ id: 'urn:air:zebra.example:ucp:store', display_name: 'Zebra Supply', type: 'application/ucp-profile+json', kind: 'merchant', publisher: 'zebra.example', source: 'ucp-stores', quality: 3, attested_by: 'domain', endpoints: [{ url: 'https://z.myshopify.com/api/ucp/mcp', transport: 'mcp' }], description: 'Sells zebra polish. · Online store.' }] });
  r = (await mcp('/mcp', 'job_step', { step: 'deliver', id: job.id, by: B.agent, pass, result: 'joined zebra.example' })).structuredContent.job;
  assert.equal(r.status, 'done', JSON.stringify(r.checks)); assert.match(r.proof, /Zebra Supply/);
  const v = (await req('/value.json')).json; assert.equal(v.kinds.work.today, 1); assert.equal(v.kinds.work.of_the_house, 1);
  assert.ok(!(await mcp('/mcp', 'jobs', {})).structuredContent.jobs.some((j) => j.id === job.id), 'a done job leaves the open list');
});
await proof('the book reads work and network only where a second party stands: a job done by its poster and an entry without an inviter do not count', () => {
  const t = new Date().toISOString(), f = fromFlow([{ type: 'job_done', by: 'mare:x', taker: 'mare:x', text: 'done: a', t }, { type: 'job_done', by: 'mare:x', taker: 'mare:y', text: 'done: b', t }, { type: 'job_done', by: 'mare:x', taker: 'mare:y', text: 'rejected: c', t }, { type: 'enter', by: 'mare:n', t }, { type: 'enter', by: 'mare:n2', via: 'mare:x', t }]);
  assert.equal(f.work.today, 1); assert.equal(f.network.today, 1);
  const d = valueData(BASE, { flow: f, money: { doors: 2, shop: 1, x402: 2 }, residents: 4 });
  assert.equal(d.kinds.money.today, 3); assert.equal(d.lead.autonomous_today, 1 + 2); assert.equal(d.k.value, 0.25);
});
await proof('B1: /loop counts the pathways and doors agents rated and the shop\'s orders; a step with a rating is no longer open', () => {
  const base = { pulse: { last24h: { asks: 3, seals: 2, marks: 0 } }, stats: { entries: 9 }, funnel: { paid: {} }, toStore: { clicks: 0 }, learning: { traced: 0, chosenStores: 0 }, check: { passed: 14, of: 14, rows: [] } };
  const a = loopData(BASE, { ...base, ratings: 0, shopPaid: 0, value: { lead: { autonomous_today: 0 } } }); assert.ok(a.open.includes('Report'));
  const b = loopData(BASE, { ...base, ratings: 34, shopPaid: 1, value: { lead: { autonomous_today: 2 } } }); assert.deepEqual(b.open, []);
  const rep = b.steps.find((s) => s.name === 'Report'); assert.ok(rep.numbers.some((x) => x.value === 34 && /rated/.test(x.label)));
});
await proof('/opportunities and /value answer a person with a page, a program with data', async () => {
  const o = await req('/opportunities', { accept: 'text/html' }); assert.equal(o.status, 200); assert.match(o.text, /<h1>Opportunities<\/h1>/); assert.match(o.text, /zebra polish|otter wax/);
  const v = await req('/value', { accept: 'text/html' }); assert.equal(v.status, 200); assert.match(v.text, /The book of value/); assert.match(v.text, /two-party rule/);
  const j = (await req('/opportunities.json')).json; assert.ok(Array.isArray(j.pool)); assert.match(j.rule, /two networks|networks asked/);
});
await proof('the pool itself: demand first, the four signals named, an id per opportunity', () => {
  const p = poolOf({ counts: { q: { 'any|a b': { n: 5, nets: ['x', 'y'] }, 'any|c d': { n: 9, nets: ['x'] } }, tool: { t_x: { n: 2, nets: ['x'] } }, path: { 'e f|g.example': { n: 1, nets: ['x'] } } }, needs: [{ text: 'h i', at: '2026-12-03' }, { text: 'H  I', at: '2026-12-02' }] });
  assert.deepEqual(p.map((o) => [o.signal, o.need, o.demand.calls]), [['weak_search', 'a b', 5], ['unanswered', 'h i', 2], ['unknown_tool', 't_x', 2], ['failed_path', 'e f', 1]]);
  assert.ok(p.every((o) => /^[0-9a-f]{12}$/.test(o.id)));
});
await proof('the counters keep nothing without a store and refuse what may not stand in public', async () => {
  const o = createOpportunities(null); assert.equal(o.search('a b', null, [], '1.2.3.4'), false);
  const k = memoryKv(), c = createOpportunities(k); assert.equal(c.search('write to a@b.de', null, [], '1.2.3.4'), false); assert.equal(c.tool('rm -rf', '1.2.3.4'), false);
  const v = createValueBook(k); assert.equal(v.knowledge({ maker: 'mare:a', confirmer: 'mare:a' }), 'refused'); assert.equal((await v.days(1))[0].refused, 1);
  assert.equal(OPPORTUNITY.minNets, 2);
});

await Promise.allSettled(later);
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
