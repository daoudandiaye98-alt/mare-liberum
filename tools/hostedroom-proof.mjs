// Mare Liberum · proof of the room of a shared network (3.239.0): Claude's directory lists the sea, and everybody behind its
// connector arrives from the same few addresses. From an address a provider publishes as its own (config/hosted-ranges.json) the
// pace and the named reading limits are wider (HOSTED_ROOM, node/hosted.mjs); from every other address, for every door that
// writes, in shelter mode and under the operator's own pace nothing changes.
// Runs without the network: node tools/hostedroom-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const ROOT = new URL('..', import.meta.url).pathname;
// every host of the proof answers with a small page; nothing leaves the machine
globalThis.fetch = async (u) => { const url = new URL(String(u?.url ?? u)); if (!url.hostname.endsWith('.room-proof.dev')) throw new Error(`the proof does not use the network: ${url.href.slice(0, 80)}`);
  if (url.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { status: 200, headers: { 'content-type': 'text/plain' } });
  return new Response(`<html><head><title>Page ${url.hostname}</title></head><body><main><h1>Harbour notes</h1><p>The tide of ${url.hostname} turns at nine, and the berth is deep enough for every ship of the line.</p></main></body></html>`, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }); };
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
const { handle } = await import('../node/core.mjs'), { memoryKv } = await import('../node/flow.mjs'), { createMem } = await import('../node/mem.mjs');
const { createLedger } = await import('../node/ledger.mjs'), { payConfig } = await import('../node/pay.mjs'), { immune } = await import('../node/immune.mjs');
const { HOSTED_ROOM, HOSTED_NETS, roomFor } = await import('../node/hosted.mjs');

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const dir = mkdtempSync(join(tmpdir(), 'mare-room-')), file = join(dir, 'sea.tsv');
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const BASE = 'https://mare.test', db = createMem({ file, base: BASE }), kv = memoryKv();
const cfg = { base: BASE, pay: payConfig({}), ledger: createLedger({}), kv, site: { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } }, openMemoMs: 0, waitUntil: () => {} };
immune.use({ every: 0, kv, base: BASE, store: null }); immune.set({});
const call = async (path, body, ip, ua = 'Claude-User', headers = {}) => {
  const r = await handle(new Request(BASE + path, { method: body ? 'POST' : 'GET', headers: { accept: 'application/json, text/event-stream', 'content-type': 'application/json', 'user-agent': ua, 'x-forwarded-for': ip, ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg);
  const text = await r.text(); let j = null; try { j = JSON.parse(text); } catch {} return { status: r.status, headers: r.headers, text, j };
};
const INIT = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', clientInfo: { name: 'Anthropic/ClaudeAI' } } }, LIST = { jsonrpc: '2.0', id: 2, method: 'tools/list' };
const tool = (name, args) => ({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name, arguments: args } });
const CLAUDE = '160.79.104.10', ELSE = '203.0.113.10';
const today = async () => (await db.flow.workDays(1)).days[0];
await call('/status.json', null, '198.18.9.2');

console.log('the room of a shared network: everybody behind one address of Claude');
await proof('350 people connect and ask in the same moment from one address of Claude: nobody is turned away; from any other address the door closes early', async () => {
  let no = 0; for (let i = 0; i < 350; i++) for (const m of [INIT, LIST, tool('stats', {})]) if ((await call('/mcp/app', m, CLAUDE)).status !== 200) no++;
  assert.equal(no, 0, `${no} of 1,050 calls turned away`);
  let other = 0; for (let i = 0; i < 350; i++) for (const m of [INIT, LIST, tool('stats', {})]) if ((await call('/mcp/app', m, ELSE, 'some-agent/1.0')).status === 429) other++;
  assert.ok(other > 700, `the pace of one caller holds elsewhere: ${other} of 1,050 turned away`);
});
await proof('the 101st page of the day is read too for the people behind one address of Claude (20,000 a day); every other address keeps its 100', async () => {
  immune.set({ pace: { perMinute: 1_000_000, burst: 1_000_000 } });
  let read = 0; for (let i = 0; i < 120; i++) { const r = await call('/mcp/app', tool('read_page', { url: `https://a${i}.room-proof.dev/` }), '160.79.104.11'); if (r.j?.result?.isError === false && /Harbour notes/.test(r.text)) read++; }
  assert.equal(read, 120); assert.equal(100 * roomFor('read', CLAUDE), 20_000);
  let ok = 0, last = null; for (let i = 0; i < 101; i++) { last = await call('/mcp/app', tool('read_page', { url: `https://b${i}.room-proof.dev/` }), '203.0.113.11', 'some-agent/1.0'); if (last.j?.result?.isError === false) ok++; }
  assert.equal(ok, 100); assert.equal(last.j.result.isError, true);
  immune.set({});
});
await proof('at the app door the end of the free pages is said without an offer: no price, no wallet, no other service, only the way on', async () => {
  const r = await call('/mcp/app', tool('read_page', { url: 'https://c.room-proof.dev/' }), '203.0.113.11', 'some-agent/1.0'), t = r.j.result.content[0].text;
  assert.equal(r.j.result.isError, true); assert.match(t, /^error: the free page reads of this network are used up for today/); assert.match(t, /your own web tool/);
  for (const x of [/USDC/i, /x402/i, /\$|\bEUR\b|\bUSD\b/, /Angel/, /\bkey\b/i, /https?:/]) assert.doesNotMatch(t, x);
  const open = await call('/mcp', tool('read_page', { url: 'https://c.room-proof.dev/' }), '203.0.113.11', 'some-agent/1.0'); assert.match(open.j.result.content[0].text, /100 free reads a day/, 'the open door says what it always said');
});
await proof('60 people behind the directory connector count as 60 working sessions, all hosted; the same without an id of this node as one', async () => {
  immune.set({ pace: { perMinute: 1_000_000, burst: 1_000_000 } });
  const d0 = await today(); for (let i = 0; i < 60; i++) { const a = await call('/mcp/app', INIT, '160.79.104.12'), sid = a.headers.get('mcp-session-id'); assert.ok(sid); await call('/mcp/app', tool('stats', {}), '160.79.104.12', 'Claude-User', { 'mcp-session-id': sid }); }
  const d1 = await today(); assert.equal(d1.sessions - (d0?.sessions || 0), 60); assert.equal(d1.hosted - (d0?.hosted || 0), 60);
  for (let i = 0; i < 60; i++) { assert.equal((await call('/mcp/app', INIT, '203.0.113.12', 'some-agent/1.0')).headers.get('mcp-session-id'), null); await call('/mcp/app', tool('stats', {}), '203.0.113.12', 'some-agent/1.0'); }
  assert.equal((await today()).sessions - d1.sessions, 1); immune.set({});
});
await proof('the app door says the same to Claude as to everybody, byte for byte: initialize and the tool list', async () => {
  for (const m of [INIT, LIST]) assert.equal((await call('/mcp/app', m, '160.79.104.13')).text, (await call('/mcp/app', m, '203.0.113.13')).text);
});
await proof('only reading is wider: a door that writes keeps its limit for Claude\'s address too, and so does every name outside the list', async () => {
  let entered = 0; for (let i = 0; i < 12; i++) { const r = await call('/mcp', tool('enter', { name: `guest ${i}`, about: 'a guest of the proof' }), '160.79.104.14'); if (r.j?.result?.isError === false) entered++; }
  assert.equal(entered, 8, 'eight entries a day from one network');
  assert.deepEqual(Object.keys(HOSTED_ROOM.times).sort(), ['lookup', 'market', 'read']);
  for (const w of ['enter', 'say', 'lay', 'rate', 'ask', 'deal', 'check', 'constructor', 'toString']) assert.equal(roomFor(w, CLAUDE), 1, w);
  assert.equal(roomFor('read', CLAUDE), 200); assert.equal(roomFor('read', ELSE), 1); assert.equal(roomFor('read', '160.79.112.1'), 1, 'one address past the published block'); assert.equal(roomFor('read', undefined), 1);
  assert.equal(HOSTED_NETS.of('::ffff:160.79.104.10'), 'anthropic');
});
await proof('shelter mode and the operator\'s own pace go first, for Claude\'s address too', async () => {
  immune.set({ mode: 'shelter' }); let no = 0; for (let i = 0; i < 60; i++) if ((await call('/mcp/app', LIST, '160.79.104.15')).status === 429) no++; assert.ok(no >= 30, `${no} of 60 turned away in shelter mode`);
  immune.set({ pace: { perMinute: 60, burst: 20 } }); no = 0; for (let i = 0; i < 20; i++) if ((await call('/mcp/app', LIST, '160.79.104.16')).status === 429) no++; assert.ok(no >= 12, `${no} of 20 turned away under the operator's pace`);
  immune.set({});
});

console.log(`\n${passed} proofs held, ${failed} failed`);
try { rmSync(dir, { recursive: true, force: true }); } catch {}

let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['one pace for everybody', 'node/immune.mjs', 'HOSTED_NETS.of(ip) ? HOSTED_PACE : PACE);', 'PACE);'],
    ['the wide pace for everybody', 'node/immune.mjs', 'HOSTED_NETS.of(ip) ? HOSTED_PACE : PACE);', 'HOSTED_PACE);'],
    ['shelter mode forgotten for a shared address', 'node/immune.mjs', "policy.pace || (policy.mode === 'shelter' ? SHELTER_PACE : HOSTED_NETS.of(ip) ? HOSTED_PACE : PACE);", "policy.pace || (HOSTED_NETS.of(ip) ? HOSTED_PACE : policy.mode === 'shelter' ? SHELTER_PACE : PACE);"],
    ['100 pages for all of Claude together', 'node/hosted.mjs', 'read: 200,', ''],
    ['the wide reading limit for every address', 'node/hosted.mjs', '&& HOSTED_NETS.of(ip) ? HOSTED_ROOM.times[what] : 1);', '? HOSTED_ROOM.times[what] : 1);'],
    ['writing made wider too', 'node/hosted.mjs', 'Object.hasOwn(HOSTED_ROOM.times, what) && HOSTED_NETS.of(ip) ? HOSTED_ROOM.times[what] : 1);', 'HOSTED_NETS.of(ip) ? HOSTED_ROOM.times[what] || 20 : 1);'],
    ['an offer at the app door', 'node/core.mjs', 'app && e?.readLimit ? APP_READ_LIMIT : ', ''],
    ['everybody behind Claude counted as one', 'node/core.mjs', "const named = !app || HOSTED_NETS.of(ip) === 'anthropic';", 'const named = !app;'],
    ['an id for everybody at the app door', 'node/core.mjs', "const named = !app || HOSTED_NETS.of(ip) === 'anthropic';", 'const named = true;'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-room-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/hostedroom-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 });
      const broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); } else { missed++; console.log(`  FAIL not caught: ${name}`); }
    } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`\n${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
