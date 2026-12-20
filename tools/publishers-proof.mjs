// Proof of the order of 2 Dec, blocks 2 to 4 (3.125.0, node/publishers.mjs, node/core.mjs, node/orderh.mjs):
//   counted    every walk of the ledger to a domain is counted once for that domain and UTC day; a question to the brain is
//              not a walk; only counts and the words of the tasks are kept
//   offers     GET /api/publisher/offers: every publisher biggest first, its walks today and in 7 days, its rank, its share, the
//              three sizes (490, 2,400, 9,900 EUR) each as a request on invoice with the domain as target; ?domain= for one
//   wall       GET /api/publisher/proof/<domain> without a purchase: 402 whose first words are the domain's own numbers, the
//              invoice request first, X-Mare-Invoice; a domain of the top 50 lands in the offer log with its number
//   proof      bought on invoice (201 at once, proof_urls signed): the walks day by day; another domain, a changed receipt, past
//              the due day unpaid: no proof
//   need       a task the brain has no answer for becomes a need that carries the publishers of its kind (up to 20), its due
//              day, a price to start from in EUR and the purchase that solves it; the answer's X-Mare-Next is that purchase
//   price      a key's answers carry X-Mare-Price only from the 30th of its 40 probe calls, never before (since 3.144: 50 calls for 0.05 USDC, the link second)
//   hour       GET /api/hour: keys opened, seats bought, what is owed by currency and past due; tests apart
// Runs without the network: node tools/publishers-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET']) delete process.env[k];
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = (...a) => process.stdout.write(`${a.join(' ')}\n`);
let passed = 0, failed = 0;

async function run(root, quiet = false) {
  const { handle } = await import(join(root, 'node/core.mjs'));
  const { createMem } = await import(join(root, 'node/mem.mjs'));
  const { createLedger } = await import(join(root, 'node/ledger.mjs'));
  const { payConfig } = await import(join(root, 'node/pay.mjs'));
  const { immune } = await import(join(root, 'node/immune.mjs'));
  const { createPublishers } = await import(join(root, 'node/publishers.mjs'));
  const { memoryKv } = await import(join(root, 'node/flow.mjs'));
  let ok = 0, bad = 0;
  const proof = async (name, fn) => { try { await fn(); ok++; if (!quiet) log(`  ok   ${name}`); } catch (e) { bad++; if (!quiet) log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
  const dir = mkdtempSync(join(tmpdir(), 'mare-pub-')), file = join(dir, 'sea.tsv');
  writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
  const BASE = 'https://mare.test', ledger = createLedger({}), kv = memoryKv();
  const db = createMem({ file, base: BASE }), cfg = { base: BASE, pay: payConfig({}), ledger, kv, waitUntil: () => {} };
  immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
  let ip = 10; const call = async (path, o = {}) => {
    const r = await handle(new Request(`${BASE}${path}`, { method: o.method || 'GET', headers: { accept: 'application/json', 'user-agent': 'publishers-proof/1.0', 'x-forwarded-for': `198.51.100.${o.ip ?? 50}`, ...(o.body ? { 'content-type': 'application/json' } : {}), ...(o.headers || {}) }, ...(o.body ? { body: JSON.stringify(o.body) } : {}) }), db, cfg);
    const text = await r.text(); let j = null; try { j = JSON.parse(text); } catch {} return { status: r.status, h: Object.fromEntries(r.headers), text, j };
  };
  const newKey = async () => (await call('/api/keys/new', { ip: ip++ })).j.key, B = (k) => ({ authorization: `Bearer ${k}` });
  try {
    await call('/llms.txt'); // the node takes its listener on the first request
    const walks = [['shop-a.example', 'buy running shoes size 44', 30], ['shop-b.example', 'running shoes cheap', 12], ['news.example', 'weather berlin tomorrow', 50], ['docs.example', 'python asyncio timeout', 5]];
    for (const [d, q, n] of walks) for (let i = 0; i < n; i++) ledger.hit({ kind: 'walk', target_domain: d, q, ua_hash: `u${i % 7}` });
    for (let i = 0; i < 40; i++) ledger.hit({ kind: 'ask', target_domain: 'shop-a.example', q: 'a question to the brain' });
    await proof('counted: every walk to a domain once per UTC day; a question to the brain is no walk; words of the tasks, never who', async () => {
      const r = await call('/api/publisher/offers'); assert.equal(r.status, 200, r.text.slice(0, 200));
      assert.equal(r.j.total_walks_today, 97); assert.equal(r.j.domains_today, 4);
      assert.deepEqual(r.j.offers.map((o) => [o.domain, o.numbers.walks_today, o.numbers.rank_today]), [['news.example', 50, 1], ['shop-a.example', 30, 2], ['shop-b.example', 12, 3], ['docs.example', 5, 4]]);
      assert.equal(r.j.offers[0].numbers.share_pct_today, 51.55); assert.ok(!r.text.includes('u1') && !r.text.includes('ua_hash'), 'never who walked');
    });
    await proof('offers: three sizes on invoice, each a request with the domain as target; ?domain= for one; a bad domain 400', async () => {
      const r = await call('/api/publisher/offers?domain=shop-a.example'); const o = r.j.offer;
      assert.deepEqual(o.buy.map((x) => [x.sku, x.price_eur, x.days, x.domains]), [['traffic_proof_90d', 490, 90, 1], ['traffic_proof_year', 2400, 365, 1], ['traffic_proof_office', 9900, 365, 25]]);
      assert.deepEqual(o.buy[0].request.body, { sku: 'traffic_proof_90d', method: 'invoice', business: true, target: 'shop-a.example' }); assert.equal(o.buy[0].expect_status, 201);
      assert.equal((await call('/api/publisher/offers?domain=not a domain')).status, 400);
      const p = await call('/prices.json'); assert.ok(!p.j.skus.some((s) => s.id.startsWith('traffic_proof')), '(3.248) sold at their own address, not in the list of twelve'); assert.ok(JSON.stringify(p.j.elsewhere).includes('/api/publisher/offers'), JSON.stringify(p.j.elsewhere).slice(0, 400));
    });
    await proof('wall: the proof without a purchase is a 402 whose first words are the domain\'s own numbers; the offer goes to the log', async () => {
      const r = await call('/api/publisher/proof/news.example'); assert.equal(r.status, 402);
      assert.ok(r.j.error.startsWith('news.example: 50 agent walks today (rank 1 of 4, 51.55 % of all walks), 50 in 7 days.'), r.j.error);
      assert.deepEqual(r.j.buy_on_invoice.request.body, { sku: 'traffic_proof_90d', method: 'invoice', business: true, target: 'news.example' });
      assert.deepEqual(JSON.parse(r.h['x-mare-invoice']).body, r.j.buy_on_invoice.request.body); assert.equal(r.h['x-mare-publisher-walks-today'], '50');
      await new Promise((ok) => setTimeout(ok, 20));
      const l = await call('/api/publisher/offers/log'); assert.equal(l.j.offers[0].domain, 'news.example'); assert.equal(l.j.offers[0].walks_today, 50); assert.equal(l.j.offers[0].price_eur, 490);
      const u = await call('/api/publisher/proof/unknown.example'); assert.equal(u.status, 402); assert.match(u.j.error, /^unknown\.example: no agent walks counted/);
    });
    let RC = null;
    await proof('proof: bought on invoice, 201 at once with a signed address; it answers the walks day by day; another domain or receipt does not', async () => {
      const k = await newKey();
      const nb = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'traffic_proof_90d', method: 'invoice', business: true } }); assert.equal(nb.status, 400); assert.equal(nb.j.code, 'target_required');
      const bad = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'traffic_proof_90d', method: 'invoice', business: true, target: 'a.example,b.example' } }); assert.equal(bad.status, 400); assert.equal(bad.j.code, 'bad_target');
      const r = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: 'traffic_proof_90d', method: 'invoice', business: true, target: 'news.example' } });
      assert.equal(r.status, 201, r.text.slice(0, 300)); assert.equal(r.j.status, 'invoiced'); assert.equal(r.j.invoice.amount, '490.00 EUR');
      const pu = r.j.credited.proof_urls[0]; assert.match(pu, /^https:\/\/mare\.test\/api\/publisher\/proof\/news\.example\?receipt=ord_/); RC = pu.split('receipt=')[1];
      const p = await call(pu.slice(BASE.length)); assert.equal(p.status, 200, p.text.slice(0, 200)); assert.equal(p.j.proof.walks_by_day[0].walks, 50); assert.equal(p.j.proof.sku, 'traffic_proof_90d');
      assert.equal((await call(`/api/publisher/proof/shop-a.example?receipt=${RC}`)).status, 404, 'another domain');
      assert.equal((await call(`/api/publisher/proof/news.example?receipt=${RC.slice(0, -1)}${RC.endsWith('0') ? '1' : '0'}`)).status, 404, 'a changed receipt');
      const off = await call('/api/buy', { method: 'POST', headers: B(await newKey()), body: { sku: 'traffic_proof_office', method: 'invoice', business: true, target: 'news.example,shop-a.example' } });
      assert.equal(off.status, 201, off.text.slice(0, 200)); assert.equal(off.j.credited.proof_urls.length, 2);
    });
    await proof('need: a task without an answer carries the publishers of its kind, its due day, its price and the purchase that solves it', async () => {
      const r = await call('/brain?q=cheap+running+shoes+size+44', { headers: { 'user-agent': 'an-agent/1.0' } }); assert.equal(r.status, 200);
      assert.match(r.h['x-mare-need'] || '', /^n_[0-9a-f]{12}$/); const nx = JSON.parse(r.h['x-mare-next']);
      assert.deepEqual(nx.body, { sku: 'micro_pack_1000', method: 'x402' }); assert.equal(nx.price_usd, 0.99); assert.ok(nx.or_link, 'and a payment link for a person');
      const o = await call('/api/broker/open'), n = o.j.needs.find((x) => x.id === r.h['x-mare-need']);
      assert.ok(n, 'the need is open'); assert.equal(n.price_hint_usd, 0.99); assert.ok(Date.parse(n.due) > Date.now() + 6 * 86_400_000);
      assert.deepEqual(n.answer.publishers.slice(0, 2).map((x) => x.domain), ['shop-a.example', 'shop-b.example'], 'the publishers of its kind first');
      assert.ok(n.answer.publishers.length <= 20 && n.answer.publishers.length === 4, 'filled up with the biggest of the week');
    });
    await proof('price: X-Mare-Price only from the 30th of a key\'s 40 probe calls, never before; 0.05 first, never the seat or an invoice (3.144)', async () => {
      const k = await newKey(), { createHash } = await import('node:crypto'), id = createHash('sha256').update(k).digest('hex').slice(0, 24);
      const before = await call('/session', { headers: { 'x-sea-session': k } }); assert.ok(!before.h['x-mare-price'], 'not with 40 calls left');
      const rec = await kv.get(`session:${id}`); rec.probe.left = 10; await kv.set(`session:${id}`, rec, 86_400 * 31);
      const at = await call('/session', { headers: { 'x-sea-session': k } }); assert.match(at.h['x-mare-price'] || '', /^calls_50 0\.05 USD: 50 calls, 30 days: POST https:\/\/mare\.test\/api\/buy \{"sku":"calls_50","method":"x402"\} with your key; no wallet: \{"sku":"micro_pack_1000","method":"link"\}/); assert.ok(!/seat_30d|invoice/.test(at.h['x-mare-price']));
      rec.probe.left = 11; await kv.set(`session:${id}`, rec, 86_400 * 31); assert.ok(!(await call('/session', { headers: { 'x-sea-session': k } })).h['x-mare-price'], 'not one call earlier');
    });
    await proof('hour: keys opened, seats bought, what is owed by currency and past due; the sea\'s own tests apart', async () => {
      const k = await newKey(); const s = await call('/seat', { method: 'POST', headers: { 'x-sea-session': k } }); assert.equal(s.status, 200, s.text.slice(0, 160));
      const h = await call('/api/hour'); assert.equal(h.status, 200);
      assert.ok(h.j.keys_last_hour >= 4); assert.equal(h.j.seats_last_hour, 1); assert.equal(h.j.open_credit.eur, 490 + 9900); assert.equal(h.j.open_credit.usd, 24); assert.equal(h.j.open_credit.count, 3); assert.equal(h.j.open_credit.past_due, 0);
    });
  } finally { rmSync(dir, { recursive: true, force: true }); }
  // the counter alone: a day's counts survive in the store, words capped
  await proof('store: the counts are written to the store and read back; words of a task at most 24 per domain', async () => {
    const kv2 = memoryKv(), p = createPublishers({ kv: kv2 }); for (let i = 0; i < 30; i++) p.note({ kind: 'walk', target_domain: 'www.Many.example', q: `word${'abcdefghijklmnopqrstuvwxyz'[i % 26]}${'abcdefghijklmnopqrstuvwxyz'[i % 26]}ab` });
    await p.flush(); const p2 = createPublishers({ kv: kv2 }), t = await p2.table(); assert.equal(t.list[0].domain, 'many.example'); assert.equal(t.list[0].walks_today, 30); assert.ok(t.list[0].words.length <= 24);
  });
  return { ok, bad };
}

const r = await run(ROOT); passed += r.ok; failed += r.bad;
// negative controls: each rule broken in a copy, and the proof must fail there
const CONTROLS = [
  ['a question to the brain counted as a walk', 'node/publishers.mjs', "if (!h || h.kind === 'ask') return;", 'if (!h) return;'],
  ['the price header before the 30th call', 'node/core.mjs', 's.left <= PRICE_FROM', 's.left <= 40'],
  ['the wall without the domain\'s own number first', 'node/publishers.mjs', 'return { error: `${number}. The proof day by day:', 'return { error: `The proof day by day:'],
  ['a receipt of another domain shows the proof', 'node/core.mjs', "String(o.target || '').split(',').includes(d)", 'true'],
  ['the need without its publishers', 'node/core.mjs', 'publishers: (w) => pubsOf(db, cfg).forNeed(w), ', ''],
];
let caught = 0, missed = 0;
const { cpSync } = await import('node:fs');
for (const [name, f, from, to] of CONTROLS) {
  const copy = mkdtempSync(join(tmpdir(), 'mare-pubc-'));
  try {
    for (const d of ['node', 'site', 'data', 'skills', 'homepage', 'public', 'docs']) { try { cpSync(join(ROOT, d), join(copy, d), { recursive: true }); } catch {} }
    for (const x of ['package.json', 'server.json', 'server-dev.json', 'server-lean.json', 'gemini-extension.json', 'store-pages.json', 'glama.json']) { try { cpSync(join(ROOT, x), join(copy, x)); } catch {} }
    const src = readFileSync(join(copy, f), 'utf8'); assert.ok(src.includes(from), `${name}: the control's line is in ${f}`); writeFileSync(join(copy, f), src.replace(from, to));
    const c = await run(copy, true); if (c.bad > 0) { caught++; log(`  ok   caught: ${name} (${c.bad} proof${c.bad === 1 ? '' : 's'} failed)`); } else { missed++; log(`  MISSED ${name}`); }
  } finally { rmSync(copy, { recursive: true, force: true }); }
}
log(`\npublishers proof: ${passed} ok, ${failed} failed · negative controls: ${caught} caught, ${missed} missed`);
process.exit(failed || missed ? 1 : 0);
