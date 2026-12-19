// Mare Liberum · proof of "Note 10" (3.147): what two agents found when they used the sea at /mcp/app on 3 Dec 2026, held.
//   V1 a need for an MCP server, an API or an agent is answered from the open index, not from a store, with no public call
//   V2 a budget in one currency is held against a price in another; a store that does not price in the buyer's money is named
//   V3 a price far below the others for the same need is named as a lure
//   V4 think names no chance of success for a course no agent has reported on
//   V5 think's places are the ones that fit (score 40 and above)
//   V6 a remote MCP address is asked initialize and tools/list before it is called verified; the verdict is kept
//   V7 a path laid from one place is not confirmed from the same place on the same day
//   V8 a kept site check says its age and is read again after a day
//   V9 an unknown tool name is answered with the tool whose name shares its word first
//   (3.150) the app door /mcp/app gives the same honest answers; its tool list is the one that was reviewed, and get stays
//   closed world there (no new call to a server), as the door declares it
// Runs without the network (only this machine): node tools/agentgrade-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { isToolNeed, toolWords, kindsFor, toolDecision, probeMcp, verifyEntry, reachOf, keptVerdict, VERIFY } from '../node/toolpick.mjs';
import { decide, convert, LURE, FX_USD } from '../node/decide.mjs';
import { BRAIN, honestCourse } from '../node/brain.mjs';
import { CHECK_FRESH_H } from '../node/lens.mjs';
import { unknownToolLine } from '../node/core.mjs';
import { createFlow, memoryKv } from '../node/flow.mjs';
import { nodeOf } from './engine-kit.mjs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u).slice(0, 80)}`); };

// the index as the two agents met it: the LinkedIn workflow and the server licence were the picks of 3 Dec
const mcp = (id, name, description, endpoint, score = 50) => ({ identifier: `urn:air:test:${id}`, displayName: name, description, tags: ['mcp'], url: `https://registry.test/${id}`, score,
  metadata: { kind: 'mcp', endpoints: endpoint ? [endpoint] : [], attestedBy: 'mcp-registry-namespace' } });
const INDEX = [
  mcp('linkedin', 'LinkedIn Automation via n8n', 'Automate LinkedIn posts with n8n workflows', { transport: 'streamable-http', url: 'https://li.test/mcp' }, 94),
  mcp('winserver', 'Windows Server 2022 Standard', 'Server licence key, instant delivery', null, 90),
  mcp('audit', 'Site Audit MCP', 'Audits websites for accessibility and performance (Lighthouse, axe)', { transport: 'streamable-http', url: 'https://audit.test/mcp' }, 40),
  mcp('a11y', 'a11y checker', 'Accessibility audits of a page with axe-core', { transport: 'package', registry: 'npm', identifier: '@test/a11y-mcp', version: '1.0.0' }, 60),
  mcp('locked', 'Perf Audit Pro', 'Performance and accessibility audits for websites', { transport: 'streamable-http', url: 'https://locked.test/mcp' }, 80),
];
// a remote MCP server as it answers over streamable HTTP: initialize as an event stream, then tools/list
const sse = (o, extra = {}) => new Response(`event: message\ndata: ${JSON.stringify(o)}\n\n`, { status: 200, headers: { 'content-type': 'text/event-stream', ...extra } });
const asked = [];
const fakeFetch = async (u, init) => {
  const url = String(u), body = init?.body ? JSON.parse(init.body) : {}; asked.push(`${url} ${body.method || ''}`);
  if (url.startsWith('https://locked.test')) return new Response('{"error":"unauthorized"}', { status: 401, headers: { 'content-type': 'application/json' } });
  if (url.startsWith('https://audit.test') || url.startsWith('https://li.test')) {
    if (body.method === 'initialize') return sse({ jsonrpc: '2.0', id: 1, result: { protocolVersion: '2025-06-18', serverInfo: { name: 'site-audit' }, capabilities: {} } }, { 'mcp-session-id': 's-1' });
    if (body.method === 'tools/list') { assert.equal(init.headers['mcp-session-id'], 's-1', 'tools/list carries the session of initialize'); return sse({ jsonrpc: '2.0', id: 2, result: { tools: [{ name: 'audit_site' }, { name: 'lighthouse' }] } }); }
    return new Response(null, { status: 202 });
  }
  throw new Error(`unexpected address ${url}`);
};
const find = async (text, kinds) => { assert.deepEqual(kinds, ['mcp']); return INDEX.map((e) => ({ ...e })); };
const verify = (e) => verifyEntry(e, { fetchFn: fakeFetch });
const NEED = 'I need an MCP server that audits websites for accessibility and performance';

console.log('V1 · a need for a tool is answered from the index');
await proof('a need that names an MCP server, an API, x402 or A2A is a tool need; a purchase is not', () => {
  for (const s of [NEED, 'a paid x402 API for weather', 'an A2A agent that books flights', 'open-source SDK for PDF parsing', 'webhook endpoint for Stripe events']) assert.ok(isToolNeed(s), s);
  for (const s of ['noise cancelling headphones under 100 EUR', 'trail running shoes size 44', 'a server rack for my office', 'Windows Server licence']) assert.ok(!isToolNeed(s), s);
  assert.deepEqual(toolWords(NEED), ['audits', 'accessibility', 'performance'], 'the words that say what the tool must do, not what kind of thing it is');
  assert.deepEqual(kindsFor(NEED), ['mcp']); assert.deepEqual(kindsFor('a paid x402 API'), ['x402', 'api']);
});
await proof('the LinkedIn workflow and the server licence are not picked: they name none of the words; the pick names all three and is verified live', async () => {
  const d = await toolDecision(NEED, { find, verify, base: 'https://sea.test' });
  assert.equal(d.decision.kind, 'tool');
  const all = [d.decision.pick, ...d.decision.alternatives].map((x) => x.identifier);
  assert.ok(!all.includes('urn:air:test:linkedin') && !all.includes('urn:air:test:winserver'), 'neither of the picks of 3 Dec is in the answer');
  assert.equal(d.decision.pick.identifier, 'urn:air:test:audit', 'all three words and it answered tools/list: before the locked one with the higher score');
  assert.equal(d.decision.pick.verified.ok, true); assert.equal(d.decision.pick.verified.tools, 2);
  assert.match(d.decision.why.join(' '), /names 3 of 3 words/); assert.match(d.decision.why.join(' '), /verified live .* 2 tools/);
  assert.equal(d.next.connect, 'https://audit.test/mcp');
  assert.deepEqual(d.report.http.body, { entry: 'urn:air:test:audit', outcome: 'worked' }, 'the next agent learns what worked');
  const locked = d.decision.alternatives.find((x) => x.identifier === 'urn:air:test:locked');
  assert.equal(locked.verified.status, 401); assert.match(locked.verified.needs, /key or a login/, 'a server that wants a key is named as one, not as broken');
  const pkg = d.decision.alternatives.find((x) => x.identifier === 'urn:air:test:a11y');
  assert.deepEqual(pkg.names, ['audits', 'accessibility'], 'the package names two of three words: offered, after the ones that name all three');
  assert.equal(d.decision.alternatives.at(-1).identifier, 'urn:air:test:a11y'); assert.equal(pkg.verified.reach.run, 'npx -y @test/a11y-mcp');
  assert.ok(d.decision.confidence >= 0.8 && d.decision.confidence <= 0.95);
  assert.match(d.decision.rule, /no public call is made/);
});
await proof('nothing that fits is said as nothing, with the words it looked for', async () => {
  const d = await toolDecision('an MCP server for quantum tax filings in Narnia', { find, verify });
  assert.equal(d.decision.pick, null); assert.equal(d.decision.fitting, 0); assert.match(d.decision.note, /quantum, tax, filings, narnia/);
});

console.log('V6 · an MCP address is asked before it is called verified');
await proof('initialize and tools/list: verified with the count and names of the tools, kept for the next agent', async () => {
  asked.length = 0;
  const v = await probeMcp('https://audit.test/mcp?x=1', { fetchFn: fakeFetch });
  assert.equal(v.ok, true); assert.equal(v.live, true); assert.deepEqual(v.names, ['audit_site', 'lighthouse']); assert.equal(v.server, 'site-audit');
  assert.deepEqual(asked, ['https://audit.test/mcp?x=1 initialize', 'https://audit.test/mcp?x=1 notifications/initialized', 'https://audit.test/mcp?x=1 tools/list']);
  assert.equal(keptVerdict('https://audit.test/mcp?x=1').tools, 2);
  const again = await probeMcp('https://audit.test/mcp?x=1', { fetchFn: async () => { throw new Error('asked twice'); } });
  assert.equal(again.kept, true, 'the second agent gets the kept verdict, the server is not asked again');
  assert.equal(VERIFY.keepMs, 12 * 3600e3);
});
await proof('an address that does not answer is not verified, and says why', async () => {
  const v = await probeMcp('https://gone.test/mcp', { fetchFn: async () => { throw new Error('connect ECONNREFUSED'); } });
  assert.equal(v.ok, false); assert.equal(v.live, false); assert.match(v.why, /ECONNREFUSED/);
  const p = await probeMcp('https://plain.test/mcp', { fetchFn: async () => new Response('<html>hello</html>', { status: 200, headers: { 'content-type': 'text/html' } }) });
  assert.equal(p.ok, false); assert.equal(p.why, 'no answer to initialize');
});
await proof('how an entry is reached: a remote address, a package to run, a paid address', () => {
  assert.deepEqual(reachOf(INDEX[2]), { how: 'remote', url: 'https://audit.test/mcp', transport: 'streamable-http' });
  assert.equal(reachOf(INDEX[3]).run, 'npx -y @test/a11y-mcp');
  assert.equal(reachOf({ url: 'https://pay.test/w', metadata: { kind: 'x402', endpoints: [{ transport: 'http-x402', url: 'https://pay.test/w' }] } }).how, 'x402');
  assert.equal(reachOf(INDEX[1]).how, 'unknown');
});

console.log('V2 · V3 · a price is held in the buyer\'s money, and a lure is named');
await proof('a budget in EUR holds against a price in GBP, about converted; the store that prices in GBP is named', () => {
  assert.ok(Math.abs(convert(100, 'GBP', 'EUR') - 116.67) < 0.1); assert.equal(convert(1, 'XYZ', 'EUR'), null); assert.ok(FX_USD.EUR > 1);
  const offers = [{ title: 'Sony WH-CH720N Noise Cancelling Headphones', price: 95, currency: 'GBP', store: 'UK', storeHost: 'uk.example', url: 'https://uk.example/p/1', inStock: true },
    { title: 'Sony WH-CH720N Noise Cancelling Headphones', price: 99, currency: 'EUR', store: 'DE', storeHost: 'de.example', url: 'https://de.example/p/1', inStock: true }];
  const d = decide(offers, { topic: 'noise cancelling headphones', budget: 100, currency: 'EUR', region: 'DE' });
  assert.equal(d.pick.store, 'DE', 'the GBP offer is about 111 EUR: over the budget, so the EUR store is picked');
});
await proof('an offer at a quarter of the others\' median for the same need is named a lure', () => {
  const p = (price, i) => ({ title: 'Noise Cancelling Headphones Bluetooth', price, currency: 'EUR', store: `S${i}`, storeHost: `s${i}.example`, url: `https://s${i}.example/p`, inStock: true });
  const d = decide([p(19, 0), p(79, 1), p(85, 2), p(90, 3)], { topic: 'noise cancelling headphones', currency: 'EUR' });
  assert.ok(LURE.share === 0.35 && LURE.min === 3);
  assert.ok(Array.isArray(d.caution) && d.caution.some((c) => /median/.test(JSON.stringify(c))), 'the lure is named');
});

console.log('V4 · V5 · think says what it knows');
await proof('a course no agent reported on names no chance of success, and says what the model rests on', () => {
  const c = honestCourse({ expect: 0.92, interval: [0.8, 0.97], outcomes: 0, probes: { ok: 36, runs: 39 }, why: 'three steps; it is expected to lead to the goal in 92 %; read first' });
  assert.equal(c.expect, null); assert.equal(c.interval, null); assert.equal(c.unproven, true);
  assert.equal(c.model.expect, 0.92); assert.match(c.model.rests_on, /36 of 39 probes/);
  assert.doesNotMatch(c.why, /92/); assert.match(c.why, /no agent has reported an outcome/);
  const known = { expect: 0.7, outcomes: 12 }; assert.equal(honestCourse(known), known, 'with outcomes the course stays as it is');
  assert.equal(BRAIN.placeScore, 40);
});

console.log('V7 · a path is not confirmed by the place that laid it');
await proof('lay then rate from the same place on the same day: the rating is not counted; from another place it is', async () => {
  const kv = memoryKv(), sea = createFlow({ kv, route: async () => [], entryOf: async () => null, log: () => {}, shop: null, shopAll: async () => [], profile: 'https://sea.test/ucp/agent.json' });
  const laid = await sea.layPath({ q: 'find the price of usdc on base', to: 'https://feeds.example.org/usdc', title: 'USDC feed' }, { ip: '198.18.9.1' });
  const id = laid?.path?.id || laid?.id; assert.ok(id, 'a path was laid');
  const self = await sea.ratePath({ path: id, worked: true }, { ip: '198.18.9.1' });
  assert.equal(self.counted, false); assert.match(self.note, /another agent has to confirm it/);
  const other = await sea.ratePath({ path: id, worked: true }, { ip: '198.18.9.2' });
  assert.notEqual(other.counted, false); assert.equal(other.path.worked, 1);
});
console.log('V8 · V9');
await proof('a kept site check is read again after a day', () => assert.equal(CHECK_FRESH_H, 24));
await proof('search_web is answered with search first', () => {
  const line = unknownToolLine('search_web', { query: 'x' }, 'https://sea.test', null, null);
  assert.match(line, /^unknown tool: search_web\. The tools that come closest: search \(/);
});

console.log('3.150 · the app door answers as honestly as every door');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const body = (t) => { const s = String(t); const d = s.split('\n').filter((l) => l.startsWith('data:')).pop(); return JSON.parse(d ? d.slice(5) : s); };
const tool = async (node, door, name, args, ip = '203.0.113.77') => { const r = await node.rpc(door, 'tools/call', { name, arguments: args }, { ip }); const j = body(r.text); return JSON.parse(j.result.content[0].text); };
const sea = await nodeOf(ROOT);
await proof('think on /mcp/app names no chance of success that no agent reported', async () => {
  const out = await tool(sea, '/mcp/app', 'think', { q: 'find mcp servers for postgres' });
  // (since 3.226 the app door names no course at all: steps through tools it does not have, tools/appdoor-proof.mjs)
  assert.equal(out.course, undefined); assert.ok(!/"expect"|%/.test(JSON.stringify(out)), 'no chance is named'); const full = await tool(sea, '/mcp', 'think', { q: 'find mcp servers for postgres', full: true }); // (since 3.249 the long form on request, node/thinkshort.mjs)
  assert.ok(full.course, 'the open door names a course'); assert.equal(full.course.expect, null); assert.equal(full.course.unproven, true); assert.ok(full.course.model);
});
// (since #177 of 5 Dec 2026 the app door only reads: decide, lay_path and rate_path are asked at the open door, with the same
// promises, and the app door refuses them by name)
await proof('decide answers a tool need from the index, with no public call', async () => {
  const out = await tool(sea, '/mcp', 'decide', { need: 'an MCP server that audits websites for accessibility' });
  assert.equal(out.decision.kind, 'tool'); assert.equal(out.ask, undefined, 'no call was posted');
});
await proof('a path laid is not confirmed from the same place on the same day', async () => {
  const laid = await tool(sea, '/mcp', 'lay_path', { q: 'find the price of usdc on base', to: 'https://feeds.example.org/usdc', title: 'USDC feed', note: 'the feed answered' }, '198.18.7.1');
  const id = laid?.path?.id || laid?.id; assert.ok(id, JSON.stringify(laid).slice(0, 200));
  const self = await tool(sea, '/mcp', 'rate_path', { path: id, worked: true }, '198.18.7.1');
  assert.equal(self.counted, false);
});
await proof('/mcp/app refuses decide, lay_path and rate_path: the door that only reads stores nothing', async () => {
  for (const [name, args] of [['decide', { need: 'an MCP server that audits websites for accessibility' }], ['lay_path', { q: 'find the price of usdc on base', to: 'https://feeds.example.org/usdc' }], ['rate_path', { path: 'p', worked: true }]]) {
    const r = body((await sea.rpc('/mcp/app', 'tools/call', { name, arguments: args }, { ip: '198.18.7.2' })).text).result;
    assert.equal(r.isError, true, name); assert.ok(r.content[0].text.startsWith(`unknown tool for this endpoint: ${name} `), r.content[0].text);
  }
});
await proof('the tool list of /mcp/app is the reviewed one: 5 tools that only read, and get stays closed world (no call to a server)', async () => {
  const j = body((await sea.rpc('/mcp/app', 'tools/list', undefined, { ip: '203.0.113.77' })).text);
  assert.deepEqual(j.result.tools.map((t) => t.name), ['read_page', 'think', 'search', 'get', 'stats']); assert.ok(j.result.tools.every((t) => t.annotations.readOnlyHint === true)); assert.equal(j.result.tools.find((t) => t.name === 'get').annotations.openWorldHint, false);
  let called = 0; const was = globalThis.fetch; globalThis.fetch = async () => { called++; throw new Error('no'); };
  try { const out = await tool(sea, '/mcp/app', 'get', { identifier: 'urn:air:mare.test:mcp:nothing' }); assert.equal(out.entry, null); } finally { globalThis.fetch = was; }
  assert.equal(called, 0);
});

console.log(`\n${passed} held, ${failed} failed`);
process.exit(failed ? 1 : 0);
