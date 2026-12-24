// Proof of the door when more come than the node can serve (since 3.260, order OMEGA II, §9.2; node/crowd.mjs, serve.mjs, tools/omega-load.mjs).
//   rank      who is told to come again first, and who never: a payment, a key, a handoff, the health of the node, the sea's own calls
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
const { rankOf, createCrowd, busyAnswer, moreDoors, CROWD } = await import('../node/crowd.mjs'), at = (method, url, headers = {}) => rankOf({ method, url, headers: { 'user-agent': 'some-agent/1.0', ...headers } });

say('rank');
await proof('crawlers first, then pages, then the questions of agents; money, keys, handoffs, health and the own calls never', () => {
  for (const [u, h] of [['/e/x', { 'user-agent': 'Mozilla/5.0 (compatible; bingbot/2.0)' }], ['/maker', { 'user-agent': 'python-requests/2.32' }], ['/brain?q=x', { 'user-agent': 'GPTBot/1.2' }]]) assert.equal(at('GET', u, h), 3, u);
  for (const u of ['/', '/llms.txt', '/search?q=x', '/facts/exit-codes', '/x402-apis', '/brainstorm', '/passport']) assert.equal(at('GET', u), 2, u); for (const [m, u] of [['GET', '/brain?q=x'], ['GET', '/brain/x'], ['POST', '/mcp'], ['POST', '/a2a'], ['GET', '/api/v1/sonar?goal=x'], ['GET', '/api/r?url=x'], ['POST', '/'], ['POST', '/reef']]) assert.equal(at(m, u), 1, u); assert.equal(at('GET', '/brain?q=x', { 'user-agent': 'ChatGPT-User/1.0' }), 1, 'somebody is waiting behind it');
  for (const [m, u, h] of [['GET', '/health'], ['POST', '/k'], ['GET', '/k/abc'], ['POST', '/api/buy'], ['POST', '/webhook/stripe'], ['POST', '/_ship'], ['GET', '/uptime.json'], ['GET', '/brain?q=x', { authorization: 'Bearer x' }], ['GET', '/', { 'x-payment': 'x' }], ['GET', '/', { 'x-sea-session': 'x' }], ['GET', '/maker', { 'user-agent': 'MareLiberum-session/1.0' }]]) assert.equal(at(m, u, h), 0, u);
});

say('turn');
const staged = () => { let t = 0, active = 0, idle = 0; const c = createCrowd({ now: () => t, timer: false, random: () => 0.5, used: () => ({ active, idle }) }); return { c, pass: (n, busy, late = 0) => { for (let i = 0; i < n; i++) { t += CROWD.tickMs + late; active += (CROWD.tickMs + late) * busy; idle += (CROWD.tickMs + late) * (1 - busy); c.tick(); } }, wait: (ms) => { t += ms; } }; }, Q = { method: 'GET', url: '/brain?q=x', headers: { 'user-agent': 'a' } }, P = { ...Q, url: '/llms.txt' }, B = { ...Q, headers: { 'user-agent': 'somebot/1' } }, K = { ...Q, headers: { authorization: 'Bearer k' } };
await proof('a loop without air and too many open: crawlers go first, agents last, a key never; with air again everybody comes in', () => {
  const { c, pass } = staged(); pass(100, 1); assert.equal(c.turn(B, 16), null); assert.deepEqual(c.turn(B, 17), { rank: 3, seconds: 4 }); assert.equal(c.turn(P, 32), null); assert.equal(c.turn(P, 33).rank, 2); assert.equal(c.turn(Q, 64), null); assert.equal(c.turn(Q, 65).rank, 1); assert.equal(c.turn(K, 5000), null); const s = c.stats(); assert.deepEqual(s.turned_away, { crawlers: 1, pages: 1, agents: 1 }); assert.equal(s.let_in, 4);
  pass(1, 0.5); assert.equal(c.turn(Q, 500), null, 'the loop had air'); pass(2, 1); assert.equal(c.turn(Q, 500), null, 'two rounds are no crowd'); pass(1, 1); assert.equal(c.turn(Q, 500).rank, 1);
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
await proof('300 at once and 5 ms of work for each: everybody is answered, some at once with the seconds to wait, whoever holds a key always gets the thing itself', async () => {
  const port = await portOf(), c = createCrowd(); let open = 0; const s = createServer(async (q, r) => { open++; r.on('close', () => { open--; }); const away = c.turn(q, open); if (away) { const b = busyAnswer(away); r.writeHead(b.status, b.headers); return r.end(b.body); } for (let i = 0; i < 5; i++) { await new Promise((ok) => { setImmediate(ok); }); const t = performance.now(); while (performance.now() - t < 1); } r.end('done'); }); await new Promise((r) => { s.listen({ port, host: '127.0.0.1', reusePort: true }, r); }); const d = moreDoors(s, { port, host: '127.0.0.1' });
  const kid = spawn(process.execPath, ['--input-type=module', '-e', `import { request } from 'node:http'; const out = [], one = (i) => new Promise((ok) => { const t = performance.now(), r = request({ host: '127.0.0.1', port: ${port}, path: '/brain?q=' + i, headers: i % 10 ? {} : { authorization: 'Bearer k' } }, (x) => { let b = ''; x.on('data', (y) => { b += y; }); x.on('end', () => { out.push([i % 10 ? 0 : 1, x.statusCode, x.headers['retry-after'] || null, Math.round(performance.now() - t)]); ok(); }); }); r.on('error', () => { out.push([0, 0, null, 0]); ok(); }); r.setTimeout(15000, () => r.destroy()); r.end(); }); const all = []; for (let k = 0; k < 6; k++) { for (let i = 0; i < 300; i++) all.push(one(i)); await new Promise((r) => setTimeout(r, 400)); } await Promise.all(all); console.log(JSON.stringify(out));`]); let text = ''; kid.stdout.on('data', (x) => { text += x; }); await new Promise((ok) => { kid.on('close', ok); }); c.stop(); d.close(); s.close(); s.closeAllConnections();
  const l = JSON.parse(text), away = l.filter((x) => x[1] === 503); say(`       ${l.length} asked, ${l.filter((x) => x[1] === 200).length} served, ${away.length} told to come again`); assert.equal(l.length, 1800); assert.equal(l.filter((x) => x[1] !== 200 && x[1] !== 503).length, 0); assert.ok(away.length > 100, String(away.length)); assert.ok(away.every((x) => Number(x[2]) >= 2 && Number(x[2]) <= 6)); assert.ok(l.filter((x) => x[0]).every((x) => x[1] === 200), 'a key is never turned away');
});
await proof('the server asks the door before it opens anything, opens all doors and closes them; the counts stand at /uptime.json', () => {
  const s = readFileSync(join(ROOT, 'serve.mjs'), 'utf8'), i = s.indexOf('ours.crowd.turn(req, open)'); assert.ok(i > 0 && i < s.indexOf("'/_ship') return await takeShip") && i < s.indexOf('new Request(base + req.url')); assert.match(s, /reusePort: true \}, \(\) => \{ doors = moreDoors\(server/); assert.match(s, /doors\?\.close\(\); server\.close\(\)/); assert.match(s, /answered\(String\(req\.url \|\| ''\)\.split\('\?'\)\[0\], 503, \{ own: false \}\)/, 'who is turned away counts as not answered'); assert.match(readFileSync(join(ROOT, 'node/core.mjs'), 'utf8'), /cfg\.crowd \? \{ crowd: cfg\.crowd\.stats\(\) \}/);
});

await finish('crowd-proof.mjs', [
  ['a key is turned away too', 'node/crowd.mjs', 'headers.authorization || ', ''],
  ['a busy loop alone is enough', 'node/crowd.mjs', 'if (!rank || open <= room ||', 'if (!rank ||'],
  ['many open are enough', 'node/crowd.mjs', '(full < limits.ticks && lagNow() <= limits.lagMs[rank])', 'false'],
  ['the seconds are not said', 'node/crowd.mjs', "'retry-after': String(seconds), ", ''],
  ['there is one door as before', 'node/crowd.mjs', 'for (let i = 1; i < n; i++) { const d', 'for (let i = 1; i < 1; i++) { const d'],
  ['a crawler counts as an agent', 'node/crowd.mjs', 'if (CRAWL.test(ua) && !HELPER.test(ua)) return 3;', ''],
]);
