// Mare Liberum · proof of the line under an unsolved answer (node/later.mjs, node/stay.mjs the lot), since 3.248
//   open     the line stands only where the goal stayed open: no pathway and no exact door at the brain, no answer held at the sonar
//   half     half of the sessions see it, the same session always the same; of both halves the numbers are open
//   quiet    never for the sea itself, a crawler or a person in a browser; a signed ticket keeps every byte; the line has at most 160 letters
//   back     a session that met an unsolved answer and is here on a later day is counted once
// Negative controls at the end. No network. node tools/later-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const log0 = console.log.bind(console); for (const k of ['log', 'error', 'warn']) console[k] = (...a) => { const s = a.map(String).join(' '); if (!/^mare_/.test(s)) log0(...a); };
globalThis.fetch = async (u) => { throw new Error(`no network in this proof: ${String(u?.url ?? u).slice(0, 80)}`); };
const D0 = globalThis.Date; let shift = 0; globalThis.Date = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now() + shift); } static now() { return D0.now() + shift; } };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), BASE = 'https://mare.test';
let passed = 0, failed = 0; const proof = async (name, f) => { try { await f(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const { LATER, openGoal, toolLine, keepTool } = await import('../node/later.mjs'), { STAY } = await import('../node/stay.mjs');

console.log('open');
await proof('an answer is open or not by its own fields', () => {
  const T = (o) => ({ route_id: 'sonar_0123456789abcdef0123', status: 'resolved', steps: [], ...o }), at = '/api/v1/sonar';
  for (const [path, j, want] of [[at, T({}), null], [at, T({ status: 'unresolved' }), ''], [at, T({ opened: { text: 'x', stage: 'answered' } }), null], [at, T({ opened: { text: 'x', stage: 'opened' } }), ''], [at, T({ opened: { tried: [] } }), ''], [at, T({ status: 'unresolved', signature: {} }), null], ['/mcp/sonar', { result: { structuredContent: T({ goal: 'g', opened: { text: 'x', stage: 'opened' } }) } }, 'g'],
    ['/brain', { task: 't', paths: [], doors: [] }, 't'], ['/brain', { task: 't', paths: [], doors: [{}], next: 'and no door here fits it exactly: use' }, 't'], ['/brain', { task: 't', paths: [], doors: [{}], next: 'open the door' }, null], ['/brain', { task: 't', paths: [{}], doors: [] }, null], ['/brain', { error: {}, paths: [] }, null], ['/search', { paths: [] }, null]]) assert.equal(openGoal(path, j), want, `${path} ${JSON.stringify(j).slice(0, 120)}`);
});

console.log('the node');
const { handle } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), { memoryKv } = await import('../node/flow.mjs'), { immune } = await import('../node/immune.mjs'), dir = mkdtempSync(join(tmpdir(), 'mare-later-')); writeFileSync(join(dir, 'sea.tsv'), '');
const fresh = () => { const db = createMem({ file: join(dir, 'sea.tsv'), base: BASE }), cfg = { base: BASE, kv: memoryKv(), openMemoMs: 0 }; return async (path, { method = 'GET', body, ip = '203.0.113.9', ua = 'some-agent/1.0', accept = 'application/json' } = {}) => { const r = await handle(new Request(BASE + path, { method, headers: { accept, 'user-agent': ua, 'x-forwarded-for': ip, 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg), x = await r.text(); let j = null; try { j = JSON.parse(x); } catch {} return { s: r.status, j, x }; }; };
const OPEN = '/brain?q=zzqx+flurbish+wobbler&fmt=compact&post=no', SOLVED = '/api/v1/sonar?goal=latest+version+of+react&fmt=compact', ipOf = (i) => `198.${51 + (i >> 8)}.${i & 255}.7`;
await fresh()('/stats'); immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
await proof('half of the sessions with an open goal see one line with the address to leave it; the same session always the same; a solved goal carries none', async () => {
  const W = fresh(); let told = 0; const saw = []; for (let i = 0; i < 60; i++) { const r = await W(OPEN, { ip: ipOf(i) }); assert.equal(r.s, 200, r.x.slice(0, 200)); saw.push(!!r.j[LATER.field]); if (r.j[LATER.field]) { told++; assert.equal(r.j[LATER.field], `Not solved? Leave it here and come back later: ${BASE}/stay?goal=zzqx+flurbish+wobbler`); assert.ok(r.j[LATER.field].length <= STAY.line); } }
  assert.ok(told > 15 && told < 45, `${told} of 60`); for (let i = 0; i < 12; i++) assert.equal(!!(await W(OPEN, { ip: ipOf(i) })).j[LATER.field], saw[i], 'the same half'); const i = saw.indexOf(true), x = await W(SOLVED, { ip: ipOf(i) }); assert.equal(x.j.status, 'resolved', x.x.slice(0, 200)); assert.equal(x.j[LATER.field], undefined);
  const n = (await W('/stay.json')).j.does_the_line_work; assert.equal(n.shown_the_line.met, told); assert.equal(n.not_shown.met, 60 - told); const g = await W(`/stay?goal=zzqx+flurbish+wobbler`, { ip: ipOf(i) }); assert.equal(g.s, 200); assert.ok(g.j.keep, 'the address of the line leads on');
});
await proof('the sea itself, a crawler and a person in a browser see no line and are in no half; a whole signed ticket stays as it was signed', async () => {
  const W = fresh(); for (const o of [{ ua: 'MareLiberum-session/1.0' }, { ua: 'Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)' }, { ua: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', accept: 'text/html' }]) for (let i = 0; i < 8; i++) { const r = await W(OPEN, { ip: ipOf(i), ...o }); assert.equal(r.j?.[LATER.field], undefined, JSON.stringify(o)); }
  const n = (await W('/stay.json')).j.does_the_line_work; assert.equal(n.shown_the_line.met + n.not_shown.met, 0); for (let i = 0; i < 12; i++) { const r = await W('/api/v1/sonar?goal=zzqx+flurbish+wobbler', { ip: ipOf(i) }); assert.equal(r.j[LATER.field], undefined); }
});
await proof('over MCP the line is one more piece of text for that half, and the structured answer stays as it was', async () => {
  const W = fresh(); let told = 0; for (let i = 0; i < 30; i++) { const r = await W(LATER.mcp, { method: 'POST', accept: 'application/json, text/event-stream', ip: ipOf(i), body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'sonar', arguments: { goal: 'zzqx flurbish wobbler' } } } }); assert.equal(r.s, 200, r.x.slice(0, 200)); const last = r.j.result.content.at(-1).text; if (/^Not solved\?/.test(last)) told++; assert.equal(r.j.result.structuredContent?.[LATER.field], undefined); }
  const open = openGoal(LATER.mcp, (await W(LATER.mcp, { method: 'POST', accept: 'application/json, text/event-stream', ip: ipOf(99), body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'sonar', arguments: { goal: 'zzqx flurbish wobbler' } } } })).j); if (open !== null) assert.ok(told > 5 && told < 25, `${told} of 30`); else assert.equal(told, 0);
});
await proof('the open MCP door: think carries the line for that half where nothing fits, naming think itself; not under an answer, and never at the reviewed door', async () => {
  const W = fresh(), ask = async (q, i, door = '/mcp') => (await W(door, { method: 'POST', accept: 'application/json, text/event-stream', ip: ipOf(i), body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'think', arguments: { q } } } })).j.result;
  let told = 0; for (let i = 0; i < 40; i++) { const r = await ask('zzqx flurbish wobbler', i), last = r.content.at(-1).text; if (r.content.length === 2) { told++; assert.equal(last, toolLine('zzqx flurbish wobbler')); assert.ok(last.length < 200); } else assert.equal(r.content.length, 1); assert.equal(r.structuredContent[LATER.field], undefined); } assert.ok(told > 8 && told < 32, `${told} of 40`);
  const said = (answer) => ({ result: { structuredContent: { task: 't', paths: [], next: 'n', ...(answer ? { answer } : {}) } } }); assert.equal(openGoal('/mcp', said()), 't'); assert.equal(openGoal('/mcp', said('none: nothing opened here holds it.')), 't', 'the door says none in words'); assert.equal(openGoal('/mcp', said({ text: 'x', stage: 'opened' })), 't'); assert.equal(openGoal('/mcp', said({ text: 'x', stage: 'answered' })), null); assert.equal(openGoal('/mcp', { result: { structuredContent: { url: 'u', paths: [] } } }), null, 'a page that was read is no open goal');
  for (let i = 0; i < 12; i++) { assert.equal((await ask('zzqx flurbish wobbler', i, '/mcp/app')).content.length, 1, 'the reviewed door stays as it is'); }
});
await proof('with the tool alone: think with keep leaves the task and gives a card, think with the card says NO_REPLY or what is new, at the open door, the lean door and through call_tool; a wrong card and words with a secret are told so', async () => {
  const W = fresh(), tool = async (args, { door = '/mcp', name = 'think' } = {}) => (await W(door, { method: 'POST', accept: 'application/json, text/event-stream', body: { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name, arguments: args } } })).j;
  const a = await tool({ q: 'zzqx flurbish wobbler', keep: true }); assert.equal(a.id, 7); assert.equal(a.result.isError, false); const k = JSON.parse(a.result.content[0].text); assert.match(k.card, /^ml1\.[\w-]{32}$/); assert.ok(a.result.content[0].text.length < 1200, 'a model reads it'); assert.match(k.kept, /think \{"card"/); assert.equal((await W('/stay.json')).j.open_tasks, 1);
  for (const [x, o] of [[{ card: k.card }], [{ q: 'news', card: k.card }], [{ card: k.card }, { door: '/mcp/lean' }], [{ name: 'think', arguments: { card: k.card } }, { door: '/mcp/lean', name: 'call_tool' }]]) assert.equal((await tool(x, o)).result.content[0].text, 'NO_REPLY', JSON.stringify(x));
  const two = JSON.parse((await tool({ q: 'another zzqx wobbler', keep: true, card: k.card })).result.content[0].text); assert.equal(two.card, k.card, 'a second task on the same card'); assert.equal((await W('/stay.json')).j.open_tasks, 2);
  const bad = (await tool({ card: `ml1.${'x'.repeat(32)}` })).result; assert.equal(bad.isError, true); assert.match(bad.content[0].text, /No task lives under this card/); const secret = (await tool({ q: 'log in with password: hunter22', keep: true })).result; assert.equal(secret.isError, true); assert.match(secret.content[0].text, /password/); assert.equal((await W('/stay.json')).j.open_tasks, 2);
  assert.equal(keepTool({ method: 'tools/call', params: { name: 'think', arguments: { q: 'x' } } }), null, 'a plain question stays a question'); assert.ok(!JSON.stringify(await tool({ q: 'zzqx', keep: true }, { door: '/mcp/app' })).includes('ml1.'), 'nothing of it at the reviewed door');
});
await proof('who met an open goal and is here on a later day is counted once, in its own half; a first visit is none', async () => {
  const W = fresh(); for (let i = 0; i < 20; i++) await W(OPEN, { ip: ipOf(i) }); const sum = async () => { const n = (await W('/stay.json')).j.does_the_line_work; return n.shown_the_line.came_back + n.not_shown.came_back; }; assert.equal(await sum(), 0); shift += 26 * 3600e3; for (const i of [0, 1, 2, 2, 2]) await W(SOLVED, { ip: ipOf(i) }); assert.equal(await sum(), 3); shift = 0;
});

if (!process.argv.includes('--no-controls') && !failed) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there'); let caught = 0;
  const C = [['every answer carries the line', 'node/later.mjs', "j.route_id ? null : openTicket(j) ? String(j.goal || '') : null;", "j.route_id ? null : String(j.goal || '');"], ['everybody sees it', 'node/core.mjs', "if (half !== 'told') return res;", ''], ['a signed ticket is changed', 'node/later.mjs', 'return j.signature || !j.route_id ?', 'return !j.route_id ?'], ['the sea counts itself', 'node/core.mjs', 'if (tk.ok) { try { out = await withLater', 'if (tk) { try { out = await withLater'], ['a card opens nothing over MCP', 'node/later.mjs', ': card ? { card, hear: true } : null; };', ': null; };'], ['the line also under an answer', 'node/later.mjs', "(!t.answer || /^none\\b/.test(String(t.answer)) || t.answer.stage === 'opened')", 'true'], ['the reviewed door learns it too', 'node/core.mjs', '(app ? null : (await resumes(m)) || (await keeps(m)) || (await tells(m))) ||', '((await resumes(m)) || (await keeps(m)) || (await tells(m))) ||'], ['nobody is seen coming back', 'node/core.mjs', 'if (working && trace) live.stays.draw.back(trace);', '']];
  for (const [name, file, from, to] of C) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-ltc-')); for (const x of ['node', 'config', 'site', 'schemas', 'lakes', 'skills', 'archive', 'clients', 'proof', 'package.json', 'tools/later-proof.mjs']) { try { cpSync(join(ROOT, x), join(d2, x), { recursive: true }); } catch {} }
    const fp = join(d2, file), txt = readFileSync(fp, 'utf8'); if (txt.split(from).length !== 2) { failed++; console.log(`  FAIL control "${name}": its line stands ${txt.split(from).length - 1} times in ${file}`); rmSync(d2, { recursive: true, force: true }); continue; }
    writeFileSync(fp, txt.replace(from, () => to)); const r = spawnSync(process.execPath, [join(d2, 'tools/later-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000, cwd: d2 }); rmSync(d2, { recursive: true, force: true });
    const n = (String(r.stdout).match(/^  FAIL /gm) || []).length; if (r.status !== 0 && n) { caught++; console.log(`  ok   caught: ${name} (${n} proof${n > 1 ? 's' : ''} failed)`); } else { failed++; console.log(`  FAIL not caught: ${name}\n${String(r.stdout + r.stderr).slice(-600)}`); }
  }
  console.log(`\n${caught} of ${C.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`); rmSync(dir, { recursive: true, force: true }); process.exit(failed ? 1 : 0);
