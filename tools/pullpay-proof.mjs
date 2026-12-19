// Proof of the pull contract on a node (since 3.231, node/pullplan.mjs, node/pull.mjs, node/shop.mjs): from an agent that finds the
// pull, through its trial and its limit, to a payment over x402 or by card, the first paid pull and the open numbers. A contract
// covers nothing before the money is seen to arrive; nothing is counted twice; the sea's own tests are never a customer or a sale.
// The facilitator, Stripe's answer and the clock are played here: no network, no money, no public number is touched.
// Each rule is broken once in a copy of the node (negative controls) and the proof must fail there.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, cpSync, mkdtempSync, rmSync, symlinkSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), NO_CONTROLS = process.argv.includes('--no-controls');
process.env.MARE_STATE = mkdtempSync(join(tmpdir(), 'mare-pp-'));
process.once('exit', () => { try { rmSync(process.env.MARE_STATE, { recursive: true, force: true }); } catch {} });
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
// the clock of the node: moved by the proof, read by everything that asks for the time
// the clock of the proof starts at noon UTC of today: it moves on by 43 minutes within one day's count, and from 23:17 UTC on it ran into the next
const realNow = Date.now.bind(Date), NOON = Math.floor(realNow() / 864e5) * 864e5 + 432e5; let shift = NOON - realNow(); const T0 = NOON; Date.now = () => realNow() + shift; const later = (min) => { shift += min * 60e3; };
const FAC = 'https://facilitator.proof', PAYER = '0x1111111111111111111111111111111111111111'; let settles = 'ok', gate = null, chain = true;
globalThis.fetch = async (u) => {
  const s = String(u?.url ?? u), j = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } });
  if (s === `${FAC}/verify`) return j({ isValid: true, payer: PAYER });
  if (s === `${FAC}/settle`) { if (gate) await gate; return settles === 'ok' ? j({ success: true, transaction: `0x${randomBytes(32).toString('hex')}`, network: 'eip155:8453', payer: PAYER }) : j({ success: false, errorReason: 'insufficient_funds' }); }
  if (s === 'https://rpc.proof/') return j({ jsonrpc: '2.0', id: 1, result: `0x${(chain ? '1' : '0').padStart(64, '0')}` });
  const m = /^https:\/\/registry\.npmjs\.org\/([\w-]+)\/latest$/.exec(s); if (m) return REG[m[1]] ? j({ version: REG[m[1]] }) : j({}, 404);
  throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
};
const REG = { zod: '4.1.0' };
for (const k of ['error', 'warn', 'info']) console[k] = () => {}; const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };
setInterval(() => {}, 1000); // the timers of the node keep no process alive
const imp = (f) => import(new URL(`../node/${f}`, import.meta.url));
const { PULL_PACK } = await imp('shop.mjs'), { OFFER } = await imp('seo.mjs'), LINK = { id: PULL_PACK.linkId, url: OFFER.pull };
const { handle } = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { PLAN, planHash } = await imp('pullplan.mjs'), { immune } = await imp('immune.mjs');
const BASE = 'https://mare.test', PAY = { ...payConfig({}), facilitator: FAC, settleWaitMs: 150, verifyMs: 800, settleMs: 4000 };
const STRIPE = new Map(), till = async (_u, init) => { const { session } = JSON.parse(init.body), s = STRIPE.get(session); return new Response(JSON.stringify(s ? { ok: true, id: session, ...s } : { ok: false, status: 404 }), { status: s ? 200 : 404 }); };
const node = () => { const db = createMem({ file: 'data/none.tsv', base: BASE }), kv = memoryKv(), waits = []; return { db, kv, waits, cfg: { base: BASE, kv, ledger: createLedger({}), pay: PAY, waitUntil: (p) => { waits.push(Promise.resolve(p).catch(() => {})); }, creditSweepMs: 0, openMemoMs: 0, chainRpc: 'https://rpc.proof/', checkout: { secret: 'q'.repeat(48), url: 'https://db.test', anon: 'a', fetch: till } } }; };
let N = node(); immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const call = async (path, { method = 'GET', body, headers = {}, ip = '203.0.113.20', ua = 'some-agent/1.0' } = {}) => {
  const r = await handle(new Request(BASE + path, { method, headers: { 'user-agent': ua, accept: 'application/json', 'x-forwarded-for': ip, ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) }), N.db, { ...N.cfg, ip });
  const text = await r.text(); let j = null; try { j = JSON.parse(text); } catch {} return { status: r.status, h: Object.fromEntries(r.headers), text, j };
};
const sign = (usd = 99, nonce = `0x${randomBytes(32).toString('hex')}`) => { const value = String(Math.round(usd * 1e6)), authorization = { from: PAYER, to: PAY.payTo, value, validAfter: '0', validBefore: String(Math.floor(Date.now() / 1000) + 300), nonce }; return { 'payment-signature': Buffer.from(JSON.stringify({ x402Version: 2, accepted: { scheme: 'exact', network: 'eip155:8453', amount: value, asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', payTo: PAY.payTo }, payload: { signature: `0x${'ab'.repeat(65)}`, authorization } })).toString('base64') }; };
const buy = (as, o = {}) => call('/api/buy', { method: 'POST', body: { sku: PLAN.sku, method: 'x402', target: as, role: 'customer', ...o.body }, headers: o.pay === false ? {} : sign(o.usd, o.nonce), ...o.call });
const open = async () => (await call('/open.json?fresh=1')).j.pull, plan = async (as) => (await call('/pull/plan', { headers: { 'x-pull-id': as } })).j;
const ID = (s) => `proof-agent-${s}-0123456789`;

console.log('found, tried, used up');
await proof('an agent that knows nothing reads /pull and finds the trial, the price, the unit and the call that buys; the page for its person says the same', async () => {
  const j = (await call('/pull')).j; assert.deepEqual([j.price, j.at_volume.price_usd, j.at_volume.days, j.at_volume.pulls_included, j.at_volume.trial.days], ['free', 99, 30, 10_000, 14]); assert.equal(j.at_volume.buy.x402.body.sku, 'pull_contract_30d'); assert.match(j.at_volume.kind, /does not renew by itself/);
  const p = await call('/pull/contract', { headers: { accept: 'text/html' } }); assert.equal(p.status, 200); for (const w of ['99 USD', '10,000 pulls', '14 days free', 'does not renew by itself', 'NO_REPLY', 'withdraw within 14 days', '/c/pull?from=other']) assert.ok(p.text.includes(w), w); const door = await call('/c/pull?from=other'); assert.deepEqual([door.status, door.h.location], [302, LINK.url]); assert.ok(!/subscription|per month/i.test(p.text));
  // (since 3.248) not in the list of offers: a key pulls past the free limit for less, and both pages say so; whoever runs a contract renews it here
  const pj = (await call('/prices.json')).j; assert.ok(!pj.skus.some((x) => x.id === PLAN.sku), 'not offered in the list'); assert.match(j.with_a_key, /one of its calls for a pull that brings something, none for NO_REPLY/); assert.match(p.text, /cheaper way for most/); assert.match(p.text, /\/pricing#fleet/);
});
await proof('the trial: one call begins it, the first answer comes at once, the next is NO_REPLY, a moved package comes once, and after 14 days it is 402 with the way on', async () => {
  const q = `/pull?feed=versions&q=npm:zod&as=${ID('a')}&plan=trial&role=customer&fmt=line`, a = await call(q); assert.equal(a.status, 200, a.text); assert.match(a.text, /- npm:zod 4\.1\.0/); assert.deepEqual([a.h['x-pull-plan'], a.h['x-pull-left']], ['trial', String(PLAN.trialPulls - 1)]);
  later(6); assert.equal((await call(q)).text, 'NO_REPLY\n'); REG.zod = '4.2.0'; later(31); assert.match((await call(q)).text, /npm:zod 4\.2\.0 \(was 4\.1\.0\)/); later(6); assert.equal((await call(q)).text, 'NO_REPLY\n');
  const o = await open(); assert.deepEqual([o.today.trial, o.billed, o.contracts.payments, o.contracts.paid_usd, o.trials.customers.running], [4, 0, 0, 0, 1]);
  later(14 * 1440); const z = await call(q); assert.equal(z.status, 402); assert.match(z.text, /trial of this id has ended/); const zj = (await call(q.replace('&fmt=line', ''))).j; assert.equal(zj.contract.price_usd, 99); assert.match(zj.error.message, /^the trial of this id/); assert.ok(!('next_step' in zj)); assert.deepEqual([z.h['x-mare-next-cheapest'], JSON.parse(z.h['x-mare-next']).body.sku], [undefined, PLAN.sku]); assert.ok(!JSON.stringify(zj).includes('micro_pack'), `nothing else is sold here: ${JSON.stringify(zj).slice(0, 4000)}`);
  assert.equal((await call(q.replace('plan=trial', 'plan=free'))).status, 200);
});

console.log('paid over x402');
await proof('the price first, then what it needs: no id, no role, a wrong id or a wrong sum takes no money and begins nothing', async () => {
  const p = await buy(ID('a'), { pay: false }); assert.equal(p.status, 402); assert.equal(p.j.accepts[0].maxAmountRequired, '99000000'); assert.ok(!('buy_on_invoice' in p.j));
  // (since 3.248) the old name with nothing else in it asks for the offer of today, the fleet, and takes nothing
  { const r = await buy(ID('a'), { body: { target: undefined, role: undefined } }); assert.ok(r.status >= 400 && r.status < 500, String(r.status)); assert.match(r.text, /meer_fleet_30|Flotte/); }
  for (const [o, code] of [[{ body: { role: undefined } }, 'role_required'], [{ body: { role: 'friend' } }, 'role_required'], [{ body: { target: 'short' } }, 'bad_pull_id'], [{ body: { method: 'invoice', business: true } }, 'method_not_offered']]) { const r = await buy(ID('a'), o); assert.equal(r.status, 400, code); assert.equal(r.j.code, code); }
  const w = await buy(ID('a'), { usd: 98 }); assert.equal(w.status, 402); assert.equal((await call('/treasury')).j.total_usd, 0); assert.equal((await plan(ID('a'))).state, 'trial_over');
});
let FIRST = null;
await proof('99 USDC seen to arrive: 201, the contract runs, the sale stands in the till, the next pull is the first paid pull, and /open.json says each on its own line', async () => {
  const nonce = `0x${randomBytes(32).toString('hex')}`, r = await buy(ID('a'), { nonce }); assert.equal(r.status, 201, r.text.slice(0, 300)); FIRST = { nonce, r }; assert.deepEqual([r.j.status, r.j.plan.state, r.j.plan.plan, r.j.plan.pulls_left, r.j.paid.status], ['paid', 'active', 'contract', 10_000, 'settled']); assert.match(r.j.paid.tx, /^0x[0-9a-f]{64}$/);
  const t = (await call('/treasury')).j; assert.deepEqual([t.total_usd, t.total_count, t.from_others.usd, t.own_payments.count], [99, 1, 99, 0]);
  later(6); const a = await call(`/pull?feed=versions&q=npm:zod&as=${ID('a')}`); assert.deepEqual([a.status, a.h['x-pull-plan'], a.j.plan.pulls_left, a.j.new], [200, 'contract', 9_999, 0]);
  const o = await open(); assert.deepEqual([o.billed, o.today.contract, o.today.billed_no_reply, o.contracts.customers.running, o.contracts.payments, o.contracts.paid_usd, o.contracts.pulls_used, o.goal.of_contracts], [1, 1, 1, 1, 1, 99, 1, 100]);
});
await proof('the same payment again buys nothing and begins nothing; the receipt shows neither the id nor the role of anyone else', async () => {
  const r = await buy(ID('b'), { nonce: FIRST.nonce }); assert.equal(r.status, 402); assert.match(r.text, /buys once/); assert.equal((await plan(ID('b'))).state, 'none'); assert.equal((await call('/treasury')).j.total_count, 1);
  const rc = await call(FIRST.r.j.receipt_url.slice(BASE.length)); assert.equal(rc.status, 200); assert.ok(!rc.text.includes(ID('a'))); assert.match(rc.text, /pull id …6789/); assert.ok(!JSON.stringify([...(N.kv.dump?.() || [])]).includes(ID('a')));
});
await proof('a payment that does not settle: 402, no contract, no money in the till', async () => {
  settles = 'no'; const r = await buy(ID('c')); settles = 'ok'; assert.equal(r.status, 402); assert.match(r.text, /did not settle/); assert.equal((await plan(ID('c'))).state, 'none'); assert.equal((await call('/treasury')).j.total_usd, 99); assert.equal((await open()).contracts.payments, 1);
});
await proof('a payment still on its way: 202 and nothing covered; the contract begins by itself the moment it settles', async () => {
  let go; gate = new Promise((r) => { go = r; }); const r = await buy(ID('d')); assert.equal(r.status, 202, r.text.slice(0, 200)); assert.equal(r.j.plan.state, 'pending'); const a = await call(`/pull?feed=sea&as=${ID('d')}`); assert.deepEqual([a.status, a.h['x-pull-plan']], [200, undefined]);
  let o = await open(); assert.deepEqual([o.contracts.payments, o.contracts.waiting_for_payment], [1, 1]); go(); gate = null; await Promise.all(N.waits); await new Promise((x) => setTimeout(x, 30));
  assert.equal((await plan(ID('d'))).state, 'active'); o = await open(); assert.deepEqual([o.contracts.payments, o.contracts.waiting_for_payment, o.contracts.paid_usd], [2, 0, 198]);
});

await proof('the node stops between the check and the answer of the settlement: after the start the chain itself is asked; the money arrived, the contract begins; it did not, nothing is left', async () => {
  for (const [as, used, want] of [[ID('r'), true, 'active'], [ID('s'), false, 'none']]) {
    gate = new Promise(() => {}); assert.equal((await buy(as)).status, 202); gate = null; chain = used; const paid = (await open()).contracts.paid_usd;
    N = { ...N, db: createMem({ file: 'data/none.tsv', base: BASE }) }; later(20); await call(`/pull?feed=sea&as=${as}`); const r = await N.db.creditBook.recheck(); assert.deepEqual([r.asked, r.settled, r.revoked], [1, used ? 1 : 0, used ? 0 : 1]);
    await new Promise((x) => setTimeout(x, 30)); assert.equal((await plan(as)).state, want); assert.equal((await open()).contracts.paid_usd - paid, used ? 99 : 0);
  }
  chain = true;
});

console.log('paid by card');
await proof('a payment link for a person: 201 with the Stripe page, nothing begins before Stripe says paid; then the contract runs on the id, once, however often the page is opened', async () => {
  const r = await buy(ID('e'), { body: { method: 'link' }, pay: false }); assert.equal(r.status, 201, r.text.slice(0, 200)); assert.ok(r.j.url.startsWith(`${LINK.url}?client_reference_id=`)); assert.equal((await plan(ID('e'))).state, 'none');
  const s = 'cs_live_PULLproofxxxx01', ref = new URL(r.j.url).searchParams.get('client_reference_id'), st = { payment_link: LINK.id, amount_total: 9900, currency: 'usd', mode: 'payment', status: 'open', payment_status: 'unpaid', payment_intent: 'pi_PULLproof01', client_reference_id: ref }; STRIPE.set(s, st);
  assert.equal((await call(`/seat/confirm?session=${s}`)).status, 409); assert.equal((await plan(ID('e'))).state, 'none'); Object.assign(st, { status: 'complete', payment_status: 'paid' });
  for (let i = 0; i < 3; i++) { const c = await call(`/seat/confirm?session=${s}`); assert.equal(c.status, 200, c.text.slice(0, 200)); } const d = await plan(ID('e')); assert.deepEqual([d.state, d.payments.length, d.payments[0].method, d.pulls_included], ['active', 1, 'card', 10_000]);
  const page = await call(`/thanks?session=${s}`, { headers: { accept: 'text/html' } }); assert.match(page.text, /10,000 pulls/); assert.ok(!page.text.includes('mlp_')); assert.equal((await call('/treasury')).j.total_usd, 396); assert.equal((await call(r.j.receipt_url.slice(BASE.length))).j?.status ?? 'paid', 'paid');
});
await proof('paid on the page without an order: the page after paying shows a new pull id, the same one on every reload, and the contract runs on it; another sum begins nothing', async () => {
  const st = { payment_link: LINK.id, amount_total: 9900, currency: 'usd', mode: 'payment', status: 'complete', payment_status: 'paid', payment_intent: 'pi_PULLproof02', client_reference_id: null }; STRIPE.set('cs_live_PULLproofxxxx02', st); STRIPE.set('cs_live_PULLproofxxxx03', { ...st, amount_total: 990, payment_intent: 'pi_PULLproof03' });
  const id = /mlp_[A-Za-z0-9_-]{32}/.exec((await call('/thanks?session=cs_live_PULLproofxxxx02', { headers: { accept: 'text/html' } })).text)?.[0]; assert.ok(id); assert.equal((await call('/thanks?session=cs_live_PULLproofxxxx02', { headers: { accept: 'text/html' } })).text.includes(id), true);
  assert.equal((await plan(id)).state, 'active'); assert.equal((await call('/seat/confirm?session=cs_live_PULLproofxxxx03')).status, 409);
});

console.log('a second agent, the end of a contract, our own tests');
await proof('the payment the operator made himself on 3 December stays in the sum of the live till and is nobody\'s purchase', async () => {
  const { othersOf } = await imp('ledger.mjs'), live = { total_usd: 0.99, total_count: 1, source: 'database' }; assert.deepEqual([othersOf(live, 'https://mareliberum.dev').from_others, othersOf(live, 'https://mareliberum.dev').own_payments.usd], [{ count: 0, usd: 0 }, 0.99]);
  assert.deepEqual(othersOf({ ...live, total_usd: 99.99, total_count: 2 }, 'https://mareliberum.dev').from_others, { count: 1, usd: 99 }); assert.deepEqual(othersOf(live, 'https://my-own-node.example').from_others, { count: 1, usd: 0.99 });
});
await proof('a second agent from another network walks the same way: trial, contract, 10,000 pulls exactly, 402, a second payment, on again', async () => {
  const as = ID('f'), from = { ip: '198.51.100.77', ua: 'another-agent/2.0' }, pull = (x = '') => call(`/pull?feed=sea&as=${as}${x}`, from); assert.equal((await pull('&plan=trial&role=customer')).h['x-pull-plan'], 'trial'); assert.equal((await buy(as, { call: from })).status, 201);
  const k = `pull:plan:${planHash(as)}`, r = await N.kv.get(k); r.used = 9_999; await N.kv.set(k, r); later(2); const l = await pull(); assert.deepEqual([l.status, l.h['x-pull-left']], [200, '0']); later(2); const z = await pull(); assert.equal(z.status, 402); assert.match(z.j.error.message, /used up/);
  assert.equal((await buy(as, { call: from })).status, 201); later(2); const n = await pull(); assert.deepEqual([n.status, n.h['x-pull-left']], [200, '9999']);
});
await proof('a trial and a contract of the sea itself: they work, and no public number takes them for a customer, a payment or a billed pull', async () => {
  const me = { ua: 'MareLiberum-session/1.0', ip: '192.0.2.44' }, before = await open(), as = ID('g'); await call(`/pull?feed=sea&as=${as}&plan=trial&role=customer`, me); assert.equal((await buy(as, { call: me })).status, 201); later(2); assert.equal((await call(`/pull?feed=sea&as=${as}`, me)).h['x-pull-plan'], 'contract'); later(2); await call(`/pull?feed=sea&as=${as}`, { ip: '192.0.2.45' });
  const o = await open(); assert.deepEqual([o.billed, o.contracts.payments, o.contracts.paid_usd, o.contracts.customers, o.trials.customers], [before.billed, before.contracts.payments, before.contracts.paid_usd, before.contracts.customers, before.trials.customers]); assert.deepEqual([o.own_tests.contracts - before.own_tests.contracts, o.today.own - before.today.own], [1, 3]);
});
await proof('a provider pays and pulls: a payment that arrived, but no customer and no billed pull', async () => {
  const before = await open(), as = ID('h'); assert.equal((await buy(as, { body: { role: 'provider' } })).status, 201); later(2); await call(`/pull?feed=sea&as=${as}`); const o = await open(); assert.deepEqual([o.billed - before.billed, o.contracts.customers.ever - before.contracts.customers.ever, o.contracts.providers.running, o.contracts.payments - before.contracts.payments, o.today.provider - before.today.provider], [0, 0, 1, 1, 1]);
});

// ------------------------------------------------------------------ the negative controls
if (!NO_CONTROLS) {
  const BREAK = [
    ['a contract begins before the money arrived', 'node/core.mjs', "await plansOf(db, cfg).expect(pullH, { sale: sale.id, order: o.id, usd: sale.pearls ? 0 : usdc, method: sale.pearls ? 'pearls' : 'x402', role, ...(test ? { test: true } : {}) });", "await plansOf(db, cfg).activate(pullH, { sale: sale.id, order: o.id, usd: sale.pearls ? 0 : usdc, method: sale.pearls ? 'pearls' : 'x402', role, ...(test ? { test: true } : {}) });"],
    ['nobody listens when a late payment settles', 'node/core.mjs', "const f = row.status === 'settled' ? p.settled(row.id)", 'const f = false ? p.settled(row.id)'],
    ['the sale does not wait for the word of the chain', 'node/core.mjs', 'await book.hold(sale.id, claim);', ''],
    ['the role is not asked', 'node/core.mjs', "if (target && !role && (method !== 'x402' || pay)) return no('role_required');", ''],
    ['the order keeps the id', 'node/core.mjs', 'pullH = planHash(target); target = pullIdShown(target);', 'pullH = planHash(target);'],
    ["the sea's own purchases count as a customer's", 'node/core.mjs', "'x402', role, ...(test ? { test: true } : {}) });\n      await book.hold", "'x402', role });\n      await book.hold"],
    ['the contract on credit', 'node/shop.mjs', "audience: { usdc: 'everyone' }, methods: ['x402_usdc_base', 'card_browser'], ...byCard(PLAN.sku)", "audience: { usdc: 'everyone' }, methods: ['x402_usdc_base', 'card_browser', 'invoice_seven_days'], ...byCard(PLAN.sku)"],
    ['the 402 of the pull sells everything else', 'node/core.mjs', "    if (path === '/pull') return res;\n", ''],
    ['every pull names the packs of the sea', 'node/core.mjs', "if (path === '/pull' || path.startsWith('/pull/')) { f.next =", 'if (false) { f.next ='],
    ['a card payment of the contract gives a seat', 'node/core.mjs', 'if (pack?.pulls) {', 'if (false) {'],
  ];
  console.log('negative controls: each rule broken in a copy, the proof must fail there'); let caught = 0;
  for (const [name, file, from, to] of BREAK) {
    const d = mkdtempSync(join(tmpdir(), 'mare-pp-ctl-')); for (const x of ['node', 'site', 'config', 'data', 'schemas', 'archive', 'skills', 'plugins', 'deploy', 'package.json', 'server.json', 'gemini-extension.json']) if (existsSync(join(ROOT, x))) cpSync(join(ROOT, x), join(d, x), { recursive: true });
    cpSync(join(ROOT, 'tools/pullpay-proof.mjs'), join(d, 'tools/pullpay-proof.mjs')); if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d, 'node_modules'));
    const s = readFileSync(join(d, file), 'utf8'); if (s.split(from).length < 2) { console.log(`  FAIL the line to break is gone: ${name}`); failed++; rmSync(d, { recursive: true, force: true }); continue; } writeFileSync(join(d, file), s.replace(from, () => to));
    const r = spawnSync(process.execPath, ['tools/pullpay-proof.mjs', '--no-controls'], { cwd: d, encoding: 'utf8', timeout: 180_000 }), n = (r.stdout.match(/^ {2}FAIL/gm) || []).length;
    if (r.status !== 0 && n) { caught++; console.log(`  ok   caught: ${name} (${n} failed)`); } else { failed++; console.log(`  FAIL not caught: ${name} ${r.stderr.slice(0, 300)}`); } rmSync(d, { recursive: true, force: true });
  }
  console.log(`${caught} of ${BREAK.length} controls caught`);
}
console.log(`${passed} proofs held, ${failed} failed`); process.exit(failed ? 1 : 0);
