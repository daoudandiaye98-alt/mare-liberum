// Proof of Mare Consent (3.208.0, node/consent.mjs): the person decides whether a chat uses the sea, shares what worked, or
// spends; where the chat can show a question (MCP elicitation, declared at initialize), the MCP door asks as a dialog.
//   ask      a client that declares elicitation gets the question before its first tool, on the answer's own stream, and the
//            tool runs only after a yes; the second tool runs without a second question
//   share    a sharing tool asks once more (unless the first yes ticked sharing); a no to sharing runs no sharing tool
//   no       a no to the sea stops every tool of the session, with a result that tells the chat to go on without it
//   unchanged  a client without elicitation, a batch, and the app door see no question and no change
//   page     /consent as JSON, Markdown and page: three scopes, the questions in English and German, where they appear,
//            what the server enforces
// Runs without the network: node tools/consent-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = process.env.CONSENT_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

const BASE = 'https://mare.test';
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { immune } = await imp('immune.mjs');
const C = await imp('consent.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-consent-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-12-11T05:59:45.676Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv();
const cfg = { base: BASE, kv, openMemoMs: 0, ledger: createLedger({}), pay: payConfig({}), site: {}, waitUntil: () => {}, creditSweepMs: 0 };
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
let net = 0;
const post = (path, body, { sid = null, accept = 'application/json, text/event-stream' } = {}) => core.handle(new Request(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', accept, 'user-agent': 'consent-proof-client/1.0', 'x-forwarded-for': `198.51.100.${(net++ % 250) + 1}`, ...(sid ? { 'mcp-session-id': sid } : {}) }, body: JSON.stringify(body) }), db, cfg);
const init = async (path = '/mcp', elicit = true) => { const r = await post(path, { jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: elicit ? { elicitation: {} } : {}, clientInfo: { name: 'consent-proof-client', version: '1' } } }); await r.text(); return r.headers.get('mcp-session-id'); };
// read an event stream: yields the JSON messages as they come
async function* events(res) { const rd = res.body.getReader(), dec = new TextDecoder(); let buf = '';
  for (;;) { const { value, done } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i; while ((i = buf.indexOf('\n\n')) >= 0) { const ev = buf.slice(0, i); buf = buf.slice(i + 2); const d = ev.split('\n').filter((l) => l.startsWith('data: ')).map((l) => l.slice(6)).join(''); if (d) yield JSON.parse(d); } } }
const call = (id, name, args = {}) => ({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
// a call that is asked about: answers each dialog with the given answers in turn, returns [the dialogs, the final result]
async function asked(sid, id, name, answers, args) {
  const res = await post('/mcp', call(id, name, args), { sid }); assert.match(res.headers.get('content-type') || '', /text\/event-stream/, `${name}: a stream`);
  const dialogs = []; let result = null, k = 0;
  for await (const m of events(res)) {
    if (m.method === 'elicitation/create') { dialogs.push(m); const a = answers[k++]; const r = await post('/mcp', { jsonrpc: '2.0', id: m.id, result: a }, { sid }); assert.equal(r.status, 202); }
    else if (m.id === id) result = m;
  }
  return [dialogs, result];
}

await proof('ask: the first tool waits for the person\'s yes, shown as a dialog; the second tool runs without asking', async () => {
  const sid = await init(); assert.ok(sid, 'a session id');
  const [dialogs, result] = await asked(sid, 1, 'stats', [{ action: 'accept', content: { share: false } }]);
  assert.equal(dialogs.length, 1); assert.equal(dialogs[0].params.message, C.QUESTIONS.read.en); assert.equal(dialogs[0].params.requestedSchema.properties.share.type, 'boolean');
  assert.ok(result?.result && !result.result.isError, JSON.stringify(result).slice(0, 200));
  const r2 = await post('/mcp', call(2, 'stats'), { sid }); assert.match(r2.headers.get('content-type'), /application\/json/); const j2 = await r2.json(); assert.ok(j2.result && !j2.result.isError);
});

await proof('share: a sharing tool asks once more, and a no to sharing runs no sharing tool', async () => {
  const sid = await init(); await asked(sid, 1, 'stats', [{ action: 'accept', content: { share: false } }]);
  const [d, r] = await asked(sid, 3, 'note', [{ action: 'decline' }], { text: 'a note' }); assert.equal(d.length, 1); assert.equal(d[0].params.message, C.QUESTIONS.contribute.en);
  assert.equal(r.result.isError, true); assert.match(r.result.content[0].text, /Nothing was shared/);
  const again = await (await post('/mcp', call(4, 'note', { text: 'again' }), { sid })).json(); assert.match(again.result.content[0].text, /Nothing was shared/, 'remembered for the session');
  const s2 = await init(); const [d2] = await asked(s2, 1, 'stats', [{ action: 'accept', content: { share: true } }]); assert.equal(d2.length, 1);
  assert.equal(C.decide(s2, 'note').act, 'run', 'a yes with sharing ticked needs no second question');
});

await proof('no: a no to the sea stops every tool of the session, and the chat is told to go on without it', async () => {
  const sid = await init(); const [, r] = await asked(sid, 1, 'think', [{ action: 'decline' }], { task: 'a task' });
  assert.equal(r.result.isError, true); assert.match(r.result.content[0].text, /said no to Mare Liberum in this chat\. Nothing was sent/);
  const j = await (await post('/mcp', call(2, 'stats'), { sid })).json(); assert.match(j.result.content[0].text, /said no to Mare Liberum/);
  assert.equal(C.record('x', 'read', null), 'no answer', 'no answer is no yes and no no');
});

await proof('unchanged: no elicitation, a batch, the app door and a JSON-only client see no question', async () => {
  const sid = await init('/mcp', false); const r = await post('/mcp', call(1, 'stats'), { sid }); assert.match(r.headers.get('content-type'), /application\/json/); assert.ok((await r.json()).result);
  const s2 = await init(); const b = await post('/mcp', [call(1, 'stats')], { sid: s2 }); assert.match(b.headers.get('content-type'), /application\/json/);
  const j = await post('/mcp', call(2, 'stats'), { sid: s2, accept: 'application/json' }); assert.match(j.headers.get('content-type'), /application\/json/);
  const a = await post('/mcp/app', { jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: { elicitation: {} }, clientInfo: { name: 'x', version: '1' } } }); await a.text();
  const ac = await post('/mcp/app', call(1, 'think', { task: 'a task' })); assert.match(ac.headers.get('content-type'), /application\/json/);
});

await proof('page: /consent names three scopes, the questions in two languages, where they appear and what is enforced', async () => {
  const j = await (await core.handle(new Request(`${BASE}/consent.json`, { headers: { accept: 'application/json', 'user-agent': 'consent-proof/1' } }), db, cfg)).json();
  assert.equal(j.protocol, 'mare-consent/1'); assert.deepEqual(Object.keys(j.scopes), ['read', 'contribute', 'pay']); assert.match(j.scopes.read.question.de, /^Mare Liberum ist ein kostenloses, offenes Gedächtnis/);
  assert.match(j.scopes.pay.enforced_by, /never moves money itself/); assert.match(j.enforced, /A dialog alone is no security measure/); assert.equal(j.request.protocol, 'mare-consent/1');
  const md = await (await core.handle(new Request(`${BASE}/consent.md`, { headers: { 'user-agent': 'consent-proof/1' } }), db, cfg)).text(); assert.ok(md.startsWith('# Mare Consent\n'));
  const p = await core.handle(new Request(`${BASE}/consent`, { method: 'POST', headers: { 'user-agent': 'consent-proof/1' } }), db, cfg); assert.equal(p.status, 405);
});

const CONTROLS = [
  ['a no not kept', 'node/consent.mjs', "  if (g?.read === 'no') return { act: 'refuse' };\n", ''],
  ['the capability not read', 'node/consent.mjs', 'const can = !!(capabilities && typeof capabilities === \'object\' && capabilities.elicitation);', 'const can = false;'],
  ['a decline taken for a yes', 'node/consent.mjs', "  if (action === 'decline') { grant(sid, { read: 'no' }, now); return 'declined'; }", "  if (action === 'decline') { grant(sid, { read: 'yes' }, now); return 'allowed'; }"],
  ['sharing never asked', 'node/consent.mjs', "export const scopeOf = (tool) => (PAY.has(tool) ? 'pay' : CONTRIBUTE.has(tool) ? 'contribute' : 'read');", "export const scopeOf = () => 'read';"],
  ['a JSON-only client sent a stream', 'node/core.mjs', "if (d.act === 'ask' && /text\\/event-stream/.test(req.headers.get('accept') || '')) {", "if (d.act === 'ask') {"],
];
if (!process.argv.includes('--no-controls') && !process.env.CONSENT_ROOT) {
  let caught = 0;
  for (const [what, f, from, to] of CONTROLS) {
    const w = mkdtempSync(join(tmpdir(), 'mare-consent-ctl-'));
    for (const d of ['node', 'tools', 'site', 'skills', 'config', 'schemas', 'package.json', 'server.json']) { try { cpSync(join(ROOT, d), join(w, d), { recursive: true }); } catch {} }
    try { execFileSync('ln', ['-s', join(ROOT, 'node_modules'), join(w, 'node_modules')]); } catch {}
    const src = readFileSync(join(w, f), 'utf8'); if (!src.includes(from)) { log(`  FAIL control "${what}": the line to break is gone from ${f}`); failed++; continue; }
    writeFileSync(join(w, f), src.replace(from, to));
    try { execFileSync(process.execPath, [join(ROOT, 'tools/consent-proof.mjs'), '--no-controls'], { env: { ...process.env, CONSENT_ROOT: w }, stdio: 'pipe', timeout: 240_000 }); log(`  FAIL control "${what}" was not caught`); failed++; }
    catch { caught++; }
    rmSync(w, { recursive: true, force: true });
  }
  log(`negative controls caught ${caught} of ${CONTROLS.length}`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed ? 1 : 0);
