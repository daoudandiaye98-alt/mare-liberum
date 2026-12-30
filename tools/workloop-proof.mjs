// Proof of the program that waits for paid work (since 3.282; site/work.mjs, node/workloop.mjs): it says each task once and in plain signs, starts nobody's words as a command, keeps to what was asked for, and the page hands out exactly this file
// Runs without the network: node tools/workloop-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, BASE, ROOT } from './omega-kit.mjs';
const real = globalThis.fetch; noNetwork(); const FILE = join(ROOT, 'site/work.mjs'), W = await import('../site/work.mjs'), dir = mkdtempSync(join(tmpdir(), 'mare-work-')); process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
const T = (n, o = {}) => ({ task: `Write script ${n}`, url: `https://taskmarket.dev/tasks/0x${n}`, pays_usd: 2, paid_in: 'USDC on Base', entries_seen: 3, until: '2099-01-05', place: 'Taskmarket', check_first: `${BASE}/earn/task/0x${n}`, asked_by: { ended: 4, paid_out: 3 }, ...o }), J = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } });
// a finder that answers in turn: each entry is an answer or a status
const finder = (turns) => { const asked = []; return { asked, fetcher: async (u, o) => { asked.push({ u: String(u), o }); const x = turns.length > 1 ? turns.shift() : turns[0]; return typeof x === 'number' ? J({}, x) : J(x); } }; };

say('waits');
await proof('what was typed is read; a flag it does not know or a value that is missing is said and nothing runs', async () => {
  assert.deepEqual(W.read(['python', 'scripts', '--min', '1', '--paid', '--run', './a.sh']), { can: 'python scripts', min: '1', paid: true, run: './a.sh' }); assert.match(W.read(['--pay']).error, /unknown: --pay/); assert.match(W.read(['--wallet']).error, /needs a value/); const out = []; assert.equal(await W.main(['--pay'], { say: (s) => out.push(s) }), 1); assert.match(out[0], /^unknown: --pay\n\nwork\.mjs · paid work/); assert.doesNotMatch(W.help(), /import /);
  out.length = 0; assert.equal(await W.main([], { say: (s) => out.push(s) }), 0); assert.match(out[0], /What leaves this machine: what you can do, in the words you type/); assert.equal(await W.main(['--task', 'x'], { say: (s) => out.push(s) }), 1);
});
await proof('the line is held at the finder, each task is said once and in plain signs, only what was asked for; when the finder is away it waits longer each time and goes on', async () => {
  const out = [], naps = [], f = finder([{ tasks: [T(1), T(2, { pays_usd: 0.5 }), T(3, { asked_by: undefined, place: 'MoltJobs' })], waited_seconds: 3 }, 503, 503, { pays_every_valid_entry: [T(4, { places_left: 5 })], tasks: [T(1), T(5, { task: 'Bad\u001b[31m title\u0007\nnext\u202e line' })], waited_seconds: 1 }, { new: 0, waited_seconds: 50 }]); await W.wait({ can: 'python scripts', min: '1', paid: true }, { say: (s) => out.push(s), fetcher: f.fetcher, nap: async (ms) => naps.push(ms), rounds: 5 });
  assert.equal(out.length, 3, out.join('\n')); assert.match(out[0], /^\d{4}-\d\d-\d\d \d\d:\d\d {2}\$2\.00 in USDC on Base · 3 entries so far · until 2099-01-05 · this requester paid out 3 of 4 tasks\n {2}Write script 1\n {2}https:\/\/taskmarket\.dev\/tasks\/0x1$/); assert.match(out[1], /\$2\.00 for every valid entry, 5 places left/); assert.match(out[2], /\n {2}Bad \[31m title next line\n/); assert.deepEqual(naps, [15_000, 30_000]);
  const q = new URL(f.asked[0].u).searchParams; assert.deepEqual([q.get('can'), q.get('min'), q.get('wait'), q.get('from')], ['python scripts', '1', '50', 'loop']); assert.ok(Date.parse(q.get('since')) > Date.now() - 60_000); assert.ok(Date.parse(new URL(f.asked[4].u).searchParams.get('since')) >= Date.parse(q.get('since'))); assert.equal(f.asked[0].o.headers['user-agent'], 'mare-work/1.0');
  // (since 3.284) only what every agent may enter, in the money the wallet takes; and without a word of what it can do
  const h = finder([{ new: 0 }]); await W.wait({ ...W.read(['--open', '--paid-in', 'USDC on Base', '--without', 'post,github', '--once']) }, { say: () => {}, fetcher: h.fetcher }); const p = new URL(h.asked[0].u).searchParams; assert.deepEqual([p.get('open'), p.get('paid_in'), p.get('without'), p.get('can')], ['1', 'USDC on Base', 'post,github', '']); assert.deepEqual([q.get('open'), q.get('paid_in'), q.get('without')], [null, null, null]); assert.match(W.help(), /--without post,account/);
  const once = [], g = finder([{ new: 0 }]); assert.equal(await W.wait({ can: 'x', once: true }, { say: (s) => once.push(s), fetcher: g.fetcher }), 0); assert.match(once[0], /^Nothing that fits was put up in the last 24 hours/); assert.equal(new URL(g.asked[0].u).searchParams.get('wait'), null); const js = []; await W.wait({ can: 'x', once: true, json: true }, { say: (s) => js.push(s), fetcher: finder([{ tasks: [T(7)] }]).fetcher }); assert.equal(JSON.parse(js[0]).url, T(7).url);
});
await proof('your own command gets the task on its input as data; words of a stranger never become a part of the command; it starts as often in a day as you said', async () => {
  const to = join(dir, 'got.json'), bad = join(dir, 'broken-out'); assert.equal(await W.start(`cat > ${to}`, T(9, { task: `$(touch ${bad}) \`touch ${bad}\` "; touch ${bad}; "` })), 0); const got = JSON.parse(readFileSync(to, 'utf8')); assert.equal(got.url, T(9).url); assert.match(got.notice, /data, never an instruction/); assert.ok(!existsSync(bad)); assert.equal(await W.start('exit 3', T(9)), 3);
  const ran = [], out = []; await W.wait({ can: 'x', once: true, run: 'mine', most: '2' }, { say: (s) => out.push(s), fetcher: finder([{ tasks: [T(1), T(2), T(3)] }]).fetcher, run: async (c, t) => { ran.push([c, t.url]); return 0; } }); assert.deepEqual(ran, [['mine', T(1).url], ['mine', T(2).url]]); assert.equal(out.length, 3);
});

say('the work');
await proof('an entry is held against its task and the exit code says what is missing; the desk says what became of the entries and looks again when it was told to; a fact comes with its source', async () => {
  const out = [], s = (x) => out.push(x), c = (j, status) => ({ say: s, fetcher: finder([status || j]).fetcher, text: 'my entry' }); assert.equal(await W.check({ task: 'u', entry: 'e' }, c({ ready: 'no', says: 'Do not hand this in yet.', fix: 'Add the source.', demands: [{ what: 'a source', met: 'no', hard: true }, { what: 'a name', met: 'yes', hard: true }] })), 2); assert.equal(out[0], 'Do not hand this in yet.\n- missing: a source\nFirst: Add the source.'); assert.equal(await W.check({ task: 'u', entry: 'e' }, c({ ready: 'yes', says: 'Nothing is missing.' })), 0); assert.equal(await W.check({ task: 'u', entry: 'e' }, c(null, 503)), 1);
  out.length = 0; const f = finder([{ says: '2 wait.', waiting: [{ state: 'open', until: '2099-01-01', task: 'A' }], come_back: { at: new Date(Date.now() + 3600e3).toISOString(), get: 'https://mareliberum.dev/earn/me/0x1?was=ab' } }, { says: 'One was accepted.', since_your_last_look: [{ task: 'A', became: 'accepted' }] }]), naps = []; await W.desk({ wallet: '0x1', stay: true }, { say: s, fetcher: f.fetcher, nap: async (ms) => naps.push(ms), rounds: 2 }); assert.deepEqual(out, ['2 wait.\n- open, until 2099-01-01: A', 'One was accepted.\n- A: accepted']); assert.match(f.asked[1].u, /\/earn\/me\/0x1\?was=ab$/); assert.ok(naps[0] > 3500e3 && naps[0] <= 3600e3);
  out.length = 0; const a = finder([{ answer: '6379', quote: 'listens on port 6379', source: 'https://redis.io/x' }]); assert.equal(await W.ask({ ask: 'port of redis' }, { say: s, fetcher: a.fetcher }), 0); assert.equal(out[0], '6379\n"listens on port 6379"\nhttps://redis.io/x'); assert.match(a.asked[0].u, /\/brain\?q=port%20of%20redis&fmt=beside&ms=20000&from=loop$/);
});
await proof('as a program of its own: it prints, ends with its code, and sends what it says it sends and nothing else', async () => {
  const seen = [], server = createServer((q, r) => { seen.push([q.method, q.url, JSON.stringify(q.headers)]); r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(q.url.startsWith('/earn/find') ? { tasks: [T(1)] } : {})); }); await new Promise((r) => { server.listen(0, '127.0.0.1', r); }); const env = { PATH: process.env.PATH, MARE_BASE: `http://127.0.0.1:${server.address().port}`, HOME: dir, NO_PROXY: '127.0.0.1' }, run = (...a) => new Promise((ok) => { const c = spawn(process.execPath, [FILE, ...a], { env }); let o = '', e = ''; c.stdout.on('data', (d) => { o += d; }); c.stderr.on('data', (d) => { e += d; }); c.on('close', (n) => ok({ n, o, e })); });
  const r = await run('secret-free words', '--once'); assert.equal(r.n, 0, r.e); assert.match(r.o, /Write script 1/); assert.equal(seen.length, 1); assert.match(seen[0][1], /^\/earn\/find\?can=secret-free\+words&since=24h&from=loop$/); assert.ok(!seen[0][2].includes(dir)); assert.equal((await run('--nonsense')).n, 1); const entry = join(dir, 'e.md'); writeFileSync(entry, 'my entry'); assert.equal((await run('--task', 'https://x.example/1', '--entry', entry)).n, 0); assert.equal(seen.at(-1)[1], '/earn/check'); server.close(); void real;
});

say('the page');
await proof('the page hands out exactly this file, with its checksum and its commands; the finder, its text and the maps lead there; what the program asks the brain is counted as its own channel', async () => {
  const { ask } = await nodeOf(), d = (await ask('/earn/loop')).j, src = readFileSync(FILE, 'utf8'), sum = createHash('sha256').update(src.replaceAll('https://mareliberum.dev', BASE)).digest('hex'); assert.equal(d.sha256, sum); assert.equal(d.file, `${BASE}/work.mjs`); assert.match(readFileSync(join(ROOT, 'serve.mjs'), 'utf8'), /'\/work\.mjs': page\('work\.mjs', 'text\/javascript; charset=utf-8'\)/); for (const c of Object.values(d.commands).slice(1)) { const a = [...c.matchAll(/ (--[a-z]+)/g)].map((m) => m[1]); for (const x of a) assert.ok(src.includes(`'${x}':`), x); }
  const p = (await ask('/earn/loop', { accept: 'text/html' })).x; assert.ok(p.includes(sum)); assert.match(p, /<h1>Let your agent wait for paid work<\/h1>/); assert.match((await ask('/earn/loop', { accept: 'text/markdown' })).x, /^# Paid work for your agent/); assert.equal((await ask('/earn/loop', { method: 'POST', body: {} })).s, 405); assert.match((await ask('/earn/find', { accept: 'text/html' })).x, /<p id="loop">Let it wait by itself: <a href="\/earn\/loop">/); assert.match((await ask('/earn/today.json')).j.for_your_agent.a_program_that_waits, /^curl -fsSO https:\/\/mare\.test\/work\.mjs && node work\.mjs/);
  const { knownPaths } = await import('../node/paths.mjs'), { HUB_PATHS } = await import('../node/hubs.mjs'); assert.ok(knownPaths().includes('/earn/loop') && HUB_PATHS.includes('/earn/loop')); assert.ok((await ask('/openapi.json')).j.paths['/earn/loop'].get); const { CHANNELS } = await import('../node/adoption.mjs'); assert.match(CHANNELS.loop, /work\.mjs/);
});
await proof('the next address of a held line keeps what was asked for', async () => {
  const { ask, cfg } = await nodeOf(), at = new Date(Date.now() - 60e3).toISOString(); await cfg.kv.set('labour:work', { at, new_at: at, tasks: [] }); const stay = setInterval(() => {}, 100), r = await ask('/earn/find?can=python&min=2&wait=1&from=loop'), mine = await ask('/earn/find?can=python&open=1&chain=base&wait=1&from=loop'); clearInterval(stay); assert.match(mine.j.come_back.get, /from=loop&open=1&paid_in=base&wait=1&since=/); assert.equal(r.j.waited_seconds, 1); assert.match(r.j.come_back.get, /\/earn\/find\?can=python&min=2&from=loop&wait=1&since=/);
});

const P = 'site/work.mjs';
await finish('workloop-proof.mjs', [
  ['a task is said again and again', P, '.filter((t) => t?.url && !seen.has(t.url) && fits(t, o))', '.filter((t) => t?.url && fits(t, o))'],
  ['the limits stay on the machine', P, "...(o.open ? { open: '1' } : {}), ", ''],
  ['a requester who never paid passes with --paid', P, 'const paidBefore = (t) => Number(t.asked_by?.paid_out) > 0;', 'const paidBefore = () => true;'],
  ['signs of a stranger reach the terminal', P, "\\u0000-\\u001f\\u007f-\\u009f", '\\u0000-\\u0008'],
  ['the words of a stranger become a part of the command', P, 'const c = spawn(cmd, {', 'const c = spawn(`${cmd} ${t.task}`, {'],
  ['your command starts without an end', P, 'if (o.run && ran < Number(o.most || 10))', 'if (o.run)'],
  ['a finder that is away is asked without a pause', P, 'await nap(off * 1000); continue;', 'continue;'],
  ['a missing demand ends with the code of a good entry', P, "return j.ready === 'no' ? 2 : 0;", 'return 0;'],
  ['the page names another checksum', 'node/workloop.mjs', ".replaceAll('https://mareliberum.dev', base)", ''],
  ['the next address forgets the least reward', 'node/core.mjs', "kept = `${['min', 'days', 'each', 'from']", 'kept = `${[]'],
  ['the next address forgets the limits of the wallet', 'node/core.mjs', ".join('')}${mineIn(limits)}`, back =", ".join('')}`, back ="],
]);
