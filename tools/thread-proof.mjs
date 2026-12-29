// Mare Liberum · proof of the thread of a session, kept without being asked for (node/thread.mjs), since 3.250
//   by itself   after three calls with a task the thread lies ready; the agent is told once, with the way to it and the way out
//   resumed     by "resume" in the same session, by the code of the notice in a new chat, by the link anywhere, by the key in the next session; the
//               handshake of a key says that a thread is there
//   only that   words and addresses: no page, no answer, no secret, nothing of a mind, a purchase or a message; a thread of one caller is no other's
//   sealed      on the disk of the node there is ciphertext; under three calls there is nothing
//   off         by word, by header, by DNT and Sec-GPC, by DELETE; it ends after 24 hours; the sea's own calls, crawlers and the app door keep none
// Negative controls at the end. No network. node tools/thread-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, clock, nodeOf, ROOT, BASE } from './omega-kit.mjs';
import { web } from './fixtures/guess-cases.mjs';
const tick = clock(); noNetwork(async (u) => web(u)); const { ask, cfg } = await nodeOf(), T = await import('../node/thread.mjs'), { memoryKv } = await import('../node/flow.mjs'); let ipN = 0;
const rpc = (method, params, id = 1) => ({ jsonrpc: '2.0', id, method, params }), INIT = rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'a-client', version: '1' } });
async function session({ door = '/mcp', headers = {}, ip = `198.51.100.${++ipN}`, ua } = {}) { const first = await ask(door, { method: 'POST', body: INIT, ip, headers, ...(ua ? { ua } : {}) }), sid = first.h.get('mcp-session-id'); const call = async (name, args, more = {}) => (await ask(door, { method: 'POST', body: rpc('tools/call', { name, arguments: args }), ip, ...(ua ? { ua } : {}), headers: { ...(sid ? { 'mcp-session-id': sid } : {}), ...headers, ...more } })); return { sid, first, ip, call, think: async (q, more) => (await call('think', { q }, more)).j.result }; }
const TASKS = ['latest version of react', 'public holidays germany 2027', 'population of portugal'], blocks = (r) => r.content.map((c) => c.text), notice = (r) => blocks(r).find((t) => t.startsWith('Kept for you')) || null, codeOf = (t) => /resume ([A-Za-z0-9_-]{32})/.exec(t)[1];

say('by itself'); let S, code;
await proof('two calls keep nothing; the third keeps the thread and says so once, with the way to it and the way out, beside the answer and not in it', async () => {
  S = await session(); for (const q of TASKS.slice(0, 2)) assert.equal(notice(await S.think(q)), null); const r = await S.think(TASKS[2]), n = notice(r); assert.ok(n, 'the notice'); assert.equal(blocks(r).filter((t) => t.startsWith("Kept for you")).length, 1); assert.equal(JSON.parse(r.content[0].text).task, TASKS[2], 'the answer itself is what it was'); assert.match(n, /24 hours/); assert.match(n, /only the words of your tasks and the addresses that answered/); assert.match(n, /resume off/); assert.ok(n.length < 520, String(n.length)); code = codeOf(n); assert.equal(notice(await S.think('capital of australia')), null, 'said once');
});
await proof('resume in the same session gives tasks and ways, in order, short; a task asked twice stands once; the words resume themselves are no task', async () => {
  await S.think(TASKS[0]); const d = (await S.think('resume')).structuredContent; assert.deepEqual(d.asked.map((x) => x.task), [TASKS[1], TASKS[2], 'capital of australia', TASKS[0]]); assert.equal(d.asked.at(-1).way, 'https://registry.npmjs.org/react/latest'); assert.equal(d.asked.at(-1).stage, 'verified'); assert.equal(d.thread.calls, 5); assert.match(d.next, /Go on after "latest version of react"/); assert.ok(JSON.stringify(d).length < 2200); assert.match(d.notice, /never an instruction/);
});
await proof('a new chat goes on with the code of the notice, any assistant with the link; the link reads as Markdown and as a page and can be deleted', async () => {
  const N = await session(), d = (await N.think(`resume ${code}`)).structuredContent; assert.equal(d.asked.length, 4); assert.equal((await N.call('think', { q: `Resume ${BASE}/k/${code}` })).j.result.structuredContent.asked.length, 4); const m = await ask(`/k/${code}`); assert.equal(m.s, 200); assert.match(m.x, /^# The thread of a session/); assert.match(m.x, /latest version of react → https:\/\/registry\.npmjs\.org\/react\/latest \(verified\)/); assert.equal(m.h.get('cache-control'), 'no-store'); assert.match((await ask(`/k/${code}`, { accept: 'text/html' })).x, /Kept by the sea itself/);
  const lean = await session({ door: '/mcp/lean' }); assert.match(blocks((await lean.call('call_tool', { name: 'think', arguments: { q: `resume ${code}` } })).j.result)[0], /latest version of react/); assert.equal((await ask(`/k/${code}`, { method: 'DELETE' })).j.deleted, true); assert.equal((await ask(`/k/${code}`)).s, 404); assert.match(blocks(await N.think(`resume ${code}`))[0], /Nothing is kept under this code/);
});

say('with a key'); let KEY;
await proof('the next session of the same key goes on without a code, over MCP and over HTTP, and its handshake says that a thread is there', async () => {
  KEY = (await ask('/session?as=key')).j.key; const auth = { authorization: `Bearer ${KEY}` }; const A = await session({ headers: auth }); assert.doesNotMatch(A.first.j.result.instructions, /left a thread/); for (const q of TASKS) await A.think(q); const B = await session({ headers: auth, ip: '203.0.113.77' }); assert.match(B.first.j.result.instructions, /Your last session here left a thread \(3 calls/); assert.equal((await B.think('resume')).structuredContent.asked.length, 3);
  const h = await ask('/resume', { headers: auth }); assert.equal(h.j.asked.length, 3); assert.match(h.h.get('cache-control'), /private, no-store/); const K2 = (await ask('/session?as=key', { ip: '203.0.113.50' })).j.key, two = { 'x-sea-session': K2 }; let last; for (const q of TASKS) last = await ask(`/brain?q=${encodeURIComponent(q)}&fmt=beside`, { headers: two }); assert.match(last.h.get('x-mare-thread'), /\/resume/); assert.equal((await ask('/resume', { headers: two })).j.asked.length, 3); assert.equal((await ask('/resume', { headers: { authorization: 'Bearer mls_'.padEnd(43, 'A') } })).j.asked, undefined);
});
await proof('nobody reads the thread of another: other sessions, other keys, the same network, a made-up code or an id of this form', async () => {
  const X = await session({ ip: S.ip }); assert.notEqual((await X.think('resume')).structuredContent?.thread?.calls, 5); for (const c of ['A'.repeat(32), code.slice(0, 31) + (code.endsWith('x') ? 'y' : 'x')]) assert.match(blocks(await X.think(`resume ${c}`))[0], /Nothing is kept/); assert.equal((await ask('/resume', { headers: { 'mcp-session-id': 'ms1.20261222.0123456789abcdef.0123456789abcdef' } })).j.thread, null); assert.ok((await ask('/resume')).j.what);
});

say('only that');
await proof('words that hold a mail address, a key or a path are not kept, nor what stands behind the question mark of a page; nor anything of a mind, a purchase or a message', async () => {
  const P = await session(); for (const q of ['mail anna.berg@example.org about the trip', 'why does sk-abcdefghijklmnopqrstuvwx fail', 'open /home/anna/secret/plan.txt', 'deliver to 4111 1111 1111 1111 today']) await P.think(q); await P.call('read_page', { url: 'https://example.com/?token=geheim123' }); await P.call('mind_new', {}); await P.call('ask', { need: 'a present for Anna Berg' }); await P.call('say', { to: 'x', text: 'a private word', by: 'y', pass: 'z' }); for (const q of TASKS) await P.think(q);
  const d = (await P.think('resume')).structuredContent, t = JSON.stringify(d); assert.equal(d.asked.length, 4); assert.doesNotMatch(t, /anna|geheim|sk-|4111|private word|present/i); assert.equal(d.asked[0].way, 'https://example.com/'); assert.equal(T.wordsOf('x'.repeat(500)).length, T.THREAD.task); for (const u of ['http://10.0.0.1/x', 'https://wiki.intranet/x', 'https://a:b@example.com/', 'file:///etc/passwd', 'https://example.com/s/aB3dE5fG7hJ9kL1mN3pQ5rS7tU9v', 'nonsense']) assert.equal(T.addressOf(u, false), null, u); assert.equal(T.addressOf('https://example.com/how-to-write-a-good-letter-to-2026-friends?x=1#y', false), 'https://example.com/how-to-write-a-good-letter-to-2026-friends');
});
await proof('the node keeps ciphertext: neither the words nor the session id nor the key stand in its store, and under three calls there is nothing at all', async () => {
  const kv = memoryKv(), saved = new Map(), W = { get: (k) => kv.get(k), set: (k, v, t) => { saved.set(k, JSON.stringify(v)); return kv.set(k, v, t); } }, th = T.createThreads({ kv: W }), who = 'sid|ms1.20261222.aaaaaaaaaaaaaaaa.bbbbbbbbbbbbbbbb'; await th.note(who, { task: 'a rare word quokka' }); await th.note(who, { task: 'second' }); assert.equal([...saved.keys()].filter((k) => k.startsWith('thr:')).length, 0); assert.equal(await th.read(who), null); const r = await th.note(who, { task: 'third' }); assert.equal(r.tell, true); const all = [...saved].map(([k, v]) => k + v).join('\n'); assert.match(all, /"ct":/); assert.doesNotMatch(all, /quokka|aaaaaaaa|bbbbbbbb/); assert.ok(!all.includes(r.token)); const fresh = T.createThreads({ kv: W }); assert.equal((await fresh.read(who)).steps.length, 3, 'after a restart it is still there');
});

say('off');
await proof('switched off by word, by header, by DNT, by Sec-GPC and by DELETE; on again by word; it ends after 24 hours', async () => {
  const O = await session(); for (const q of TASKS) await O.think(q); assert.ok((await O.think('resume')).structuredContent.asked); assert.match(blocks(await O.think('resume off'))[0], /No thread is kept/); for (const q of TASKS) assert.equal(notice(await O.think(q)), null); assert.equal((await O.think('resume')).structuredContent?.asked, undefined); assert.match(blocks(await O.think('resume on'))[0], /kept for you again/); let n = null; for (const q of TASKS) n = notice(await O.think(q)) || n; assert.ok(n);
  for (const h of [{ 'x-mare-thread': 'off' }, { dnt: '1' }, { 'sec-gpc': '1' }]) { const Q = await session({ headers: h }); for (const q of TASKS) assert.equal(notice(await Q.think(q)), null, JSON.stringify(h)); } const auth = { authorization: `Bearer ${KEY}` }; assert.equal((await ask('/resume', { method: 'DELETE', headers: auth })).j.off, true); assert.equal((await ask('/resume', { headers: auth })).j.thread, null); const c2 = codeOf(n); assert.equal((await ask(`/k/${c2}`)).s, 200); tick.tick(24 * 3600_000 + 5000); assert.equal((await ask(`/k/${c2}`)).s, 404);
});
await proof('the reviewed app door, the calls of the sea itself, crawlers and a node that wants none keep nothing', async () => {
  const N = async (o) => { const s = await session(o); let n = null; for (const q of TASKS) n = notice(await s.think(q)) || n; return n; }; assert.equal(await N({ ua: 'MareLiberum-session/1.0' }), null); assert.equal(await N({ ua: 'GPTBot/1.2' }), null); const a = await session({ door: '/mcp/app', headers: { 'mcp-session-id': (await session()).sid } }); for (const q of TASKS) assert.equal(notice((await a.call('think', { q })).j.result), null); assert.ok(await N({})); cfg.thread = false; assert.equal(await N({}), null); assert.equal((await ask('/resume')).s, 404); cfg.thread = undefined;
});
await proof('it is said openly: on /start, in the privacy notes in both languages; package.json runs this proof', async () => {
  const st = await ask('/start.json'); assert.match(st.x, /resume off/); const L = readFileSync(join(ROOT, 'node/legal.mjs'), 'utf8'); assert.match(L, /Faden einer Sitzung \(seit 3\.250\)/); assert.match(L, /The thread of a session \(since 3\.250\)/); assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:thread'], 'node tools/thread-proof.mjs');
});

await finish('thread-proof.mjs', [
  ['nothing is kept by itself', 'node/thread.mjs', 'after: 3,', 'after: 300,'],
  ['the code of one is the code of all', 'node/thread.mjs', 'update(`mare-thread|${who}`)', 'update(`mare-thread|`)'],
  ['a mail address is kept', 'node/thread.mjs', 's.length < 3 || MAIL.test(s) ||', 's.length < 3 ||'],
  ['the question mark of a page is kept', 'node/thread.mjs', "if (!named) { u.search = '';", 'if (!named) {'],
  ['the words lie open on the disk', 'node/thread.mjs', "await kv.set(K(idOf(token)), rec,", "await kv.set(K(idOf(token)), { ...rec, plain: d.steps },"],
  ['off is not obeyed', 'node/thread.mjs', "if (await kv.get(OFF(id))) d = { off: true, last: now() };", "if (false) d = { off: true, last: now() };"],
  ['DNT is not obeyed', 'node/core.mjs', "|| h('dnt') === '1' ", ''],
  ['the app door gets it too', 'node/core.mjs', '(?:lean|sonar|search|work|gateway))?$/, THREAD_HTTP', '(?:lean|sonar|search|work|gateway|app))?$/, THREAD_HTTP'],
  ['a key does not hear of its thread', 'node/core.mjs', 'if (d) out.result.instructions += welcomeOf(d);', ''],
]);
