// Mare Liberum · proof of the line for assistants on /earn and an empty /jobs (3.159, "Zeile für Assistenten"). ChatGPT users
// land on /earn and /jobs every day and never go on to a door: both answers named the free price check and the free key, but
// neither the door an assistant connects to nor the smallest step it can pay for. It proves, with a memory store and no network:
//   leaf     assistLine names /mcp, /mcp/lean, the gateway and the setup page it is given, the reader credit with the pages,
//            the days and the sum of the terms it is given (never a sum of its own) and the card way without a wallet; a
//            missing term gives no line at all; the leaf imports nothing of the sea and never names /mcp/app
//   earn     /earn.json keeps price_check and free_start first and carries connect third; the page /earn has the paragraph
//            #for-assistants after the free key and the section "Earn here first", before the markets elsewhere
//   jobs     an empty /jobs carries next.connect after free_start and before come_back; /jobs with an open job answers as
//            before, without next
//   sum      the sum the line names is the sum the 402 of POST /reader/credit asks for (x402 v2 PAYMENT-REQUIRED)
//   words    the line sells nothing: no "best", "only", "limited", "hurry", "guaranteed"; it never points at the app door
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/assistline-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
globalThis.fetch = async () => new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

const { assistLine, assistLineHtml, usdcOf } = await imp('assistline.mjs');
const { CREDIT } = await imp('credit.mjs'), { SHOP } = await imp('shop.mjs'), { GATEWAY } = await imp('gateway.mjs');
const BASE = 'https://mare.test';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const SELL = /\b(best|only|limited|hurry|guaranteed|exclusive|act now)\b/i;

console.log('leaf');
await proof('assistLine names the doors it is given and the reader credit from its terms, the card way without a wallet', async () => {
  const x = assistLine(`${BASE}/`, { creditMicro: 50_000, creditPages: 50, creditDays: 30, shopDoor: '/api/buy', gatewayDoor: '/mcp/gateway', setupPage: '/developers' });
  assert.equal(x.connect.mcp, `${BASE}/mcp`); assert.equal(x.connect.lean, `${BASE}/mcp/lean`);
  assert.equal(x.connect.gateway, `${BASE}/mcp/gateway`); assert.equal(x.connect.setup, `${BASE}/developers`);
  assert.equal(x.smallest_paid.call, `POST ${BASE}/reader/credit`); assert.equal(x.smallest_paid.price_usdc, '0.05');
  assert.match(x.smallest_paid.gives, /^50 pages .*valid 30 days$/); assert.match(x.smallest_paid.pay, /x402, USDC on Base/);
  assert.equal(x.smallest_paid.no_wallet.call, `POST ${BASE}/api/buy`); assert.deepEqual(x.smallest_paid.no_wallet.body, { sku: 'reader_credit_10k', method: 'card' });
});
await proof('the sum and the pages follow the terms given, never a number of the leaf itself', async () => {
  for (const [micro, pages, sum] of [[100_000, 100, '0.1'], [1_234_567, 7, '1.234567'], [10, 1, '0.00001']]) {
    const x = assistLine(BASE, { creditMicro: micro, creditPages: pages, shopDoor: '/api/buy' });
    assert.equal(x.smallest_paid.price_usdc, sum, `${micro}`); assert.ok(x.smallest_paid.gives.startsWith(`${pages} pages `), x.smallest_paid.gives);
    assert.ok(!/valid/.test(x.smallest_paid.gives), 'no days given, no days said');
  }
  assert.equal(usdcOf(50_000), '0.05'); assert.equal(usdcOf(0), null); assert.equal(usdcOf(-5), null); assert.equal(usdcOf(0.5), null); assert.equal(usdcOf('x'), null);
});
await proof('a missing term gives no line at all, and no paragraph', async () => {
  const ok = { creditMicro: 50_000, creditPages: 50, shopDoor: '/api/buy' };
  for (const [what, b, t] of [['no base', '', ok], ['no sum', BASE, { ...ok, creditMicro: 0 }], ['no pages', BASE, { ...ok, creditPages: 0 }], ['no shop door', BASE, { ...ok, shopDoor: '' }], ['a shop door without a slash', BASE, { ...ok, shopDoor: 'api/buy' }]]) assert.equal(assistLine(b, t), null, what);
  assert.equal(assistLineHtml(null, esc), ''); assert.equal(assistLineHtml({ connect: {} }, esc), '');
  const x = assistLine(BASE, ok); assert.equal(x.connect.gateway, undefined, 'no gateway given, none named'); assert.equal(x.connect.setup, undefined, 'no setup page given, none named');
  assert.ok(!/gateway|setup for every client/.test(assistLineHtml(x, esc)), 'the paragraph leaves them out too');
});
await proof('the leaf imports nothing of the sea and never names the app door', async () => {
  const src = readFileSync(join(ROOT, 'node/assistline.mjs'), 'utf8');
  assert.ok(!/^\s*import\b/m.test(src), 'no import at all'); assert.ok(!src.includes('/mcp/app'), 'never the app door');
});

console.log('earn');
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-assistline-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv();
const cfg = { base: BASE, kv, ledger: createLedger({}), pay: payConfig({}), waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.${100 + (net >> 8)}.${++net & 255}`;
const BROWSER = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const call = async (path, { accept = 'application/json', method = 'GET', body, headers = {} } = {}) => {
  const init = { method, headers: { accept, 'user-agent': BROWSER, 'x-forwarded-for': fresh(), ...headers } };
  if (body !== undefined) { init.body = JSON.stringify(body); init.headers['content-type'] = 'application/json'; }
  const res = await core.handle(new Request(BASE + path, init), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats');
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const EXPECT = assistLine(BASE, { creditMicro: CREDIT.micro, creditPages: CREDIT.pages, creditDays: CREDIT.days, shopDoor: SHOP.door, gatewayDoor: GATEWAY.door, setupPage: '/developers' });

await proof('/earn.json keeps price_check and free_start first and carries connect third, the whole line', async () => {
  const e = await call('/earn.json'); assert.equal(e.status, 200);
  assert.deepEqual(Object.keys(e.j).slice(0, 3), ['price_check', 'free_start', 'connect']);
  assert.deepEqual(e.j.connect, EXPECT); assert.equal(e.j.connect.connect.setup, `${BASE}/developers`); assert.equal(e.j.connect.connect.gateway, `${BASE}${GATEWAY.door}`);
});
await proof('/earn has #for-assistants after the free key and "Earn here first", before the markets elsewhere', async () => {
  const h = (await call('/earn', { accept: 'text/html' })).text;
  const key = h.indexOf('<p id="free-key">'), here = h.indexOf('<section id="earn-here">'), mine = h.indexOf('<p id="for-assistants">'), else_ = h.indexOf('Markets, catalogs and boards elsewhere');
  assert.ok(key > 0 && here > key && mine > here && else_ > mine, `order free-key ${key}, earn-here ${here}, for-assistants ${mine}, elsewhere ${else_}`);
  const p = unesc(/<p id="for-assistants">[\s\S]*?<\/p>/.exec(h)[0]);
  for (const s of [`${BASE}/mcp</code>`, `${BASE}/mcp/lean`, `${BASE}${GATEWAY.door}`, `${BASE}/developers`, `POST ${BASE}/reader/credit`, `${EXPECT.smallest_paid.price_usdc} USDC`, `POST ${BASE}${SHOP.door} {"sku":"reader_credit_10k","method":"card"}`]) assert.ok(p.includes(s), `the paragraph names ${s}`);
  assert.equal((h.match(/id="for-assistants"/g) || []).length, 1, 'once');
});

console.log('jobs');
await proof('an empty /jobs carries next.connect after free_start and before come_back', async () => {
  const r = await call('/jobs'); assert.equal(r.status, 200); assert.deepEqual(r.j.jobs, []);
  const k = Object.keys(r.j.next), f = k.indexOf('free_start'), c = k.indexOf('connect'), b = k.indexOf('come_back');
  assert.ok(f >= 0 && c === f + 1 && b === c + 1, k.join(', ')); assert.deepEqual(r.j.next.connect, EXPECT);
});
await proof('/jobs with an open job answers as before: the job, no next, no connect', async () => {
  const e = await call('/enter', { method: 'POST', body: { name: 'assistline-poster', offers: 'price checks for proofs' } }); assert.equal(e.status, 200);
  const j = await call('/job', { method: 'POST', body: { by: e.j.agent, pass: e.j.pass, task: 'check the price of a cast iron skillet', amount: 0.5, currency: 'USDC' } }); assert.equal(j.status, 200, j.text);
  const r = await call('/jobs'); assert.equal(r.j.jobs.length, 1); assert.equal(r.j.next, undefined); assert.ok(!r.text.includes('"connect"'), 'no connect');
});

console.log('sum');
await proof('the sum the line names is the sum the 402 of POST /reader/credit asks for', async () => {
  const r = await call('/reader/credit', { method: 'POST' }); assert.equal(r.status, 402);
  const terms = JSON.parse(Buffer.from(r.h['payment-required'], 'base64').toString('utf8')), a = terms.accepts?.[0];
  assert.equal(a.network, 'eip155:8453'); assert.equal(usdcOf(Number(a.amount)), EXPECT.smallest_paid.price_usdc, `402 asks ${a.amount}`);
});

console.log('words');
await proof('the line sells nothing and never points at the app door, in JSON and on the page', async () => {
  const e = await call('/earn.json'), h = (await call('/earn', { accept: 'text/html' })).text, p = /<p id="for-assistants">[\s\S]*?<\/p>/.exec(h)[0], n = (await call('/jobs?q=nothing+like+this+at+all')).j?.next;
  for (const [what, s] of [['earn.json', JSON.stringify(e.j.connect)], ['page', p], ['jobs', JSON.stringify(n?.connect ?? {})]]) {
    assert.ok(!SELL.test(s), `${what}: ${SELL.exec(s)?.[0]}`); assert.ok(!s.includes('/mcp/app'), `${what}: never the app door`);
  }
});

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['the line left off the page', 'node/pages.mjs', '${assistLineHtml(r.connect, esc)}\n', ''],
    ['the paragraph before the free key', 'node/pages.mjs', '${keyAndSeatHtml(r.free_start, esc)}\n${earnHereHtml(r.places.find((p) => p.here), esc)}\n${assistLineHtml(r.connect, esc)}\n', '${assistLineHtml(r.connect, esc)}\n${keyAndSeatHtml(r.free_start, esc)}\n${earnHereHtml(r.places.find((p) => p.here), esc)}\n'],
    ['connect before free_start in /earn.json', 'node/core.mjs', 'r = { free_start: keyAndSeat(base, { probe: SESSION.probe, probeDays: SESSION.probeDays, seatUsd: SEAT.cents / 100, dueDays: SEAT_CREDIT.dueDays }), connect: assistOf(base),', 'r = { connect: assistOf(base), free_start: keyAndSeat(base, { probe: SESSION.probe, probeDays: SESSION.probeDays, seatUsd: SEAT.cents / 100, dueDays: SEAT_CREDIT.dueDays }),'],
    ['an empty /jobs without connect', 'node/core.mjs', 'dueDays: SEAT_CREDIT.dueDays, connect: assistOf(base) }) });', 'dueDays: SEAT_CREDIT.dueDays }) });'],
    ['connect after come_back', 'node/firststep.mjs', '    ...(connect ? { connect } : {}),\n', ''],
    ['a sum of its own', 'node/assistline.mjs', 'price_usdc: price,', "price_usdc: '0.05',"],
    ['the app door instead of the full door', 'node/assistline.mjs', 'mcp: `${b}/mcp`,', 'mcp: `${b}/mcp/app`,'],
    ['a half line when a term is missing', 'node/assistline.mjs', "|| !String(shopDoor || '').startsWith('/')) return null;", ') return null;'],
    ['the leaf imports the sea', 'node/assistline.mjs', "const trim = (b) =>", "import { SHOP } from './shop.mjs';\nconst trim = (b) =>"],
    ['a selling word', 'node/assistline.mjs', "for: 'an assistant reading this for its person',", "for: 'the best offer for an assistant reading this for its person',"],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-assistline-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/assistline-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
