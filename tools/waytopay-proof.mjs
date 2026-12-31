// Mare Liberum · proof of the way to pay (since 31 December 2026): whoever sees a price finds a way to pay it that fits, and every place says the same about it.
// On 30 December the cent shelf named its price 577 times to others, and beside x402 offered only the fleet of 49 EUR "for a business"; the pack of 99 cents was called a thousand
// choices where it holds a hundred; the English price list called itself "every price" and named none of the small work; and 74 looks at a paid door stood in the books as agents
// "stuck at a free limit". It proves, without the network:
//   shelf   every door of the cent shelf names the small credit by card to a caller without a key, with the number of calls it really holds there; a key keeps its fleet; what the call
//           lacks is said before the payment, in the body alone; the older doors keep their two offers
//   words   the pack holds as many choices as it pays for, the first calls of 5 cents name no card, the guide says what a piece of work takes, the reader says 365 days and 402
//   list    /pricing and /prices.json name the small work and the larger credits at the prices of the doors, and /prices leads a person there
//   books   a look at the price of /x402/read is no agent at a limit; a reader past its free pages is one
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/waytopay-proof.mjs   (exit code 1 when a proof fails or a control is not caught) · --no-controls: only the proofs
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
let passed = 0, failed = 0, caught = 0, missed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const { handle } = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { setViaKey } = await imp('via.mjs');
const { SHELF } = await imp('cents.mjs'), { MICRO, CREDITS } = await imp('nextcall.mjs'), { WALL } = await imp('wall.mjs'), { doorPrice } = await imp('kontor.mjs'), { stuckOf, noteStuck } = await imp('orderh.mjs'), { tariffOf, shortGuide } = await imp('tariff.mjs');
setViaKey(Buffer.alloc(32, 7));
const BASE = 'https://mare.test', kv = memoryKv(), waits = [], db = createMem({ file: 'data/none.tsv', base: BASE }), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), waitUntil: (p) => { waits.push(p); }, creditSweepMs: 0 };
let n = 0; const ip = () => `198.51.${100 + (n >> 8)}.${n++ & 255}`;
const call = async (path, { method = 'GET', headers = {}, body, from } = {}) => {
  const res = await handle(new Request(BASE + path, { method, headers: { accept: 'application/json', 'user-agent': 'price-reader/1.0', 'x-forwarded-for': from || ip(), ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg);
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch {} return { s: res.status, h: res.headers, j, text };
};
const settle = async () => { while (waits.length) await Promise.allSettled(waits.splice(0)); };

console.log('shelf');
const holds = (d) => Math.floor(MICRO.calls / d.units);
await proof('every door of the shelf names the small credit by card, with the calls it holds at this very door, and stays a short wall', async () => {
  assert.ok(SHELF.length >= 25, `${SHELF.length} doors`);
  for (const d of SHELF) {
    const r = await call(d.path, { method: d.method === 'POST' ? 'POST' : 'GET', ...(d.method === 'POST' ? { body: {} } : {}) }); assert.equal(r.s, 402, d.path); assert.equal(r.j.offers.length, 2, d.path);
    const o = r.j.offers[1]; assert.deepEqual([o.sku, o.price_usd, o.buy], [MICRO.sku, 0.99, `${BASE}/c/micro`], d.path); assert.ok(o.what.includes(`${holds(d)} calls like this one, 365 days`) && /pays by card/.test(o.what), `${d.path}: ${o.what}`);
    assert.equal(d.units, doorPrice(d.id) / 1000, `${d.id}: the units are the price`); assert.ok(r.text.length < WALL.max, `${d.path}: ${r.text.length} characters`); assert.doesNotMatch(r.text, /49|business/, d.path);
  }
  assert.deepEqual([holds(SHELF.find((d) => d.id === 'answer')), holds(SHELF.find((d) => d.id === 'research'))], [100, 20]);
});
await proof('what the call lacks is said before anybody pays, in the body alone; a whole call lacks nothing', async () => {
  const r = await call('/x402/search'); assert.match(r.j.needs, /^before you pay: .*\bq\b/); const v2 = JSON.parse(Buffer.from(r.h.get('payment-required'), 'base64').toString('utf8')); assert.equal(v2.error, 'PAYMENT-SIGNATURE header is required'); assert.doesNotMatch(JSON.stringify(v2), /before you pay/);
  assert.equal((await call('/x402/search?q=harbour')).j.needs, undefined); assert.equal((await call('/x402/search?q=harbour')).s, 402);
});
await proof('the older doors keep this call and the fleet', async () => { for (const p of ['/x402/check?site=example.com', '/x402/read?url=https://example.com/']) { const r = await call(p); assert.deepEqual([r.j.offers.length, r.j.offers[1].sku], [2, 'meer_fleet_30'], p); } });

console.log('words');
await proof('the pack holds a hundred choices, ten looks', async () => { const p = await call('/x402/pick?a=one%20thing&b=another'); assert.match(p.j.offers[1].what, /: 100 choices, 365 days$/); const c = await call('/x402/customers?url=https://example.com/'); assert.match(c.j.offers[1].what, /: 10 looks, 365 days$/); });
await proof('the first calls of five cents name no card, the small credit does', () => { const c = tariffOf(BASE).credit; assert.equal(c[0].buy.for_a_person, undefined); assert.equal(c[1].buy.for_a_person.body.method, 'link'); });
await proof('the guide says how long the credit holds, what it is in works of a cent, and where a person pays it', () => { const g = shortGuide(BASE); assert.ok(g.includes(`- credit: 1,000 calls (${MICRO.calls / SHELF[0].units} at 1 cent) 0.99 USD, 365 days: ${BASE}/c/micro`)); assert.doesNotMatch(g, /50 calls 0\.05 USD, 1,000/); });
await proof('the reader says 365 days for its thousand pages, and that its limit answers with a 402', async () => { const c = (await call('/reader.json')).j.credit; assert.match(c.buy, /1,000 pages count 365 days/); assert.doesNotMatch(c.buy, /Each is valid 30 days/); assert.match(c.without, /402/); assert.doesNotMatch(c.without, /429/); });
await proof('a free try names the same call without a limit, and the card beside it', () => { const s = readFileSync(join(ROOT, 'node/standingroutes.mjs'), 'utf8'); assert.ok(s.includes('with_a_wallet: `${d.method} ${base}${d.path}'), 'tries used up: the method of the door'); assert.ok(s.includes('without_a_limit: `${d.method === \'POST\' ? `POST ${base}${d.path} with the same body` : `${base}${d.path}${url.search}`}')); assert.ok(s.includes('by_card: `${base}/c/micro (0.99 USD: ${Math.floor(1000 / d.units)} calls like this one, valid 365 days)`')); });

console.log('list');
await proof('the page of every price names the small work at the prices of the doors, and what 99 cents hold', async () => {
  const r = await call('/pricing', { headers: { accept: 'text/html' } }); assert.equal(r.s, 200); const main = r.text.slice(r.text.indexOf('id="cents"'), r.text.indexOf('id="all"')); assert.ok(main.length > 500, 'the part is there');
  for (const p of ['/swarm', '/customers', '/table', '/alt', '/frontdesk', '/cents', '/orders']) assert.ok(main.includes(`href="${p}"`), p); for (const [d, x] of [['swarm', '0.99'], ['customers', '0.10'], ['frontdesk', '0.49'], ['research', '0.05'], ['alt', '0.01']]) { assert.equal((doorPrice(d) / 1e6).toFixed(2), x, d); assert.ok(main.includes(`$${x}`), x); }
  assert.match(main.replace(/<[^>]+>/g, ''), /100 cells or alt texts, 10 looks of the simulated customers or one order of 25 agents/); assert.ok(main.includes('href="/c/micro?from=pricing"'));
});
await proof('the price data name the larger credits and where the small work stands', async () => { const e = (await call('/prices.json')).j.elsewhere; assert.deepEqual(e.larger_credits.map((c) => [c.sku, c.price_usd, c.by_card]), CREDITS.map((c) => [c.sku, c.usd, `${BASE}/c/${c.cta}`])); for (const k of ['work_from_one_cent', 'many_agents', 'simulated_customers', 'tables', 'alt_texts', 'front_desk', 'standing_orders']) assert.match(e[k], /^https:\/\/mare\.test\/\w+\.json$/, k); });
await proof('/prices is the price page for a person', async () => { const r = await call('/prices', { headers: { accept: 'text/html' } }); assert.equal(r.s, 200); assert.match(r.text, /Prices of the open sea/); });

console.log('books');
await proof('a look at a price is no agent at a limit; one whose free pages are used is', async () => {
  await settle(); const before = (await stuckOf(kv)).agents_stuck; for (let i = 0; i < 5; i++) await call('/x402/read?url=https://example.com/'); await settle(); assert.equal((await stuckOf(kv)).agents_stuck, before, 'five networks looked at the price of /x402/read');
  const src = readFileSync(join(ROOT, 'node/core.mjs'), 'utf8'), rx = /const reader = p0\.startsWith\('\/r\/'\) \|\| (\/\^.+?\$\/)\.test\(p0\);/.exec(src); assert.ok(rx, 'the rule stands'); const is = Function(`return ${rx[1]}`)(); for (const p of ['/read', '/v1/scrape', '/v2/scrape']) assert.ok(is.test(p), p); assert.ok(!is.test('/x402/read'));
  await noteStuck(kv, '203.0.113.9', 'reader'); assert.equal((await stuckOf(kv)).agents_stuck, before + 1);
});

if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['the shelf offers a fleet again', 'node/core.mjs', '!supply && shelfUnits(path) ? creditOffer(', 'false ? creditOffer('],
    ['the pack is said to hold a thousand calls at every door', 'node/core.mjs', 'Math.floor(MICRO.calls / shelfUnits(path))', 'MICRO.calls'],
    ['nobody says what is missing', 'node/smallroutes.mjs', 'required(t, { base, cors: CORS, needs: lacks })', 'required(t, { base, cors: CORS })'],
    ['a thousand choices', 'node/paneldoor.mjs', '`${Math.floor(MICRO.calls / d.units)} choices`', '`1,000 choices`'],
    ['a card for five cents', 'node/tariff.mjs', 'buy: buy(FIRST.sku, false) }', 'buy: buy(FIRST.sku) }'],
    ['the thousand pages end after 30 days', 'node/compat.mjs', 'The 1,000 pages count 365 days, the fleet and the smaller sums 30;', 'Each is valid 30 days;'],
    ['the list leaves the small work out', 'node/attention-ui.mjs', '${smallTable()}<table>', '<table>'],
    ['the data leave the larger credits out', 'node/shop.mjs', 'larger_credits: CREDITS.map(', 'larger_credits: [].map('],
    ['/prices is a hole', 'node/paths.mjs', "'/prices': '/pricing',", ''],
    ['a look at a price counts as stuck', 'node/core.mjs', '/^\\/(?:read|v[12]\\/scrape)$/.test(p0);', '/^\\/(?:read|x402\\/read|v[12]\\/scrape)$/.test(p0);'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-waytopay-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|data)([\\/]|$)/.test(src) }); for (const l of ['node_modules', 'data']) if (existsSync(join(ROOT, l))) symlinkSync(join(ROOT, l), join(d2, l), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8'); if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}`); continue; } writeFileSync(fp, txt.replace(from, () => to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/waytopay-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 }), broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); } else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
