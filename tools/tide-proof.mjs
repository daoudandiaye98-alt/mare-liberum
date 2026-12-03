// Mare Liberum · proof of tide.txt (3.136, the order "THE TIDE", block 1; node/tide.mjs): robots.txt for paying machines.
// It proves, on a node in this process (handle, as serve.mjs answers), with a stubbed web and DNS (no network):
//   the file: GET /tide.txt and /.well-known/tide.txt answer the terms of this site as text, every field the format knows,
//   valid with the full score; GET /tide.schema.json is the JSON Schema of the parsed file (seven fields, weights 100 in all)
//   the format: a full file scores 100; Tide, Max-Price-Per-Call and Cancel alone hold (45); without Cancel or with an error
//   a file does not hold; an HTML page at /tide.txt is no file; lines the format does not know are listed, never guessed
//   the probe: GET /api/tide/probe?domain=<host> reads /tide.txt (then /.well-known/tide.txt), scores it and counts it; a site
//   whose file holds is known (GET /api/tide), a site without one is not; a second probe within ten minutes is answered from
//   memory and not fetched; no address, no internal name, and no name that leads to a private address is ever fetched
//   the rank: a site whose tide.txt holds rises in the results of /find by its score, every other keeps its place
//   the terms: POST /api/tide/agree with a key agrees in one call (held to the site's budget and price ceiling); next names
//   no call above the agreed ceiling to that key; POST /api/tide/cancel ends the terms in one call; without a key: 401
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/tide-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'tide-proof-via-key, a test value';
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };

// ------------------------------------------------------------------ the world: sites with and without tide.txt, DNS
const FULL = `# the terms of a shop for machines
Tide: 1
Budget: 50 USD/30d
Max-Price-Per-Call: 0.05 USD
Allow: /api/
Disallow: /admin
Poll: 120
Callback: poll https://good.tide-proof.dev/changes
Cancel: POST https://good.tide-proof.dev/tide/cancel
Pay: x402, card
`;
const fetched = [];
globalThis.fetch = async (u) => {
  const url = new URL(String(u?.url ?? u)); fetched.push(url.href);
  if (!url.hostname.endsWith('.tide-proof.dev')) throw new Error(`the proof does not use the network: ${url.href.slice(0, 80)}`);
  const text = (body, type = 'text/plain') => new Response(body, { status: 200, headers: { 'content-type': type } });
  if (url.hostname === 'good.tide-proof.dev' && url.pathname === '/tide.txt') return text(FULL);
  if (url.hostname === 'wk.tide-proof.dev' && url.pathname === '/.well-known/tide.txt') return text('Tide: 1\nMax-Price-Per-Call: 1 USDC\nCancel: DELETE https://wk.tide-proof.dev/terms\n');
  if (url.hostname === 'half.tide-proof.dev' && url.pathname === '/tide.txt') return text('Tide: 1\nMax-Price-Per-Call: 0.10 USD\nPoll: 30\n');
  if (url.hostname === 'page.tide-proof.dev') return text('<!doctype html><html><body>Welcome</body></html>', 'text/html');
  return new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
};
// a name under gone. leads to a private address: it is never fetched
createRequire(import.meta.url)('node:dns').promises.lookup = async (host) => (String(host).startsWith('gone.') ? [{ address: '10.0.0.7', family: 4 }] : [{ address: '93.184.216.34', family: 4 }]);
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test';
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { parseTide, scoreTide, rankWithTide, FIELDS } = await imp('tide.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-tide-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } }, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net}`;
const call = async (path, { method = 'GET', accept = 'application/json', headers = {}, body } = {}) => {
  const h = { accept, 'user-agent': 'tide-proof-agent/1.0', 'x-forwarded-for': fresh(), ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers };
  const res = await core.handle(new Request(BASE + path, { method, headers: h, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats');
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const newKey = async () => { const r = await call('/api/keys/new'); assert.equal(r.status, 200, r.text.slice(0, 200)); return r.j.key; };
const B = (k) => ({ authorization: `Bearer ${k}` });

console.log('the file and its schema');
await proof('GET /tide.txt and /.well-known/tide.txt: the terms of this site as text (budget 500 USD in 30 days, at most 1 USD a call, all paths, poll 60 s, changes in /feed, agree and cancel in one call each), valid with the full score', async () => {
  for (const p of ['/tide.txt', '/.well-known/tide.txt']) {
    const r = await call(p, { accept: 'text/plain' }); assert.equal(r.status, 200); assert.match(r.h['content-type'], /^text\/plain/);
    const t = parseTide(r.text), s = scoreTide(t);
    assert.deepEqual([s.valid, s.score, t.errors, t.unknown], [true, 100, [], []], JSON.stringify(t));
    assert.deepEqual(t.budget, { amount: 500, unit: 'USD', period_days: 30 }); assert.deepEqual(t.max_price_per_call, { amount: 1, unit: 'USD' }); assert.deepEqual(t.allow, ['/']); assert.equal(t.poll_seconds, 60);
    assert.deepEqual(t.callback, { mode: 'poll', url: `${BASE}/feed` }); assert.deepEqual(t.agree, { method: 'POST', url: `${BASE}/api/tide/agree` }); assert.deepEqual(t.cancel, { method: 'POST', url: `${BASE}/api/tide/cancel` });
    assert.deepEqual(t.pay, ['x402', 'link', 'card', 'invoice']);
  }
  const s = await call('/tide.schema.json'); assert.equal(s.status, 200); assert.equal(s.j.$id, `${BASE}/tide.schema.json`); assert.deepEqual(s.j.required, ['version', 'max_price_per_call', 'cancel']);
  assert.equal(s.j.fields.length, 7); assert.equal(s.j.fields.reduce((a, f) => a + f.weight, 0), 100); assert.equal(FIELDS.reduce((a, f) => a + f.weight, 0), 100);
});
await proof('the format: a full file scores 100; Tide, Max-Price-Per-Call and Cancel alone hold (45); without Cancel, or with an error, a file does not hold; unknown lines are listed', async () => {
  const full = parseTide(FULL); assert.deepEqual(scoreTide(full), { score: 100, valid: true, missing: [] }); assert.deepEqual(full.disallow, ['/admin']); assert.deepEqual(full.budget, { amount: 50, unit: 'USD', period_days: 30 });
  const min = scoreTide(parseTide('Tide: 1\nMax-Price-Per-Call: 0.01 USDC\nCancel: POST https://a.example.org/x\n')); assert.deepEqual([min.valid, min.score], [true, 45]);
  const noCancel = scoreTide(parseTide('Tide: 1\nMax-Price-Per-Call: 0.10 USD\nPoll: 30\n')); assert.equal(noCancel.valid, false); assert.ok(noCancel.missing.includes('Cancel'));
  const bad = parseTide('Tide: 1\nMax-Price-Per-Call: cheap\nCancel: POST http://plain.example.org/x\nColour: blue\n'); assert.equal(bad.errors.length, 2); assert.deepEqual(bad.unknown, [4]); assert.equal(scoreTide(bad).valid, false);
  assert.equal(parseTide('Tide: 2\n').version, null);
});

console.log('the probe');
await proof('GET /api/tide/probe?domain=<host>: the file read, scored and counted; a site whose file holds is known at GET /api/tide and rises; the second probe within ten minutes is not fetched again', async () => {
  const before = (await call('/api/tide')).j; assert.equal(before.known, 0);
  const r = await call('/api/tide/probe?domain=good.tide-proof.dev'); assert.equal(r.status, 200, r.text.slice(0, 200));
  assert.deepEqual([r.j.domain, r.j.found, r.j.valid, r.j.score, r.j.url], ['good.tide-proof.dev', true, true, 100, 'https://good.tide-proof.dev/tide.txt']); assert.match(r.j.rank, /^up/); assert.equal(r.j.terms.max_price_per_call.amount, 0.05);
  const n = fetched.length, again = await call('/api/tide/probe?domain=good.tide-proof.dev'); assert.equal(again.j.cached, true); assert.equal(fetched.length, n, 'not fetched again');
  const wk = await call('/api/tide/probe?domain=https://wk.tide-proof.dev/some/page'); assert.deepEqual([wk.j.domain, wk.j.found, wk.j.valid, wk.j.score, wk.j.url], ['wk.tide-proof.dev', true, true, 45, 'https://wk.tide-proof.dev/.well-known/tide.txt']);
  const half = await call('/api/tide/probe?domain=half.tide-proof.dev'); assert.deepEqual([half.j.found, half.j.valid], [true, false]); assert.match(half.j.rank, /^as it is/);
  const none = await call('/api/tide/probe?domain=none.tide-proof.dev'); assert.deepEqual([none.j.found, none.j.valid, none.j.score], [false, false, 0]);
  const page = await call('/api/tide/probe?domain=page.tide-proof.dev'); assert.equal(page.j.found, false, 'an HTML page is no tide.txt');
  const after = (await call('/api/tide')).j; assert.equal(after.known, 2); assert.deepEqual(after.sites.map((x) => [x.domain, x.score]), [['good.tide-proof.dev', 100], ['wk.tide-proof.dev', 45]]);
  assert.equal(after.seen_without, 1, 'a file that does not hold is seen, not known'); assert.equal(after.probes_today - before.probes_today, 5); assert.equal(after.probes_total - before.probes_total, 5);
});
await proof('no address, no internal name and no name that leads to a private address is ever fetched; a site name is asked for', async () => {
  const n = fetched.length;
  for (const d of ['10.0.0.7', 'localhost', 'intranet.corp', '', 'http://127.0.0.1/x']) { const r = await call(`/api/tide/probe?domain=${encodeURIComponent(d)}`); assert.equal(r.status, 400, `${d}: ${r.status}`); assert.equal(r.j.code, 'tide_domain'); }
  const g = await call('/api/tide/probe?domain=gone.tide-proof.dev'); assert.equal(g.status, 200); assert.deepEqual([g.j.found, g.j.blocked], [false, true]);
  assert.equal(fetched.length, n, 'nothing fetched');
});
await proof('the rank: a site whose tide.txt holds rises in the results of /find by its score, every other keeps its place', async () => {
  const sites = [{ site: 'a.org' }, { site: 'b.org' }, { site: 'www.good.org' }, { site: 'c.org' }, { site: 'half.org' }, { site: 'wk.org' }];
  const known = { 'good.org': { valid: true, score: 100, url: 'https://good.org/tide.txt' }, 'wk.org': { valid: true, score: 45, url: 'https://wk.org/.well-known/tide.txt' }, 'half.org': { valid: false, score: 25 } };
  const r = rankWithTide(sites, known); assert.deepEqual(r.map((s) => s.site), ['www.good.org', 'wk.org', 'a.org', 'b.org', 'c.org', 'half.org']);
  assert.deepEqual(r[0].tide, { score: 100, file: 'https://good.org/tide.txt' }); assert.equal(r[2].tide, undefined); assert.equal(r[5].tide, undefined);
  assert.deepEqual(rankWithTide(sites, {}).map((s) => s.site), sites.map((s) => s.site));
});

console.log('the terms');
await proof('POST /api/tide/agree with a key: the terms in one call, held to the site (budget at most 500 USD, at most 1 USD a call); GET /api/tide/terms shows them; next names no call above the ceiling to that key; POST /api/tide/cancel ends them in one call', async () => {
  assert.equal((await call('/api/tide/agree', { method: 'POST', body: {} })).status, 401);
  const k = await newKey(), seat = (await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'seat_30d', method: 'x402' } })).j.next; assert.ok(seat.price_usd > 0.5, `before: ${JSON.stringify(seat).slice(0, 160)}`);
  const a = await call('/api/tide/agree', { method: 'POST', headers: B(k), body: { budget_usd: 9999, max_price_per_call_usd: 0.5 } }); assert.equal(a.status, 201, a.text.slice(0, 200));
  assert.deepEqual([a.j.terms.budget_usd, a.j.terms.max_price_per_call_usd, a.j.terms.period_days], [500, 0.5, 30]); assert.match(a.j.terms.id, /^td_[0-9a-f]{12}$/); assert.deepEqual(a.j.cancel, { method: 'POST', url: `${BASE}/api/tide/cancel` });
  assert.deepEqual((await call('/api/tide/terms', { headers: B(k) })).j.terms, a.j.terms);
  const capped = (await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'seat_30d', method: 'x402' } })).j; assert.ok(!capped.next || capped.next.price_usd <= 0.5, JSON.stringify(capped.next).slice(0, 200)); if (capped.next) assert.match(capped.next.capped, /0\.5 USD a call/);
  const other = await newKey(); assert.equal((await call('/api/buy', { method: 'POST', headers: B(other), body: { sku: 'seat_30d', method: 'x402' } })).j.next.price_usd, seat.price_usd, 'another key keeps its next');
  const c = await call('/api/tide/cancel', { method: 'POST', headers: B(k) }); assert.deepEqual([c.status, c.j.cancelled], [200, true]);
  assert.equal((await call('/api/tide/terms', { headers: B(k) })).j.terms, null); assert.equal((await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'seat_30d', method: 'x402' } })).j.next.price_usd, seat.price_usd, 'next as before');
  assert.equal((await call('/api/tide/cancel', { method: 'POST', headers: B(k) })).j.cancelled, false);
});

console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['a name that leads to a private address fetched', 'node/core.mjs', ': (await publicDns(host)) ? await probeTide(', ': true ? await probeTide('],
    ['a file without Cancel holds', 'node/tide.mjs', "{ key: 'cancel', name: 'Cancel', weight: 20, required: true,", "{ key: 'cancel', name: 'Cancel', weight: 20,"],
    ['a site with tide.txt does not rise', 'node/tide.mjs', 'export function rankWithTide(sites, known) {', 'export function rankWithTide(sites, known) { return sites || [];'],
    ['an agreement above the site budget', 'node/tide.mjs', 'const budget = Math.min(n(ask?.budget_usd) ?? site.budgetUsd, site.budgetUsd)', 'const budget = n(ask?.budget_usd) ?? site.budgetUsd'],
    ['next above the agreed ceiling', 'node/core.mjs', 'if (cap > 0 && f.next.price_usd > cap) f.next =', 'if (false) f.next ='],
    ['cancel keeps the terms', 'node/core.mjs', 'await kvo.set(k, null, 60); return json({ cancelled: !!t,', 'return json({ cancelled: !!t,'],
    ['every probe fetched again', 'node/core.mjs', "const cached = await kvo.get(`tide:probe:${host}`); if (cached) return", "const cached = null; if (cached) return"],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-tide-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/tide-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
