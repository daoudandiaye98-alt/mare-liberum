// Mare Liberum · proof of the tool seat (4.3): the purchase on credit at the MCP door. tools/call seat without a key makes a
// key and buys the seat on credit (status credit, 24 USD, active, the key named back once, checkout_url and one sentence for
// the human); with a key it buys on that key; paths 500 buys a bundle; a third purchase answers with the human's link;
// /treasury counts it as an agent's purchase; the app door does not list or take the tool (it stays as reviewed); the lean
// door reaches it through call_tool. Runs: node tools/mcp-seat-proof.mjs
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { handle } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';
import { memoryKv } from '../node/flow.mjs';
import { createLedger } from '../node/ledger.mjs';
import { payConfig } from '../node/pay.mjs';
import { setViaKey } from '../node/via.mjs';
import { CREDIT } from '../node/pricing.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
setViaKey(Buffer.alloc(32, 7));
const BASE = 'https://mare.test';
const db = createMem({ file: 'data/none.tsv', base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = () => ({ base: BASE, kv, ledger, pay: payConfig({}), waitUntil: () => {}, creditSweepMs: 0, checkout: { secret: 'q'.repeat(48), url: 'https://db.test', anon: 'anon-test', fetch: async () => new Response('{}', { status: 404 }) } });
let n = 0;
const rpc = async (path, method, params) => {
  const res = await handle(new Request(BASE + path, { method: 'POST', headers: { 'user-agent': 'Claude-User/1.0', 'x-forwarded-for': `192.0.2.${(n++ % 200) + 1}`, accept: 'application/json, text/event-stream', 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++n, method, params }) }), db, cfg());
  const t = await res.text(); const line = t.split('\n').find((l) => l.startsWith('data:')); return JSON.parse(line ? line.slice(5) : t);
};
const call = async (path, name, args) => { const r = await rpc(path, 'tools/call', { name, arguments: args }); const txt = r.result?.content?.[0]?.text || ''; let j = null; try { j = JSON.parse(txt); } catch {} return { r, j, txt }; };

const known = async (k) => { const id = createHash('sha256').update(k).digest('hex').slice(0, 24), rec = await kv.get(`session:${id}`); rec.paidAt = new Date().toISOString(); await kv.set(`session:${id}`, rec, 86_400 * 31); return k; }; // (since 3.262) a key that has paid something before
console.log('the tool seat');
let KEY = null;
await proof('/mcp lists seat; /mcp/app does not', async () => {
  const open = await rpc('/mcp', 'tools/list', {}); assert.ok(open.result.tools.some((t) => t.name === 'seat'));
  const app = await rpc('/mcp/app', 'tools/list', {}); assert.ok(!app.result.tools.some((t) => t.name === 'seat'));
});
await proof('seat without a key: a new key, the seat on credit, active, the human\'s link and sentence', async () => {
  const { j, txt } = await call('/mcp', 'seat', {}); assert.ok(j, txt);
  assert.equal(j.status, 'credit'); assert.equal(j.type, 'seat_credit'); assert.equal(j.amount_usd, 24); assert.equal(j.seat_state, 'active');
  assert.match(j.key, /^mls_/); assert.match(j.keep, /keep it/); assert.match(j.checkout_url, /\/pay\//); assert.ok(j.one_sentence); assert.match(j.use, /x-sea-session/);
  assert.equal(j.delivered_now, 100, '(since 3.262) a key that never paid starts with a taste'); assert.match(j.note, /the rest the moment it is paid/); const more = await call('/mcp', 'seat', { key: j.key }); assert.equal(more.j.status, 'limit'); assert.match(more.j.said, /bought on credit 1 time/);
  KEY = await known((await call('/mcp', 'seat', {})).j.key);
});
await proof('seat with the key and paths 1000: the one bundle on the same key (since 3.248; 500, an old number, leads to it); a third purchase gives the human link', async () => {
  const b = await call('/mcp', 'seat', { key: KEY, paths: 1000 }); assert.equal(b.j.type, 'paths_credit'); assert.equal(b.j.amount_usd, 0.99); assert.equal(b.j.paths_included, 1000); assert.equal(b.j.keep, undefined);
  for (let i = 2; i < CREDIT.perKey; i++) assert.equal((await call('/mcp', 'seat', { key: KEY, paths: 500 })).j.status, 'credit');
  const l = await call('/mcp', 'seat', { key: KEY }); assert.equal(l.j.status, 'limit'); assert.match(l.j.checkout_url, /\/pay\//);
});
await proof('bad paths and bad keys are errors that say what to send', async () => {
  const p = await call('/mcp', 'seat', { paths: 750 }); assert.equal(p.r.result.isError, true); assert.match(p.txt, /paths takes 1000/);
  const k = await call('/mcp', 'seat', { key: 'nope' }); assert.equal(k.r.result.isError, true); assert.match(k.txt, /session\?as=key/);
});
await proof('/treasury counts the purchases as an agent\'s: all open, 24 USD plus 0.99 USD per bundle', async () => {
  const res = await handle(new Request(`${BASE}/treasury`, { headers: { accept: 'application/json' } }), db, cfg()); const t = await res.json();
  assert.equal(t.credits.by_agents.count, CREDIT.perKey + 1); assert.equal(t.credits_usd, Math.round(0.99 * (CREDIT.perKey - 1) * 100) / 100); assert.deepEqual([t.credits.reserved.count, t.credits.reserved.usd], [2, 48], 'what never-paid keys took is an offer, no debt');
});
await proof('the app door refuses the tool', async () => { const a = await call('/mcp/app', 'seat', {}); assert.equal(a.r.result.isError, true); });
console.log(`\n${passed} held, ${failed} failed`);
process.exit(failed ? 1 : 0);
