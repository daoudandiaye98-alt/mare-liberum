// Proof of the door when more come than the node can serve (since 3.260, order OMEGA II, §9.2; node/crowd.mjs, serve.mjs, tools/omega-load.mjs).
//   rank      who is told to come again first; no header moves anybody up (since 3.262)
//   places    the health of the node, a payment or a handoff, a key that was good minutes ago and this machine have places of their own, so many and no more
//   ready     the pages of the way in are handed out as they were a moment ago when there is no time to make them; never one that was made for a key
//   turn      only where many are open and the loop had no air; one long breath and callers that wait for somebody else's page turn nobody away
//   doors     one port, several doors: a burst is let in within a few rounds of the loop and not one caller for each round
//   real      a small server with too much to do: everybody gets an answer, some at once with the seconds to wait, whoever holds a key always the thing itself
// Runs on 127.0.0.1 alone: node tools/crowd-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, ROOT } from './omega-kit.mjs';
const { rankOf, placeOf, createCrowd, createReady, ENTRY, busyAnswer, moreDoors, CROWD } = await import('../node/crowd.mjs'), at = (method, url, headers = {}) => rankOf({ method, url, headers: { 'user-agent': 'some-agent/1.0', ...headers } });

say('rank');
await proof('crawlers first, then pages, then the questions of agents; no header moves anybody up', () => {
  for (const [u, h] of [['/e/x', { 'user-agent': 'Mozilla/5.0 (compatible; bingbot/2.0)' }], ['/maker', { 'user-agent': 'python-requests/2.32' }], ['/brain?q=x', { 'user-agent': 'GPTBot/1.2' }]]) assert.equal(at('GET', u, h), 3, u);
  for (const u of ['/', '/llms.txt', '/search?q=x', '/facts/exit-codes', '/x402-apis', '/brainstorm', '/passport']) assert.equal(at('GET', u), 2, u); for (const [m, u] of [['GET', '/brain?q=x'], ['GET', '/brain/x'], ['POST', '/mcp'], ['POST', '/a2a'], ['GET', '/api/v1/sonar?goal=x'], ['GET', '/api/r?url=x'], ['POST', '/'], ['POST', '/reef']]) assert.equal(at(m, u), 1, u); assert.equal(at('GET', '/brain?q=x', { 'user-agent': 'ChatGPT-User/1.0' }), 1, 'somebody is waiting behind it');
  // found by an outside audit on 24 December: any authorization header, and the name of our own programs in the User-Agent, were never turned away
  for (const h of [{ authorization: 'Bearer x' }, { 'x-sea-session': 'x' }, { 'x-sea-credit': 'x' }, { 'x-payment': 'x' }, { 'stripe-signature': 'x' }, { 'user-agent': 'MareLiberum-session/1.0' }, { 'x-forwarded-for': '127.0.0.1' }]) { assert.equal(at('GET', '/search?q=x', h), 2, JSON.stringify(h)); assert.ok([null, 'claim'].includes(placeOf({ url: '/search?q=x', headers: h })), JSON.stringify(h)); }
  for (const u of ['/health', '/api/buy', '/k/abc']) assert.equal(at('GET', u), 1, u);
});

say('places');
await proof('a place of its own is given by the address, by this machine, or by a key the node has found good, never by what the caller says of himself', () => {
  for (const [u, p] of [['/health', 'health'], ['/uptime.json', 'health'], ['/_ship', 'health'], ['/k/abc', 'pay'], ['/api/buy', 'pay'], ['/webhook/stripe', 'pay'], ['/quote?x=1', 'pay'], ['/brain?q=x', null], ['/passport', null], ['/healthy', null]]) assert.equal(placeOf({ url: u, headers: {} }), p, u); assert.equal(placeOf({ url: '/', headers: { 'x-payment': 'x' } }), 'claim'); assert.equal(placeOf({ url: '/brain', headers: {} }, { house: true }), 'house'); assert.equal(placeOf({ url: '/brain', headers: {} }, { vouched: true }), 'vouched');
});


say('turn');
const staged = () => { let t = 0, active = 0, idle = 0; const c = createCrowd({ now: () => t, timer: false, random: () => 0.5, used: () => ({ active, idle }) }); return { c, pass: (n, busy, late = 0) => { for (let i = 0; i < n; i++) { t += CROWD.tickMs + late; active += (CROWD.tickMs + late) * busy; idle += (CROWD.tickMs + late) * (1 - busy); c.tick(); } }, wait: (ms) => { t += ms; } }; }, Q = { method: 'GET', url: '/brain?q=x', headers: { 'user-agent': 'a' } }, P = { ...Q, url: '/llms.txt' }, B = { ...Q, headers: { 'user-agent': 'somebot/1' } }, K = { ...Q, headers: { authorization: 'Bearer k' } };
await proof('a loop without air and too many open: crawlers go first, agents last; with air again everybody comes in', () => {
  const { c, pass } = staged(); pass(100, 1); assert.equal(c.turn(B, 16), null); assert.deepEqual(c.turn(B, 17), { rank: 3, seconds: 4 }); assert.equal(c.turn(P, 32), null); assert.equal(c.turn(P, 33).rank, 2); assert.equal(c.turn(Q, 64), null); assert.equal(c.turn(Q, 65).rank, 1); assert.equal(c.turn(K, 5000).rank, 1, 'a key nobody has looked at is no key'); const s = c.stats(); assert.deepEqual(s.turned_away, { crawlers: 1, pages: 1, agents: 2 }); assert.equal(s.let_in, 3);
  pass(1, 0.5); assert.equal(c.turn(Q, 500), null, 'the loop had air'); pass(2, 1); assert.equal(c.turn(Q, 500), null, 'two rounds are no crowd'); pass(1, 1); assert.equal(c.turn(Q, 500).rank, 1);
});
await proof('a key the node has answered as paid has a place for ten minutes, up to 24 at once and 48 for all keys; its place is free when the call is over; a thousand false keys take none of them', () => {
  const { c, pass, wait } = staged(); pass(100, 1); const call = (k, url = '/brain?q=x') => ({ method: 'GET', url, headers: { 'user-agent': 'a', authorization: `Bearer ${k}` } }), one = call('good'); assert.equal(c.vouch(one), true); assert.equal(c.vouch(Q), false, 'no key, nothing to vouch for');
  const mine = Array.from({ length: 30 }, () => call('good')), got = mine.map((x) => c.turn(x, 5000) === null); assert.equal(got.filter(Boolean).length, 24); assert.equal(c.places().vouched, 24); for (let i = 0; i < 1000; i++) assert.equal(c.turn(call(`false${i}`), 5000)?.rank, 1); assert.equal(c.places().vouched, 24); c.left(mine[0]); c.left(mine[0]); assert.equal(c.places().vouched, 23, 'given back once'); assert.equal(c.turn(call('good'), 5000), null);
  c.vouch(call('two')); c.vouch(call('three')); const two = Array.from({ length: 40 }, () => c.turn(call('two'), 5000)).filter((x) => x === null).length, three = Array.from({ length: 40 }, () => c.turn(call('three'), 5000)).filter((x) => x === null).length; assert.equal(24 + two + three, 48); wait(CROWD.vouchMs + 1); const d = staged(); d.pass(100, 1); d.c.vouch(one); d.wait(CROWD.vouchMs + 1); d.pass(4, 1); assert.equal(d.c.turn(call('good'), 5000).rank, 1, 'after ten minutes it is looked at anew');
});
await proof('the doors of money and of health have so many places and no more; whoever comes on top waits like everybody else', () => {
  const { c, pass } = staged(); pass(100, 1); const n = (url, h = {}) => Array.from({ length: 100 }, () => c.turn({ method: 'POST', url, headers: h }, 5000)).filter((x) => x === null).length; assert.equal(n('/api/buy'), CROWD.places.pay); assert.equal(n('/health'), CROWD.places.health); assert.equal(n('/brain', { 'x-payment': 'x' }), CROWD.places.claim); assert.equal(Array.from({ length: 100 }, () => c.turn(Q, 5000, { house: true })).filter((x) => x === null).length, CROWD.places.house);
  const calm = staged(); calm.pass(100, 0.2); assert.equal(Array.from({ length: 500 }, (_, i) => calm.c.turn({ method: 'POST', url: '/api/buy', headers: {} }, i)).filter((x) => x === null).length, 500, 'where there is air nobody counts');
});
await proof('the pages of the way in are handed out as they were a moment ago; nothing made for a key, nothing private, nothing older than an hour', () => {
  let t = 1e6; const r = createReady({ now: () => t }), G = (url, h = {}, method = 'GET') => ({ method, url, headers: { accept: 'text/html', 'user-agent': 'Mozilla/5.0', ...h } }), A = { status: 200, headers: { 'content-type': 'text/html', 'cache-control': 'public, max-age=60' }, body: Buffer.from('home') }; for (const u of ['/', '/llms.txt', '/prices', '/connect']) assert.ok(ENTRY.includes(u), u);
  assert.equal(r.take(G('/')), null); assert.equal(r.wants(G('/')), true); assert.equal(r.put(G('/'), A), true); assert.equal(r.wants(G('/')), false, 'made a moment ago'); t += 30_000; assert.equal(r.wants(G('/')), true); const x = r.take(G('/')); assert.equal(String(x.body), 'home'); assert.equal(x.headers['x-mare-ready'], '30'); assert.ok(r.take(G('/', {}, 'HEAD')));
  assert.equal(r.take(G('/', { accept: 'application/json' })), null, 'another form is another answer'); assert.equal(r.take(G('/', { 'user-agent': 'GPTBot/1' })), null); assert.equal(r.take(G('/', { authorization: 'Bearer x' })), null); for (const u of ['/?a=1', '/k/abc', '/brain?q=x', '/search?q=x']) assert.equal(r.wants(G(u)), false, u);
  for (const bad of [{ ...A, status: 503 }, { ...A, headers: { 'cache-control': 'no-store' } }, { ...A, headers: { 'cache-control': 'private' } }, { ...A, headers: { 'set-cookie': 'a=b' } }]) assert.equal(r.put(G('/prices'), bad), false); t += CROWD.readyMs; assert.equal(r.take(G('/')), null, 'an hour old');
});
await proof('one long breath turns nobody away while few are open; many that wait for a page of somebody else turn nobody away; after quiet seconds twice as many may wait', () => {
  const a = staged(); a.pass(5, 0.1); a.wait(4000); assert.ok(a.c.lag() > 3000); assert.equal(a.c.turn(Q, 20), null); assert.equal(a.c.turn(Q, 129).rank, 1, 'the loop has not come round for four seconds and 129 wait'); const b = staged(); b.pass(100, 0.2); assert.equal(b.c.turn(B, 3000), null);
  const d = staged(); d.pass(50, 0.1); d.pass(4, 1); assert.equal(d.c.turn(Q, 128), null); assert.equal(d.c.turn(Q, 129).rank, 1); d.pass(100, 1); assert.equal(d.c.turn(Q, 65).rank, 1, 'none for some seconds');
});
await proof('what is said: 503, the seconds, nothing charged, own search meanwhile; short', () => { const b = busyAnswer({ seconds: 4 }), j = JSON.parse(b.body); assert.equal(b.status, 503); assert.equal(b.headers['retry-after'], '4'); assert.equal(j.error.code, 'BUSY'); assert.equal(j.charged, false); assert.match(j.error.message, /your own search/); assert.ok(b.body.length < 260); assert.equal(b.headers['content-length'], Buffer.byteLength(b.body)); });

say('doors');
const portOf = () => new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const knocks = async (n) => { const port = await portOf(); let got = 0, rounds = 0; const s = createServer(() => {}); s.on('connection', () => { got++; }); await new Promise((r) => { s.listen({ port, host: '127.0.0.1', backlog: 1024, reusePort: true }, r); }); const d = moreDoors(s, { port, host: '127.0.0.1', n }); await new Promise((r) => { setTimeout(r, 50); }); const doors = d.count();
  const kid = spawn(process.execPath, ['-e', `const {connect}=require('net');setTimeout(()=>{for(let i=0;i<120;i++)connect(${port},'127.0.0.1').on('error',()=>{})},300);setTimeout(()=>process.exit(),20000)`]); await new Promise((ok) => { const spin = () => { const t = performance.now(); while (performance.now() - t < 10); if (got) rounds++; if (got >= 120 || rounds > 400) ok(); else setImmediate(spin); }; spin(); }); kid.kill(); d.close(); s.close(); s.closeAllConnections(); return { doors, rounds, got }; };
await proof('one door lets in one for each round of a busy loop; sixteen let 120 in within a fraction of it; closed, all of them are closed', async () => { const a = await knocks(1), b = await knocks(16); say(`       one door: ${a.rounds} rounds for ${a.got}; ${b.doors} doors: ${b.rounds}`); assert.equal(a.doors, 1); assert.equal(b.doors, 16); assert.ok(a.rounds > 90, String(a.rounds)); assert.equal(b.got, 120); assert.ok(b.rounds < a.rounds / 2, `${b.rounds} of ${a.rounds}`); });

say('real');
await proof('300 at once and 5 ms of work for each: everybody is answered, some at once with the seconds to wait, a key the node knows is served where one that only claims to be one is not', async () => {
  const port = await portOf(), c = createCrowd(); c.vouch({ headers: { authorization: 'Bearer good' } }); let open = 0; const s = createServer(async (q, r) => { open++; r.on('close', () => { open--; }); r.on('close', () => c.left(q)); const away = c.turn(q, open); if (away) { const b = busyAnswer(away); r.writeHead(b.status, b.headers); return r.end(b.body); } for (let i = 0; i < 5; i++) { await new Promise((ok) => { setImmediate(ok); }); const t = performance.now(); while (performance.now() - t < 1); } r.end('done'); }); await new Promise((r) => { s.listen({ port, host: '127.0.0.1', reusePort: true }, r); }); const d = moreDoors(s, { port, host: '127.0.0.1' });
  const kid = spawn(process.execPath, ['--input-type=module', '-e', `import { request } from 'node:http'; const out = [], one = (i) => new Promise((ok) => { const t = performance.now(), r = request({ host: '127.0.0.1', port: ${port}, path: '/brain?q=' + i, headers: i % 25 > 1 ? {} : { authorization: i % 25 ? 'Bearer false' : 'Bearer good' } }, (x) => { let b = ''; x.on('data', (y) => { b += y; }); x.on('end', () => { out.push([i % 25 > 1 ? 0 : i % 25 ? 2 : 1, x.statusCode, x.headers['retry-after'] || null, Math.round(performance.now() - t)]); ok(); }); }); r.on('error', () => { out.push([0, 0, null, 0]); ok(); }); r.setTimeout(15000, () => r.destroy()); r.end(); }); const all = []; for (let k = 0; k < 6; k++) { for (let i = 0; i < 300; i++) all.push(one(i)); await new Promise((r) => setTimeout(r, 400)); } await Promise.all(all); console.log(JSON.stringify(out));`]); let text = ''; kid.stdout.on('data', (x) => { text += x; }); await new Promise((ok) => { kid.on('close', ok); }); c.stop(); d.close(); s.close(); s.closeAllConnections();
  const l = JSON.parse(text), away = l.filter((x) => x[1] === 503); say(`       ${l.length} asked, ${l.filter((x) => x[1] === 200).length} served, ${away.length} told to come again`); assert.equal(l.length, 1800); assert.equal(l.filter((x) => x[1] !== 200 && x[1] !== 503).length, 0); assert.ok(away.length > 100, String(away.length)); assert.ok(away.every((x) => Number(x[2]) >= 2 && Number(x[2]) <= 6)); const ok = (k) => l.filter((x) => x[0] === k && x[1] === 200).length / l.filter((x) => x[0] === k).length; say(`       served: a known key ${Math.round(ok(1) * 100)} %, a false one ${Math.round(ok(2) * 100)} %, none ${Math.round(ok(0) * 100)} %`); assert.ok(ok(1) >= 0.95 && ok(1) > ok(2) && ok(1) > ok(0), `${ok(1)} ${ok(2)} ${ok(0)}`);
});
await proof('the server asks the door before it opens anything, opens all doors and closes them; the counts stand at /uptime.json', () => {
  const s = readFileSync(join(ROOT, 'serve.mjs'), 'utf8'), i = s.indexOf('ours.crowd.turn(req, open, { house:'); assert.ok(i > 0 && i < s.indexOf("'/_ship') return await takeShip") && i < s.indexOf('new Request(base + req.url')); assert.match(s, /reusePort: true \}, \(\) => \{ const at = [^;]+; doors = moreDoors\(server, \{ port: at/); assert.match(s, /own \|\|= moreDoors\(server, \{ port, host/, 'where no thread holds the public door the node opens it with all its own'); assert.match(s, /doors\?\.close\(\); own\?\.close\(\); server\.close\(\)/); assert.match(s, /answered\(String\(req\.url \|\| ''\)\.split\('\?'\)\[0\], 503, \{ own: false \}\)/, 'who is turned away counts as not answered'); assert.match(s, /ours\.crowd\.left\(req\)/); assert.match(s, /has\('x-sea-credit-left'\)[^\n]+ours\.crowd\.vouch\(req\)/); assert.match(readFileSync(join(ROOT, 'node/core.mjs'), 'utf8'), /cfg\.crowd \? \{ crowd: cfg\.crowd\.stats\(\) \}/);
});

await finish('crowd-proof.mjs', [
  ['any key is a good key', 'node/crowd.mjs', 'vouched = !!until && until > now()', 'vouched = !!key'],
  ['the name of our own programs opens the door', 'node/crowd.mjs', 'if (house) return', "if (house || /^MareLiberum-/.test(headers['user-agent'] || '')) return"],
  ['the doors of money have no end', 'node/crowd.mjs', 'held[place] < limits.places[place] && few', 'few'],
  ['one key takes the places of all', 'node/crowd.mjs', '|| (per.get(key) || 0) < limits.each', '|| true'],
  ['a place is never given back', 'node/crowd.mjs', 'seats.delete(req); held[s.place]--;', 'seats.delete(req);'],
  ['a key is good for ever', 'node/crowd.mjs', 'until > now(), place', 'true, place'],
  ['an answer made for a key is handed to others', 'node/crowd.mjs', 'set.has(req.url) && !keyHash(req.headers)', 'set.has(req.url)'],
  ['a private answer is put by', 'node/crowd.mjs', "|| /no-store|private/.test(headers['cache-control'] || '')", ''],
  ['a busy loop alone is enough', 'node/crowd.mjs', 'if (open <= room ||', 'if ('],
  ['many open are enough', 'node/crowd.mjs', '(full < limits.ticks && lagNow() <= limits.lagMs[rank])', 'false'],
  ['the seconds are not said', 'node/crowd.mjs', "'retry-after': String(seconds), ", ''],
  ['there is one door as before', 'node/crowd.mjs', 'for (let i = 1; i < n; i++) { const d', 'for (let i = 1; i < 1; i++) { const d'],
  ['a crawler counts as an agent', 'node/crowd.mjs', 'if (CRAWL.test(ua) && !HELPER.test(ua)) return 3;', ''],
]);
