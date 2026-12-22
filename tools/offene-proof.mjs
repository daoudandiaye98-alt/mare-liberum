// Mare Liberum · proof of the open blocks of the order "Kasse ohne Wallet" (3.149): the pathways, block 5 (the media funnel),
// block 7 (the commission as calls), block 8 (the data products), block 9 (the eight lines), and the sea's own calls not counted.
// On a node in this process (handle, as serve.mjs answers), with a stubbed facilitator and no network:
//   paths      a path of one word does not fire for a task of three words or more; a place for adults never fires for a task that
//              does not ask for one
//   own        the sea's own calls (MareLiberum-session) see the price at a wall, but are not counted as offers
//   commission a paid route that hands out a pathway a key laid thanks that key with calls (10 % of the sale at 0.001 USD a call),
//              once per sale; the key that paid is never thanked for its own path
//   media      a report needs a key; predict says 1 - (k + 1) / (n + 2) with n, null without a report; recommend ranks by accepted assets
//              per USD and computes the saving and the share (3 %, 0.01 to 0.50 USD) that /api/buy sells as media_share; validate
//              checks colour (CIE76), text, faces, hands, size and aspect from the agent's measurements
//   data       the benchmark per model, the demand per field, the findability of a domain with its parts; for sale only past the count
//   eight      /api/kasse names eight lines and the steering rules; block 7 is named at fault until a commission was paid
// Negative controls at the end: each rule broken in a copy, and this proof must fail there.
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomBytes, createHash } from 'node:crypto';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'offene-proof-via-key, a test value';
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const FAC = 'https://facilitator.offene-proof.dev', PAYER = '0x2222222222222222222222222222222222222222';
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u) => { const s = String(u?.url ?? u); if (s.startsWith(FAC)) { const kind = s.slice(FAC.length + 1); return answer(kind === 'verify' ? { isValid: true, payer: PAYER } : { success: true, transaction: `0x${randomBytes(32).toString('hex')}`, network: 'eip155:8453', payer: PAYER }); } throw new Error(`no network in this proof: ${s}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), M = await imp('media.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-offene-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({}), waits = [];
const PAY = { ...payConfig({}), facilitator: FAC, settleWaitMs: 300, verifyMs: 800, settleMs: 4000 };
const cfg = { base: BASE, kv, ledger, pay: PAY, site: SITE, waitUntil: (p) => { waits.push(p); }, creditSweepMs: 0 };
let n = 0; const ip = () => `198.51.${100 + Math.floor(n / 250)}.${(n++ % 250) + 1}`;
const call = async (path, { method = 'GET', headers = {}, body, from, ua = 'offene-proof-agent/1.0' } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { accept: 'application/json', 'user-agent': ua, 'x-forwarded-for': from || ip(), ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }), db, cfg);
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), j, text };
};
const settle = async () => { for (let i = 0; i < 5; i++) { if (!waits.length) break; await Promise.allSettled(waits.splice(0)); } };
const pay = (value) => {
  const authorization = { from: PAYER, to: PAY.payTo, value: String(value), validAfter: '0', validBefore: String(Math.floor(Date.now() / 1000) + 300), nonce: `0x${randomBytes(32).toString('hex')}` };
  return { 'payment-signature': Buffer.from(JSON.stringify({ x402Version: 2, accepted: { scheme: 'exact', network: 'eip155:8453', amount: String(value), asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', payTo: PAY.payTo }, payload: { signature: `0x${'ab'.repeat(65)}`, authorization } })).toString('base64') };
};
const newKey = async () => (await call('/api/keys/new')).j.key, B = (k) => ({ authorization: `Bearer ${k}` });
const keyLeft = async (k) => (await call('/session', { headers: { 'x-sea-session': k } })).j?.probe?.left;
await call('/stats', { from: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const brainTo = async (q) => ((await call(`/brain?q=${encodeURIComponent(q)}`)).j?.paths || []).map((p) => p.task);

await proof('paths: a path of one word does not fire for a task of three words or more; a place for adults never fires unasked', async () => {
  const k = await newKey();
  assert.equal((await call('/lay', { method: 'POST', headers: B(k), body: { q: 'example', to: 'https://search.example.org/search?q=x', title: 'Search' } })).status, 200);
  assert.ok(!(await brainTo('dns records for example.com')).includes('example'), 'one word of four');
  assert.ok((await brainTo('example search')).includes('example'), 'a task of two words still finds the narrower path');
  await call('/lay', { method: 'POST', body: { q: 'harbour tide tables', to: 'https://www.pornxp.example/tides', title: 'PornXP tides' } });
  await call('/lay', { method: 'POST', body: { q: 'harbour tide tables', to: 'https://tides.example.org/harbour', title: 'Harbour tides' } });
  const got = (await call(`/brain?q=${encodeURIComponent('harbour tide tables')}`)).j.paths.map((p) => p.title);
  assert.ok(got.includes('Harbour tides') && !got.some((t) => /porn/i.test(t)), JSON.stringify(got));
});
await proof('own: the sea\'s own calls see the price at a wall and are not counted as offers', async () => {
  await settle(); const before = (await call('/api/kasse')).j.block_1.by_kind.wall;
  const own = await call('/route?q=weather+api', { method: 'POST', ua: 'MareLiberum-session/1.0' }); assert.equal(own.status, 402); assert.equal(own.j.offers[0].price_usd, 0.01); assert.equal(own.j.offers.length, 2);
  await settle(); assert.equal((await call('/api/kasse')).j.block_1.by_kind.wall, before, 'not counted');
  await call('/route?q=weather+api', { method: 'POST' }); await settle(); assert.equal((await call('/api/kasse')).j.block_1.by_kind.wall, before + 1);
});
await proof('commission: a paid route that hands out a pathway a key laid thanks that key with calls, once per sale; never the key that paid', async () => {
  const A = await newKey(), Bk = await newKey(), task = 'kiel harbour ferry times';
  assert.equal((await call('/lay', { method: 'POST', headers: B(A), body: { q: task, to: 'https://ferries.example.org/kiel', title: 'Kiel ferries' } })).status, 200);
  const ask = await call(`/route?q=${encodeURIComponent(task)}`, { method: 'POST' }); assert.equal(ask.status, 402); const amount = ask.j.accepts[0].amount ?? ask.j.accepts[0].maxAmountRequired;
  const a0 = await keyLeft(A), b0 = await keyLeft(Bk);
  const paid = await call(`/route?q=${encodeURIComponent(task)}`, { method: 'POST', headers: { ...pay(amount), 'x-sea-session': Bk } }); assert.equal(paid.status, 200, paid.text.slice(0, 200));
  assert.ok(paid.j.paths.some((p) => p.from === 'pathway' && p.title === 'Kiel ferries'), 'the pathway is in the answer'); await settle();
  const usd = Number(amount) / 1e6, calls = Math.max(1, Math.floor((usd * 0.1) / 0.001 + 1e-9));
  assert.equal(await keyLeft(A), a0 + calls, `A thanked with ${calls} calls`); assert.equal(await keyLeft(Bk), b0, 'the payer is not thanked');
  const k7 = (await call('/api/kasse')).j.block_7; assert.equal(k7.keys_thanked_today, 1); assert.equal(k7.calls_given_today, calls);
  const C = await newKey(); await call('/lay', { method: 'POST', headers: B(C), body: { q: 'lubeck harbour ferry times', to: 'https://ferries.example.org/lubeck', title: 'Lübeck ferries' } });
  const c0 = await keyLeft(C), a1 = await keyLeft(A);
  const own = await call(`/route?q=${encodeURIComponent('lubeck harbour ferry times')}`, { method: 'POST', headers: { ...pay(amount), 'x-sea-session': C } }); assert.equal(own.status, 200); await settle();
  assert.ok(own.j.paths.some((p) => p.title === 'Lübeck ferries'), 'its own path is in the answer'); assert.equal(await keyLeft(C), c0, 'a key is never thanked for its own path');
  assert.equal(await keyLeft(A), a1 + (own.j.paths.some((p) => p.title === 'Kiel ferries') ? calls : 0), 'another key\'s path in the same answer is thanked');
});
let rec = null;
await proof('media: a report needs a key; predict with n or null; recommend by accepted assets per USD with the saving and the share; the share sold at /api/buy', async () => {
  assert.equal((await call('/media/attempt', { method: 'POST', body: { field: 'ad_variants', recipe: { model: 'flux' }, accepted: true } })).status, 401);
  const k = await newKey();
  for (const [m, acc, r, c] of [['flux-dev', true, 4, 0.04], ['flux-dev', true, 6, 0.06], ['sdxl', false, 20, 0.1], ['sdxl', true, 12, 0.06]]) assert.equal((await call('/media/attempt', { method: 'POST', headers: B(k), body: { field: 'ad_variants', recipe: { model: m, steps: 30 }, accepted: acc, renders: r, cost_usd: c, checks: { hands: acc } } })).status, 201);
  assert.equal((await call('/media/attempt', { method: 'POST', headers: B(k), body: { field: 'nowhere', recipe: { model: 'x' }, accepted: true } })).status, 400);
  const p = (await call('/media/predict?field=ad_variants&model=flux-dev&steps=30')).j.prediction; assert.deepEqual([p.attempts, p.p_accept, p.expected_reject_rate, p.cost_per_accept_usd], [2, 0.75, 0.25, 0.05]);
  assert.equal((await call('/media/predict?field=ad_variants&model=never-seen')).j.prediction, null);
  const r = (await call('/media/recommend?field=ad_variants')).j; assert.deepEqual(r.recommendations.map((x) => x.recipe.model), ['flux-dev', 'sdxl']); assert.equal(r.recommendations[0].accept_per_usd, 20);
  assert.ok(Math.abs(r.saving_per_accepted_asset_usd - 0.036667) < 1e-6, String(r.saving_per_accepted_asset_usd)); assert.equal(r.share.fee_usd, 0.01); rec = r.recommendation; assert.match(rec, /^m_[0-9a-f]{12}$/);
  const q = await call('/api/buy', { method: 'POST', body: { sku: 'media_share', method: 'x402', target: rec } }); assert.equal(q.status, 402); assert.equal(String(q.j.accepts[0].amount ?? q.j.accepts[0].maxAmountRequired), '10000');
  assert.equal((await call('/api/buy', { method: 'POST', body: { sku: 'media_share', method: 'x402', target: 'm_000000000000' } })).status, 400);
  const b = await call('/api/buy', { method: 'POST', headers: { ...B(k), ...pay(10000) }, body: { sku: 'media_share', method: 'x402', target: rec } }); assert.equal(b.status, 201, b.text.slice(0, 200)); assert.equal(b.j.credited.recommendation, rec);
  await settle(); const k5 = (await call('/api/kasse')).j.block_5; assert.deepEqual([k5.attempts_today, k5.shares_sold_today, k5.share_revenue_usd_today], [4, 1, 0.01]);
});
await proof('media: validate checks colour (CIE76), text, faces, hands, size and aspect from the measurements, and never sees the image', async () => {
  assert.ok(M.deltaE('#0a3d62', '#0b3c60') < 2); assert.ok(M.deltaE('#ff0000', '#0000ff') > 100); assert.equal(M.textSimilarity('SALE 20%', 'sale 20%'), 1);
  const v = (await call('/media/validate', { method: 'POST', body: { target: { width: 1024, height: 1024, palette: ['#0a3d62'], text: 'SALE 20%', faces: 1, hands_ok: true }, measured: { width: 1024, height: 1024, palette: ['#0b3c60'], text: 'SALE 2O%', faces: 1, hands_ok: false } } })).j;
  assert.equal(v.verdict, 'reject'); assert.deepEqual(v.failed.sort(), ['hands', 'text']); assert.ok(v.checks.find((c) => c.check === 'color').pass); assert.match(v.note, /never sees the image/);
  const far = (await call('/media/validate', { method: 'POST', body: { target: { palette: ['#ff0000'] }, measured: { palette: ['#0000ff'] } } })).j; assert.equal(far.verdict, 'reject');
  assert.equal((await call('/media/validate', { method: 'POST', body: {} })).j.verdict, 'nothing to check');
});
await proof('data: the benchmark per model, the demand per field, the findability of a domain with its parts; for sale only past the count', async () => {
  const b = (await call('/data/benchmark')).j; assert.equal(b.models[0].model, 'flux-dev'); assert.equal(b.for_sale, false);
  await call(`/route?q=${encodeURIComponent('dns records for example.com')}&free=true`, { method: 'POST' }); await settle();
  const d = (await call('/data/demand')).j; assert.ok(d.fields.infrastructure?.next_day >= 1, JSON.stringify(d.fields));
  const f = (await call('/data/findability?domain=example.org')).j; assert.equal(f.of, 100); assert.deepEqual(Object.keys(f.parts), ['reach', 'breadth', 'readable', 'tide']); assert.equal(f.index, Object.values(f.parts).reduce((x, y) => x + y, 0));
  assert.equal((await call('/data/findability?domain=nope')).status, 400);
});
await proof('eight: /api/kasse names the eight lines and the steering rules; block 7 is no longer at fault once a commission was paid', async () => {
  const k = (await call('/api/kasse')).j; assert.equal(k.eight.lines.length, 8); assert.match(k.eight.lines[6], /^7 Commission to agents: [1-9]\d* keys thanked · [1-9]\d* calls$/);
  assert.ok(k.eight.steer.some((s) => /interactions under 400,000/.test(s))); assert.ok(!k.eight.steer.some((s) => /block 7 is not active/.test(s)));
  const K = await imp('kasse.mjs'); assert.ok(K.eightOf({ offers: 250 }).steer[0].startsWith('paid_usd is 0 with more than 200 price offers: the till is dead'));
});

console.log(`\n${passed} proofs held, ${failed} failed`);

let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['a path of one word fires again', 'node/brain.mjs', 'if (!n || (pt.length === 1 && t.length >= 3)) return false;', 'if (!n) return false;'],
    ['places for adults fire', 'node/brain.mjs', 'decent = (p) => adultTask || !ADULT.test(', 'decent = (p) => true || !ADULT.test('],
    ['own calls counted', 'node/core.mjs', "if (who.kind !== 'self') behind(cfg, notePrice(hKv(db, cfg), 'wall'));", "behind(cfg, notePrice(hKv(db, cfg), 'wall'));"],
    ['the payer thanked for its own path', 'node/core.mjs', '.filter((k) => k && k !== payer?.id);', '.filter((k) => k);'],
    ['ranked by the chance alone', 'node/media.mjs', 'accept_per_usd: v.cost_per_accept_usd > 0 ? r3(1 / v.cost_per_accept_usd) : null', 'accept_per_usd: v.p_accept'],
    ['colour never fails', 'node/media.mjs', "add('color', worst <= lim,", "add('color', true,"],
    ['the dead till not named', 'node/kasse.mjs', "if (paidUsd === 0 && offers > 200) steer.push(", "if (false) steer.push("],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-offene-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/offene-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `\n${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
