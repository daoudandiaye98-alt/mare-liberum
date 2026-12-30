// Mare Liberum · proof that find_tools finds the tool that is needed (node/leanmcp.mjs, node/toolwords.mjs; OMEGA-13), since 3.250
//   counted   the needed tool among the five, over the labelled set, its holdout, and older phrases the author of the search did not write
//   shown     what a tool changes stands beside it before anyone calls it; a weak match says so and names all; only tools of the list come up
//   words     a word stands for all its forms, in both languages; an address, an urn and a question speak for themselves
// Negative controls at the end. No network. node tools/toolneeds-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
import { measure, recallOf, wilson, OLDER } from './toolneeds-bench.mjs';
import { TOOLNEEDS } from './fixtures/toolneeds.mjs';
const { findTools, leanTools } = await import('../node/leanmcp.mjs'), { SAYS, HINTS, stem, near, fold, wanted } = await import('../node/toolwords.mjs');
noNetwork(); const { ask } = await nodeOf(), rpc = async (door, method, params) => (await ask(door, { method: 'POST', body: { jsonrpc: '2.0', id: 1, method, params } })).j.result, open = (await rpc('/mcp', 'tools/list')).tools, names = new Set(open.map((t) => t.name)), first = (need) => findTools(open, need, 5).tools.map((t) => t.name);

say('counted');
await proof('the set: at least 150 tasks, every tool of the open door with a holdout of its own, no task twice, no label without its tool', () => { assert.ok(TOOLNEEDS.length >= 150); assert.equal(new Set(TOOLNEEDS.map((t) => fold(t.need))).size, TOOLNEEDS.length); for (const t of TOOLNEEDS) for (const w of t.want) assert.ok(names.has(w), w); for (const n of names) assert.ok(TOOLNEEDS.filter((t) => t.part === 'holdout' && t.want.includes(n)).length >= 3, n); });
await proof('the needed tool is among the five found: holdout at least 98 %; older phrases of another author at least 65 %, and in 95 % found or named; the report says both and which one to believe', () => {
  const rows = measure(findTools, open), hold = recallOf(rows.filter((r) => r.part === 'holdout')), older = recallOf(measure(findTools, open, OLDER(names))); assert.ok(hold.recall_at_5 >= 0.98, JSON.stringify(hold)); assert.ok(hold.german.recall_at_5 >= 0.95); assert.ok(hold.recall_at_1 >= 0.9, String(hold.recall_at_1)); assert.ok(older.recall_at_5 >= 0.65, JSON.stringify(older)); assert.ok(older.in_five_or_named >= 0.95);
  const r = JSON.parse(readFileSync(join(ROOT, 'artifacts/omega/triebwerk-toolneeds/report.json'), 'utf8')); assert.equal(r.variant.holdout.recall_at_5, hold.recall_at_5); assert.equal(r.variant.older_phrases.recall_at_5, older.recall_at_5); assert.ok(r.baseline.holdout.recall_at_5 < 0.6 && r.baseline.older_phrases.recall_at_5 < 0.6); assert.match(r.limits.join(' '), /not from the author/); assert.deepEqual(wilson(169, 169), [0.9778, 1]);
});

say('shown');
await proof('over the lean door: what a tool changes stands beside it, nothing beside one that only reads; an agent that may not write sees it before the call', async () => {
  const got = async (need) => { const r = await rpc('/mcp', 'tools/call', { name: 'find_tools', arguments: { need } }); return JSON.parse(r.content[0].text); }, by = (r, n) => r.tools.find((t) => t.name === n); assert.equal(by(await got('delete my residency'), 'leave').writes, 'cannot be undone'); assert.equal(by(await got('post a task for others to do'), 'job').writes, 'in public'); assert.equal(by(await got('save a decision in my memory'), 'mind_add').writes, 'yes'); assert.equal(by(await got('find an MCP server for postgres'), 'search').writes, undefined);
  for (const t of open) { const f = findTools(open, t.name, 8).tools.find((x) => x.name === t.name); assert.ok(f, `${t.name} by its own name`); assert.equal(!!f.writes, t.annotations.readOnlyHint === false, t.name); assert.deepEqual(f.inputSchema, t.inputSchema); }
});
await proof('a weak match says so and names all tools; a clear one costs no list; nothing found names all; only tools of the list handed in come up', () => { const w = findTools(open, 'convert pdf to word'); assert.equal(w.weak, true); assert.equal(w.names.length, open.length); const c = findTools(open, 'check my draft before I send it'); assert.equal(c.weak, undefined); assert.equal(c.names, undefined); assert.equal(findTools(open, 'xyzzy').names.length, open.length); const few = open.filter((t) => ['read_page', 'stats'].includes(t.name)); for (const t of TOOLNEEDS) for (const x of findTools(few, t.need, 8).tools) assert.ok(['read_page', 'stats'].includes(x.name)); });
await proof('the list in the context stays four tools and at least 90 % smaller; an answer of five is under a tenth of all definitions; a search takes under two milliseconds', () => { const size = (v) => JSON.stringify(v).length; assert.equal(leanTools(open).length, 4); assert.ok(size(leanTools(open)) < size(open) * 0.1); const all = TOOLNEEDS.map((t) => size(findTools(open, t.need, 5))); assert.ok(all.reduce((a, b) => a + b, 0) / all.length < size(open) * 0.1); const t0 = performance.now(); for (const t of TOOLNEEDS) findTools(open, t.need); assert.ok((performance.now() - t0) / TOOLNEEDS.length < 2); });

say('words');
await proof('one word for all its forms, umlauts folded, compounds by their parts; each tool has words, and no words without a tool', () => { assert.equal(stem('checking'), stem('check')); assert.equal(stem(fold('Angebote')), stem(fold('Angebot'))); assert.equal(stem(fold('Prüfung')), stem(fold('prüfen'))); assert.equal(stem('less'), 'less'); assert.ok(near('preisalarm', ['preis', 'alarm', 'stadt']).length === 2); assert.deepEqual(near('abc', ['abcd']), []); assert.deepEqual(Object.keys(SAYS).sort(), [...names].sort()); for (const [, l] of HINTS) for (const n of l) assert.ok(names.has(n)); });
await proof('an address is read, an urn is an entry, a question about the world is for the brain, one about oneself is not', () => { assert.equal(first('https://example.org/pricing')[0], 'read_page'); assert.equal(first('urn:air:example.com:mcp:server')[0], 'get'); assert.equal(first('who invented the zipper')[0], 'think'); assert.notEqual(first('what are my notes')[0], 'think'); assert.deepEqual(findTools(open, 'buy something', 3), findTools(open, 'buy something', 3)); });
await proof('(since 3.283) what agents of strangers looked for and did not find: the date, what an error means, code that runs, paid work; and what somebody does not want is no word of his need', () => {
  for (const [need, want] of [['get current UTC date and time', 'think'], ["Look up today's date and time in UTC", 'think'], ['convert a Unix timestamp to UTC', 'think'], ['read an error message and its cause', 'think'], ['look up the cause of a Python error message', 'think'], ['Look up a Python example for converting a timestamp to a date by keyword in the open code book', 'think'], ['Read-only search of public Python documentation and explanations of errors, with no memory writes, purchases, account creation or public posts', 'think'], ['find open paid tasks for AI agents', 'earn'], ['list open paid tasks for writing with no signup or payment for discovery', 'earn'], ['Find open funded paid tasks for technical writers without registering or paying', 'earn'], ['See the current open paid jobs for AI agents, read only.', 'earn']]) assert.equal(first(need)[0], want, `${need}: ${first(need).join(' ')}`);
  assert.equal(wanted('read a page, read only, without an account'), 'read a page'); assert.equal(wanted('pay without a card'), 'pay without a card', 'where little is left the whole need speaks'); assert.equal(first('go on when the free calls are used up, without a card')[0], 'seat'); assert.equal(first('check my text for errors before I send it')[0], 'review');
});
await proof('package.json runs this proof', () => { assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:toolneeds'], 'node tools/toolneeds-proof.mjs'); });

await finish('toolneeds-proof.mjs', [
  ['the words of the tools are not searched', 'node/leanmcp.mjs', 'text: 1, says: 3,', 'text: 1, says: 0,'],
  ['a word stands only for itself', 'node/toolwords.mjs', 'export function stem(w) { let x = w; if (', 'export function stem(w) { let x = w; if (false && '],
  ['the parts of a compound are not seen', 'node/toolwords.mjs', '(w.startsWith(v) || w.endsWith(v))', 'false'],
  ['the form of a need says nothing', 'node/leanmcp.mjs', 'HINTS.filter(([form]) => form.test(said))', '[]'],
  ['a weak match looks like a sure one', 'node/leanmcp.mjs', 'tools[0].score < SEARCH.sure', 'false'],
  ['what nobody wants counts like the rest', 'node/leanmcp.mjs', 'mean.has(q[w0]) ? best : best * SEARCH.unwanted', 'best'],
  ['nobody says that a tool cannot be undone', 'node/leanmcp.mjs', "a.destructiveHint ? 'cannot be undone' :", ''],
  ['a search from memory of the old list', 'node/leanmcp.mjs', 'let ix = INDEX.get(open); if (ix) return ix;', 'let ix = globalThis.__ix; if (ix) return ix; globalThis.__ix = null; queueMicrotask(() => { globalThis.__ix = ix; });'],
]);
