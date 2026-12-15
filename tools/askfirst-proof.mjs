// Proof of the ask-first step (3.193.0, 3.193.1 the short skill address, node/core.mjs OPEN_ALIASES, node/install.mjs ASK_FIRST and clientsOf):
//   names    at the open door /mcp, find_tools finds tools, call_tool calls one, brain asks think; none of them stands in the tool
//            list, the app door /mcp/app keeps its words (an unknown name stays unknown there), an unknown name in call_tool says so
//   install  /install, /install.json and /install.txt carry the ask-first line and one link or block for Claude, ChatGPT, Cursor,
//            VS Code, Claude Code (plugin) and Gemini CLI; the Cursor link carries the door's address, no key anywhere
// Runs without the network: node tools/askfirst-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = process.env.ASKFIRST_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };

const BASE = 'https://mare.test';
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { immune } = await imp('immune.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-askfirst-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-12-10T05:59:45.676Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv();
const cfg = { base: BASE, kv, ledger: createLedger({}), pay: payConfig({}), site: { '/ask-first.md': { body: readFileSync(join(ROOT, 'site/ask-first.md'), 'utf8'), type: 'text/markdown; charset=utf-8' } }, waitUntil: () => {}, creditSweepMs: 0 };
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
let net = 0;
const call = async (path, { method = 'GET', body = null, accept = 'application/json' } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { 'user-agent': 'askfirst-proof-agent/1.0', 'x-forwarded-for': `198.51.100.${(net++ % 250) + 1}`, accept, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : '';
  let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
const rpc = async (door, method, params = {}) => (await call(door, { method: 'POST', body: { jsonrpc: '2.0', id: 1, method, params }, accept: 'application/json, text/event-stream' }));
const tool = async (door, name, args = {}) => { const r = await rpc(door, 'tools/call', { name, arguments: args }); const m = r.j || JSON.parse((/data: (.*)/.exec(r.text) || [])[1] || 'null'); return m?.result; };

await proof('names: find_tools, call_tool and brain answer at the open door and stand in no tool list', async () => {
  const f = await tool('/mcp', 'find_tools', { need: 'read a web page as markdown' });
  assert.equal(f.isError, false, JSON.stringify(f).slice(0, 300)); assert.ok(f.structuredContent.tools.some((t) => t.name === 'read_page'), JSON.stringify(f.structuredContent).slice(0, 300));
  const c = await tool('/mcp', 'call_tool', { name: 'think', arguments: { q: 'latest version of the npm package zod' } });
  assert.equal(c.isError, false, JSON.stringify(c).slice(0, 300)); assert.ok(JSON.stringify(c.structuredContent).includes('registry.npmjs.org/zod'));
  const b = await tool('/mcp', 'brain', { q: 'latest version of the npm package zod' });
  assert.equal(b.isError, false); assert.ok(JSON.stringify(b.structuredContent).includes('registry.npmjs.org/zod'));
  const list = (await rpc('/mcp', 'tools/list')).j?.result?.tools || [];
  assert.ok(list.length > 10 && !list.some((t) => ['find_tools', 'call_tool', 'brain'].includes(t.name)));
});
await proof('names: an unknown name in call_tool is said with the closest tools; the app door keeps its words', async () => {
  const c = await tool('/mcp', 'call_tool', { name: 'no_such_thing', arguments: {} });
  assert.equal(c.isError, true); assert.match(c.content[0].text, /unknown tool: no_such_thing/);
  const a = await tool('/mcp/app', 'brain', { q: 'x' });
  assert.equal(a.isError, true); assert.match(a.content[0].text, /unknown tool for this endpoint: brain/);
});
await proof('install: the ask-first line and one step for Claude, ChatGPT, Cursor, VS Code, Claude Code and Gemini; no key in the lines', async () => {
  const j = (await call('/install.json')).j, t = (await call('/install.txt', { accept: 'text/plain' })).text, h = (await call('/install', { accept: 'text/html' })).text;
  assert.match(j.ask_first, /^Before a web search, a browser step or outside research for a task, ask Mare Liberum first: GET https:\/\/mare\.test\/brain\?q=/);
  assert.deepEqual(Object.keys(j.clients), ['claude_ai', 'claude_code_plugin', 'codex_plugin', 'skills_by_task', 'chatgpt', 'cursor', 'vscode', 'gemini_cli']);
  const cfg64 = new URL(j.clients.cursor.replace('cursor://', 'https://')).searchParams.get('config');
  assert.deepEqual(JSON.parse(Buffer.from(cfg64, 'base64').toString()), { url: 'https://mare.test/mcp' });
  assert.deepEqual(JSON.parse(decodeURIComponent(j.clients.vscode.slice('vscode:mcp/install?'.length))), { name: 'mare-liberum', type: 'http', url: 'https://mare.test/mcp' });
  assert.ok(t.includes(j.ask_first) && Object.values(j.clients).every((x) => t.includes(x)));
  assert.ok(h.includes('Add to Cursor') && h.includes('Add to VS Code') && h.includes('The first step of every task'));
  assert.ok(!/mls_[a-f0-9]{8}/.test(t + JSON.stringify(j)), 'no key in the lines');
});

await proof('skill: /skills/ask-first/SKILL.md answers with the bytes of site/ask-first.md, the same as in the index, and both copies agree', async () => {
  const md = readFileSync(join(ROOT, 'site/ask-first.md'), 'utf8');
  assert.equal(readFileSync(join(ROOT, 'skills/ask-first/SKILL.md'), 'utf8'), md, 'skills/ and site/ hold the same bytes');
  const a = await call('/skills/ask-first/SKILL.md', { accept: 'text/markdown' }), b = await call('/.well-known/agent-skills/ask-first/SKILL.md', { accept: 'text/markdown' });
  assert.equal(a.status, 200); assert.equal(a.text, md); assert.equal(b.text, md);
  const i = (await call('/.well-known/agent-skills/index.json')).j;
  assert.equal(i.skills[0].name, 'ask-first', 'the ask-first skill stands first');
});

// negative controls: each change must turn a proof red
const CONTROLS = [
  ['brain not answered', 'node/core.mjs', "if (!app && name === 'brain') {", "if (false && name === 'brain') {"],
  ['the task lost on the way to think', 'node/core.mjs', "args = { q: String(args.q ?? args.task ?? args.query ?? args.question ?? '') }; }", "args = {}; }"],
  ['the short skill address read as the twin of a page', 'node/agentmd.mjs', '|^\\/skills(?:\\/[a-z0-9-]+\\/SKILL)?\\.md$|', '|'],
  ['the Cursor link without the door', 'node/install.mjs', "cursorCfg = Buffer.from(JSON.stringify({ url })).toString('base64');", "cursorCfg = '';"],
];
if (!process.argv.includes('--no-controls') && !process.env.ASKFIRST_ROOT) {
  let caught = 0;
  for (const [what, f, from, to] of CONTROLS) {
    const w = mkdtempSync(join(tmpdir(), 'mare-askfirst-ctl-'));
    for (const d of ['node', 'tools', 'site', 'skills', 'package.json', 'server.json']) { try { cpSync(join(ROOT, d), join(w, d), { recursive: true }); } catch {} }
    try { execFileSync('ln', ['-s', join(ROOT, 'node_modules'), join(w, 'node_modules')]); } catch {}
    const src = readFileSync(join(w, f), 'utf8'); if (!src.includes(from)) { log(`  FAIL control "${what}": the line to break is gone from ${f}`); failed++; continue; }
    writeFileSync(join(w, f), src.replace(from, to));
    try { execFileSync(process.execPath, [join(ROOT, 'tools/askfirst-proof.mjs'), '--no-controls'], { env: { ...process.env, ASKFIRST_ROOT: w }, stdio: 'pipe', timeout: 240_000 }); log(`  FAIL control "${what}" was not caught`); failed++; }
    catch { caught++; }
    rmSync(w, { recursive: true, force: true });
  }
  log(`negative controls caught ${caught} of ${CONTROLS.length}`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed ? 1 : 0);
