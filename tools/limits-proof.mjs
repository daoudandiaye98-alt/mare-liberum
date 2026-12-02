// Proof of the limits of the traffic order, block 6 (3.122.0, node/immune.mjs COST, node/core.mjs POST /route?free=true):
//   pages     the pages that lie ready weigh 1 in an address's pace: a reading page /read/<id>, an entry /e/<id>, a page of the
//             open index /index/<n>; a crawler walks 300 of them at once from one address
//   reader    the reader weighs 5 (/r/<url>, /read?url=): 60 reads at once from one address, then it waits (429: a flood)
//   quota     a quota is a sale: past the 60 free samples of the hour, POST /route?q=<task>&free=true answers 402 with the x402
//             terms of the full list for that task (accepts, the price, the payment-required header), Retry-After and the free brain
//   flood     a flood stays a 429 with Retry-After (the immune pace), never a 402: nobody is sold their way past a flood
// Runs without the network: node tools/limits-proof.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createImmune, immune } from '../node/immune.mjs';
import { handle } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';
import { createLedger } from '../node/ledger.mjs';
import { payConfig } from '../node/pay.mjs';

for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const clock = (t = Date.parse('2026-12-02T20:00:00Z')) => { const c = () => t; c.add = (ms) => { t += ms; }; return c; };
const burst = (im, ip, path) => { let n = 0; while (!im.meet({ ip, path }) && n < 1000) n++; return n; };

await proof('pages: a reading page, an entry page and a page of the open index weigh 1; a crawler walks 300 at once', async () => {
  for (const [i, path] of ['/read/a69188fdd697fac1', '/read/heise.de/heise-online-a69188fdd697fac1', '/e/mcp.example:mcp:tool', '/index/2'].entries()) {
    const im = createImmune({ now: clock() }); im.use({ every: 0 });
    assert.equal(burst(im, `198.51.100.${10 + i}`, path), 300, `${path} weighs 1`);
  }
});

await proof('reader: /r/<url> and /read?url= weigh 5: 60 at once from one address, then it waits', async () => {
  for (const [i, path] of ['/r/https://example.com/', '/read'].entries()) {
    const im = createImmune({ now: clock() }); im.use({ every: 0 });
    assert.equal(burst(im, `198.51.100.${20 + i}`, path), 60, `${path} weighs 5`);
  }
});

await proof('flood: past the pace the answer is 429 with Retry-After, never a 402', async () => {
  const im = createImmune({ now: clock() }); im.use({ every: 0 });
  burst(im, '198.51.100.30', '/e/x'); const r = im.meet({ ip: '198.51.100.30', path: '/e/x' });
  assert.equal(r.status, 429); assert.ok(Number(r.headers['retry-after']) > 0); assert.equal(r.body.error.code, 'RESOURCE_EXHAUSTED');
});

await proof('quota: past the 60 free samples of the hour POST /route?free=true answers 402 with the price of the full list, Retry-After and the free brain', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mare-limits-')), file = join(dir, 'sea.tsv');
  try {
    writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
    const BASE = 'https://mare.test', db = createMem({ file, base: BASE }), cfg = { base: BASE, pay: payConfig({}), ledger: createLedger({}), waitUntil: () => {} };
    immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
    const at = () => handle(new Request(`${BASE}/route?q=limits+proof&free=true`, { method: 'POST', headers: { accept: 'application/json', 'user-agent': 'limits-proof/1.0', 'x-forwarded-for': '198.51.100.40' } }), db, cfg);
    const first = await at(); assert.notEqual(first.status, 402, 'the first sample is free');
    let last; for (let i = 1; i < 61; i++) last = await at();
    assert.equal(last.status, 402, 'the 61st sample of the hour is a sale');
    assert.ok(Number(last.headers.get('retry-after')) > 0, 'and says when the free samples come again');
    assert.ok(last.headers.get('payment-required'), 'the x402 terms in the header');
    const j = await last.json();
    assert.ok(Array.isArray(j.accepts) && j.accepts.length, 'the x402 terms in the body');
    assert.ok(Number(j.amount_usd) > 0, 'with the price');
    assert.match(j.brain, /\/brain\?q=limits%20proof|\/brain\?q=limits\+proof/, 'the free brain for the same task');
    assert.equal(j.error.code, 'RESOURCE_EXHAUSTED');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

console.log(`\nlimits proof: ${passed} ok, ${failed} failed`);
process.exit(failed ? 1 : 0);
