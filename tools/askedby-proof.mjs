// Mare Liberum · proof of who asks at a paid door, and where (3.233, node/readpay.mjs createFunnel, node/core.mjs, node/buycheck.mjs).
// It proves, with the node in this process and no network:
//   leaf     each 402 adds one to asked, one to a kind of caller and one to a place, so the three sums stay equal; a kind or a
//            place the sea has no word for is named other and paid_door; a day kept before 3.233 is read without them
//   doors    the paid door itself, a purchase only opened by a link, a free door past its limit, the same through a check link of a buy page, the purchase door and
//            the address of a domain proof are told apart, each by the kind of its caller
//   kept     only doors, kinds, places and numbers are stored: no address, no client string, nothing that was asked for
//   shown    /funnel.json and its past days carry both with their rule, and llms.txt says what they mean
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/askedby-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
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
// The only sites of this world end in .askedby.dev: one page each, no robots.txt.
globalThis.fetch = async (u) => {
  const x = new URL(String(u?.url ?? u)); if (!x.hostname.endsWith('.askedby.dev')) throw new Error(`the proof does not use the network: ${x.href.slice(0, 80)}`);
  return x.pathname === '/' ? new Response('<!doctype html><html><head><title>A shop</title></head><body><h1>A shop</h1><p>Ropes and sails for small boats.</p></body></html>', { status: 200, headers: { 'content-type': 'text/html' } }) : new Response('not here', { status: 404 });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

const BASE = 'https://mare.test', LLMS = readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), SITE = { '/llms.txt': { body: LLMS, type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { createFunnel, ASKED } = await imp('readpay.mjs');
const { fromBuy, offersChecked } = await imp('buycheck.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-askedby-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), cfg = { base: BASE, kv, ledger: createLedger({}), pay: payConfig({}), site: SITE, openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
const UA = { tool: 'python-requests/2.32.3', own: 'MareLiberum-session/1.0', claude: 'Claude-User', named: 'SomeBuyer/7 (+https://buyer.example)' };
let net = 0; const fresh = () => `198.51.100.${++net}`;
const call = async (path, { ua = UA.tool, ip = fresh(), method = 'GET', body, accept = 'application/json' } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { accept, 'x-forwarded-for': ip, 'user-agent': ua, ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, text, j };
};
await call('/stats'); immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const funnel = async (q = '') => (await call(`/funnel.json${q}`, { ua: UA.own, ip: '127.0.0.1' })).j;
const sum = (o) => Object.values(o || {}).reduce((a, n) => a + n, 0);
// What a few requests add at one door: { asked, by, at }, only what changed.
const added = async (door, fn) => {
  const a = await funnel(); await fn(); const b = await funnel(), less = (x, y) => Object.fromEntries(Object.entries(x || {}).map(([k, n]) => [k, n - (y?.[k] || 0)]).filter(([, n]) => n));
  return { asked: (b.asked[door] || 0) - (a.asked[door] || 0), by: less(b.asked_by[door], a.asked_by[door]), at: less(b.asked_at[door], a.asked_at[door]) };
};

console.log('leaf');
await proof('one 402 is one in asked, one kind of caller and one place; a word the sea does not know is other and paid_door', async () => {
  const f = createFunnel({ kv: memoryKv() });
  await f.asked('check', { kind: 'tool', at: 'free_limit' }); await f.asked('check', { kind: 'tool', at: 'own_link' }); await f.asked('check', { kind: 'a person by name', at: 'a secret place' }); await f.asked('check'); await f.paid('check', 10_000);
  const t = await f.today(); assert.deepEqual([t.asked, t.asked_by, t.asked_at, t.paid], [{ check: 4 }, { check: { tool: 2, other: 2 } }, { check: { free_limit: 1, own_link: 1, paid_door: 2 } }, { check: 1 }]); assert.equal(t.asked_rule, ASKED.rule);
});
await proof('(since 3.267) a payment of whoever runs the sea counts under tests, never under paid; the five of 27 December 2026 stand there too, and a stranger of that day stays paid', async () => {
  const f = createFunnel({ kv: memoryKv() }); await f.paid('read', 10_000, true); await f.paid('read', 10_000); const t = await f.today(); assert.deepEqual([t.paid, t.paid_usd, t.tests, t.tests_usd], [{ read: 1 }, '0.010000', { read: 1 }, '0.010000']); assert.match(t.tests_rule, /in no sum of paid/);
  const k = memoryKv(), d = '2026-12-27', five = { read: 1, route: 1, check: 1, deal: 1, pack: 1 }, on = () => createFunnel({ kv: k, now: () => Date.parse(`${d}T20:00:00Z`) });
  await k.set(`funnel:${d}`, { asked: {}, paid: { ...five }, micro: 90_000 }, 86400); let x = await on().today(); assert.deepEqual([x.paid, x.paid_usd, x.tests, x.tests_usd], [{}, '0.000000', five, '0.090000']);
  await on().paid('read', 10_000); x = await on().of(d); assert.deepEqual([x.paid, x.paid_usd, x.tests_usd], [{ read: 1 }, '0.010000', '0.090000']); assert.deepEqual((await k.get(`funnel:${d}`)).paid, { ...five, read: 2 }, 'what was kept is not rewritten');
  await k.set('funnel:2026-12-26', { asked: {}, paid: { ...five }, micro: 90_000 }, 86400); assert.equal((await on().of('2026-12-26')).paid_usd, '0.090000', 'no other day is touched');
});
await proof('a burst loses none; what is handed out cannot change what is kept; a day from before 3.233 goes on being counted', async () => {
  const k2 = memoryKv(), d = new Date().toISOString().slice(0, 10); await k2.set(`funnel:${d}`, { asked: { buy: 5 }, paid: {}, micro: 0 }, 86400);
  const f = createFunnel({ kv: k2 }); assert.deepEqual((await f.today()).asked_by, {}); await Promise.all(Array.from({ length: 20 }, () => f.asked('buy', { kind: 'crawler', at: 'proof_page' })));
  const t = await f.today(); t.asked_by.buy.crawler = 99; t.asked_at.buy.proof_page = 99;
  const again = await createFunnel({ kv: k2 }).of(d); assert.deepEqual([again.asked, again.asked_by, again.asked_at], [{ buy: 25 }, { buy: { crawler: 20 } }, { buy: { proof_page: 20 } }]); assert.equal((await f.today()).asked_by.buy.crawler, 20);
  const after = createFunnel({ kv: k2 }); await after.asked('buy', { kind: 'crawler', at: 'proof_page' }); assert.deepEqual([(await after.of(d)).asked_by, (await after.of(d)).asked_at], [{ buy: { crawler: 21 } }, { buy: { proof_page: 21 } }], 'a node that starts anew goes on where the last one stood');
});

console.log('doors');
await proof('the paid doors themselves without a payment are paid_door, by the kind of their caller', async () => {
  for (const [door, path] of [['check', '/x402/check?site=a.example'], ['deal', '/x402/deal?q=kettle'], ['pack', '/x402/pack?url=https://a.example/'], ['read', '/x402/read?url=https://a.example/']]) assert.deepEqual(await added(door, async () => { const r = await call(path); assert.equal(r.status, 402, `${path}: ${r.status}`); }), { asked: 1, by: { tool: 1 }, at: { paid_door: 1 } }, door);
  for (const [door, path] of [['route', '/route?q=read a page'], ['credit', '/reader/credit'], ['buy', '/api/buy?sku=micro_pack_1000']]) assert.deepEqual(await added(door, async () => { const r = await call(path, { method: 'POST', body: door === 'buy' ? { sku: 'micro_pack_1000', method: 'x402' } : {}, ua: UA.claude }); assert.equal(r.status, 402, `${path}: ${r.status} ${r.text.slice(0, 200)}`); }), { asked: 1, by: { assistant: 1 }, at: { paid_door: 1 } }, door);
});
await proof('the free check past its limit is free_limit, and so is the free deal check; a client with a name of its own is unknown', async () => {
  const ip = fresh(); for (let i = 0; i < 20; i++) assert.equal((await call(`/check?site=s${i}.askedby.dev&format=json`, { ip, ua: UA.named })).status, 200);
  assert.deepEqual(await added('check', async () => assert.equal((await call('/check?site=last.askedby.dev&format=json', { ip, ua: UA.named })).status, 402)), { asked: 1, by: { unknown: 1 }, at: { free_limit: 1 } });
  const ip2 = fresh(); for (let i = 0; i < 10; i++) await call(`/deal?q=kettle ${i}`, { ip: ip2 });
  assert.deepEqual(await added('deal', async () => assert.equal((await call('/deal?q=kettle', { ip: ip2 })).status, 402)), { asked: 1, by: { tool: 1 }, at: { free_limit: 1 } });
});
await proof('the same deal check through the link of a buy page is own_link: every link there says where it comes from, and checks the same page', async () => {
  const [p] = offersChecked([{ title: 'Kettle', url: 'https://shop.example/products/kettle' }], BASE); assert.equal(p.check_price, `${BASE}/deal?url=${encodeURIComponent('https://shop.example/products/kettle')}&from=buy`);
  const ip = fresh(); for (let i = 0; i < 10; i++) await call(`/deal?q=kettle ${i}`, { ip });
  assert.deepEqual(await added('deal', async () => assert.equal((await call(p.check_price.slice(BASE.length), { ip })).status, 402)), { asked: 1, by: { tool: 1 }, at: { own_link: 1 } });
  assert.deepEqual(['from=buy', 'from=buyer', 'x=1', ''].map((q) => fromBuy(new URLSearchParams(q))), [true, false, false, false]); assert.equal(fromBuy(), false);
});
await proof('the address of a domain proof asks at the purchase door as proof_page', async () => {
  assert.deepEqual(await added('buy', async () => assert.equal((await call('/proof/a-shop.example')).status, 402)), { asked: 1, by: { tool: 1 }, at: { proof_page: 1 } });
});

await proof('the purchase door opened with GET, as the links on the page of an entry do, is buy_link; a purchase begun with POST is paid_door', async () => {
  const link = '/api/buy?sku=domain_proof_1&target=a-shop.example';
  for (const method of ['GET', 'HEAD']) assert.deepEqual(await added('buy', async () => assert.equal((await call(link, { method })).status, 402)), { asked: 1, by: { tool: 1 }, at: { buy_link: 1 } }, method);
  assert.deepEqual(await added('buy', async () => assert.equal((await call('/api/buy', { method: 'POST', body: { sku: 'domain_proof_1', method: 'x402', target: 'a-shop.example' } })).status, 402)), { asked: 1, by: { tool: 1 }, at: { paid_door: 1 } });
});

console.log('kept and shown');
await proof('for every door the kinds and the places sum up to asked', async () => {
  const t = await funnel(); assert.ok(Object.keys(t.asked).length >= 7); for (const [door, n] of Object.entries(t.asked)) assert.deepEqual([sum(t.asked_by[door]), sum(t.asked_at[door])], [n, n], door);
});
await proof('only doors, kinds, places and numbers are stored', async () => {
  const raw = JSON.stringify(await kv.get(`funnel:${new Date().toISOString().slice(0, 10)}`)); assert.ok(raw.includes('own_link'));
  for (const bad of ['198.51', 'python', 'SomeBuyer', 'Claude', 'askedby', 'kettle', 'http']) assert.ok(!raw.includes(bad), `${bad} is not kept`);
});
await proof('/funnel.json names both with their rule right after asked, a past day too; llms.txt says what each place means', async () => {
  const t = await funnel(); assert.deepEqual(Object.keys(t).slice(0, 5), ['day', 'asked', 'asked_by', 'asked_at', 'asked_rule']); for (const k of ASKED.at) assert.ok(ASKED.rule.includes(`${k}: `), k);
  const d = new Date(Date.now() - 3 * 86400e3).toISOString().slice(0, 10); await kv.set(`funnel:${d}`, { asked: { check: 2 }, paid: {}, micro: 0, by: { check: { tool: 2 } }, at: { check: { paid_door: 2 } } }, 86400);
  const p = await funnel(`?day=${d}`); assert.deepEqual([p.asked_by, p.asked_at], [{ check: { tool: 2 } }, { check: { paid_door: 2 } }]);
  const line = /\nWho asks at a paid door \(since 3\.233\): [^\n]*/.exec(LLMS)?.[0] || ''; for (const k of ASKED.at) assert.ok(line.includes(k), k); assert.match(line, /never an address/);
});
console.log(`\n${passed} proofs held, ${failed} failed`);

let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls') && !failed) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const PAY = 'node/readpay.mjs', CORE = 'node/core.mjs', CONTROLS = [
    ['the kind not counted', PAY, "one(c.by, door, ASKED.kinds.includes(of.kind) ? of.kind : 'other');", ''],
    ['the place not counted', PAY, " one(c.at, door, ASKED.at.includes(of.at) ? of.at : 'paid_door');", ''],
    ['a kind nobody knows kept under its name', PAY, "ASKED.kinds.includes(of.kind) ? of.kind : 'other'", "of.kind || 'other'"],
    ['a place nobody knows kept under its name', PAY, "ASKED.at.includes(of.at) ? of.at : 'paid_door'", "of.at || 'paid_door'"],
    ['a sale counted as a question', PAY, "Math.max(0, Number(micro) || 0))", "Math.max(0, Number(micro) || 0), {})"],
    ['forgotten at a restart', PAY, 'tmicro: Number(v.tmicro) || 0, ...two(v) }', 'tmicro: Number(v.tmicro) || 0, by: {}, at: {} }'],
    ['handed out as it is kept', PAY, 'const said = (c) => ({ asked_by: two(c).by, asked_at: two(c).at });', 'const said = (c) => ({ asked_by: c?.by || {}, asked_at: c?.at || {} });'],
    ['a day beside the five is changed too', PAY, "m = FUNNEL_TESTS[d];", "m = FUNNEL_TESTS['2026-12-27'];"],
    ['a test stands under paid', PAY, "bump(own ? 'tests' : 'paid',", "bump('paid',"],
    ['a past day without them', PAY, 'asked: { ...(c?.asked || {}) }, ...said(c), ...money(d, c), what: \'one past', 'asked: { ...(c?.asked || {}) }, ...money(d, c), what: \'one past'],
    ['the free limit of check told as the paid door', CORE, "e.checkLimit) { funnelOf(db, cfg).asked('check', { kind: ctx.whoKind, at: 'free_limit' });", "e.checkLimit) { funnelOf(db, cfg).asked('check', { kind: ctx.whoKind, at: 'paid_door' });"],
    ['the caller at the paid check left out', CORE, "asked('check', { kind: ctx.whoKind, at: 'paid_door' })", "asked('check', { at: 'paid_door' })"],
    ['the caller at the purchase door left out', CORE, "asked('buy', { ...ask, at: ask.at ||", "asked('buy', { at: ask.at ||"],
    ['a link to the purchase door told as a purchase begun', CORE, "(method0 === 'POST' ? 'paid_door' : 'buy_link')", "'paid_door'"],
    ['every purchase begun told as a link', CORE, "(method0 === 'POST' ? 'paid_door' : 'buy_link')", "'buy_link'"],
    ['a domain proof told as a link to the purchase door', CORE, "at: ask.at || (method0", "at: (method0"],
    ['a check link told as a wish to buy', CORE, "fromBuy(url.searchParams) ? 'own_link' : 'free_limit'", "'free_limit'"],
    ['every free deal check told as a link', CORE, "fromBuy(url.searchParams) ? 'own_link' : 'free_limit'", "'own_link'"],
    ['a link without its mark', 'node/buycheck.mjs', 'return c ? `${c}&from=buy` : null;', 'return c;'],
    ['a domain proof told as the purchase door', CORE, "ask: { kind: ctx.whoKind, at: 'proof_page' }", 'ask: { kind: ctx.whoKind }'],
    ['the line left out of llms.txt', 'site/llms.txt', 'Who asks at a paid door (since 3.233): ', 'Who asks: '],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-askedby-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (txt.split(from).length !== 2) { missed++; console.log(`  FAIL control "${name}": the line to break stands ${txt.split(from).length - 1} times in ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, () => to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/askedby-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 }), broke = (`${r.stdout}`.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); } else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
