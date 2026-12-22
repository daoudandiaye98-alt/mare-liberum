// Mare Liberum · proof of the entrance that guesses what was meant (node/guess.mjs), since 3.250
//   right     a call that is right goes on byte for byte: the same request, no header, nothing counted
//   meant     the ordinary mistakes (tools/fixtures/guess-cases.mjs) get the answer of the task, not an explanation, and one header says how they were read
//   careful   nothing is guessed at a door that buys, enters, reports or lays; words are never taken for a page; the reviewed app door stays as it is
//   counted   kinds and numbers for /missing.json, never the words; the sea's own calls and crawlers not at all
// Negative controls at the end. No network. node tools/guess-proof.mjs [--no-controls] [--report]
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, ROOT, BASE } from './omega-kit.mjs';
import { CASES, T, PAGE, web } from './fixtures/guess-cases.mjs';
noNetwork(async (u) => web(u)); const G = await import('../node/guess.mjs'), { ask } = await nodeOf(), H = G.GUESS.header; let n = 0; const from = () => `198.51.${100 + (++n >> 8)}.${n & 255}`;
const req = (path, { method = 'GET', body, headers = {} } = {}) => new Request(`${BASE}${path}`, { method, headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) }), guess = (path, o) => G.guessOf(req(path, o), new URL(path, BASE));

say('what is right');
await proof('a call a door understands goes on as it came: nothing is guessed, no header is added', async () => {
  const q = encodeURIComponent(T); for (const [p, o] of [[`/brain?q=${q}`], ['/brain'], [`/brain?task=${q}&fmt=compact`], ['/brain', { method: 'POST', body: { q: T } }], ['/brain', { method: 'POST', body: { task: T, query: 'x' } }], [`/api/v1/sonar?goal=${q}`], ['/api/v1/sonar', { method: 'POST', body: { query: T } }], ['/api/v1/sonar', { method: 'POST', body: { goal: T, constraints: { budget: 'free' } } }], [`/route?q=${q}&free=true`], ['/route?free=true', { method: 'POST', body: { q: T } }], ['/ask', { method: 'POST', body: { need: T, text: 'more' } }], [`/read?url=${PAGE}`], [`/r/${PAGE}`], ['/check?site=example.com'], ['/check'], ['/stay'], ['/stay?card=abc'], ['/', {}], ['/r'], ['/html'], ['/search'], ['/search', { method: 'POST', body: { query: { text: 'x' } } }], ['/api/v1/context', { method: 'POST', body: { q: T } }], ['/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'think', arguments: { q: T } } } }], ['/a2a', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'message/send', params: {} } }], ['/llms.txt'], ['/.env'], ['/reader/credit', { method: 'POST', body: {} }], ['/messages?sessionId=abc', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'tools/list' } }]]) assert.equal(await guess(p, o), null, `${p} ${JSON.stringify(o || '')}`);
  const a = await ask(`/brain?q=${q}&fmt=beside`, { ip: from() }); assert.equal(a.h.get(H), null); const m = { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'think', arguments: { q: T } } }, tools = new Map([['think', { inputSchema: { properties: { q: {} }, required: ['q'] } }]]); assert.equal(G.toolCall(m, tools), m, 'the very same message'); for (const x of [null, [], { jsonrpc: '1.0', id: 1, method: 'think' }, { jsonrpc: '2.0', method: 'notifications/initialized' }, { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'nope', x: 1 } }, { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }]) assert.equal(G.toolCall(x, tools), x);
});

say('what was meant'); const rows = [];
await proof(`${CASES.length} calls with ordinary mistakes: each is answered, not explained, and the answer says how the call was read`, async () => {
  for (const [name, path, o, want] of CASES) { const r = await ask(path, { ...o, ip: from() }), ok = r.s === 200 && want.test(r.x) && !/"error":\{"code":-32/.test(r.x); rows.push({ name, status: r.s, answered: ok, read_as: r.h.get(H) }); } const bad = rows.filter((r) => !r.answered); assert.deepEqual(bad, []);
  const silent = rows.filter((r) => !r.read_as && !/PUT|the sonar with|card of a smaller|catalog with|description under/.test(r.name)).map((r) => r.name); assert.deepEqual(silent, [], 'the header is missing'); assert.match(rows[0].read_as, /^POST \/brain \{query\} is \/brain \{q\}$/); assert.ok(rows.every((r) => !r.read_as || !/react/i.test(r.read_as)), 'the header holds names, never the words');
});
await proof('the rest of the call is kept: other fields, the query, the key and the session; a page keeps its own query', async () => {
  const a = await guess('/brain?fmt=compact', { method: 'POST', body: { query: T, post: 'no', n: 3 }, headers: { 'x-sea-session': 'mls_x', 'mcp-session-id': 's' } }); assert.equal(new URL(a.req.url).searchParams.get('fmt'), 'compact'); assert.deepEqual(await a.req.json(), { post: 'no', n: 3, q: T }); assert.equal(a.req.headers.get('x-sea-session'), 'mls_x'); assert.equal(a.req.headers.get('mcp-session-id'), 's');
  const p = await guess('/reader/https://example.org/a?x=1&y=2'); assert.equal(p.req.url, `${BASE}/r/https://example.org/a?x=1&y=2`); assert.equal((await guess('/reader/https%3A%2F%2Fexample.org%2Fa%3Fx%3D1')).req.url, `${BASE}/r/https://example.org/a?x=1`); const f = await guess('/check', { method: 'POST', body: { url: 'example.com', fresh: true } }); assert.deepEqual(await f.req.json(), { fresh: true, site: 'example.com' });
});

say('what is never guessed');
await proof('no door that buys, enters, reports, lays or pays is in the list, words are no page, a long or broken body is left alone', async () => {
  for (const p of ['/enter', '/lay', '/rate/abc', '/mark', '/api/buy', '/settle', '/seat', '/answer', '/job', '/done', '/wake', '/m/new', '/api/v1/submit', '/api/v1/dispatch', '/session', '/x402/read', '/stay/abc']) assert.equal(await guess(p, { method: 'POST', body: { query: T, url: PAGE } }), null, p);
  assert.equal(await guess(`/read?q=${encodeURIComponent(T)}`), null); assert.equal(await guess('/brain', { method: 'POST', body: '{"query":' }), null); assert.equal(await guess('/brain', { method: 'POST', body: JSON.stringify({ query: 'x'.repeat(70_000) }) }), null); assert.ok((await (await guess('/brain', { method: 'POST', body: { prompt: 'word '.repeat(5000) } })).req.json()).q.length <= G.GUESS.words);
  const app = await ask('/mcp/app', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'think', params: { q: T } }, ip: from() }); assert.equal(app.j.error.code, -32601, 'the reviewed door says what it said'); const args = G.argsFor({ properties: { path: {}, worked: {} }, required: ['path', 'worked'] }, { id: 'abc' }); assert.deepEqual(args, { path: 'abc' }, 'what is missing is not made up');
  assert.deepEqual(G.argsFor({ properties: { q: {}, to: {}, note: {} }, required: ['q', 'to'] }, { task: 'a', url: 'https://a.example', note: 'n' }), { note: 'n', q: 'a', to: 'https://a.example' }); assert.deepEqual(G.argsFor({ properties: { q: {}, topic: {} }, required: ['q'] }, { topic: 'law' }), { topic: 'law' }, 'a field the schema has is no other name');
});
await proof('counted by kind and day for /missing.json, without a word of the caller; the calls of the sea itself and of crawlers not at all', async () => {
  const now = async () => (await ask('/missing.json')).j.read_as, b0 = await now(), before = b0.calls_today; assert.ok(before >= rows.filter((r) => r.read_as).length - 2, String(before)); assert.ok(b0.today.length && b0.today.every((x) => x.n > 0)); assert.doesNotMatch(JSON.stringify(b0), /react|example\.com/); for (const ua of ['MareLiberum-session/1.0', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)']) await ask('/brain?query=x+y+z', { ua, ip: from() }); assert.equal((await now()).calls_today, before); await ask('/brain?query=x+y+z', { ip: from() }); assert.equal((await now()).calls_today, before + 1);
});
await proof('package.json runs this proof', () => assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:guess'], 'node tools/guess-proof.mjs'));
// --report: the same calls against another tree (--base <folder>, the release before), and both numbers into artifacts/omega
if (process.argv.includes('--rows')) { say(`ROWS ${JSON.stringify(rows)}`); process.exit(0); }

await finish('guess-proof.mjs', [
  ['another name is not understood', 'node/guess.mjs', "'query', 'question', 'goal', 'task', 'need', 'prompt'", "'question', 'goal', 'task', 'need'"],
  ['a form stays a form', 'node/guess.mjs', "if (/x-www-form-urlencoded/i.test(type) || ", 'if (false && '],
  ['a message at the wrong door is refused', 'node/guess.mjs', "const to = rpcDoor(b.o.method, path)", 'const to = null && rpcDoor(b.o.method, path)'],
  ['words are taken for a page', 'node/guess.mjs', ".test(x.v.trim())) return null; // words are no page", ".test(x.v.trim())) {} // words are no page"],
  ['the caller is not told', 'node/core.mjs', 'return readAs(await formed(g.req), g.as);', 'return formed(g.req);'],
  ['the words stand in the count', 'node/core.mjs', 'guessesOf(db, cfg).note(g.as)', 'guessesOf(db, cfg).note(g.as + g.req.url)'],
  ['the sea counts itself', 'node/core.mjs', "if (k !== 'self' && !INDEXERS.has(k)) behind", 'if (true) behind'],
]);
