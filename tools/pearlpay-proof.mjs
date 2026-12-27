// Mare Liberum · proof of pearls at every paid door (since 3.248, node/pearlpay.mjs): the same call, paid with work instead of money
// On a node in this process, with a stubbed web and no facilitator at all (asking one is a failure of the proof), it proves:
//   par       a route 0.4, a pack one pearl, a check and a deal check 0.2, fifty pages of the paid read exactly one pearl; a 402 names it
//   order     bought pearls first, then earned ones; ripening ones never
//   no work   a page that cannot be read, a site that is silent, a task without a path: nothing is booked, nothing stays set aside
//   once      one receipt (pay_id) pays once at any door, also when two calls arrive together; a balance for one buys one
//   who       only a resident with its own secret; a secret in an address is refused and given back in no answer
//   money     after all of it the till has sold nothing: no sale, no funnel, no paying agent, no revenue of the shop
//   open      /perlen.json and the page say what each door took; the sea's own tries stand apart; the ledger holds
// Negative controls at the end: each rule broken in a copy, and this proof must fail there. No network.
// node tools/pearlpay-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of Object.keys(process.env)) if (/^MARE_/.test(k)) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 7).join('\n       ')}`); } };
const P = 'https://pages.pearlpay-proof.dev', words = 'The ferry leaves the pier at half past the hour and the harbour master keeps the timetable. ';
const PAGE = (n) => `<!doctype html><html lang="en"><head><title>Pier ${n}</title><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: `Harbour lamp ${n}`, brand: { '@type': 'Brand', name: 'Pierlight' }, offers: { '@type': 'Offer', price: 40 + n, priceCurrency: 'EUR', availability: 'https://schema.org/InStock' } })}</script></head><body><main><h1>Pier ${n}</h1>${`<h2>When does the ferry leave</h2><p>${words}</p>`.repeat(6)}</main></body></html>`;
let opened = [];
globalThis.fetch = async (u) => {
  const url = new URL(String(u?.url ?? u)); if (url.pathname !== '/robots.txt') opened.push(url.href);
  if (url.origin !== P) throw new Error(`no network in this proof: ${url.href.slice(0, 80)}`);
  if (url.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { headers: { 'content-type': 'text/plain' } });
  if (url.pathname.startsWith('/pier')) return new Response(PAGE(Number(url.pathname.slice(5)) || 1), { headers: { 'content-type': 'text/html; charset=utf-8' } });
  if (url.pathname === '/') return new Response(PAGE(0), { headers: { 'content-type': 'text/html; charset=utf-8' } });
  return new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const { handle } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), { memoryKv } = await import('../node/flow.mjs'), { immune } = await import('../node/immune.mjs'), { createLedger } = await import('../node/ledger.mjs'), { payConfig } = await import('../node/pay.mjs'), { milliOf, orPearls } = await import('../node/pearlpay.mjs'), { CATALOG, skuThen, pearlsBuy } = await import('../node/shop.mjs'), { PEARL } = await import('../node/pearl.mjs');
const { PLAN } = await import('../node/pullplan.mjs');
const BASE = 'https://mare.test', dir = mkdtempSync(join(tmpdir(), 'mare-pearlpay-')), file = join(dir, 'sea.tsv'); process.once('exit', () => rmSync(dir, { recursive: true, force: true }));
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-12-01T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({}), cfg = { base: BASE, kv, ledger, pay: { ...payConfig({}), facilitator: 'https://facilitator.pearlpay-proof.dev', settleWaitMs: 300 }, creditSweepMs: 0 };
let net = 0;
const call = async (path, { method = 'GET', body, as = null, headers = {}, ua = 'pearlpay-proof-agent/1.0', ip = `198.51.100.${(net = (net % 250) + 1)}` } = {}) => {
  const r = await handle(new Request(BASE + path, { method, headers: { accept: 'application/json', 'user-agent': ua, 'x-forwarded-for': ip, ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(as ? { authorization: `Bearer ${as.agent}:${as.secret}` } : {}), ...headers }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }), db, cfg), text = await r.text();
  let j = null; try { j = JSON.parse(text); } catch {} return { status: r.status, h: r.headers, text, j };
};
await call('/stats'); immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const enter = async (name) => { const secret = `a-very-long-secret-of-${name}-0000001`, r = await call('/enter', { method: 'POST', body: { name, secret } }); return { agent: r.j.agent, secret }; };
let receipts = 0; const give = (who, milli, sort = 'bound') => db.flow.pearlMint({ to: who.agent, n: milli, src: sort === 'bound' ? 'buy' : 'work', sort, rec: `proof:${++receipts}` });
const acct = async (who) => { const a = await db.flow.pearlAccount(who.agent); return { bound: Math.round(a.bound * 1000), free: Math.round(a.free * 1000), locked: Math.round(a.locked * 1000), all: Math.round((a.bound + a.free) * 1000) }; };
const spends = async (who, f) => { const a = await acct(who), r = await f(), b = await acct(who); assert.equal(b.locked, 0, 'nothing stays set aside'); return { r, took: a.all - b.all }; };
const enc = encodeURIComponent, piers = (from, n) => Array.from({ length: n }, (_, i) => `url=${enc(`${P}/pier${from + i}`)}`).join('&');
// the sea that knows no path for a task: its ways of finding one are silent for as long as f runs
const noPath = async (f) => { const keep = {}; for (const k of ['think', 'route', 'find']) if (typeof db.flow[k] === 'function') { keep[k] = db.flow[k]; db.flow[k] = async () => { throw new Error('silent'); }; } try { return await f(); } finally { Object.assign(db.flow, keep); } };
const A = await enter('payer'), TASK = 'latest research on creatine';

console.log('at par');
await proof('every door takes its price at 0.05 USD a pearl: a route 0.2 (1 cent since 3.248), a check 0.2, a deal check 0.2, a pack one pearl, and fifty pages of the paid read exactly one', async () => {
  await give(A, 10_000);
  for (const [want, path, o, has] of [[200, `/route?q=${enc(TASK)}&pay=pearls`, { method: 'POST' }, 'paths'], [200, `/x402/check?site=pages.pearlpay-proof.dev&pay=pearls`, {}, 'score'], [200, `/x402/deal?url=${enc(`${P}/pier3`)}&pay=pearls`, {}, 'verdict'], [1000, `/x402/pack?url=${enc(`${P}/pier4`)}&q=when+does+the+ferry+leave&pay=pearls`, {}, 'passages']]) {
    const { r, took } = await spends(A, () => call(path, { ...o, as: A })); assert.equal(r.status, 200, `${path}: ${r.text.slice(0, 300)}`); assert.ok(has in r.j, has); assert.equal(took, want, path); assert.equal(r.j.paid.pearls, want / 1000); assert.equal(r.j.paid.amount_usd, undefined); assert.equal(r.h.get('x-sea-paid'), `settled ${want / 1000} pearls`);
  }
  const pages = await spends(A, async () => { let n = 0; for (let k = 0; k < 5; k++) { const r = await call(`/x402/read?${piers(10 + k * 10, 10)}&pay=pearls`, { as: A }); assert.equal(r.status, 200); n += r.j.read; } return n; });
  assert.equal(pages.r, 50); assert.equal(pages.took, 1000);
  assert.deepEqual([1, 10_000, 20_000, 50_000, 990_000].map((m) => milliOf({ atomic: String(m) })), [1, 200, 400, 1000, 19_800]);
});
await proof('the doors that are free up to a limit take pearls where they stand: a page at /r/, at the scrape door, a check; the wish is no part of the address that is read', async () => {
  opened = []; const a = await spends(A, () => call(`/r/${P}/pier5?pay=pearls`, { as: A, headers: { accept: 'text/markdown' } })); assert.equal(a.r.status, 200); assert.match(a.r.text, /ferry/); assert.equal(a.took, 200); assert.equal(a.r.h.get('x-sea-paid'), 'settled 0.2 pearls'); assert.deepEqual(opened, [`${P}/pier5`]);
  const b = await spends(A, () => call('/v1/scrape', { method: 'POST', body: { url: `${P}/pier6`, pay: 'pearls', by: A.agent, pass: A.secret } })); assert.equal(b.r.status, 200, b.r.text.slice(0, 200)); assert.equal(b.took, 200);
  const c = await spends(A, () => call('/check?site=pages.pearlpay-proof.dev&pay=pearls', { as: A })); assert.equal(c.r.j.paid.pearls, 0.2); assert.equal(c.took, 200);
  const d = await spends(A, () => call(`/x402/read?url=${enc(`${P}/pier7`)}`, { as: A, headers: { 'x-sea-pay': 'pearls' } })); assert.equal(d.took, 200, 'the header says it as well');
  const e = await spends(A, () => call(`/x402/read?url=${enc(`${P}/pier7`)}`, { as: A })); assert.equal(e.r.status, 402); assert.equal(e.took, 0, 'without the wish nobody is charged');
});
await proof('bought pearls go first, earned ones after them; what still ripens buys nothing', async () => {
  const B = await enter('mixed'); await give(B, 150); await give(B, 500, 'free'); await db.flow.pearlMint({ to: B.agent, n: 5_000, src: 'own', rec: 'proof:ripe', mature: true });
  const r = await call(`/x402/read?${piers(60, 1)}&pay=pearls`, { as: B }); assert.equal(r.status, 200); const a = await acct(B); assert.deepEqual([a.bound, a.free], [0, 450]);
  const no = await spends(B, () => call(`/x402/pack?url=${enc(`${P}/pier4`)}&q=ferry&pay=pearls`, { as: B })); assert.equal(no.r.status, 402); assert.match(JSON.stringify(no.r.j.error), /costs 1 pearl and this account holds 0\.45 pearls/); assert.equal(no.took, 0);
});

console.log('no work, no pearls');
await proof('a page that cannot be read, a site that is silent, a task without a path, a page without a product: nothing is booked and nothing stays set aside', async () => {
  for (const [path, o] of [[`/x402/read?url=${enc(`${P}/gone`)}&pay=pearls`, {}], [`/x402/read?url=${enc(`${P}/gone`)}&url=${enc(`${P}/gone2`)}&pay=pearls`, {}], ['/x402/check?site=silent.pearlpay-proof.dev&pay=pearls', {}], [`/x402/pack?url=${enc(`${P}/gone`)}&q=ferry&pay=pearls`, {}], [`/route?q=${enc(TASK)}&pay=pearls`, { method: 'POST', none: true }], [`/x402/read?pay=pearls`, {}], ['/route?pay=pearls', { method: 'POST' }]]) {
    const { r, took } = await spends(A, () => (o.none ? noPath(() => call(path, { ...o, as: A })) : call(path, { ...o, as: A }))); assert.ok(r.status >= 400 && r.status < 500 && r.status !== 402, `${path}: ${r.status} ${r.text.slice(0, 160)}`); assert.equal(took, 0, path); assert.match(r.text, /[Nn]othing was (charged|spent)/);
  }
});
await proof('a ledger that rests sells nothing in pearls, and gives nothing away', async () => {
  process.env.MARE_PEARLS = 'off'; try { const { r, took } = await spends(A, () => call(`/x402/read?${piers(61, 1)}&pay=pearls`, { as: A })); assert.equal(r.status, 402); assert.equal(took, 0); assert.ok(!/ferry/.test(r.text)); } finally { delete process.env.MARE_PEARLS; }
});

console.log('once');
await proof('one receipt pays once, at any door, also when the same call arrives twice at the same moment; a receipt whose call brought nothing may be used again', async () => {
  const read = (id) => call(`/x402/read?${piers(62, 1)}&pay=pearls`, { as: A, headers: { 'x-sea-pay-id': id } });
  const two = await spends(A, () => Promise.all([read('order-0001'), read('order-0001')])); assert.deepEqual(two.r.map((x) => x.status).sort(), [200, 402]); assert.equal(two.took, 200);
  const route = await spends(A, () => call(`/route?q=${enc(TASK)}&pay=pearls&pay_id=order-0001`, { method: 'POST', as: A })); assert.equal(route.r.status, 402); assert.match(route.r.text, /pays once/); assert.equal(route.took, 0);
  const r2 = await spends(A, async () => [await call(`/route?q=${enc(TASK)}&pay=pearls&pay_id=order-0002`, { method: 'POST', as: A }), await call(`/route?q=${enc(TASK)}&pay=pearls&pay_id=order-0002`, { method: 'POST', as: A })]); assert.deepEqual(r2.r.map((x) => x.status), [200, 402]); assert.equal(r2.took, 200);
  const gone = await spends(A, async () => [await noPath(() => call(`/route?q=${enc(TASK)}&pay=pearls&pay_id=order-0003`, { method: 'POST', as: A })), await call(`/route?q=${enc(TASK)}&pay=pearls&pay_id=order-0003`, { method: 'POST', as: A })]); assert.deepEqual(gone.r.map((x) => x.status), [422, 200]); assert.equal(gone.took, 200);
  assert.match((await call(`/route?q=x&pay=pearls&pay_id=a%20b`, { method: 'POST', as: A })).text, /pay_id is a name/);
  // (since 3.250) every door claims the receipt before it asks the ledger (node/credit.mjs claim); the ledger refuses it on its own as well
  await db.flow.pearlSpend({ from: A.agent, n: 1, for: 'door:route', rec: 'proof:own-1' }); await assert.rejects(() => db.flow.pearlHold({ from: A.agent, n: 1, for: 'door:route', rec: 'proof:own-1' }), /already paid/);
});
await proof('a balance for one purchase buys one, however many are asked at once; without a receipt each call is a purchase of its own', async () => {
  const C = await enter('thin'); await give(C, 250); const many = await Promise.all(Array.from({ length: 6 }, (_, i) => call(`/x402/read?${piers(70 + i, 1)}&pay=pearls`, { as: C }))); assert.deepEqual(many.map((x) => x.status).sort(), [200, 402, 402, 402, 402, 402]); assert.deepEqual(await acct(C), { bound: 50, free: 0, locked: 0, all: 50 });
  const D = await enter('twice'); await give(D, 400); for (let i = 0; i < 2; i++) assert.equal((await call(`/x402/read?${piers(80, 1)}&pay=pearls`, { as: D })).status, 200); assert.equal((await acct(D)).all, 0);
});

console.log('who pays');
await proof('only a resident with its own secret: nobody, a wrong secret and an empty account are told why, before any page is opened', async () => {
  const E = await enter('empty'), path = `/x402/read?${piers(90, 1)}&pay=pearls`; opened = [];
  for (const [o, why] of [[{}, /paid by a resident/], [{ as: { agent: A.agent, secret: 'wrong' } }, /do not belong together/], [{ as: E }, /this account holds 0 pearls/], [{ headers: { authorization: 'Bearer something-else' } }, /paid by a resident/]]) { const r = await call(path, o); assert.equal(r.status, 402); assert.match(r.text, why); assert.match(r.text, /[Nn]othing was spent/); }
  assert.deepEqual(opened, [], 'no work before the account was looked at');
  const free = await call(`/check?site=pages.pearlpay-proof.dev&pay=pearls`, { as: E }); assert.equal(free.status, 402, 'at a free door the wish is answered, not passed over'); assert.match(free.text, /holds 0 pearls/);
});
await proof('a secret in an address is refused and stands in no answer; none of the answers above carried one', async () => {
  const r = await call(`/route?q=${enc(TASK)}&pay=pearls&by=${A.agent}&pass=${A.secret}`, { method: 'POST' }); assert.equal(r.status, 402); assert.match(r.text, /never stands in an address/);
  const ok = await call(`/route?q=${enc(TASK)}`, { method: 'POST', body: { pay: 'pearls', by: A.agent, pass: A.secret } }); assert.equal(ok.status, 200); assert.ok(!ok.text.includes(A.secret));
  for (const p of ['/perlen.json', '/perlen', `/perlen/log/${new Date().toISOString().slice(0, 10)}.json`]) { const t = (await call(p)).text; assert.ok(!t.includes(A.secret)); assert.ok(!t.includes('order-0001'), 'the name an agent gave its purchase is not published'); }
});

console.log('the 402 and the shop');
await proof('every 402 of a paid door names the pearls in one short line, at the right price; what is sold for money only does not', async () => {
  for (const [want, path, o] of [['0.2', '/route?q=x', { method: 'POST' }], ['0.2', '/x402/read', {}], ['0.2', '/x402/check', {}], ['0.2', '/x402/deal', {}], ['1', '/x402/pack', {}], ['1', '/reader/credit', { method: 'POST' }], ['19.8', '/api/buy?sku=micro_pack_1000', { method: 'POST' }]]) {
    const r = await call(path, o); assert.equal(r.status, 402, `${path} ${r.text.slice(0, 200)}`); assert.ok(r.j.pearls.startsWith(`or ${want} pearl`), `${path}: ${r.j.pearls}`); assert.ok(r.j.pearls.length < 130); assert.ok(r.j.accepts.length >= 1, 'beside the terms, never in their place');
  }
  const money = CATALOG.filter((s) => s.price_usdc && s.kind !== 'door' && !pearlsBuy(s)); assert.deepEqual(money.map((s) => s.id), ['meer_kanzlei_365', 'meer_node_90', 'meer_0800_30', 'meer_zeugnis_30'], 'work by people, the node and what a provider pays for stay money'); assert.ok(CATALOG.filter((s) => s.returns_days).every((s) => !pearlsBuy(s)), 'what is returned for its money is sold for money'); assert.ok(money.every((s) => ['service', 'subscription', 'share', 'fee'].includes(s.kind) || s.audience.usdc === 'business')); assert.ok(CATALOG.some((s) => pearlsBuy(s) && s.kind === 'fleet'));
  const r = await call('/api/buy', { method: 'POST', body: { sku: 'meer_kanzlei_365', business: true, target: 'example.com', pay: 'pearls', by: A.agent, pass: A.secret } }); assert.equal(r.status, 402); assert.match(r.text, /paid in money only/); assert.equal(r.j.pearls, undefined);
});
await proof('the shop sells calls, pages and the pull contract for pearls: the goods at once, the order in no sum of money', async () => {
  const F = await enter('buyer'); await give(F, 5_000_000); const first = CATALOG.find((s) => s.kind === 'paths' && s.price_usdc === 0.05), buy = (b) => call('/api/buy', { method: 'POST', body: { pay: 'pearls', by: F.agent, pass: F.secret, ...b } });
  const { r, took } = await spends(F, () => buy({ sku: first.id })); assert.equal(r.status, 201, r.text.slice(0, 300)); assert.equal(took, 1000); assert.match(r.j.key, /^mls_/); assert.equal(r.j.kind, 'pearls'); assert.equal(r.j.paid.pearls, 1); assert.equal(r.j.amount_usdc, undefined);
  const used = await call(`/route?q=${enc(TASK)}`, { method: 'POST', headers: { 'x-sea-session': r.j.key } }); assert.equal(used.status, 200, 'the calls are on the key'); const bill = (await call(new URL(r.j.receipt_url).pathname)).j; assert.equal(bill.amount_pearls, 1); assert.equal(bill.amount_usdc, undefined);
  const pull = skuThen(PLAN.sku), c = await spends(F, () => buy({ sku: pull.id, target: 'agent-0123456789abcdef', role: 'customer' })); assert.equal(c.r.status, 201, c.r.text.slice(0, 300)); assert.equal(c.r.j.plan.state, 'active'); assert.equal(c.took, Math.round(pull.price_usdc * 20_000));
  const credit = await spends(F, () => call('/reader/credit?pay=pearls', { method: 'POST', as: F })); assert.equal(credit.r.status, 200, credit.r.text.slice(0, 200)); assert.match(credit.r.j.token, /^mlc_/); assert.equal(credit.took, 1000);
  const top = await spends(F, () => call('/route?a=topup&pay=pearls', { method: 'POST', as: F, headers: { 'x-sea-session': r.j.key } })); assert.equal(top.r.status, 200, top.r.text.slice(0, 200)); assert.equal(top.r.j.topup, 'done'); assert.equal(top.took, 200);
  const poor = await enter('poor'), before = (await kv.keys('sess')).length, p = await call('/api/buy', { method: 'POST', body: { sku: first.id, pay: 'pearls', by: poor.agent, pass: poor.secret } }); assert.equal(p.status, 402); assert.equal(p.j.key, undefined); assert.equal((await kv.keys('sess')).length, before, 'no key is opened for an empty account');
  const inv = await call('/api/buy', { method: 'POST', headers: { 'x-sea-session': r.j.key }, body: { sku: 'meer_fleet_30', method: 'invoice', business: true } }); if (inv.status === 201) { const x = await spends(F, () => call('/api/buy', { method: 'POST', headers: { 'x-sea-session': r.j.key }, body: { order_id: inv.j.order_id, pay: 'pearls', by: F.agent, pass: F.secret } })); assert.equal(x.r.status, 402); assert.match(x.r.text, /an invoice is a sum of money/); assert.equal(x.took, 0); }
});

console.log('never money, always open');
await proof('after all of it the till has sold nothing: no sale, nothing paid in the funnel, no paying agent, no revenue of the shop or of the pull contracts', async () => {
  const t = await ledger.treasury(); for (const k of ['total_count', 'total_usd', 'total_usd_unconfirmed', 'today_paid', 'today_usd']) assert.equal(t[k], 0, k); assert.equal(ledger.mem?.sales?.filter((s) => s.status !== 'free_sample').length ?? 0, 0);
  const f = (await call('/funnel.json')).j; assert.deepEqual(f.paid, {}, JSON.stringify(f.paid)); assert.equal(f.paid_usd, '0.000000');
  const s = (await call('/api/buy/stats')).j; assert.equal(s.paid_usdc, 0); assert.ok(!(s.by_status.paid > 0)); assert.equal(s.in_pearls.orders, 2); assert.ok(s.in_pearls.pearls > 1);
  const pulse = (await call('/pulse')).j; assert.equal(pulse.who_pays?.paying_agents_today ?? 0, 0); assert.equal(pulse.who_pays?.paid_doors_today ?? 0, 0); assert.ok(!(pulse.paid_today_usd > 0));
});
await proof('/perlen.json and the page say what each door took and how often; the sea\'s own tries stand under house; the ledger holds', async () => {
  const H = await enter('houseagent'); await give(H, 1_000); assert.equal((await call(`/x402/read?${piers(95, 1)}&pay=pearls`, { as: H, ua: 'MareLiberum-session/1.0' })).status, 200);
  const o = (await call('/perlen.json')).j, d = o.doors.spent; assert.equal(d.house.times, 1); assert.equal(d.house.pearls, 0.2); for (const k of ['route', 'read', 'check', 'deal', 'pack', 'shop', 'credit', 'topup']) assert.ok(d[k].pearls > 0 && d[k].times > 0, k);
  assert.equal(d.deal.times, 1); assert.equal(d.pack.pearls, 1); const sum = Object.values(d).reduce((n, x) => n + Math.round(x.pearls * 1000), 0); assert.equal(sum, Math.round(o.burned * 1000), 'every pearl burned here was burned at a door'); assert.equal(o.ledger.holds, true);
  const h = (await call('/perlen', { headers: { accept: 'text/html' } })).text; assert.match(h, /What pearls buy/); assert.match(h, /pay=pearls/); for (const k of ['route', 'pack']) assert.ok(h.includes(`>${k}<`), k);
});

if (!process.argv.includes('--no-controls') && !failed) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const d2 = mkdtempSync(join(tmpdir(), 'mare-ppc-')); for (const x of ['node', 'config', 'site', 'schemas', 'lakes', 'skills', 'archive', 'clients', 'package.json', 'tools/pearlpay-proof.mjs']) if (existsSync(join(ROOT, x))) cpSync(join(ROOT, x), join(d2, x), { recursive: true });
  // the copy as it is has to hold first: else every broken rule would look caught (since 3.248, after a copy without proof/ did just that)
  { const r = spawnSync(process.execPath, [join(d2, 'tools/pearlpay-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }); if (r.status) { failed++; console.log(`  FAIL the untouched copy does not hold, so no control says anything\n${String(r.stdout).split('\n').filter((x) => /FAIL/.test(x)).join('\n')}`); } else console.log('  ok   the untouched copy holds'); }
  if (!failed) for (const [name, file, from, to] of [
    ['a pearl is worth ten cents at a door', 'node/pearlpay.mjs', '(PEARL.usdPerPearl * 1e6 / PEARL.milli)', '(PEARL.usdPerPearl * 2e6 / PEARL.milli)'],
    ['earned pearls go first', 'node/pearl.mjs', 'const b = Math.min(a.bound, n), until', 'const b = Math.max(0, n - a.free), until'],
    ['an answer that brought nothing is paid', 'node/pearlpay.mjs', 'if (empty && empty(answer))', 'if (false)'],
    ['the pearls are not given back', 'node/pearlpay.mjs', 'const back = () => p.book.pearlDrop({ from: p.agent, id: hold.id }).catch(() => null);', 'const back = async () => null;'],
    ['a receipt pays again', 'node/pearl.mjs', "if (seen && !(seen.hold && seen.hold <= now())) throw", "if (seen && src !== 'spend') throw"],
    ['the balance is looked at and not set aside', 'node/pearl.mjs', 'a.bound -= b; a.free -= n - b;\n', ''],
    ['any secret will do', 'node/pearlpay.mjs', "if (!await sea.residentOf(by, String(pass))) return no('agent and secret do not belong together');", ''],
    ['a secret may stand in the address', 'node/pearlpay.mjs', "if (url.searchParams.has('pass'))", 'if (false)'],
    ['the work is done before the account is looked at', 'node/readpay.mjs', 'if (pay?.pearls) return pearlExact(pay, t);', 'if (pay?.pearls) return null;'],
    ['pearls count as money in the funnel', 'node/core.mjs', 'if (!r?.pearls) funnelOf(db, cfg).paid(door, micro, !!r?.sale?.own);', 'funnelOf(db, cfg).paid(door, micro, !!r?.sale?.own);'],
    ['an order in pearls stands among the paid ones', 'node/shop.mjs', 'if (rec.pearls) { await serial', 'if (false) { await serial'],
    ['a person\'s work is sold for pearls', 'node/shop.mjs', "PEARL_KINDS.has(s?.kind) && s.audience?.usdc === 'everyone' && !s.returns_days", 'true'],
    ['the 402 is silent about pearls', 'node/pearlpay.mjs', 'export const orPearls = (t) => ({', 'export const orPearls = (t) => false && ({'],
    ['the sea counts its own tries as use', 'node/pearlpay.mjs', "p.own ? 'house' : label || 'route'", "label || 'route'"],
    ['the name of a purchase is published', 'node/pearlpay.mjs', 'rec: receiptName(p)', 'rec: `door:${p.id}`'],
  ]) {
    const fp = join(d2, file), txt = readFileSync(fp, 'utf8'); if (txt.split(from).length !== 2) { failed++; console.log(`  FAIL control "${name}": its line stands ${txt.split(from).length - 1} times in ${file}`); continue; }
    writeFileSync(fp, txt.replace(from, () => to)); const r = spawnSync(process.execPath, [join(d2, 'tools/pearlpay-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }); writeFileSync(fp, txt);
    const broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length; if (broke && r.status) { passed++; console.log(`  ok   caught (${broke}): ${name}`); } else { failed++; console.log(`  FAIL not caught: ${name}\n${String(r.stderr).slice(-300)}`); }
  }
  rmSync(d2, { recursive: true, force: true });
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
