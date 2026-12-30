#!/usr/bin/env node
// Mare Liberum · proof of the front of the node (node/front.mjs, serve.mjs, node/callers.mjs), change 383. Order of Daouda Ndiaye of 29 December 2026: the server stands and stays quick when a
// million come at once.
//   names       a copy may answer only an open page asked for without a key, a payment, a cookie; never a question, and never for another kind of caller, language or host
//   quiet       in a quiet hour everything passes to the node and back as it is: bodies, streams, heads, several cookies, errors
//   standstill  a page there is a copy of comes after a moment while the node stands still, and the late answer renews the copy
//   rush        hundreds at once for one page: the node hears a handful, everybody gets the page, and each is counted once
//   away        while the node is away the copies answer and everything else waits for it; a call that writes is never done twice
//   threads     the door opens before the node is there; a thread that dies is followed by another; the next node begins with the copies of the last; without threads the node opens the door
//   node        serve.mjs with the front: the same pages as without it, and who got a copy stands in the census
// Runs on 127.0.0.1 alone. Negative controls at the end. node tools/front-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proof, finish, say, ROOT } from './omega-kit.mjs';
const { nameOf, termOf, createCopies, createHand, openFront, FRONT } = await import('../node/front.mjs'), wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); }), tmp = mkdtempSync(join(tmpdir(), 'mare-front-')); process.once('exit', () => rmSync(tmp, { recursive: true, force: true }));
const PERSON = { host: 'mareliberum.dev', 'user-agent': 'Mozilla/5.0 (X11) Chrome/126', 'sec-fetch-mode': 'navigate', accept: 'text/html', 'x-forwarded-for': '203.0.113.9' }, listen = (s) => new Promise((ok) => { s.listen(0, '127.0.0.1', () => ok(s.address().port)); });
const ask = (port, path, { method = 'GET', headers = {}, body } = {}) => new Promise((ok) => { const t = performance.now(), r = http.request({ host: '127.0.0.1', port, path, method, headers: { ...PERSON, ...headers }, agent: false }, (x) => { const b = []; let first = 0; x.on('data', (d) => { first ||= performance.now() - t; b.push(d); }); x.on('end', () => ok({ s: x.statusCode, h: x.headers, raw: x.rawHeaders, x: Buffer.concat(b).toString(), ms: performance.now() - t, first, front: x.headers['x-mare-front'] || null })); x.on('error', (e) => ok({ s: 0, e: e.code })); }); r.on('error', (e) => ok({ s: 0, e: e.code, ms: performance.now() - t })); if (body !== undefined) r.write(body); r.end(); });
// a node of paper: page(req, n) says what it answers to the n-th call; everything it heard stands in heard
const paper = async (page, limits = {}) => { const heard = [], told = [], node = http.createServer(async (req, res) => { const b = []; try { for await (const d of req) b.push(d); } catch { return heard.push({ m: req.method, u: req.url, broken: true }); } heard.push({ m: req.method, u: req.url, h: req.headers, b: Buffer.concat(b).toString() }); await page(req, res, heard.length); }), at = await listen(node), hand = createHand({ limits: { ...FRONT, ...limits }, tell: (rows, lost) => told.push(...rows, ...Array(lost).fill(null)) }), door = http.createServer(hand.hand), port = await listen(door); hand.main(at); return { heard, told, node, at, hand, port, end() { hand.close(); for (const s of [door, node]) { s.close(); s.closeAllConnections(); } } }; };
const PAGE = (t, more = {}) => (req, res) => { res.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'public, max-age=300', ...more }); res.end(typeof t === 'function' ? t(req) : t); };

say('names');
await proof('only an open page, asked for without a key, a payment, a cookie or a question, has a name; kind of caller, language, form and host stand in it, the marks of a link do not', () => {
  const at = (url, h = {}, method = 'GET') => nameOf({ method, url, headers: { ...PERSON, ...h } }); for (const u of ['/', '/earn', '/earn/find/writing', '/e/a.example:mcp:x', '/entry?id=urn:air:a', '/code/js-debounce.md', '/llms.txt', '/sitemaps/entries.xml', '/dock/commits', '/customers', '/pick', '/swarm', '/cents', '/home-assistant', '/de/home-assistant']) assert.ok(at(u), u);
  for (const u of ['/brain?q=x', '/search?q=x', '/read?url=https://a.example', '/r/https://a.example', '/m/secret', '/h/secret', '/k/abc', '/pass/abc', '/health', '/status.json', '/mcp', '/earn?q=my+words', '/entry?id=a&q=b', '/via/x', '/operator', '/earnings', '/thread/x', '/handoff/abc', '/customers?url=https://a.example', '/customers/r/cpabcdefghijkl', '/customers/card', '/pick?a=x&b=y', '/swarm/r/secret', '/x402/customers', '/.well-known/mare-secret', `/e/${'x'.repeat(700)}`]) assert.equal(at(u), null, u);
  for (const h of [{ authorization: 'x' }, { cookie: 'a=b' }, { range: 'bytes=0-1' }, { 'x-payment': 'x' }, { 'payment-signature': 'x' }, { 'x-sea-credit': 'x' }, { 'x-sea-session': 'x' }, { 'x-mare-pass': 'x' }, { 'x-api-key': 'x' }, { 'idempotency-key': 'x' }, { 'x-forwarded-for': undefined }]) assert.equal(at('/earn', h), null, JSON.stringify(h)); assert.equal(at('/earn', {}, 'POST'), null); assert.equal(at('/earn', {}, 'HEAD'), null);
  const n = at('/earn'); for (const h of [{ accept: 'application/json' }, { accept: 'text/markdown' }, { 'accept-language': 'de-DE,de' }, { 'user-agent': 'GPTBot/1.2' }, { 'user-agent': 'ChatGPT-User/1.0' }, { 'user-agent': 'curl/8' }, { 'sec-fetch-mode': undefined }, { host: 'hz.mareliberum.dev' }]) assert.notEqual(at('/earn', h), n, JSON.stringify(h));
  assert.notEqual(at('/earn', { 'user-agent': 'ChatGPT-User/1.0' }), at('/earn', { 'user-agent': 'Claude-User/1.0' })); assert.equal(at('/earn?utm_source=chatgpt.com&utm_medium=x&fbclid=y'), n); assert.equal(at('/earn', { 'user-agent': 'Mozilla/5.0 (Mac) Safari/18', 'x-forwarded-for': '198.51.100.3' }), n);
  const t = (cc, more = {}, s = 200) => termOf(s, { 'cache-control': cc, ...more }); assert.deepEqual(t('public, max-age=300'), { fresh: 300_000, stale: 300_000 }); assert.deepEqual(t('public, max-age=0, s-maxage=60, stale-while-revalidate=600'), { fresh: 60_000, stale: 660_000 }); for (const x of [t('no-store'), t('private, max-age=60'), t('max-age=60'), t(''), t('public, max-age=0'), t('public, max-age=60', {}, 404), t('public, max-age=60', { 'set-cookie': ['a'] }), t('public, max-age=60', { vary: 'accept, cookie' }), t('public, max-age=60', { 'content-encoding': 'gzip' })]) assert.equal(x, null);
});

say('quiet');
await proof('in a quiet hour everything passes as it is: a page, a body, a stream piece by piece, a head, several cookies, an error, a large file; the node hears each call', async () => {
  const p = await paper(async (req, res) => { const u = req.url; if (u === '/earn') return PAGE(`<h1>${req.headers['x-forwarded-for']}</h1>`, { 'x-one': '1' })(req, res); if (u === '/sse') { res.writeHead(200, { 'content-type': 'text/event-stream' }); res.write('data: 1\n\n'); await wait(300); return res.end('data: 2\n\n'); } if (u === '/two') { res.writeHead(201, [['set-cookie', 'a=1'], ['set-cookie', 'b=2'], ['X-Case', 'Kept']].flat()); return res.end('two'); } if (u === '/dock/big') { res.writeHead(200, { 'cache-control': 'public, max-age=60' }); return res.end('x'.repeat(3_000_000)); } if (u === '/gone') { res.writeHead(404); return res.end('no'); } res.writeHead(200); return res.end(req.method); });
  try {
    for (let i = 0; i < 3; i++) { const r = await ask(p.port, '/earn'); assert.deepEqual([r.s, r.x, r.h['x-one'], r.front], [200, '<h1>203.0.113.9</h1>', '1', null]); } assert.equal(p.heard.length, 3, 'nobody is answered behind the back of the node'); assert.equal(p.hand.stats().copies, 1);
    const b = await ask(p.port, '/mcp', { method: 'POST', body: '{"a":"ä"}', headers: { 'content-type': 'application/json' } }); assert.equal(b.x, 'POST'); assert.equal(p.heard.at(-1).b, '{"a":"ä"}'); assert.equal(p.heard.at(-1).h['x-forwarded-for'], '203.0.113.9'); assert.equal(p.heard.at(-1).h.host, 'mareliberum.dev');
    const s = await ask(p.port, '/sse'); assert.equal(s.x, 'data: 1\n\ndata: 2\n\n'); assert.ok(s.first < 200, `the first piece after ${s.first} ms`); const two = await ask(p.port, '/two'); assert.equal(two.s, 201); assert.deepEqual(two.h['set-cookie'], ['a=1', 'b=2']); assert.ok(two.raw.includes('X-Case')); assert.deepEqual([(await ask(p.port, '/gone')).s, (await ask(p.port, '/gone', { method: 'HEAD' })).x], [404, '']); const g = await ask(p.port, '/x', { headers: { 'content-length': '2' }, body: 'hi' }); assert.equal(g.x, 'GET', 'a GET with a body does not hang');
    const much = 'x'.repeat(2_000_000), n0 = p.heard.length; for (const h of [{ 'content-length': '2000000' }, {}]) { const r = await ask(p.port, '/mcp', { method: 'POST', body: much, headers: h }); assert.ok(r.s === 413 || r.e, JSON.stringify(r).slice(0, 200)); } await wait(50); assert.ok(p.heard.length <= n0 + 1, 'a body over a megabyte does not reach the node whole'); assert.equal((await ask(p.port, '/_ship', { method: 'POST', body: much })).x, 'POST'); assert.equal(p.heard.at(-1).b.length, 2_000_000);
    const big = await ask(p.port, '/dock/big'); assert.equal(big.x.length, 3_000_000); assert.equal(p.hand.stats().copies, 1, 'too large to keep');
  } finally { p.end(); }
});

say('standstill');
await proof('while the node stands still a page with a copy comes after a moment and says so; the late answer renews the copy; one without a copy waits', async () => {
  let slow = 0, n = 0; const p = await paper(async (req, res) => { const mine = ++n; if (slow) await wait(slow); PAGE(`v${mine}`)(req, res); }, { graceMs: 100 });
  try {
    assert.equal((await ask(p.port, '/ways')).x, 'v1'); slow = 700; const r = await ask(p.port, '/ways'); assert.equal(r.x, 'v1'); assert.match(r.front, /^in a standstill; age=\d+$/); assert.ok(r.ms >= 90 && r.ms < 450, `${r.ms} ms`); assert.equal(r.h['content-type'], 'text/html'); const cold = await ask(p.port, '/code'); assert.equal(cold.front, null); assert.ok(cold.ms >= 600); slow = 0;
    assert.equal((await ask(p.port, '/ways')).x, 'v4'); slow = 700; assert.equal((await ask(p.port, '/ways')).x, 'v4', 'the newest copy'); assert.equal(p.heard.length, 5, 'the node heard every one'); p.hand.flush(); assert.equal(p.told.length, 0, 'so nobody is reported a second time');
  } finally { p.end(); }
});

await proof('who has his copy while the node turns his call away, or breaks off, is counted all the same, once', async () => {
  let bad = 0, n = 0; const p = await paper(async (req, res) => { if (!bad) return PAGE(`v${++n}`)(req, res); if (bad < 3) await wait(300); if (bad === 1) { res.writeHead(503, { 'retry-after': '5' }); return res.end('busy'); } return req.socket.destroy(); }, { graceMs: 80 });
  try { await ask(p.port, '/ways'); for (const [k, how] of [[1, /standstill/], [2, /standstill/], [3, /without the node/]]) { bad = k; const r = await ask(p.port, '/ways'); assert.equal(r.x, 'v1'); assert.match(r.front, how); await wait(500); p.hand.flush(); assert.equal(p.told.length, k, `${k}: ${p.told.length} to be counted`); } } finally { p.end(); }
});

say('rush');
await proof('six hundred at once for one page: the node hears a handful, everybody has the page soon, each is counted once; a page no hand has yet is asked for by a few and not by all; what is no open page goes on to the node', async () => {
  let made = 0; const p = await paper(async (req, res) => { made++; await wait(60); PAGE('hot')(req, res); }, { atMain: 8 });
  try {
    const cold = await Promise.all(Array.from({ length: 200 }, () => ask(p.port, '/earn'))); assert.ok(cold.every((r) => r.s === 200 && r.x === 'hot')); assert.ok(made <= 16, `${made} of 200 reached the node`); const before = made, hot = await Promise.all(Array.from({ length: 600 }, () => ask(p.port, '/earn'))); assert.ok(hot.every((r) => r.s === 200 && r.x === 'hot')); assert.ok(made - before <= 150, `${made - before} of 600`); assert.ok(hot.some((r) => /^in a rush/.test(r.front))); assert.ok(Math.max(...hot.map((r) => r.ms)) < 2500);
    p.hand.flush(); assert.equal(p.told.length + made, 800, 'each once'); assert.equal(p.told[0][0], '/earn'); assert.equal(p.told[0][1]['user-agent'], PERSON['user-agent']); const q = made; await Promise.all(Array.from({ length: 30 }, (_, i) => ask(p.port, `/brain?q=${i % 2}`))); assert.equal(made - q, 30);
  } finally { p.end(); }
});
await proof('in a long rush, with every place before the node taken by others, one still goes for the new page, so no copy grows old while many ask', async () => {
  let v = 1; const p = await paper(async (req, res) => { if (req.url !== '/earn') await wait(2500); else await wait(100); PAGE(`v${v}`, { 'cache-control': 'public, max-age=1' })(req, res); }, { atMain: 2, graceMs: 50 });
  try { await ask(p.port, '/earn'); v = 2; const slow = ['/ways', '/code'].map((u) => ask(p.port, u)); await wait(1200); const seen = [], until = Date.now() + 700, before = p.heard.length; await Promise.all(Array.from({ length: 12 }, async () => { while (Date.now() < until) { seen.push([Date.now(), (await ask(p.port, '/earn')).x]); await wait(5); } })); assert.ok(seen.filter(([t]) => t > until - 300).every(([, x]) => x === 'v2'), 'the last ones have the new page'); assert.ok(p.heard.length - before <= 3, `${p.heard.length - before} calls for ${seen.length} readers`); await Promise.all(slow); } finally { p.end(); }
});

await proof('a page many ask for is pressed once and goes out like that to whoever understands it; it is the same page', async () => {
  const text = '<p>the sea</p>'.repeat(900), zlib = await import('node:zlib'), p = await paper(PAGE(text, { etag: '"a1"', vary: 'Accept' })), raw = (h) => new Promise((ok, no) => { http.get({ host: '127.0.0.1', port: p.port, path: '/earn', headers: { ...PERSON, ...h } }, (r) => { const l = []; r.on('data', (d) => l.push(d)); r.on('end', () => ok({ h: r.headers, b: Buffer.concat(l) })); }).on('error', no); });
  try {
    await ask(p.port, '/earn'); p.hand.main(null); for (const [enc, open, first] of [['gzip, deflate, br, zstd', zlib.brotliDecompressSync, 2], ['gzip', zlib.gunzipSync, 1]]) { for (let i = 0; i < first; i++) assert.ok((await raw({ 'accept-encoding': enc })).b.toString() === text, 'the first ones do not wait for it'); await wait(200); const r = await raw({ 'accept-encoding': enc }); assert.equal(r.h['content-encoding'], open === zlib.gunzipSync ? 'gzip' : 'br'); assert.ok(open(r.b).toString() === text); assert.ok(r.b.length < text.length / 10); assert.equal(Number(r.h['content-length']), r.b.length); assert.equal(r.h.vary, 'Accept, accept-encoding'); assert.equal(r.h.etag, 'W/"a1"'); }
    for (const enc of [undefined, 'identity', 'br;q=0, gzip;q=0', 'zstd']) { const r = await raw(enc ? { 'accept-encoding': enc } : {}); assert.equal(r.h['content-encoding'], undefined, String(enc)); assert.ok(r.b.toString() === text); assert.equal(r.h.etag, '"a1"'); } assert.ok(p.hand.stats().pressed >= 2);
  } finally { p.end(); }
});

say('away');
await proof('while the node is away the copies answer, everything else waits and is done once when it is back; who waits too long is told when to come again', async () => {
  const p = await paper((req, res) => (req.method === 'POST' ? (res.writeHead(200), res.end('done')) : PAGE('page')(req, res)), { holdMs: 900 });
  try {
    await ask(p.port, '/'); p.hand.main(null); const a = await ask(p.port, '/'); assert.equal(a.x, 'page'); assert.match(a.front, /^without the node/); assert.ok(a.ms < 100); const w = ask(p.port, '/mcp', { method: 'POST', body: 'once' }), g = ask(p.port, '/brain?q=x'); await wait(300); assert.equal(p.heard.length, 1); p.hand.main(p.at); assert.equal((await w).x, 'done'); assert.equal((await g).x, 'page'); assert.deepEqual(p.heard.filter((x) => x.m === 'POST').map((x) => x.b), ['once']);
    p.hand.main(null); const late = await ask(p.port, '/brain?q=y'); assert.equal(late.s, 503); assert.equal(late.h['retry-after'], '5'); assert.equal(JSON.parse(late.x).charged, false); assert.ok(late.ms >= 850 && late.ms < 1600); p.hand.flush(); assert.equal(p.told.length, 1, 'the one with the copy is to be counted');
  } finally { p.end(); }
});
await proof('a node that breaks off: a read is asked again, a page has its copy, and a call that writes is never sent a second time', async () => {
  let bad = 0; const p = await paper((req, res) => { if (bad-- > 0) return req.socket.destroy(); return PAGE('fine')(req, res); });
  try { bad = 1; const r = await ask(p.port, '/brain?q=x'); assert.deepEqual([r.s, r.x, p.heard.length], [200, 'fine', 2]); await ask(p.port, '/earn'); bad = 1; const c = await ask(p.port, '/earn'); assert.equal(c.x, 'fine'); bad = 1; const n = p.heard.length, w = await ask(p.port, '/mcp', { method: 'POST', body: 'pay' }); assert.equal(w.s, 503); assert.equal(p.heard.length, n + 1); assert.equal(JSON.parse(w.x).charged, false); for (const h of [{ 'payment-signature': 'x' }, { 'x-payment': 'x' }, { authorization: 'Payment abc' }]) { bad = 1; const y = await ask(p.port, '/x402/customers', { method: 'POST', body: 'pay', headers: h }); assert.equal(y.s, 503); assert.equal(JSON.parse(y.x).charged, undefined, 'nobody here knows whether the payment was taken'); assert.match(y.x, /the same payment.*not charged twice/); } } finally { p.end(); }
});

say('threads');
await proof('the door opens before the node is there, with the copies of the last one; a question never lies on the disk; a thread that dies is followed by another; where none can open the node is told', async () => {
  const file = join(tmp, 'copies'), port = await (async () => { const s = http.createServer(); const n = await listen(s); await new Promise((ok) => { s.close(ok); }); return n; })(), rows = [], node = http.createServer(PAGE((q) => `made for ${q.url}`)), at = await listen(node), one = openFront({ port, file, hands: 2, onRows: (r) => rows.push(...r), limits: { sayMs: 200, tellMs: 100 } });
  try {
    assert.ok(await one.ready >= 1); await wait(200); one.main(at); for (let i = 0; i < 12; i++) { await ask(port, '/earn'); await ask(port, '/entry?id=mine'); } assert.equal((await ask(port, '/brain?q=my+question')).x, 'made for /brain?q=my+question'); one.save(); await wait(300); await one.stop(); const disk = readFileSync(file, 'utf8'); assert.match(disk, /\/earn"/); assert.doesNotMatch(disk, /question/);
    const two = openFront({ port, file, hands: 2, onRows: (r) => { rows.push(...r); return 7; }, limits: { sayMs: 200, tellMs: 100, holdMs: 400 } }); await two.ready; await wait(250); const r = await ask(port, '/earn'); assert.equal(r.x, 'made for /earn'); assert.match(r.front, /without the node/); assert.equal((await ask(port, '/health')).s, 503); await wait(300); assert.equal(rows.length, 1); const st = two.stats(); assert.equal(st.hands, 2); assert.equal(st.copies_without_the_node, 1); assert.equal(st.told_to_be_counted, 1); assert.equal(st.never_counted, 7, 'who had no room any more is said'); await two.threads()[0].terminate(); await wait(100); assert.equal((await ask(port, '/earn')).s, 200, 'the other one goes on'); await wait(700); assert.equal(two.threads().length, 2, 'and there is a new one'); await two.stop();
  } finally { await one.stop(); node.close(); node.closeAllConnections(); }
  let gone = 0; const taken = http.createServer(), full = await listen(taken); try { const none = openFront({ port: full, hands: 1, limits: { tries: 1 }, onGone: () => { gone++; } }); assert.equal(await none.ready, 0); assert.equal(gone, 1); await none.stop(); } finally { taken.close(); }
});

say('node');
const start = async (more) => { const s = http.createServer(), port = await listen(s); await new Promise((ok) => { s.close(ok); }); const c = spawn(process.execPath, ['serve.mjs', String(port)], { cwd: ROOT, env: { PATH: process.env.PATH, MARE_BASE: `http://127.0.0.1:${port}`, MARE_PROXY: '1', MARE_BOOKS: 'off', MARE_POSEIDON_BEAT: 'off', MARE_DOCK: 'off', MARE_LABOUR: 'off', NO_PROXY: '*', ...more }, stdio: ['ignore', 'pipe', 'pipe'] }); let said = ''; c.stdout.on('data', (d) => { said += d; }); c.stderr.on('data', (d) => { said += d; }); for (let i = 0; i < 300 && !/^Mare Liberum on /m.test(said); i++) await wait(100); assert.match(said, /Mare Liberum on /, said.slice(-600)); return { port, c, said: () => said, end: () => new Promise((ok) => { c.once('exit', ok); c.kill('SIGTERM'); setTimeout(() => c.kill('SIGKILL'), 9000).unref(); }) }; };
await proof('serve.mjs with the front says the same as without it; who got a copy stands in the census; asked to stop, it leaves its copies to the next', async () => {
  const state = join(tmp, 'state'), a = await start({ MARE_FRONT: 'off' }), b = await start({ MARE_FRONT: 'on', MARE_STATE: state }); try {
    for (let i = 0; i < 100 && !(await ask(b.port, '/robots.txt')).s; i++) await wait(50); // (a node with next to nothing to read is there before its threads are)
    const plain = (t, p) => t.replaceAll(String(p), 'PORT').replace(/\d+/g, 'N'); for (const u of ['/', '/llms.txt', '/earn/start', '/why', '/code/js-debounce', '/robots.txt', '/nothing-here']) { const x = await ask(a.port, u), y = await ask(b.port, u); assert.equal(y.s, x.s, u); assert.equal(plain(y.x, b.port), plain(x.x, a.port), u); assert.deepEqual(Object.keys(y.h).filter((k) => !/date|connection|keep-alive|transfer-encoding|content-length/.test(k)).sort(), Object.keys(x.h).filter((k) => !/date|connection|keep-alive|transfer-encoding|content-length/.test(k)).sort(), u); }
    const mcp = await ask(b.port, '/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' }); assert.equal(mcp.s, 200); assert.match(mcp.x, /"tools"/);
    const bot = { 'user-agent': 'GPTBot/1.2', accept: '*/*' }, count = async () => { const j = JSON.parse((await ask(b.port, '/census', { headers: { 'user-agent': 'MareLiberum-session/1.0', accept: 'application/json' } })).x); return j.today?.kinds?.['ai-crawler'] || 0; }; await ask(b.port, '/why', { headers: bot }); const got = await Promise.all(Array.from({ length: 300 }, (_, i) => ask(b.port, '/why', { headers: { ...bot, 'x-forwarded-for': `198.51.100.${(i % 250) + 1}` } }))); assert.ok(got.every((r) => r.s === 200)); const copies = got.filter((r) => r.front).length; assert.ok(copies > 100, `${copies} copies`);
    let n = 0; for (let i = 0; i < 60 && n < 301; i++) { await wait(250); n = await count(); } assert.equal(n, 301, 'as many as came, whoever answered them'); const up = JSON.parse((await ask(b.port, '/uptime.json')).x); assert.equal(up.front.never_counted, 0); assert.ok(up.front.hands >= 1);
    await b.end(); assert.match(readFileSync(join(state, 'front.copies'), 'utf8'), /\/why"/);
  } finally { await Promise.all([a.end(), b.c.exitCode === null && b.c.signalCode === null ? b.end() : null]); }
});
await proof('many who come at the same moment are written down together: nobody is lost, and the day is not written once a head', async () => {
  const { together, memoryKv } = await import('../node/flow.mjs'), kv = memoryKv(), set = kv.set; let sets = 0; kv.set = async (...a) => { sets++; await wait(2); return set(...a); };
  await Promise.all(Array.from({ length: 500 }, async (_, i) => { if (i % 3) await wait(i % 20); await together(kv, 'day', 60, (v) => (v || 0) + 1); })); assert.equal(await kv.get('day'), 500); assert.ok(sets < 100, `${sets} writings`);
});
await proof('who is only counted is counted like everybody else, and no page is made for him', async () => {
  const { nodeOf } = await import('./omega-kit.mjs'), n = await nodeOf(), at = (more) => nodeAsk(n, more), { handle } = await import('../node/core.mjs'); async function nodeAsk(n, more) { return handle(new Request('https://mare.test/why', { headers: { 'user-agent': 'GPTBot/1.2', accept: '*/*', 'x-forwarded-for': '203.0.113.5' } }), n.db, { ...n.cfg, ...more }); }
  assert.equal((await at({})).status, 200); const r = await at({ onlyCount: true }); assert.equal(r.status, 204); assert.equal(await r.text(), ''); await wait(50); assert.equal((await n.ask('/census', { ua: 'MareLiberum-session/1.0' })).j.today.kinds['ai-crawler'], 2);
});
await finish('front-proof.mjs', [
  ['who was turned away while he had his copy is nobody', 'node/front.mjs', 'if (given && rest && (r.statusCode >= 500 || r.statusCode === 429)) note(req);', ''],
  ['who had his copy when the node broke off is nobody', 'node/front.mjs', 'end(null); if (given && rest) note(req); if (given', 'end(null); if (given'],
  ['a payment that may have been taken is called not charged', 'node/front.mjs', 'sorry(res, PAYS(req.headers));', 'sorry(res);'],
  ['a rush on the pages that sell goes to the node', 'node/front.mjs', '(?:customers|customers\\/versus|de\\/kunden|pick|swarm|cents|(?:de\\/)?home-assistant|research\\/checked|de\\/recherche)$|', ''],
  ['a question is answered with a copy', 'node/front.mjs', 'if (!OPEN.test(u)) return null;', ''],
  ['a key gets the copy of a stranger', 'node/front.mjs', 'for (const k in h) if (OWNED.test(k)) return null;', ''],
  ['an answer that is for one alone is kept', 'node/front.mjs', "|| /private|no-store/.test(cc) || h['set-cookie']", ''],
  ['in a quiet hour the copy answers', 'node/front.mjs', 'const full = there >= limits.atMain,', 'const full = true,'],
  ['a standstill keeps everybody waiting', 'node/front.mjs', "give(res, rest, 'copies_in_a_standstill'); }, limits.graceMs)", "give(res, rest, 'copies_in_a_standstill'); }, 60_000)"],
  ['the whole rush stands before the node', 'node/front.mjs', 'const full = there >= limits.atMain,', 'const full = false,'],
  ['who got a copy is forgotten', 'node/front.mjs', 'if (rows.length < limits.rows) rows.push([req.url, req.headers]); else lost++;', ''],
  ['a copy grows old in a rush', 'node/front.mjs', '(now() - x.at < x.stale || flying.has(name))', 'true'],
  ['a round does not wait for the one before', 'node/flow.mjs', 'if (before) await before.catch(() => {});', ''],
  ['each writes for himself', 'node/flow.mjs', 'const me = { open: true,', 'const me = { open: false,'],
  ['pressed for one who cannot read it', 'node/front.mjs', "'gzip' : null; if (!how) return null;", "'gzip' : 'br';"],
  ['pressed and not said', 'node/front.mjs', ", 'content-encoding', how];", '];'],
  ['pressed anew for everybody', 'node/front.mjs', 'if (z[how]) return z[how];', ''],
  ['any body is let through', 'node/front.mjs', '(?:_ship|dock\\/)', '(?:)'],
  ['a payment is sent twice', 'node/front.mjs', 'if (reads && again < 2)', 'if (again < 2)'],
  ['the counted is answered and not counted', 'node/core.mjs', 'if (cfg.onlyCount) {', 'if (cfg.onlyCount && false) {'],
  ['nobody writes down who got a copy', 'serve.mjs', 'toCount.push(r); }', '}'],
  ['nobody opens the door when no thread can', 'node/front.mjs', 'gone = true; readyNow(0);', 'readyNow(0); return;'],
]);
