// Mare Liberum · proof of the app door (/mcp/app, since 3.226): what the directories of Claude and ChatGPT are told about it is
// what it does. Five tools that only read; no registry of others is asked; think hands over leads and no steps, nothing that
// counts a walk or a vote, nothing to buy; what was asked is kept nowhere. The open door stays as it was.
// Runs without the network (only this machine): node tools/appdoor-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handle } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';
import { memoryKv } from '../node/flow.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const asked = []; globalThis.fetch = async (u) => { asked.push(String(u?.url || u)); throw new Error('the proof does not use the network'); };
// a store that remembers every write, so that a kept question cannot hide
const inner = memoryKv(), writes = [], kv = new Proxy(inner, { get: (t, k) => (typeof t[k] !== 'function' ? t[k] : (...a) => { if (/set|update|add|push|incr|put/i.test(String(k))) writes.push(JSON.stringify(a.map((x) => (typeof x === 'function' ? 'fn' : x)))); return t[k](...a); }) });
const BASE = 'https://mareliberum.dev', db = createMem({ file: 'data/none.tsv', base: BASE }), cfg = { site: { '/index.html': '<html><body>home</body></html>' }, base: BASE, kv };
let n = 10;
const call = async (method, path, body, headers = {}) => { const r = await handle(new Request(BASE + path, { method, headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'x-forwarded-for': `203.0.113.${n++ % 200}`, 'user-agent': 'claude-user/1.0', ...headers }, body: body ? JSON.stringify(body) : undefined }), db, cfg), t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* not json */ } return { status: r.status, j, t }; };
const list = async (door) => (await call('POST', door, { jsonrpc: '2.0', id: 1, method: 'tools/list' })).j.result.tools;
const tool = async (door, name, args) => (await call('POST', door, { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })).j.result;
const TASKS = ['buy running shoes size 44', 'find mcp servers for postgres', 'latest version of the npm package react', 'weather in Tokyo tomorrow', 'compare prices of a coffee machine', 'check a shop before buying', 'text of the GDPR article 17', 'write a blog post about bees', 'zxqvplmk flurbnax', 'open-source vector databases', 'plan a launch for a new app', 'review my pull request'];

await proof('five tools, every one read-only; search names no registry of others and has no switch for them', async () => {
  const t = await list('/mcp/app'); assert.deepEqual(t.map((x) => x.name).sort(), ['get', 'read_page', 'search', 'stats', 'think']);
  for (const x of t) { assert.equal(x.annotations.readOnlyHint, true, x.name); assert.equal(x.annotations.destructiveHint, false, x.name); }
  const s = t.find((x) => x.name === 'search'); assert.ok(!/partner|live/i.test(JSON.stringify(s))); assert.equal(s.inputSchema.properties.federated, undefined); assert.match(s.description, /Only the index of this node answers\.$/);
  assert.ok((await list('/mcp')).find((x) => x.name === 'search').inputSchema.properties.federated, 'the open door keeps the switch');
});
await proof('search at the app door asks nobody else, not even when a client sends federated: true; at the open door it does', async () => {
  asked.length = 0; for (const a of [{ query: 'postgres' }, { query: 'postgres', federated: true }, { query: 'postgres', federated: 'yes', kind: 'mcp' }]) assert.equal((await tool('/mcp/app', 'search', a)).isError, false);
  assert.deepEqual(asked, [], 'no address was asked'); await tool('/mcp', 'search', { query: 'postgres' }); assert.ok(asked.length > 0, 'the open door asks the partner registries');
});
await proof('think at the app door: leads and nothing else, for twelve tasks', async () => {
  asked.length = 0;
  for (const q of TASKS) {
    const r = await tool('/mcp/app', 'think', { q }), o = r.structuredContent, s = JSON.stringify(o); assert.equal(r.isError, false, q); assert.deepEqual(JSON.parse(r.content[0].text), o);
    assert.deepEqual(Object.keys(o).filter((k) => !['task', 'paths', 'doors', 'web', 'places', 'note', 'how', 'notice'].includes(k)), [], `${q}: a field more`);
    for (const w of ['worked_it', 'failed_it', '"go"', 'decide', 'check_site', 'lay_path', 'rate_path', '/lay?', '/go?', '/ask?', '/course?', '/m/new', '/brief', 'checkout', 'Shopify']) assert.ok(!s.includes(w), `${q}: ${w}`);
  }
  assert.deepEqual(asked, [], 'no address was asked');
});
await proof('a task to look something up still gets its address, and a task to buy gets the truth', async () => {
  const react = (await tool('/mcp/app', 'think', { q: 'latest version of the npm package react' })).structuredContent; assert.ok(react.doors.some((d) => d.to === 'https://registry.npmjs.org/react/latest'), JSON.stringify(react.doors));
  const w = (await tool('/mcp/app', 'think', { task: 'weather in Tokyo tomorrow' })).structuredContent; assert.ok(w.doors.some((d) => d.to.includes('wttr.in')));
  const b = (await tool('/mcp/app', 'think', { q: 'buy running shoes size 44' })).structuredContent; assert.match(b.note, /no offers and no shops/);
});
await proof('a pathway of another agent comes as a lead; a shop, a catalogue link and an own buying door never do', async () => {
  for (const [to, title] of [['https://docs.example.org/zebra-index', 'Zebra index manual'], ['https://shop.example.org/p/1?utm_source=shopify&utm_medium=catalog', 'Zebra index shirt'], [`${BASE}/decide?need=zebra`, 'Zebra decision']]) await tool('/mcp', 'lay_path', { q: 'zebra index tuning', to, title, note: 'it answered' });
  const open = JSON.stringify((await tool('/mcp', 'think', { q: 'zebra index tuning' })).structuredContent); assert.ok(open.includes('docs.example.org') && open.includes('shop.example.org'), 'both lie in the brain');
  const o = (await tool('/mcp/app', 'think', { q: 'zebra index tuning' })).structuredContent; assert.deepEqual(o.paths.map((p) => p.to), ['https://docs.example.org/zebra-index']); assert.ok(o.paths[0].id && !o.paths[0].go); assert.match(o.how, /leads/);
});
await proof('what is asked at the app door is kept nowhere', async () => {
  writes.length = 0; await tool('/mcp/app', 'think', { q: 'quokkanaut billing riddle' }); await tool('/mcp/app', 'search', { query: 'quokkanaut registry' }); await new Promise((r) => setTimeout(r, 120));
  assert.deepEqual(writes.filter((w) => /quokkanaut/i.test(w)), []);
});
await proof('the page the directories link to says the same: five tools, no account, nothing kept, nobody else asked', async () => {
  const t = (await call('GET', '/use', null, { accept: 'text/html', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/142' })).t; assert.ok(!/14 tools/.test(t)); for (const w of ['id="connector"', 'five tools only read', 'What you ask is not kept', 'nobody else is asked']) assert.ok(t.includes(w), w);
  for (const [p, w, n] of [['/privacy', 'are answered by the node and not stored; section 6 (5) does not apply to them', 'Steps through the sea ('], ['/de/datenschutz', 'beantwortet der Knoten und speichert sie nicht; Abschnitt 6 (5) gilt für sie nicht', 'Wege durch das Meer (']]) { const x = (await call('GET', p, null, { accept: 'text/html', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/142' })).t; assert.ok(x.includes(w), `${p}: ${w}`); assert.ok(new RegExp(`<h2 id="d6">(?:(?!<h2)[\\s\\S])*<p>\\(5\\) ${n.replace('(', '\\(')}`).test(x), `${p}: section 6 (5) is the one on steps`); }
  for (const f of ['plugins/mare-lean/README.md', 'plugins/mare-liberum/README.md', 'README.md']) assert.ok(!/14 tools/.test(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')), f);
});
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed ? 1 : 0);
