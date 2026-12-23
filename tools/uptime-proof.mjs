// Mare Liberum · proof of the measured uptime of the gateway (node/uptime.mjs), since 3.252
//   counted    what is open, closed, held and unanswered, laid into the days it touches; a crash counts from the last mark
//   strict     the worse of two shares, never rounded up to the target, "too early" before 30 days, a missed target stays missed
//   not ours   own calls and other doors are not counted; a silent source stands beside the failures
//   real       the real server: killed, started again, stopped in order; the next node knows the time between
// Negative controls at the end. No network. node tools/uptime-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proof, finish, nodeOf, ROOT } from './omega-kit.mjs';
const U = await import('../node/uptime.mjs'), dir = mkdtempSync(join(tmpdir(), 'mare-uptime-')), netFetch = globalThis.fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
const DAY = 86_400_000, T = Date.parse('2027-01-10T12:00:00Z'), make = (name, t) => { let now = t; const u = U.createUptime({ file: join(dir, name), timers: false, now: () => now }); return { u, to: (x) => { now = x; }, run: (ms, step = 5000) => { for (const end = now + ms; now < end;) { now = Math.min(end, now + step); u.mark(); } }, get now() { return now; } }; };

await proof('open, closed, held, unanswered: a restart in order is held by the server in front, a long one is not; a crash counts from the last mark; midnight parts a stretch', () => {
  const a = make('a.json', T); a.u.open(); a.run(3_600_000); a.u.close(); const t1 = a.now;
  const b = make('a.json', t1 + 20_000); b.u.open(); let w = b.u.report().windows[0]; assert.equal(w.seconds_held, 20); assert.equal(w.seconds_unanswered, 0); assert.equal(w.reachable_pct, 100); assert.equal(w.starts, 2);
  b.run(60_000); b.to(b.now + 3000); /* killed: no mark, no close */ const c = make('a.json', b.now + 57_000); c.u.open(); w = c.u.report().windows[0]; assert.equal(w.seconds_unanswered, 35, '60 s since the last mark, 25 of them held'); assert.equal(w.seconds_held, 45); assert.equal(w.starts, 3); assert.ok(w.reachable_pct < 99.1 && w.reachable_pct > 99);
  const d = make('d.json', Date.parse('2027-01-10T23:59:00Z')); d.u.open(); d.run(30_000); const e = make('d.json', Date.parse('2027-01-11T00:01:00Z')); e.u.open(); const r = e.u.report(); assert.deepEqual(r.days.map((x) => [x.day, x.unanswered_seconds, x.held_seconds, x.open_seconds]), [['2027-01-11', 35, 25, 0], ['2027-01-10', 30, 0, 30]]);
});
await proof('strict: the worse share counts, nothing is rounded up to the target, nothing is called met before 30 days, a missed target says so', () => {
  const full = { open: DAY, closed: 0, unanswered: 0, stalled: 0, starts: 1, asked: 100_000, failed: 0, behind: 3 }, book = (n, over = {}) => ({ v: 1, since: T - n * DAY, mark: T, days: Object.fromEntries(Array.from({ length: n }, (_, i) => [new Date(T - i * DAY).toISOString().slice(0, 10), { ...full, ...(i ? {} : over) }])) }), w30 = (b) => U.uptimeOf(b, T).windows[2];
  assert.equal(w30(book(12)).target_met, 'too early'); assert.equal(w30(book(12)).availability_pct, 100); assert.equal(w30(book(30)).target_met, true); assert.equal(w30(book(30)).calls_source_silent, 90);
  const bad = w30(book(30, { failed: 301 })); assert.equal(bad.answered_pct, 99.9899); assert.equal(bad.availability_pct, 99.9899); assert.equal(bad.reachable_pct, 100); assert.equal(bad.target_met, false); assert.equal(w30(book(30, { failed: 300 })).target_met, true);
  const gone = w30(book(30, { open: DAY - 300_000, closed: 300_000, unanswered: 275_000 })); assert.equal(gone.target_met, false); assert.equal(gone.budget_seconds, 259); assert.equal(gone.seconds_unanswered, 275); assert.equal(U.uptimeOf(book(30), T).windows[0].target_met, undefined);
  const none = U.uptimeOf(null, T); assert.equal(none.since, null); assert.equal(none.windows[2].availability_pct, null); assert.equal(none.windows[2].target_met, 'too early');
});
await proof('only calls at the doors of the gateway count, never our own; a source that keeps silent is shown beside it; an unreadable file starts a new book and a foreign one brings in nothing', () => {
  const a = make('c.json', T); a.u.open(); const say = (p, s, own) => a.u.answered(p, s, { own }); say('/mcp', 200); say('/mcp/gateway', 500); say('/api/v1/discover', 503); say('/a2a', 404); say('/r/https://example.com', 502); say('/read', 504); say('/earn', 500); say('/rules', 500); say('/mcp', 500, true); a.run(5000);
  const w = a.u.report().windows[0]; assert.deepEqual([w.calls, w.calls_failed, w.calls_source_silent], [6, 2, 2]);
  writeFileSync(join(dir, 'x.json'), '{"v":1,"since":'); const x = make('x.json', T); x.u.open(); assert.equal(x.u.report().since, new Date(T).toISOString()); assert.equal(U.bookFrom('{"v":2}'), null); assert.deepEqual(U.bookFrom(JSON.stringify({ v: 1, since: 1, mark: 2, days: { '2027-01-01': { open: 5, closed: -1, starts: 'x', extra: 9 }, evil: {} } })).days, { '2027-01-01': { open: 5, closed: 0, unanswered: 0, stalled: 0, starts: 0, asked: 0, failed: 0, behind: 0 } });
  const l = make('l.json', T); l.u.open(); l.run(5000); l.to(l.now + 14_000); l.u.mark(); assert.equal(l.u.report().windows[0].seconds_stalled, 9); const many = make('m.json', T); many.u.open(); many.run(110 * DAY, DAY / 2); assert.ok(Object.keys(JSON.parse(readFileSync(join(dir, 'm.json'), 'utf8')).days).length <= U.UPTIME.keepDays);
});
await proof('the door: /uptime as a page and as data, in the sitemap, known by its name; a node that measures nothing says so; package.json runs this proof', async () => {
  const { ask } = await nodeOf(), p = await ask('/uptime', { accept: 'text/html' }), j = await ask('/uptime.json'); assert.equal(p.s, 200); assert.match(p.x, /has not begun on this node/); assert.equal(j.j.target_pct, 99.99); assert.equal(j.j.since, null); assert.match((await ask('/sitemaps/hubs.xml')).x, /\/uptime</);
  assert.match(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:uptime'] || '', /uptime-proof/);
});
await proof('the real server: a call is counted, ours is not; killed and started again, stopped in order and started again, the time between stands in the report', async () => {
  const state = join(dir, 'node'), port = await new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
  const up = async () => { const c = spawn(process.execPath, [join(ROOT, 'serve.mjs'), String(port)], { cwd: ROOT, env: { PATH: process.env.PATH, HOME: process.env.HOME, MARE_STATE: state, MARE_BOOKS: 'off', MARE_CREW: 'off', MARE_BRIDGE: 'off', MARE_RECEIPTS: 'off', MARE_DOCK: 'off', MARE_PAYOUT: 'off', MARE_SONAR_BENCH: 'off', MARE_WAYS: 'off', MARE_POSEIDON_BEAT: 'off', MARE_ECHO: 'off', MARE_KNOWN: 'off' }, stdio: ['ignore', 'pipe', 'pipe'] }); process.on('exit', () => c.kill('SIGKILL')); let log = ''; c.stdout.on('data', (d) => { log += d; }); c.stderr.on('data', (d) => { log += d; }); for (let i = 0; i < 300 && !/Mare Liberum on/.test(log); i++) await sleep(100); assert.match(log, /Mare Liberum on/, log.slice(-400)); return { end: async (sig) => { c.kill(sig); await once(c, 'exit'); } }; };
  const get = async (p, ua = 'proof-agent/1.0') => (await netFetch(`http://127.0.0.1:${port}${p}`, { headers: { 'user-agent': ua } })).json();
  (await import('node:fs')).mkdirSync(state); let s = await up(); await get('/api/v1/health'); await get('/api/v1/health', 'MareLiberum-session/1.0'); await get('/earn.json'); let r = await get('/uptime.json'); assert.equal(r.windows[0].calls, 1); assert.equal(r.windows[0].starts, 1); assert.equal(r.windows[0].seconds_held, 0);
  await sleep(5600); await s.end('SIGKILL'); await sleep(3000); s = await up(); r = await get('/uptime.json'); assert.equal(r.windows[0].starts, 2); assert.ok(r.windows[0].seconds_held >= 3, JSON.stringify(r.windows[0])); assert.equal(r.windows[0].calls, 1, 'the mark before the end kept the call'); const held = r.windows[0].seconds_held;
  await s.end('SIGTERM'); const mark = JSON.parse(readFileSync(join(state, 'uptime.json'), 'utf8')).mark; assert.ok(Date.now() - mark < 8000); await sleep(1500); s = await up(); r = await get('/uptime.json'); assert.equal(r.windows[0].starts, 3); assert.ok(r.windows[0].seconds_held > held); assert.equal(r.windows[0].seconds_unanswered, 0); await s.end('SIGKILL');
});
await finish('uptime-proof.mjs', [
  ['the time closed is forgotten', 'node/uptime.mjs', "lay('closed', book.mark, t); if", 'if'],
  ['everything closed counts as held', 'node/uptime.mjs', "if (t - book.mark > c.heldMs) lay('unanswered', book.mark, t - c.heldMs);", ''],
  ['the better share is shown', 'node/uptime.mjs', '.sort((a, b) => a - b)[0]', '.sort((a, b) => b - a)[0]'],
  ['rounded up to the target', 'node/uptime.mjs', 'Math.floor((part / whole) * 1e6) / 1e4', 'Math.round((part / whole) * 1e4) / 1e2'],
  ['met after a week', 'node/uptime.mjs', "!enough ? 'too early' : ", ''],
  ['our own calls are counted', 'node/uptime.mjs', 'if (!book || own || ', 'if (!book || '],
  ['the source is blamed on nobody', 'node/uptime.mjs', 'd.behind++', 'd.behind'],
  ['the server never says it is open', 'serve.mjs', 'ours.uptime?.open(); ', ''],
  ['the server counts itself', 'serve.mjs', "/^MareLiberum-/.test(String(ua || ''))", 'false'],
]);
