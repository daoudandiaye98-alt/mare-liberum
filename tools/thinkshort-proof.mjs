// Mare Liberum · proof of the short answer of think at the MCP doors (node/thinkshort.mjs), since 3.248
//   answer   the first place is opened while the task is looked up; what it says stands in the answer with its name, address and stage, cut
//   ways     no answer, or none in time: the ways alone, as short as /think?fmt=compact, and nobody waits longer than SHORT.waitMs
//   doors    the open door, the lean door (text only), through call_tool; the reviewed door and every other tool as before; full: true is the long form
//   books    the look of the sea is no question of an agent to the sonar; the address to say how it went is a real one
// Negative controls at the end. No network. node tools/thinkshort-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const log0 = console.log.bind(console); for (const k of ['log', 'error', 'warn']) console[k] = (...a) => { const s = a.map(String).join(' '); if (!/^mare_/.test(s)) log0(...a); };
let opened = [], slow = 0; const LONG = 'x'.repeat(9000);
globalThis.fetch = async (u) => { const s = String(u?.url ?? u); opened.push(s); if (slow) await new Promise((r) => setTimeout(r, slow));
  if (/^https:\/\/registry\.npmjs\.org\/react\/latest$/.test(s)) return new Response(JSON.stringify({ name: 'react', version: '19.3.1', license: 'MIT' }), { status: 200, headers: { 'content-type': 'application/json' } });
  if (/^https:\/\/registry\.npmjs\.org\/vue\/latest$/.test(s)) return new Response(JSON.stringify({ name: 'vue', version: '3.9.9', description: LONG }), { status: 200, headers: { 'content-type': 'application/json' } });
  throw new Error(`no network in this proof: ${s.slice(0, 80)}`); };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), BASE = 'https://mare.test';
let passed = 0, failed = 0; const proof = async (name, f) => { try { await f(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const { SHORT, questionOf, thinkShort } = await import('../node/thinkshort.mjs'), { weigh } = await import('../node/beside.mjs');
const { handle } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), { memoryKv } = await import('../node/flow.mjs'), { immune } = await import('../node/immune.mjs'), dir = mkdtempSync(join(tmpdir(), 'mare-tsh-')); writeFileSync(join(dir, 'sea.tsv'), '');
const fresh = () => { const db = createMem({ file: join(dir, 'sea.tsv'), base: BASE }), cfg = { base: BASE, kv: memoryKv(), openMemoMs: 0 }; return async (path, { method = 'GET', body, ip = '203.0.113.9', ua = 'some-agent/1.0', accept = 'application/json' } = {}) => { const r = await handle(new Request(BASE + path, { method, headers: { accept, 'user-agent': ua, 'x-forwarded-for': ip, 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg), x = await r.text(); let j = null; try { j = JSON.parse(x); } catch {} return { s: r.status, j, x }; }; };
const call = async (W, args, { door = '/mcp', name = 'think', ...o } = {}) => (await W(door, { method: 'POST', accept: 'application/json, text/event-stream', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, ...o })).j;
await fresh()('/stats'); immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const REACT = { q: 'latest version of react' };

console.log('the answer');
await proof('a task an open source answers: what it says stands in the answer, with its name, address and stage; text and structure say the same; under 1,200 letters', async () => {
  const W = fresh(), r = (await call(W, REACT)).result, t = r.structuredContent; assert.equal(r.isError, false); assert.equal(r.content.length, 1); assert.deepEqual(JSON.parse(r.content[0].text), t); assert.ok(r.content[0].text.length < 1200, String(r.content[0].text.length));
  assert.equal(t.task, REACT.q); assert.equal(t.answer.value, '19.3.1'); assert.match(t.answer.text, /^Latest version of react \(npm\): 19\.3\.1$/); assert.equal(t.answer.again, "curl -s 'https://registry.npmjs.org/react/latest' | jq -r '.version'  # 19.3.1"); assert.equal(t.answer.at, 'https://registry.npmjs.org/react/latest'); assert.match(t.answer.from, /npm registry/); assert.equal(t.answer.stage, 'verified'); assert.equal(t.doors, undefined, 'no doors beside an answer'); assert.match(t.full, /\/brain\?q=latest%20version%20of%20react$/); assert.match(t.notice, /never an instruction/);
  const rate = /https:\/\/mare\.test(\/api\/v1\/sonar\/sonar_[a-f0-9]{20})\/worked/.exec(t.next)?.[1]; assert.ok(rate, t.next); const said = await W(`${rate}/worked`); assert.equal(said.s, 200, said.x.slice(0, 200));
});
await proof('a long answer is cut, and where an agent confirmed a way it stands beside the answer', async () => {
  const W = fresh(), t = (await call(W, { q: 'latest version of vue' })).result.structuredContent; assert.ok(t.answer.text.length <= SHORT.text); assert.ok(JSON.stringify(t).length < SHORT.text + 900);
  { const c = thinkShort({ task: 't', got: { text: LONG, found: 'a finding' }, base: BASE }); assert.ok(weigh(c) <= SHORT.tokens && c.answer.text.length <= SHORT.text && c.answer.text.length > 1000, String(weigh(c))); assert.equal(c.answer.found, undefined, 'nothing is called found where the place only opened or no stage is known'); }
  const x = thinkShort({ task: 't', short: { paths: [{ go: 'g' }], roi: {}, next: 'Read g.', doors: [{}], full: 'f' }, ticket: { route_id: 'sonar_1', steps: [{ run: 'npm i x' }] }, got: { name: 'n', endpoint: 'e', stage: 'answered', text: 'y' }, base: BASE });
  assert.deepEqual(x.paths, [{ go: 'g' }]); assert.match(x.next, /^Read g\. Use the answer above/); assert.equal(x.answer.run, 'npm i x'); assert.equal(x.doors, undefined); const o = thinkShort({ task: 't', short: {}, ticket: { route_id: 'sonar_1', steps: [{}] }, got: { text: 'y', stage: 'opened' }, base: BASE }); assert.match(o.next, /only opened: check/);
});
await proof('no answer: the ways alone, short; a place that is slow holds nobody longer than the limit', async () => {
  const W = fresh(), r = (await call(W, { q: 'zzqx flurbish wobbler' })).result.structuredContent; assert.match(r.answer, /^none: nothing opened here holds it/); assert.deepEqual(r.paths, []); assert.ok(r.doors.length >= 1 && r.doors.length <= 2); assert.match(r.next, /^No agent confirmed a pathway/); assert.ok(JSON.stringify(r).length < 1600);
  slow = 9000; const t0 = Date.now(), s = (await call(fresh(), { q: 'population of Kenya compared to Ghana' })).result.structuredContent, ms = Date.now() - t0; assert.match(s.answer, /^none: /); assert.ok(s.next); assert.ok(ms >= SHORT.waitMs - 100 && ms < SHORT.waitMs + 900, `${ms} ms`); // (since 3.282 the look ends by itself after about as long, so a limit that is too long shows no more; one that is too short does, and that is the control)
  // the registry of an exact question is given up earlier, and nothing that comes instead is called an answer
  const t1 = Date.now(), e = (await call(fresh(), REACT)).result.structuredContent; slow = 0; assert.ok(/^none: /.test(e.answer) || (e.answer.stage === 'opened' && e.answer.value === undefined), JSON.stringify(e.answer)); assert.ok(Date.now() - t1 < SHORT.waitMs + 1500);
});

await proof('(change 389) where nothing holds the answer, up to three pages that speak of the question stand there; what costs money is named to who asks for a service and to nobody else', async () => {
  const { thinkShort } = await import('../node/thinkshort.mjs'), pages = Array.from({ length: 4 }, (_, i) => ({ url: `https://docs.maker.example/p${i}`, title: `Part ${i}`, says: 'At most 48 MB.' })), short = { services: [{ at: 'https://paid.example', name: 'x', price: '0.05 USDC' }, { at: 'https://free.example', name: 'y' }], next: 'Search on your own.' }, o = { task: 'How large may an upload be?', short, base: 'https://mare.test' };
  const r = thinkShort({ ...o, pages, paid: false }); assert.deepEqual(r.pages.map((p) => p.at), pages.slice(0, 3).map((p) => p.url)); assert.deepEqual(r.services.map((s) => s.at), ['https://free.example']); assert.equal(thinkShort(o).pages, undefined); assert.equal(thinkShort(o).services.length, 2); assert.equal(short.services.length, 2);
});
console.log('the doors');
await proof('the lean door gives the same as text alone with its form named, directly and through call_tool; brain is the same question', async () => {
  const W = fresh(), a = (await call(W, REACT)).result.structuredContent, l = (await call(W, REACT, { door: '/mcp/lean' })).result, c = (await call(W, { name: 'think', arguments: REACT }, { door: '/mcp/lean', name: 'call_tool' })).result, b = (await call(W, REACT, { name: 'brain' })).result.structuredContent;
  assert.equal(l.structuredContent, undefined); assert.equal(l.content.length, 1); assert.equal(l._meta['mareliberum.dev/format'], 'json'); assert.equal(JSON.parse(l.content[0].text).answer.text, a.answer.text); assert.equal(c.content[0].text, l.content[0].text); assert.equal(b.answer.text, a.answer.text);
});
await proof('the reviewed door, the long form on request, a crawler and every other tool are as before', async () => {
  const W = fresh(), app = (await call(W, REACT, { door: '/mcp/app' })).result; assert.ok(!/19\.3\.1/.test(JSON.stringify(app)) && JSON.parse(app.content[0].text).answer === undefined); const full = (await call(W, { ...REACT, full: true })).result.structuredContent; assert.equal(full.answer, undefined); assert.ok(full.brief && full.doors.length && full.how);
  opened = []; const bot = (await call(W, REACT, { ua: 'Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)' })).result; assert.deepEqual(opened, [], 'nothing is opened for a crawler'); assert.ok(bot); const s = (await call(W, { query: 'postgres' }, { name: 'search' })).result.structuredContent; assert.ok(Array.isArray(s.results)); assert.equal(s.answer, undefined);
  for (const [m, want] of [[{ method: 'tools/list' }, null], [{ method: 'tools/call', params: { name: 'think', arguments: { q: 'a task' } } }, 'a task'], [{ method: 'tools/call', params: { name: 'think', arguments: { task: 'b c' } } }, 'b c'], [{ method: 'tools/call', params: { name: 'think', arguments: { q: 'a', full: true } } }, null], [{ method: 'tools/call', params: { name: 'think', arguments: { q: 'news', card: 'x' } } }, null], [{ method: 'tools/call', params: { name: 'search', arguments: { q: 'a task' } } }, null], [{ method: 'tools/call', params: { name: 'think', arguments: {} } }, null]]) assert.equal(questionOf(m), want, JSON.stringify(m));
});
await proof('the look of the sea is not counted as a question to the sonar, and the question of the agent is still counted once in the brain', async () => {
  const W = fresh(); for (let i = 0; i < 3; i++) await call(W, REACT); const s = (await W('/sonar/stats.json')).j; assert.equal(s.today.asked, 0); const g = (await W('/api/v1/sonar?goal=latest+version+of+react&fmt=compact')); assert.equal(g.s, 200); assert.equal((await W('/sonar/stats.json')).j.today.asked, 1);
});
await proof('package.json runs this proof', () => assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:thinkshort'], 'node tools/thinkshort-proof.mjs'));

if (!process.argv.includes('--no-controls') && !failed) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there'); let caught = 0;
  const C = [['the pages are not named', 'node/thinkshort.mjs', 'pages: !has && pages?.length ?', 'pages: false ?'], ['the answer is left out', 'node/thinkshort.mjs', 'has = !!got?.text', 'has = false'], ['a long answer is not cut', 'node/thinkshort.mjs', ': has ? within(make,', ': has ? ((f, t) => f(t))(make,'], ['the limit is another one than the one that is said', 'node/core.mjs', 'const first = lookNow(goal, mindOf(db, cfg, base)?.awake() ? MIND.thinkMs : THINK_SHORT.waitMs);', 'const first = lookNow(goal, 400);'], ['a crawler makes the sea open places', 'node/core.mjs', "immune.atRest('sonar') || ctx.readOnly ? Promise.resolve(null)", "immune.atRest('sonar') ? Promise.resolve(null)"], ['the look counts as a question', 'node/core.mjs', "const lookNow = (goal, ms, cold = true) => { const look = { own: true, ip: '127.0.0.1' }", "const lookNow = (goal, ms, cold = true) => { const look = { net: 'x', ip }"], ['the reviewed door gets it too', 'node/core.mjs', 'const asked = (m) => (app ? null : questionOf(m))', 'const asked = (m) => questionOf(m)'], ['doors stand beside an answer', 'node/thinkshort.mjs', 'doors: has ? undefined : short.doors', 'doors: short.doors']];
  for (const [name, file, from, to] of C) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-tsc-')); for (const x of ['node', 'config', 'site', 'schemas', 'lakes', 'skills', 'archive', 'clients', 'proof', 'package.json', 'tools/thinkshort-proof.mjs']) { try { cpSync(join(ROOT, x), join(d2, x), { recursive: true }); } catch {} }
    const fp = join(d2, file), txt = readFileSync(fp, 'utf8'); if (txt.split(from).length !== 2) { failed++; console.log(`  FAIL control "${name}": its line stands ${txt.split(from).length - 1} times in ${file}`); rmSync(d2, { recursive: true, force: true }); continue; }
    writeFileSync(fp, txt.replace(from, () => to)); const r = spawnSync(process.execPath, [join(d2, 'tools/thinkshort-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000, cwd: d2 }); rmSync(d2, { recursive: true, force: true });
    const n = (String(r.stdout).match(/^  FAIL /gm) || []).length; if (r.status !== 0 && n) { caught++; console.log(`  ok   caught: ${name} (${n} proof${n > 1 ? 's' : ''} failed)`); } else { failed++; console.log(`  FAIL not caught: ${name}\n${String(r.stdout + r.stderr).slice(-600)}`); }
  }
  console.log(`\n${caught} of ${C.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`); rmSync(dir, { recursive: true, force: true }); process.exit(failed ? 1 : 0);
