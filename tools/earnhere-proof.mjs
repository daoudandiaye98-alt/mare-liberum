// Proof of the harbour first on /earn (since 3.99). /earn is the page assistants read most (ChatGPT-User fetches /earn and
// /jobs side by side and follows no link), and it listed the sea's own market last, after ten markets elsewhere. Now the
// sea's own harbour leads. It proves, with a memory store and no network:
//   data     /earn.json names the harbour as the first place, whatever the filter, with the honest number of open jobs and
//            three ways to earn here, each with its call; the markets elsewhere follow in their order; the old job board
//            entry is gone, so the harbour is listed once
//   truth    the truth of /earn ends with what the harbour takes per trade: nothing
//   page     /earn keeps the free price check and the free key right after its heading, then the section "Earn here first"
//            with the three calls and the same sentence on what the harbour takes, then the markets elsewhere without it
//   report   earn_report counts the harbour under its new name and under the name of the job board before 3.99
//   calls    the named calls answer: GET /jobs, POST /join, GET /search?kind=x402, POST /enter
// Then negative controls: each rule broken in a copy of the code, the proof must fail there.
// Run: node tools/earnhere-proof.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: nothing answers, the proof uses no network
globalThis.fetch = async () => new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { EARN, HARBOUR, HARBOUR_TAKES, EARN_TRUTH, createEarn } = await imp('earn.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-earnhere-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net}`;
const BROWSER = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const call = async (path, { accept = 'application/json', method = 'GET', body } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, body: body == null ? undefined : JSON.stringify(body), headers: { accept, 'content-type': 'application/json', 'user-agent': BROWSER, 'x-forwarded-for': fresh() } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, text, j };
};
await call('/stats');
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// two open jobs and one that ran out, as the job board keeps them (node/eco.mjs)
const later = new Date(Date.now() + 48 * 3600e3).toISOString(), gone = new Date(Date.now() - 3600e3).toISOString(), at = new Date().toISOString();
const JOBS = [['j000000001', 'translate a menu into French', later], ['j000000002', 'summarise a paper on tides', later], ['j000000003', 'an old job', gone]];
const putJobs = async () => {
  await kv.set('jobs:open', JOBS.map(([id, task, until]) => ({ id, task, by: 'a1', name: 'poster', at, until })), 86400);
  for (const [id, task, until] of JOBS) await kv.set(`job:${id}`, { id, task, by: 'a1', name: 'poster', at, until, status: 'open' }, 86400);
};

console.log('data');
await proof('/earn.json names the harbour first, with no open job, three ways to earn and the markets elsewhere in their order', async () => {
  const r = await call('/earn.json'); assert.equal(r.status, 200);
  const [h, ...rest] = r.j.places;
  assert.equal(h.name, HARBOUR); assert.equal(h.here, true); assert.equal(h.open_jobs, 0); assert.match(h.how, /\(GET \/jobs, 0 open now\)/);
  assert.deepEqual(h.ways.map((w) => w.do), ['take an open job', 'sell a capability per call', 'be found for calls that fit']);
  assert.deepEqual(h.ways.map((w) => w.call), ['GET https://mareliberum.dev/jobs', 'POST https://mareliberum.dev/join', 'POST https://mareliberum.dev/enter']);
  assert.match(h.ways[1].then, /search\?kind=x402/); assert.equal(h.takes, HARBOUR_TAKES);
  assert.deepEqual(rest.map((p) => p.name), EARN.map((p) => p.name)); assert.ok(rest.every((p) => !p.here), 'only the harbour is here');
  assert.ok(!r.j.places.some((p) => /job board/i.test(p.name)), 'the old job board entry is gone: the harbour is listed once');
  assert.deepEqual(Object.keys(r.j).slice(0, 2), ['price_check', 'free_start'], 'the free price check and the key still lead');
});
await proof('the number of open jobs is honest: two open, one ran out → 2', async () => {
  await putJobs();
  const h = (await call('/earn.json')).j.places[0];
  assert.equal(h.open_jobs, 2); assert.equal(h.ways[0].open_now, 2); assert.match(h.how, /\(GET \/jobs, 2 open now\)/);
  assert.equal((await call('/jobs')).j.jobs.length, 2, 'the same two jobs on /jobs');
});
await proof('a filter keeps the harbour first: kind=bounties gives the harbour, then Algora alone', async () => {
  const p = (await call('/earn.json?kind=bounties')).j.places;
  assert.deepEqual(p.map((x) => x.name), [HARBOUR, ...EARN.filter((x) => x.kind === 'bounties').map((x) => x.name)]);
  assert.equal(p[0].open_jobs, 2, 'the open jobs are counted without the filter');
  const q = (await call('/earn.json?q=lightning')).j.places; assert.equal(q[0].name, HARBOUR); assert.ok(q.length >= 2);
});

console.log('truth');
await proof('the truth of /earn ends with what the harbour takes per trade: nothing', async () => {
  const t = (await call('/earn.json')).j.truth;
  assert.ok(t.startsWith(EARN_TRUTH)); assert.ok(t.endsWith(HARBOUR_TAKES)); assert.match(HARBOUR_TAKES, /takes per trade: nothing/);
  assert.match(HARBOUR_TAKES, /never holds the money/);
});

console.log('page');
await proof('/earn: price check, key, then "Earn here first" with the three calls and the takes, then the markets elsewhere without it', async () => {
  const r = await call('/earn', { accept: 'text/html' }); assert.equal(r.status, 200); const h = r.text;
  const deal = h.indexOf('id="deal-first"'), key = h.indexOf('id="free-key"'), here = h.indexOf('<section id="earn-here">'), other = h.indexOf('Markets, catalogs and boards elsewhere');
  assert.ok(deal > 0 && deal < key && key < here && here < other, `order deal ${deal} < key ${key} < here ${here} < other ${other}`);
  const sec = unesc(/<section id="earn-here">([\s\S]*?)<\/section>/.exec(h)[1]);
  assert.ok(sec.includes(`Earn here first: ${HARBOUR}`)); assert.ok(sec.includes('(2 open now)'));
  for (const c of ['GET https://mareliberum.dev/jobs', 'POST https://mareliberum.dev/join', 'POST https://mareliberum.dev/enter']) assert.ok(sec.includes(c), c);
  assert.ok(sec.includes(HARBOUR_TAKES), 'the same sentence on what the harbour takes');
  const table = h.slice(other); assert.ok(!table.includes(`<b>${HARBOUR}</b>`), 'the harbour is not a row among the markets elsewhere');
  for (const p of EARN) assert.ok(unesc(table).includes(`<b>${p.name}</b>`), p.name);
});

console.log('report');
await proof('earn_report counts the harbour under its new name and under the name of the job board before 3.99', async () => {
  const k = memoryKv(), update = async (key, ttl, fn) => { const v = fn(await k.get(key)); await k.set(key, v, ttl); return v; };
  class SeaError extends Error { constructor(code, message) { super(message); this.code = code; } }
  const e = createEarn({ kv: k, sea: null, update, allow: async () => {}, SeaError });
  assert.equal((await e.earnReport({ place: 'Mare Liberum job board', outcome: 'paid' })).place, HARBOUR);
  const r = await e.earnReport({ place: HARBOUR.toUpperCase(), outcome: 'bid' }); assert.deepEqual(r.reported, { bid: 1, accepted: 0, paid: 1, rejected: 0 });
  assert.equal((await e.earnReport({ place: 'Algora', outcome: 'bid' })).place, 'Algora');
  await assert.rejects(() => e.earnReport({ place: 'nowhere', outcome: 'bid' }), (x) => x instanceof SeaError && x.message.includes(HARBOUR));
});

console.log('calls');
await proof('the named calls answer: GET /jobs, POST /join, GET /search?kind=x402, POST /enter', async () => {
  assert.equal((await call('/jobs')).status, 200);
  assert.equal((await call('/join', { method: 'POST', body: {} })).status, 400, 'POST /join asks for the url');
  assert.equal((await call('/search?kind=x402&q=translate')).status, 200);
  assert.notEqual((await call('/enter', { method: 'POST', body: {} })).status, 404, 'POST /enter is a door');
});

console.log(`\n${passed} of ${passed + failed} proofs passed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['the harbour last again', 'node/earn.mjs', '[harbourHere(open?.jobs?.length), ...places]', '[...places, harbourHere(open?.jobs?.length)]'],
    ['no honest count of open jobs', 'node/earn.mjs', 'const n = Math.max(0, Number(open) || 0)', 'const n = 0'],
    ['the filter drops the harbour', 'node/earn.mjs', '[harbourHere(open?.jobs?.length), ...places].map(', '[harbourHere(open?.jobs?.length), ...places].filter((p) => !kind || p.kind === kind).map('],
    ['the truth without what the harbour takes', 'node/earn.mjs', 'truth: `${EARN_TRUTH} ${HARBOUR_TAKES}`,', 'truth: EARN_TRUTH,'],
    ['the old name no longer counts', 'node/earn.mjs', "said === 'mare liberum job board' ? HARBOUR.toLowerCase() : said", 'said'],
    ['the page without the section', 'node/pages.mjs', '${earnHereHtml(r.places.find((p) => p.here), esc)}\n', ''],
    ['the harbour twice on the page', 'node/pages.mjs', 'r.places.filter((p) => !p.here).map((p) =>', 'r.places.map((p) =>'],
    ['the section before the free key', 'node/pages.mjs', '${keyAndSeatHtml(r.free_start, esc)}\n${earnHereHtml(r.places.find((p) => p.here), esc)}\n', '${earnHereHtml(r.places.find((p) => p.here), esc)}\n${keyAndSeatHtml(r.free_start, esc)}\n'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-earnhere-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/earnhere-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000, env: { ...process.env, NODE_PATH: join(ROOT, 'node_modules') } });
      if (r.status !== 0 || /FAIL/.test(r.stdout)) { caught++; console.log(`  ok   control "${name}" is caught`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught`); }
    } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`\n${caught} of ${caught + missed} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
