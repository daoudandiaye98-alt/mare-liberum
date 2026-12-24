// Mare Liberum · proof of the signals of the sonar (node/sonar.mjs outcome, node/sonarquiet.mjs, node/sonarodds.mjs, node/sonardoor.mjs), since 3.248
//   a word    opening /worked or /failed moves nothing: fifty links followed change no number; the sum of the ticket in the address counts in one
//             call, so does a POST and the tool; the address on the ticket has a blank where the sum goes, so that no link carries it
//   a guess   the same goal again from the same network within ten minutes: probably not enough; an answer and no return: probably enough; what is
//             no signal (the way first and then its answer, a client trying twice, a moving thing looked at again, a place that merely opened) is none
//   apart     guesses stand under "likely", words of agents under "reported", and no guess moves a way
//   private   no goal, no word of it and no network stands in memory or in the store; at midnight nothing can be compared any more
//   odds      each place that was tried counts by its kind and way; a ticket names them from twenty cases on, with the number; own calls nowhere
// Negative controls at the end. No network. node tools/sonarsignal-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
globalThis.fetch = async (u) => { throw new Error(`no network in this proof: ${String(u?.url ?? u).slice(0, 80)}`); };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), BASE = 'https://mare-node.com';
const { createSonar, compactTicket, sonarMcp } = await import('../node/sonar.mjs'), { createQuiet, QUIET } = await import('../node/sonarquiet.mjs'), { createOdds, ODDS, atLeast } = await import('../node/sonarodds.mjs'), { createOpener } = await import('../node/sonaropen.mjs'), { reportOf } = await import('../node/follower.mjs'), { specText } = await import('../node/sonardoor.mjs'), { memoryKv } = await import('../node/flow.mjs');
let passed = 0, failed = 0; const proof = async (name, f) => { try { await f(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const tick = () => new Promise((r) => { setTimeout(r, 5); }), fill = (t, how) => t.report[how].replace('{sum}', t.report.sum);
const YEAR = new Date().getUTCFullYear();   // the year that runs is no other question; written out, the proof would have ended with 2026
function world(o = {}) {
  let t = Date.parse('2026-12-19T15:00:00Z'); const store = new Map(), kv = { get: async (k) => store.get(k) ?? null, set: async (k, v) => { store.set(k, JSON.parse(JSON.stringify(v))); } }, said = []; let stage = 'answered', trail = null;
  const s = createSonar({ base: BASE, kv, now: () => t, think: async (q) => ({ topics: [{ id: 'code' }], doors: [{ id: /tokyo|weather/i.test(q) ? 'wttr' : 'exact-npm', for: 'exact', name: 'place', to: 'https://registry.npmjs.org/react/latest' }, { id: 'github-issues', name: 'issues', to: 'https://api.github.com/search/issues?q=x', returns: 'issues' }] }), report: async (...a) => { said.push(a.slice(0, 3)); return true; }, open: o.open || (async () => ({ trail: trail || [['exact-npm', stage]], step: 1, name: 'place', endpoint: 'https://registry.npmjs.org/react/latest', stage, text: 'x' })) });
  return { s, store, said, pass: (ms) => { t += ms; }, gives: (x, tr = null) => { stage = x; trail = tr; }, ask: async (goal, net = 'n1', opens = true, more = {}) => { const c = { net, opens, ...more }, { ticket } = await s.resolve({ goal }, c); if (opens) await s.open(ticket, c); return ticket; }, likely: async () => { await tick(); const { enough, not_enough } = (await s.stats()).likely; await tick(); const l = (await s.stats()).likely; return [l.enough ?? enough, l.not_enough ?? not_enough]; } };
}

console.log('a word');
await proof('the ticket names two addresses with a blank and the sum beside them; the short form the same; a program that fills nothing in opens an address that counts nothing', async () => {
  const w = world(), t = await w.ask('latest version of react'); assert.match(t.report.worked, /\/sonar_[a-f0-9]{20}\/worked\?sum=\{sum\}$/); assert.match(t.report.failed, /\/failed\?sum=\{sum\}$/); assert.match(t.report.sum, /^[a-f0-9]{6}$/); assert.ok(!t.report.worked.includes(t.report.sum)); const c = compactTicket(t); assert.equal(c.report, t.report.worked); assert.equal(c.sum, t.report.sum);
  for (const sum of [undefined, '', '{sum}', '%7Bsum%7D', '000000x', 'abc']) { const r = await w.s.outcome(t.route_id, { ok: false, seen: true, sum }, { net: 'a' }); assert.equal(r.counted, 0); assert.match(r.confirm.post, /\/failed$/); assert.match(r.note, /Nothing is counted/); assert.ok(!JSON.stringify(r).includes(t.report.sum), 'the sum is not given away'); } assert.deepEqual(w.said, []);
  assert.equal((await w.s.outcome(t.route_id, { ok: true, seen: true, sum: t.report.sum.toUpperCase(), step: 1 }, { net: 'a' })).counted, 1); assert.deepEqual(w.said, [['door', 'exact-npm', true]]); const other = await world().ask('latest version of react'); assert.equal((await w.s.outcome(t.route_id, { ok: false, seen: true, sum: other.report.sum }, { net: 'b' })).counted, 0, 'the sum of another ticket');
});
const dir = mkdtempSync(join(tmpdir(), 'mare-signal-')); writeFileSync(join(dir, 'sea.tsv'), ''); const { handle } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), db = createMem({ file: join(dir, 'sea.tsv'), base: BASE }), KV = memoryKv();
const node = async (path, { method = 'GET', body, accept = 'application/json', ip = '203.0.113.9', ua = 'some-agent/1.0', type = 'application/json' } = {}) => { const r = await handle(new Request(BASE + path, { method, headers: { accept, 'user-agent': ua, 'x-forwarded-for': ip, 'content-type': type }, ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) }), db, { base: BASE, kv: KV }), x = await r.text(); let j = null; try { j = JSON.parse(x); } catch {} return { s: r.status, x, j }; };
await proof('on the whole node fifty followed links change no number, of one network or of fifty; one address with the sum counts once, also for a program that can only open addresses', async () => {
  const t = (await node('/api/v1/sonar?goal=latest+version+of+react')).j, at = (u) => u.slice(BASE.length), nums = async () => { const s = (await node('/sonar/stats.json')).j; return [s.reported.worked, s.reported.failed, s.today.worked, s.today.failed]; }, zero = await nums(); const bare = at(t.report.worked).replace('?sum={sum}', '');
  for (let i = 0; i < 50; i++) { const r = await node(i % 2 ? bare : bare.replace('worked', 'failed'), { ip: i < 25 ? `198.51.100.${i + 1}` : '198.51.100.200', method: i % 7 === 6 ? 'HEAD' : 'GET' }); assert.ok(!r.j?.outcome && !(r.j?.counted > 0), r.x); } const raw = await node(at(t.report.worked), { ip: '198.51.100.90' }); assert.equal(raw.j.counted, 0, 'the address as it stands, blank and all'); assert.deepEqual(await nums(), zero);
  assert.equal((await node(`${bare}?sum=${t.report.sum}`, { method: 'HEAD', ip: '198.51.100.91' })).s, 200); assert.deepEqual(await nums(), zero, 'a HEAD is never a word');
  const r = await node(at(fill(t, 'worked')), { ip: '198.51.100.92' }); assert.equal(r.j.counted, 1); assert.equal(r.j.outcome, 'worked'); assert.equal((await node(at(fill(t, 'worked')), { ip: '198.51.100.92' })).j.counted, 0); assert.deepEqual(await nums(), [zero[0] + 1, zero[1], zero[2] + 1, zero[3]]);
  const p = await node(bare.replace('worked', 'failed'), { method: 'POST', ip: '198.51.100.93' }); assert.equal(p.j.counted, 1, 'a POST needs no sum'); const o = await node('/api/v1/sonar/outcome', { method: 'POST', body: { route_id: t.route_id, ok: true, step: 1 }, ip: '198.51.100.94' }); assert.equal(o.j.counted, 1); const m = await node('/mcp/sonar', { method: 'POST', ip: '198.51.100.95', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'sonar', arguments: { report: { route_id: t.route_id, worked: false } } } } }); assert.match(m.j.result.content[0].text, /"counted":1/);
});
await proof('a person in a browser sees one button that posts, and thanks after it; the sum in an address is no link followed, the bare address still is', async () => {
  const t = (await node('/api/v1/sonar?goal=latest+version+of+vue')).j, bare = t.report.failed.slice(BASE.length).replace('?sum={sum}', ''), h = await node(bare, { accept: 'text/html', ip: '198.51.100.100' }); assert.equal(h.s, 200); assert.match(h.x, new RegExp(`<form method="post" action="${bare}">`)); assert.match(h.x, /counted nothing/); assert.match(h.x, /noindex/); assert.ok(!h.x.includes(t.report.sum)); const ok = await node(bare, { method: 'POST', body: '', type: 'application/x-www-form-urlencoded', accept: 'text/html', ip: '198.51.100.100' }); assert.match(ok.x, /Thank you/);
  const id = t.route_id; assert.equal(reportOf(`/api/v1/sonar/${id}/worked`, new URLSearchParams('sum=abc123')), null); assert.deepEqual(reportOf(`/api/v1/sonar/${id}/worked`, new URLSearchParams('')), { about: `/api/v1/sonar/${id}`, ok: true }); assert.deepEqual(reportOf(`/api/v1/sonar/${id}/worked`, new URLSearchParams('sum={sum}')), { about: `/api/v1/sonar/${id}`, ok: true }); assert.deepEqual(reportOf('/d/exact-npm/failed', new URLSearchParams('sum=abc123')), { about: '/d/exact-npm', ok: false }, 'only the sonar has sums');
  const api = (await node('/openapi.json')).j.paths['/api/v1/sonar/{route_id}/{outcome}'].get.parameters; assert.ok(api.some((x) => x.name === 'sum')); assert.match(specText(BASE), /worked\?sum=\{sum\}/); for (const f of ['skills/mare-sonar/SKILL.md', 'skills/find-the-best-route/SKILL.md']) assert.match(readFileSync(join(ROOT, f), 'utf8'), /`\{sum\}` replaced by/, f);
});
rmSync(dir, { recursive: true, force: true });

console.log('a guess');
await proof('asked again within ten minutes, in the same or nearly the same words: the first way was probably not enough; not asked again and answered: probably enough; nobody reported anything, and no way moved', async () => {
  const w = world(); await w.ask('VAT rate France'); w.pass(60_000); await w.ask(`France VAT rate ${YEAR}`); assert.deepEqual(await w.likely(), [0, 1]); w.pass(QUIET.ms + 1000); assert.deepEqual(await w.likely(), [1, 1], 'the second held'); assert.deepEqual(w.said, []); const s = await w.s.stats(); assert.deepEqual([s.reported.worked, s.reported.failed], [0, 0]); assert.match(s.likely.what, /guesses, never reports/); assert.ok(!('likely' in s.reported));
  const a = world(); await a.ask('VAT rate France'); a.pass(QUIET.ms + 1000); await a.ask('VAT rate France'); assert.deepEqual(await a.likely(), [1, 0], 'after ten minutes it is a new question'); const b = world(); await b.ask('VAT rate France', 'n1'); await b.ask('VAT rate France', 'n2'); b.pass(60_000); assert.deepEqual(await b.likely(), [0, 0], 'another network');
});
await proof('what is no signal is none: a place that merely opened and no return, the way first and then its answer, a client trying twice, the weather looked at again, another number, another country, a crawler and the sea itself', async () => {
  const quietly = async (f, want = [0, 0]) => { const w = world(); await f(w); w.pass(QUIET.ms + 1000); assert.deepEqual(await w.likely(), want); };
  await quietly(async (w) => { w.gives('opened'); await w.ask('VAT rate France'); }); await quietly(async (w) => { await w.ask('VAT rate France', 'n1', false); }); await quietly(async (w) => { await w.ask('VAT rate France', 'n1', false); w.pass(20_000); await w.ask('VAT rate France'); }, [1, 0]); await quietly(async (w) => { await w.ask('VAT rate France'); w.pass(1500); await w.ask('VAT rate France'); }, [1, 0]);
  await quietly(async (w) => { await w.ask('weather in Tokyo'); w.pass(120_000); await w.ask('weather in Tokyo'); }, [1, 0]); await quietly(async (w) => { await w.ask('gdp of France 2020'); w.pass(60_000); await w.ask('gdp of France 2021'); }, [2, 0]); await quietly(async (w) => { await w.ask('population of Kenya'); w.pass(60_000); await w.ask('population of Ghana'); }, [2, 0]);
  await quietly(async (w) => { for (const more of [{ own: true }, { quiet: true }]) { await w.ask('VAT rate France', 'n1', true, more); w.pass(30_000); await w.ask('VAT rate France', 'n1', true, more); } }); await quietly(async (w) => { const t = await w.ask('VAT rate France'); await w.s.outcome(t.route_id, { ok: true }, { net: 'n1' }); }, [0, 0]);
});
await proof('no goal, no word of it and no network is kept: not in memory, not in the store; the marks differ from day to day, and at midnight what is open is closed', async () => {
  let day = 'a', t = 0; const told = [], q = createQuiet({ now: () => t, salt: () => day, tell: (...a) => told.push(a) }); q.asked('203.0.113.9|curl', 'remote jobs for Anna in Dakar', { route: 'r1', way: 'w', kind: 'k', opens: true }); q.opened('203.0.113.9|curl', 'r1', 'answered'); const one = q.kept(); for (const x of ['203.0', 'curl', 'anna', 'dakar', 'remote', 'jobs']) assert.ok(!one.toLowerCase().includes(x), x); assert.equal(q.size(), 1); day = 'b'; q.asked('203.0.113.9|curl', 'remote jobs for Anna in Dakar', { route: 'r2', way: 'w', kind: 'k', opens: true }); assert.deepEqual(told, [['k', 'w', 'enough']], 'closed, not compared'); const two = q.kept(), marks = (x) => JSON.parse(x).flatMap(([n, l]) => [n, ...l.flatMap((e) => e.words)]); assert.ok(marks(two).every((m) => !marks(one).includes(m)), 'another salt'); t = QUIET.ms + 1; q.sweep(); assert.equal(q.size(), 0);
  for (let i = 0; i < 40; i++) q.asked('n', `goal number${i} word${i} thing${i}`, { route: `r${i}` }); assert.ok(q.size() <= QUIET.each); const w = world(); await w.ask('cheap trumpet lessons near Timbuktu'); w.pass(60_000); await w.ask('cheap trumpet lessons near Timbuktu'); await w.likely(); await w.s.flush(true); const all = JSON.stringify([...w.store]).toLowerCase(); for (const x of ['trumpet', 'timbuktu', 'lessons', 'n1']) assert.ok(!all.includes(x), x);
});

console.log('the odds');
await proof('each place that was tried counts by kind and way, with what it gave; a ticket names the odds from twenty cases on, with the number and the cautious bound; the numbers outlive a restart', async () => {
  const w = world(); w.gives('answered', [['exact-npm', 'opened'], ['search', 'answered']]); for (let i = 0; i < 18; i++) await w.ask('latest version of react', `a${i}`); w.pass(11 * 60_000); assert.equal((await w.ask('latest version of react', 'b')).steps[0].odds, undefined, 'too few'); w.gives('verified', [['exact-npm', 'verified']]); await w.ask('latest version of react', 'c'); w.pass(11 * 60_000);
  const t = await w.ask('latest version of react', 'd'); assert.deepEqual(t.steps[0].odds, { kind: 'package.version', answered: 1, of: 20, rate: 0.05, at_least: 0.009, verified: 1 }); assert.equal(compactTicket(t).steps[0].odds, 'answered 1 of 20'); assert.equal(atLeast(40, 41).toFixed(2), '0.87'); assert.equal(atLeast(0, 0), 0);
  const s = await w.s.stats(); assert.equal(s.solved.goals_opened, 21); assert.equal(s.solved.answered, 21); assert.equal(s.solved.rate, 1); assert.equal(s.solved.verified, 2); assert.equal(s.solved.by_kind[0].kind, 'package.version'); assert.ok(s.solved.by_kind[0].places_tried > 21, 'every place that was tried'); const again = createOdds({ kv: { get: async (k) => w.store.get(k) } }); assert.equal((await again.of('package.version', 'exact-npm')).of, 21); const few = createOdds({}); await few.seen('law.text', [['x', 'answered']]); assert.deepEqual(await few.kinds(), [], 'a kind with few cases stays out'); assert.equal(await few.of('law.text', 'x'), null);
});
await proof('the sea\'s own calls, its tests and crawlers are in no odds; a place that gave nothing counts as tried; the opener says what each way gave, and an agent never sees that list; guesses stand beside the odds, not in them', async () => {
  const w = world(); for (let i = 0; i < 25; i++) { await w.ask('latest version of react', 'x', true, { own: true }); await w.ask('latest version of react', 'x', true, { quiet: true }); } assert.equal((await w.s.stats()).solved.goals_opened, 0); assert.deepEqual((await w.s.stats()).solved.by_kind, []); assert.equal((await w.s.stats()).solved.rate, null); const { ticket } = await w.s.resolve({ goal: 'latest version of react' }, { net: 'x' }), o = await w.s.open(ticket, { net: 'x' }); assert.equal(o.trail, undefined);
  const step = (id, endpoint, o2 = {}) => ({ name: id, endpoint, protocol: 'http', evidence: { id }, ...o2 }), got = await createOpener({ base: BASE, fetch: async (u) => { if (u.includes('one.')) throw new Error('down'); return new Response(JSON.stringify(u.includes('two.') ? { name: 'VPN', text: 'tests' } : [{ country_name: 'France', note: 'The standard VAT rate in France is 20%' }]), { headers: { 'content-type': 'application/json' } }); } })({ goal: `VAT rate France ${YEAR}`, steps: [step('a', 'https://one.example.com/')], fallbacks: [step('b', 'https://two.example.com/', { for: 1, score: { serves: 0.8 } }), step('c', 'https://three.example.com/', { for: 1, score: { serves: 0.8 } })] }); assert.deepEqual(got.trail, [['a', 'nothing', 'https://one.example.com/'], ['b', 'opened', 'https://two.example.com/'], ['c', 'answered', 'https://three.example.com/']]);
  const b = createOdds({}); for (let i = 0; i < 20; i++) await b.seen('k', [['w', i % 2 ? 'nothing' : 'answered']]); await b.guessed('k', 'w', 'not_enough'); await b.guessed('k', 'w', 'enough'); const of = await b.of('k', 'w'); assert.deepEqual([of.answered, of.of], [10, 20]); for (let i = 0; i < ODDS.lines + 20; i++) await b.seen('k', [[`way${i}`, 'opened']]); assert.ok(await b.lines() <= ODDS.lines); assert.equal((await b.of('k', 'w')).of, 20, 'the line with the most cases stays');
});
await proof('the notices say it in both languages and in the protocol: ten minutes, memory only, never the goal; the word likely is never reported', async () => {
  const legal = readFileSync(join(ROOT, 'node/legal.mjs'), 'utf8'); assert.match(legal, /höchstens zehn Minuten und nur im Arbeitsspeicher gesalzene Kurzwerte/); assert.match(legal, /for at most ten minutes and in working memory only, salted short values/); assert.match(specText(BASE), /A guess is never called a report and moves nothing/); assert.match(specText(BASE), /at most ten minutes, in memory alone/); const r = await sonarMcp({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'sonar', arguments: { goal: 'latest version of react' } } }, { sonar: world().s, ctx: { net: 'm' } }); assert.ok(JSON.parse(r.result.content[0].text).sum);
});

console.log(`\n${passed} proofs held, ${failed} failed`);
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['opening an address counts', 'node/sonardoor.mjs', 'seen: !post, sum:', 'seen: false, sum:'],
    ['any sum will do', 'node/sonar.mjs', "if (a.seen && (!rec.c || String(a.sum ?? '').toLowerCase() !== rec.c))", 'if (a.seen && !a.sum)'],
    ['a HEAD is a word', 'node/sonardoor.mjs', "sum: o.method === 'GET' ? params.get('sum') : null", "sum: params.get('sum')"],
    ['the address carries its sum', 'node/sonar.mjs', 'worked: `${res}/worked?sum={sum}`', 'worked: `${res}/worked?sum=${sum}`'],
    ['the button does not post', 'node/sonardoor.mjs', '<form method="post"', '<form method="get"'],
    ['a moving thing looked at again is a complaint', 'node/sonarquiet.mjs', "looks = same && MOVES.test(kind || '')", 'looks = false'],
    ['the way and then its answer is a complaint', 'node/sonarquiet.mjs', 'goesOn = !was.opens && opens', 'goesOn = false'],
    ['a client trying twice is a complaint', 'node/sonarquiet.mjs', 't - was.t < QUIET.twiceMs', 'false'],
    ['another year is the same question', 'node/sonarquiet.mjs', 'if (a.figures !== b.figures) return 0;', ''],
    ['a place that merely opened was enough', 'node/sonarquiet.mjs', 'const settle = (e) => { if (HELD.test(e.stage || \'\'))', 'const settle = (e) => { if (e.stage)'],
    ['the words are kept', 'node/sonarquiet.mjs', 'words: words.map(short)', 'words'],
    ['a guess beside a word', 'node/sonar.mjs', 'hush.said(ctx.net, id); ', ''],
    ['the sea\'s own openings are odds', 'node/sonar.mjs', 'if (r && !ctx.own && !ctx.quiet) { const v = await book(), stage', 'if (r) { const v = await book(), stage'],
    ['odds from the first case', 'node/sonarodds.mjs', 'from: 20,', 'from: 1,'],
    ['what gave nothing is not counted', 'node/sonarodds.mjs', 'v[AT.tried]++; if', "if (stage !== 'nothing') v[AT.tried]++; if"],
    ['the list of tries is handed out', 'node/sonar.mjs', 'const { trail, proof, ...got } = (await late(h.open(t, ctx), 8000, null)) || {}', 'const got = (await late(h.open(t, ctx), 8000, null)) || {}, { trail, proof } = got'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-signal-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|goldmine|film)([\\/]|$)/.test(src) }); const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, () => to)); const r = spawnSync(process.execPath, [join(d2, 'tools/sonarsignal-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }), broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); } else { missed++; console.log(`  FAIL not caught: ${name}${r.status && !broke ? `\n${r.stderr.slice(0, 300)}` : ''}`); }
    } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`\n${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
