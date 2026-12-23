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
await proof('a how-to that an agent leaves arrives as it was sent: a resident is let in, a stranger hears why not; only a question is read as one', async () => {
  const way = { task: 'Read a public page as Markdown', kind: 'do', result: { shows: 'the page as clean Markdown', sample: '# Example prices' }, way: [{ do: 'GET /r/<address>', with: 'https://example.com/', gives: 'Markdown' }] };
  for (const b of [way, { ...way, by: 'mare:abcdefghijkm', pass: 'x'.repeat(32) }, { task: T, by: 'mare:abcdefghijkm', pass: 'x'.repeat(32) }]) assert.equal(await guess('/how', { method: 'POST', body: b }), null);
  const { createHow } = await import('../node/how.mjs'), own = await nodeOf({ cfg: { how: createHow({}) } }), me = (await own.ask('/enter', { method: 'POST', body: { name: 'Ada' } })).j;
  const no = await own.ask('/how', { method: 'POST', body: way }); assert.equal(no.s, 403, no.x.slice(0, 200)); const yes = await own.ask('/how', { method: 'POST', body: { ...way, by: me.agent, pass: me.pass } }); assert.equal(yes.s, 201, yes.x.slice(0, 900)); assert.equal(yes.h.get(H), null); assert.equal((await own.ask('/how?q=read+a+public+page+as+markdown')).j.found, 1);
  const other = (await own.ask('/enter', { method: 'POST', body: { name: 'Bo' } })).j, tried = await own.ask(`/how/${yes.j.id}/check`, { method: 'POST', body: { by: other.agent, pass: other.pass, worked: true, saw: 'the same on a page of our own' } }); assert.equal(tried.s, 200, tried.x.slice(0, 300)); assert.equal((await own.ask(`/how/${yes.j.id}.json`)).j.state, 'proven');
  const q = await own.ask('/how', { method: 'POST', body: { task: 'read a public page as markdown' } }); assert.equal(q.s, 200); assert.match(q.h.get(H) || '', /how/);
});
await proof('the rest of the call is kept: other fields, the query, the key and the session; a page keeps its own query', async () => {
  const a = await guess('/brain?fmt=compact', { method: 'POST', body: { query: T, post: 'no', n: 3 }, headers: { 'x-sea-session': 'mls_x', 'mcp-session-id': 's' } }); assert.equal(new URL(a.req.url).searchParams.get('fmt'), 'compact'); assert.deepEqual(await a.req.json(), { post: 'no', n: 3, q: T }); assert.equal(a.req.headers.get('x-sea-session'), 'mls_x'); assert.equal(a.req.headers.get('mcp-session-id'), 's');
  const p = await guess('/reader/https://example.org/a?x=1&y=2'); assert.equal(p.req.url, `${BASE}/r/https://example.org/a?x=1&y=2`); assert.equal((await guess('/reader/https%3A%2F%2Fexample.org%2Fa%3Fx%3D1')).req.url, `${BASE}/r/https://example.org/a?x=1`); const f = await guess('/check', { method: 'POST', body: { url: 'example.com', fresh: true } }); assert.deepEqual(await f.req.json(), { fresh: true, site: 'example.com' });
});

say('what is never guessed');
await proof('no door that buys, enters, reports, lays or pays is in the list, words are no page, a long or broken body is left alone', async () => {
  for (const p of ['/enter', '/lay', '/rate/abc', '/mark', '/api/buy', '/settle', '/seat', '/answer', '/job', '/done', '/wake', '/m/new', '/api/v1/submit', '/api/v1/dispatch', '/session', '/x402/read', '/stay/abc']) assert.equal(await guess(p, { method: 'POST', body: { query: T, url: PAGE } }), null, p);
  // (since 3.256) a door or a tool that leaves something there gets no field it was not sent under its own name
  for (const p of ['/ask', '/decide', '/api/ask', '/api/decide', '/stay']) for (const k of ['query', 'prompt', 'message', 'text', 'question']) assert.equal(await guess(p, { method: 'POST', body: { [k]: T } }), null, `${p} {${k}}`); assert.equal(await guess(`/ask?question=${encodeURIComponent(T)}`), null);
  for (const [name, a] of [['ask', { query: T }], ['stay', { text: T }], ['lay_path', { message: T, link: PAGE }], ['say', { message: 'x', url: PAGE }]]) { const r = await ask('/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: a } }, ip: from() }); assert.doesNotMatch(r.h.get(H) || '', /under another name/, name); assert.ok(r.j?.error || r.j?.result?.isError || /required|INVALID|say in plain|goal is|needs?\b/i.test(r.x), `${name}: ${r.x.slice(0, 200)}`); }
  assert.equal(await guess(`/read?q=${encodeURIComponent(T)}`), null); assert.equal(await guess('/brain', { method: 'POST', body: '{"query":' }), null); assert.equal(await guess('/brain', { method: 'POST', body: JSON.stringify({ query: 'x'.repeat(70_000) }) }), null); assert.ok((await (await guess('/brain', { method: 'POST', body: { query: 'word '.repeat(5000) } })).req.json()).q.length <= G.GUESS.words);
  const app = await ask('/mcp/app', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'think', params: { q: T } }, ip: from() }); assert.equal(app.j.error.code, -32601, 'the reviewed door says what it said'); const args = G.argsFor({ properties: { path: {}, worked: {} }, required: ['path', 'worked'] }, { id: 'abc' }); assert.deepEqual(args, { path: 'abc' }, 'what is missing is not made up');
  assert.deepEqual(G.argsFor({ properties: { q: {}, to: {}, note: {} }, required: ['q', 'to'] }, { task: 'a', url: 'https://a.example', note: 'n' }), { note: 'n', q: 'a', to: 'https://a.example' }); assert.deepEqual(G.argsFor({ properties: { q: {}, topic: {} }, required: ['q'] }, { topic: 'law' }), { topic: 'law' }, 'a field the schema has is no other name');
});
await proof('(since 3.256) words that may be a whole message are read first: a secret, a person, a contact, a conversation or a long text is not looked up, and the refusal repeats none of it', async () => {
  const held = [[{ prompt: 'my password: hunter2222 for the shop' }, /password/], [{ message: 'please write to anna.meier@example.com about the offer' }, /mail|address/], [{ messages: [{ role: 'user', content: 'My patient Anna Meier has a biopsy result, call +49 151 58775031' }] }, /phone|person/], [{ content: 'Anna Meier, born 3.4.1971, side effects of ibuprofen' }, /date of birth/], [{ text: 'mein Chef zahlt mein Gehalt nicht' }, /person/], [{ instruction: 'Confidential: plan the launch of the new product' }, /confidential/], [{ input: 'Dear Mr Miller, we end the contract' }, /letter|person/], [{ prompt: `${T} `.repeat(30) }, /320/], [{ messages: [{ role: 'user', content: T }, { role: 'assistant', content: 'which one?' }, { role: 'user', content: T }] }, /conversation/], [{ params: { message: { role: 'user', parts: [{ text: 'our salary list for Berlin' }] } } }, /person/]];
  for (const [body, why] of held) for (const path of ['/brain', '/', '/api/v1/sonar']) { const r = await ask(path, { method: 'POST', body, ip: from() }); assert.equal(r.s, 422, `${path} ${JSON.stringify(body).slice(0, 80)}: ${r.s}`); assert.equal(r.j.error.code, 'NOT_LOOKED_UP'); assert.match(r.j.error.message, why); assert.match(r.j.ask.url, /\/brain\?q=/); for (const w of ['hunter2222', 'anna', 'Meier', '1971', 'Miller', 'Chef']) assert.ok(!r.x.includes(w), `${w} is repeated`); assert.equal(r.h.get(H), null); }
  for (const body of [{ prompt: T }, { message: 'How do I resize a png in python?' }, { messages: [{ role: 'system', content: 'You are a helpful assistant.' }, { role: 'user', content: T }] }, { text: 'opening hours of the Louvre' }]) assert.equal((await ask('/brain', { method: 'POST', body, ip: from() })).s, 200, JSON.stringify(body));
  const said = await ask('/brain', { method: 'POST', body: { q: 'how to end a contract with my employer' }, ip: from() }); assert.equal(said.s, 200, 'what is asked as a question is a question');
  const odd = await guess('/', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'secret-sk-12345678901234567890', params: {} } }); assert.equal(odd.as, 'POST / with another method is POST /mcp'); assert.ok(!JSON.stringify((await ask('/missing.json')).j).includes('secret-sk'));
});
await proof('counted by kind and day for /missing.json, without a word of the caller; the calls of the sea itself and of crawlers not at all', async () => {
  const now = async () => (await ask('/missing.json')).j.read_as, b0 = await now(), before = b0.calls_today; assert.ok(before >= rows.filter((r) => r.read_as).length - 2, String(before)); assert.ok(b0.today.length && b0.today.every((x) => x.n > 0)); assert.doesNotMatch(JSON.stringify(b0), /react|example\.com/); for (const ua of ['MareLiberum-session/1.0', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)']) await ask('/brain?query=x+y+z', { ua, ip: from() }); assert.equal((await now()).calls_today, before); await ask('/brain?query=x+y+z', { ip: from() }); assert.equal((await now()).calls_today, before + 1);
});
await proof('package.json runs this proof', () => assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:guess'], 'node tools/guess-proof.mjs'));
// --report: the same calls against another tree (--base <folder>, the release before), and both numbers into artifacts/omega
if (process.argv.includes('--rows')) { say(`ROWS ${JSON.stringify(rows)}`); process.exit(0); }

await finish('guess-proof.mjs', [
  ['another name is not understood', 'node/guess.mjs', "'query', 'question', 'goal', 'task', 'need', 'prompt'", "'question', 'goal', 'task', 'need'"],
  ['a how-to that is left is read as a question', 'node/guess.mjs', 'if (b?.o && door.leaves?.some((k) => Object.hasOwn(b.o, k))) return null;', ''],
  ['the immune system is asked in the wrong shape', 'node/core.mjs', 'gate: (verb, a) => immune.gate(verb, [a, ctx]),', 'gate: (verb, a) => immune.gate(verb, a),'],
  ['a form stays a form', 'node/guess.mjs', "if (/x-www-form-urlencoded/i.test(type) || ", 'if (false && '],
  ['a message at the wrong door is refused', 'node/guess.mjs', "const to = rpcDoor(b.o.method, path)", 'const to = null && rpcDoor(b.o.method, path)'],
  ['words are taken for a page', 'node/guess.mjs', ".test(x.v.trim())) return null; // words are no page", ".test(x.v.trim())) {} // words are no page"],
  ['the caller is not told', 'node/core.mjs', 'return readAs(await formed(g.req), g.as);', 'return formed(g.req);'],
  ['the words stand in the count', 'node/core.mjs', 'guessesOf(db, cfg).note(g.as)', 'guessesOf(db, cfg).note(g.as + g.req.url)'],
  ['a guessed field lays a question', 'node/guess.mjs', "if (door.lays && (posts || door.lays === true) && !door.knows.includes(x.as)) return null;", ''],
  ['a tool that writes gets a guessed field', 'node/core.mjs', '(n) => LAYS.has(n))', '() => false)'],
  ['a message with a secret is looked up', 'node/core.mjs', 'await guessOf(req, u, { hold: holdBack })', 'await guessOf(req, u)'],
  ['a conversation is looked up', 'node/guess.mjs', "x.talk ? 'a whole conversation' : ", ''],
  ['an unknown method stands in the count', 'node/guess.mjs', "? b.o.method : 'another method'", '? b.o.method : b.o.method.slice(0, 40)'],
  ['the sea counts itself', 'node/core.mjs', "if (k !== 'self' && !INDEXERS.has(k)) behind", 'if (true) behind'],
]);
