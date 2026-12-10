// Proof of the pathways laid by the sea (3.187.0, node/seapath.mjs, node/pathwaydoor.mjs, node/pathway.mjs fromPlace, node/core.mjs):
//   id        a sea pathway's id is 14 hex digits, the same for the same entry, different for 300,000 different entries
//   place     the task is what the entry says it does (its kind in front when the words do not say it), the place its own https
//             address (else its page on the sea), the day the day the index was drawn; nothing else is made up
//   one       GET /pathways/<id>.json for an entry with a page of its own is a pathway/1 document, laid by the sea and said so,
//             status proposed, with one go step to the entry's address; a thin entry (no page of its own) has none: 404
//   list      GET /pathways/sea?page=n lists them 100 at a time, as many as the pages of the index; past the end it is empty
//   apart     the list of /pathways (what agents walked and the courses) never holds them, it names their number apart
//   brain     GET /brain says the pathways agents walked and those the sea laid apart, and their sum; its page says both
//   answer    a place of the open index in the brain's answer names its pathway, and that pathway opens
// Runs without the network: node tools/seapath-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'seapath-proof-via-key, a test value';
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

const W = 'seapath-proof.dev';
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };

const BASE = 'https://mare.test';
const core = await imp('core.mjs'), { createMem, hayOf, metaOf } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { seaPathId, seaPlace } = await imp('seapath.mjs');

// a sea of 250 entries with a page each (240 tools, 10 stores that never say "store"), and 4 thin ones (no endpoint)
const pad = (i) => String(i).padStart(3, '0');
const rows = [
  ...Array.from({ length: 240 }, (_, i) => ({ id: `urn:air:${W}:mcp:tool-${pad(i)}`, display_name: `Proof tool ${pad(i)}`, type: 'application/mcp-server-card+json', url: `https://tool-${pad(i)}.${W}/mcp`, kind: 'mcp', source: 'mcp-registry', publisher: W, endpoints: [{ url: `https://tool-${pad(i)}.${W}/mcp`, transport: 'streamable-http' }], description: `MCP server ${pad(i)} reads kettle prices for agents and answers questions about them in plain words.` })),
  ...Array.from({ length: 10 }, (_, i) => ({ id: `urn:air:${W}:shop:s-${i}`, display_name: `Proof shop ${i}`, type: 'application/ucp-store+json', url: `http://shop-${i}.${W}/`, kind: 'merchant', source: 'ucp-stores', publisher: W, endpoints: [{ url: `http://shop-${i}.${W}/api` }], description: `Hand-made ceramic kettles and cups, shipped from Lisbon to all of Europe, number ${i}.` })),
  ...Array.from({ length: 4 }, (_, i) => ({ id: `urn:air:${W}:mcp:bare-${i}`, display_name: `Bare ${i}`, type: 'application/mcp-server-card+json', url: `https://bare-${i}.${W}/`, kind: 'mcp', source: 'mcp-registry', publisher: W, description: 'An entry without an endpoint, so without a page of its own in the open index.' })),
];
const dir = mkdtempSync(join(tmpdir(), 'mare-seapath-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, rows.map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}`).sort().join('\n') + '\n');
writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-12-10T05:59:45.676Z', entries: rows.length, lakes: { 'mcp-registry': 244, 'ucp-stores': 10 } }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: {}, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.${100 + Math.floor(net / 250)}.${(net++ % 250) + 1}`;
const call = async (path, { headers = {}, ua = 'seapath-proof-agent/1.0', accept = 'application/json' } = {}) => {
  const res = await core.handle(new Request(BASE + path, { headers: { 'user-agent': ua, 'x-forwarded-for': fresh(), accept, ...headers } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : '';
  let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats');
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const { count } = await db('mare_pages_count', {});
const tool = rows[7], shop = rows[243], bare = rows[251];

await proof('id: 14 hex digits, the same for the same entry, none shared among 300,000 entries', () => {
  assert.equal(count, 250, `250 entries have a page of their own, mare_pages_count says ${count}`);
  assert.match(seaPathId(tool.id), /^[0-9a-f]{14}$/); assert.equal(seaPathId(tool.id), seaPathId(String(tool.id)));
  const ids = new Set(); for (let i = 0; i < 300_000; i++) ids.add(seaPathId(`urn:air:x:${i}`)); assert.equal(ids.size, 300_000);
  assert.equal(seaPathId(''), null);
});
await proof('place: the task is what the entry says (its kind in front when the words do not say it), the place its own https address, else its page; nothing made up', () => {
  const e = { identifier: tool.id, displayName: tool.display_name, url: tool.url, description: tool.description, metadata: { kind: 'mcp', endpoints: tool.endpoints } };
  const p = seaPlace(e, { base: BASE, at: '2026-12-10T05:59:45.676Z' });
  assert.equal(p.to, tool.url); assert.equal(p.title, tool.display_name); assert.equal(p.laidBy, 'sea'); assert.equal(p.at, '2026-12-10T05:59:45.676Z');
  assert.ok(tool.description.startsWith(p.task), 'the entry says MCP: no kind in front'); assert.ok(p.task.length <= 120);
  const s = seaPlace({ identifier: shop.id, displayName: shop.display_name, url: shop.url, description: shop.description, metadata: { kind: 'merchant', endpoints: shop.endpoints } }, { base: BASE, at: '2026-12-10T05:59:45.676Z' });
  assert.ok(s.task.startsWith('store: Hand-made ceramic kettles'), s.task); assert.equal(s.to, `${BASE}/e/${encodeURIComponent(shop.id)}`, 'no https address of its own: its page on the sea');
  assert.equal(seaPlace({ identifier: 'x', displayName: 'X', url: 'https://x.dev/', description: 'y', metadata: {} }, { base: BASE }), null, 'no day, no pathway');
  assert.ok(seaPlace({ identifier: 'x', displayName: 'Tiny', url: 'https://x.dev/', description: 'y', metadata: { kind: 'api' } }, { base: BASE, at: '2026-12-10T05:59:45.676Z' }).task === 'API: Tiny', 'an entry that says little: its kind and name');
});
await proof('one: /pathways/<id>.json of an entry with a page is a pathway/1 document laid by the sea, proposed, one go step; a thin entry has none', async () => {
  const r = await call(`/pathways/${seaPathId(tool.id)}.json`); assert.equal(r.status, 200, r.text.slice(0, 200));
  const d = r.j; assert.equal(d.format, 'pathway/1'); assert.equal(d.body.id, seaPathId(tool.id));
  assert.deepEqual(d.body.author, { agent: 'house', name: 'laid by the sea from its open index; no agent has walked it yet' });
  assert.equal(d.body.steps.length, 1); assert.equal(d.body.steps[0].args.to, tool.url); assert.equal(d.body.kind, 'index-mcp');
  assert.equal(d.state.status, 'proposed'); assert.ok(d.body.task.words.includes('kettle') || d.body.task.words.includes('prices'), JSON.stringify(d.body.task));
  assert.equal((await call(`/pathways/${seaPathId(bare.id)}.json`)).status, 404, 'no page of its own, no pathway');
  assert.equal((await call(`/pathways/${seaPathId('urn:air:nowhere')}.json`)).status, 404);
});
await proof('list: /pathways/sea lists them 100 at a time, as many as the pages of the index; the last page has no next, past the end is empty', async () => {
  const a = await call('/pathways/sea?page=1'), b = await call('/pathways/sea?page=3'), c = await call('/pathways/sea?page=9');
  assert.equal(a.status, 200); assert.equal(a.j.laid_by, 'sea'); assert.equal(a.j.total, 250); assert.equal(a.j.pages, 3); assert.equal(a.j.items.length, 100);
  assert.equal(a.j.next.next, `${BASE}/pathways/sea?page=2`); assert.equal(b.j.items.length, 50); assert.equal(b.j.next.next, undefined); assert.equal(c.j.items.length, 0);
  const all = new Set([...(await call('/pathways/sea?page=1')).j.items, ...(await call('/pathways/sea?page=2')).j.items, ...b.j.items].map((d) => d.body.id));
  assert.equal(all.size, 250, 'every page of the index once'); assert.ok(!all.has(seaPathId(bare.id)));
  assert.ok(a.j.items.every((d) => d.body.author.name.startsWith('laid by the sea') && d.state.status === 'proposed'));
});
await proof('apart: the list of /pathways holds what agents walked and the courses, never these; it names their number apart', async () => {
  const r = await call('/pathways'); assert.equal(r.status, 200);
  assert.ok(!r.j.items.some((d) => d.body.author?.name?.startsWith('laid by the sea')));
  assert.equal(r.j.laid_by_sea.count, 250); assert.equal(r.j.laid_by_sea.list, `${BASE}/pathways/sea?page=1`);
});
await proof('brain: /brain says the pathways agents walked and those the sea laid apart, and their sum; its page says both', async () => {
  const r = await call('/brain'); assert.equal(r.status, 200);
  assert.equal(r.j.pathways, 0, 'no agent walked one yet'); assert.equal(r.j.pathways_laid_by_sea, 250); assert.equal(r.j.pathways_all, 250);
  const h = await call('/brain', { ua: 'Mozilla/5.0', accept: 'text/html' });
  assert.match(h.text, /0 pathways walked by agents · <a href="\/pathways\/sea">250 laid by the sea<\/a> from its open index \(proposed until agents report\)/);
});
await proof('answer: a place of the open index in the brain\'s answer names its pathway, and that pathway opens', async () => {
  const r = await call('/brain?q=Proof%20tool%20007');
  const pl = (r.j.places || []).filter((p) => p.from === 'the open index');
  assert.ok(pl.length > 0, JSON.stringify(r.j).slice(0, 300));
  for (const p of pl.slice(0, 3)) { assert.match(p.pathway, /^https:\/\/mare\.test\/pathways\/[0-9a-f]{14}\.json$/); const d = await call(p.pathway.slice(BASE.length)); assert.equal(d.status, 200); assert.ok(rows.some((x) => x.url === d.j.body.steps[0].args.to), d.j.body.steps[0].args.to); }
});

console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed ? 1 : 0);
