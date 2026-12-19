// Mare Liberum · proof of the money behind the pearls (since 3.248, node/reserve.mjs): the reserve, the sluice and the rate
//   years     the simulation of the plan, 24 months in three weathers, run through the very code of the node: its table comes out to the pearl
//   chance    a thousand random days, with payments taken back and a wallet that loses money: nothing ripens without full cover, no payout is
//             above the reserve, nobody is paid more a pearl than the next
//   money     30 % of every confirmed payment of somebody else, once; never an own try, a payment on its way, an invoice, a purchase in pearls
//   show      the standard: reckoned and shown, true at nought too, and the payouts are exactly those of before
//   on        what was earned until that day is paid as before; what comes after waits for money, the oldest first, the wallet as the hard lid
// Negative controls at the end. No network. node tools/reserve-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
for (const k of Object.keys(process.env)) if (/^MARE_/.test(k)) delete process.env[k];
globalThis.fetch = async (u) => { throw new Error(`no network in this proof: ${String(u?.url ?? u).slice(0, 80)}`); };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { RESERVE, freshReserve, holds, openSluice, claim, ended, changeOver, changeBack, sumOf, heldOf, backsOf, rateOf, createReserve, reserveBytes, reserveMode } = await import('../node/reserve.mjs'), { createPearls, PEARL } = await import('../node/pearl.mjs'), { createPayout, PAYOUT } = await import('../node/payout.mjs'), { memoryKv, SeaError } = await import('../node/flow.mjs'), { handle } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), { createLedger, OWN_PAID } = await import('../node/ledger.mjs'), { loadAttest, verifyWith } = await import('../node/attest.mjs');
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 7).join('\n       ')}`); } };
const thrown = async (fn) => { try { await fn(); } catch (e) { return e; } return null; };
const clock = (t = Date.parse('2026-12-20T12:00:00Z')) => { const c = () => new Date(t).toISOString(); c.add = (ms) => { t += ms; }; return c; };
const DAY = 864e5, near = (a, b, tol = 2e-4) => Math.abs(a - b) <= Math.max(2, Math.abs(b) * tol);
const A = 'mare:aaaaaaaaaaaa', B = 'mare:bbbbbbbbbbbb', C = 'mare:cccccccccccc';

console.log('the reckoning');
// month by month as the plan says: 8 pearls a dollar taken in and 1,000 growing to 16,000 without any; the sluice; a fifth of the ripe and 15 % of the waiting
// spent at the doors; half of the ripe paid out. In the storm the income of month 13 falls by 80 % and stays there, and 95 % want their money at once
function years({ start, grow, storm = false }) {
  const S = freshReserve(0); S.on = 0; S.credited = 1_090_000;   // the 1.09 USDC that lay in the wallet when the plan was written
  let made = 0, sea = 0, income = 0, lowest = 1, cover = []; const own = new Map(), set = (id, n, at) => { own.set(id, n); holds(S, id, { own: n, mat: 0 }, at); };
  for (let m = 0; m < 24; m++) {
    const at = m * 30 * DAY, usd = !grow ? (m < 12 ? start * 1.35 ** m : start * 1.35 ** 11 * (storm ? 0.2 : 1.05 ** (m - 11))) : start * grow ** m, n = Math.round((8 * usd + Math.min(16_000, 1000 * (grow || 1.35) ** m)) * 1000), K = 20;
    income += usd; made += n; S.credited += Math.floor(usd * 1e6 * RESERVE.share);
    for (let k = 0; k < K; k++) set(`m${m}-${k}`, Math.floor(n / K) + (k ? 0 : n % K), at);
    openSluice(S, at + 8 * DAY, 1e18); lowest = Math.min(lowest, rateOf(S, 1e18) / 1000);
    // the one account the sluice stopped in is split in two, so that what is ripe and what waits can be spent apart
    for (const [id, a] of Object.entries(S.acc)) if (a.w && a.r) { const l = S.lots.find((x) => x[0] === id), w = a.w; set(id, a.r, at); set(`${id}+`, w, l?.[2] ?? at); }
    const wild = storm && m >= 12;
    for (const [id, a] of Object.entries({ ...S.acc })) { const x = Math.round((a.r ? a.r * (wild ? 0.05 : 0.2) : a.w * 0.15)); if (x) { sea += x; set(id, own.get(id) - x, at); } }
    for (const [id, a] of Object.entries({ ...S.acc })) { const x = Math.round(a.r * (wild ? 0.95 : 0.5)); if (!x) continue; const c = claim(S, `${m}:${id}`, id, x, 1e18); assert.ok(!c.no); ended(S, `${m}:${id}`, true); set(id, own.get(id) - x, at); }
    const s = sumOf(S); cover.push(Math.round((100 * heldOf(S)) / (s.r * RESERVE.par)));
  }
  return { income: Math.round(income), made: made / 1000, sea: sea / 1000, outUsd: S.out / 1e6, out: S.out / 50_000, share: S.out / 1e6 / income, waits: sumOf(S).w / 1000, lowest, cover };
}
await proof('the 24 months of the plan come out to the pearl, small, as hoped for and in a storm: 5 cents all along, never more than 30 % of the income paid out', () => {
  for (const [name, w, want] of [['small', { start: 50, grow: 1.15 }, { income: 9208, made: 240_111, sea: 121_204, out: 45_904, usd: 2295, waits: 66_757, share: 0.249 }], ['as hoped', { start: 5000 }, { income: 2_777_476, made: 22_498_401, sea: 7_200_480, out: 14_027_330, usd: 701_367, waits: 0, share: 0.253 }], ['storm', { start: 5000, storm: true }, { income: 834_929, made: 6_958_022, sea: 1_684_967, out: 4_992_001, usd: 249_600, waits: 272_482, share: 0.299 }]]) {
    const r = years(w); console.log(`       ${name}: income ${r.income} USD, ${Math.round(r.made)} pearls made, ${Math.round(r.sea)} spent at the doors, ${Math.round(r.out)} paid out for ${Math.round(r.outUsd)} USD (${(r.share * 100).toFixed(1)} %), ${Math.round(r.waits)} wait, lowest rate ${r.lowest}`);
    for (const k of ['income', 'made', 'sea', 'out', 'waits']) assert.ok(near(r[k], want[k]), `${name} ${k}: ${r[k]} against ${want[k]}`); assert.ok(near(r.outUsd, want.usd)); assert.ok(Math.abs(r.share - want.share) < 0.0006); assert.ok(r.share <= 0.3); assert.equal(r.lowest, 0.05); assert.ok(r.cover.every((c) => c >= 100));
  }
});
await proof('a thousand random days, three times: nothing ripens without full cover, no payout is above the reserve or the wallet, everyone is paid the same, and every pearl is somewhere', () => {
  let ripened = 0, paid = 0, refused = 0, lower = 0;
  for (const seed0 of [7, 2026, 99]) {
    let seed = seed0; const R = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, ids = Array.from({ length: 12 }, (_, i) => `p${i}`);
    const S = freshReserve(0), own = new Map(), mat = new Map(), pays = []; let wallet = 3e6, at = 0, k = 0;
    changeOver(S, ids.slice(0, 3).map((id) => { own.set(id, 4000); mat.set(id, 500); return { id, own: 4000, mat: 500 }; }), 0); const oldAt = sumOf(S); assert.deepEqual([oldAt.o, oldAt.m], [12_000, 1500]);
    const set = (id, n, e = {}) => { own.set(id, n); holds(S, id, { own: n, mat: mat.get(id) || 0, ...e }, at); };
    for (let d = 0; d < 1000; d++) {
      at += DAY;
      for (let i = 0; i < 6; i++) {
        const id = ids[Math.floor(R() * 12)], op = R();
        if (op < 0.35) set(id, (own.get(id) || 0) + 1 + Math.floor(R() * 20_000));
        else if (op < 0.4 && mat.get(id)) { const n = mat.get(id); mat.set(id, 0); set(id, own.get(id) + n, { aged: n }); }
        else if (op < 0.55) set(id, Math.max(S.acc[id]?.p || 0, (own.get(id) || 0) - Math.floor(R() * 15_000)));
        else if (op < 0.7) { const m = Math.floor(R() ** 3 * 9e6); pays.push(Math.floor(m * 0.3)); S.credited += Math.floor(m * 0.3); wallet += Math.floor(m * (R() < 0.8 ? 1 : 0)); }
        else if (op < 0.72 && pays.length) S.back += pays.splice(Math.floor(R() * pays.length), 1)[0];
        else if (op < 0.73) wallet = Math.floor(wallet * (0.5 + R() / 2));
        else if (op < 0.93) {
          const held = heldOf(S), backs = backsOf(S, wallet), rate = rateOf(S, wallet), n = 1 + Math.floor(R() * 12_000), c = claim(S, `c${++k}`, id, n, wallet); if (c.no) { refused++; continue; }
          assert.ok(c.ripeMicro <= held && c.ripeMicro <= backs, 'a payout above what is there'); assert.ok(c.ripeMicro <= c.ripe * rate + 1e-6 && rate <= RESERVE.par); assert.equal(c.oldMicro, c.old * RESERVE.par, 'the old rule pays par'); if (rate < RESERVE.par && c.ripe) lower++;
          if (R() < 0.85) { ended(S, `c${k}`, true); wallet -= c.micro; paid += c.micro; set(id, own.get(id) - n); } else ended(S, `c${k}`, false);
        }
        const before = sumOf(S).r, n = openSluice(S, at, wallet); ripened += n; if (n) { assert.ok(sumOf(S).r * RESERVE.par <= backsOf(S, wallet), 'ripened without cover'); assert.equal(sumOf(S).r, before + n); }
        const s = sumOf(S); assert.equal(S.lots.reduce((x, l) => x + l[1], 0), s.w); for (const x of ids) { const a = S.acc[x] || { w: 0, r: 0, o: 0, p: 0 }; assert.equal(a.w + a.r + a.o + a.p, own.get(x) || 0, x); }
      }
      assert.ok(S.lots.every((l, i) => !i || S.lots[i - 1][2] <= l[2]), 'the oldest first');
    }
    assert.ok(wallet >= 0);
  }
  console.log(`       ${ripened / 1000} pearls ripened, ${(paid / 1e6).toFixed(2)} USD paid out, ${refused} askings refused, ${lower} paid below par after money was missing`); assert.ok(ripened > 1e7 && paid > 1e8 && refused > 100 && lower > 0);
});
await proof('spending takes the youngest waiting pearls first, then ripe ones, those of the old rule last; a week in the buoy counts as the week', () => {
  const S = freshReserve(0); changeOver(S, [{ id: 'a', own: 100, mat: 40 }], 0); S.credited = 1e9; holds(S, 'a', { own: 300, mat: 40 }, DAY); openSluice(S, 9 * DAY, 1e12); holds(S, 'a', { own: 350, mat: 40 }, 9 * DAY); assert.deepEqual(S.acc.a, { w: 50, r: 200, o: 100, m: 40, p: 0 });
  holds(S, 'a', { own: 390, mat: 0, aged: 40 }, 10 * DAY); assert.deepEqual([S.acc.a.o, S.acc.a.m], [140, 0], 'what was in its first week on the day of the change keeps the old rule');
  holds(S, 'a', { own: 320, mat: 0 }, 10 * DAY); assert.deepEqual([S.acc.a.w, S.acc.a.r, S.acc.a.o], [0, 180, 140]); holds(S, 'b', { own: 70, mat: 0, aged: 70 }, 10 * DAY); openSluice(S, 10 * DAY, 1e12); assert.equal(S.acc.b.r, 70);
  changeBack(S); assert.deepEqual([S.on, sumOf(S).o, sumOf(S).w + sumOf(S).r], [null, 0, 390]);
});

// ------------------------------------------------------------------ a small world: the ledger, the reserve, the payouts and a stand-in for Base
const HOUSE = '0x0CAc7D3c89be4f478E4c8f713C0D3D2D0954678D', OWNW = '0x00000000000000000000000000000000000000aa';
let worlds = 0;
function world({ mode = 'show', usdc = 0, kv = memoryKv(), now = clock(), hook = true } = {}) {
  const w = { kv, now, mode, chain: { usdc, sent: [], done: null } }; let book = null;
  w.pearls = createPearls({ kv, now, SeaError, onAccount: hook ? (id, e) => book?.reserveTouch(id, e) : null });
  w.reserve = book = createReserve({ kv, now, holders: () => w.pearls.pearlHolders(), mode: () => w.mode, ownWallets: () => [OWNW], ownPayments: ['named-own'] });
  let nonce = 0; const wallet = { address: '0x2c7536E3605D9C16a7a3D7b1898e529396a65c23', sign: (tx) => { const hash = `0x${String(++nonce).padStart(64, '0')}`; return { raw: JSON.stringify({ hash, to: `0x${tx.data.slice(34, 74)}`, value: Number(BigInt(`0x${tx.data.slice(74)}`)) }), hash }; } };
  const rpc = async (m, p) => { if (m === 'eth_call') return `0x${w.chain.usdc.toString(16)}`; if (m === 'eth_getBalance') return `0x${(10n ** 17n).toString(16)}`; if (m === 'eth_getTransactionCount') return '0x0'; if (m === 'eth_getBlockByNumber') return { baseFeePerGas: '0x1' }; if (m === 'eth_maxPriorityFeePerGas') return '0x1';
    if (m === 'eth_sendRawTransaction') { const x = JSON.parse(p[0]); if (!w.chain.sent.some((y) => y.hash === x.hash)) w.chain.sent.push(x); return x.hash; } if (m === 'eth_getTransactionReceipt') return w.chain.done && w.chain.sent.some((x) => x.hash === p[0]) ? { status: w.chain.done } : null; throw new Error(m); };
  w.p = createPayout({ kv, now, pearls: w.pearls, reserve: w.reserve, resident: async (by, pass) => (pass === 'p' ? { agent: by } : null), SeaError, wallet, rpc, house: HOUSE });
  let n = 0; const me = ++worlds; w.earn = (to, milli, o = {}) => w.pearls.pearlMint({ to, n: milli, src: 'work', rec: `e${me}:${++n}`, ...o }); w.income = (usd, o = {}) => w.reserve.reserveEarned({ id: `pay-${++n}`, micro: Math.round(usd * 1e6), ...o });
  w.open = async (id) => { await w.earn(id, 1); await w.p.payoutAddress({ by: id, pass: 'p', address: `0x${'0'.repeat(38)}b${id.charCodeAt(5) % 9}` }); }; w.ask = (id, pearls, o = {}) => w.p.payoutRequest({ by: id, pass: 'p', pearls, ...o });
  // the transfers of this pass land in a block: the money leaves the wallet, the payouts are closed
  w.land = async (status = '0x1') => { const had = w.chain.sent.length; await w.p.payoutTick(); if (status === '0x1') for (const x of w.chain.sent.slice(had)) w.chain.usdc -= x.value; w.chain.done = status; await w.p.payoutTick(); w.chain.done = null; };
  w.read = async () => { w.now.add(11 * 60_000); await w.p.payoutTick(); }; return w;
}
console.log('what comes in');
await proof('30 % of every confirmed payment of somebody else, once; nothing of an own try, an own wallet, a payment the operator names as his; taken out again when it is taken back', async () => {
  const w = world(); assert.equal((await w.income(10)).part, 3_000_000); await w.reserve.reserveEarned({ id: 'twice', micro: 1e6 }); assert.deepEqual(await w.reserve.reserveEarned({ id: 'twice', micro: 1e6 }), { again: true });
  for (const o of [{ own: true }, { payer: OWNW.toUpperCase().replace('0X', '0x') }]) assert.equal((await w.income(500, o)).part, 0); await w.reserve.reserveEarned({ id: 'named-own', micro: 5e6 }); for (const bad of [{ id: null, micro: 5 }, { id: 'x' }, { id: 'y', micro: -5 }, { id: 'z', micro: 0.4 }]) assert.equal(await w.reserve.reserveEarned(bad), null);
  let o = await w.reserve.reserveOpen(); assert.deepEqual([o.payments, o.revenue_usd, o.reserved_usd, o.own_payments_left_out], [2, 11, 3.3, 3]);
  await w.reserve.reserveTakenBack('twice'); await w.reserve.reserveTakenBack('twice'); o = await w.reserve.reserveOpen(); assert.deepEqual([o.payments, o.revenue_usd, o.reserved_usd], [1, 10, 3]);
  assert.equal(await w.reserve.reserveUpTo('toll', 400_000), 400_000); assert.equal(await w.reserve.reserveUpTo('toll', 400_000), 0); assert.equal(await w.reserve.reserveUpTo('toll', 500_000), 100_000); assert.equal((await w.reserve.reserveOpen()).reserved_usd, 3.15);
});
console.log('show, the standard');
await proof('with nothing taken in the picture says so: an empty reserve, no cover, every earned pearl waiting; and the payouts are those of before', async () => {
  const w = world({ usdc: 5_000_000 }); assert.equal(reserveMode({}), 'show'); assert.equal(reserveMode({ MARE_RESERVE: 'ON ' }), 'on'); assert.equal(reserveMode({ MARE_RESERVE: 'perhaps' }), 'show');
  let o = await w.reserve.reserveOpen(); assert.deepEqual([o.reserve_usd, o.coverage_pct, o.pearls.waiting, o.wallet], [0, { of_ripe: null, of_all_earned: null }, 0, null]); assert.match(o.in_words, /No payment of others has come in/);
  await w.open(A); await w.earn(A, 39_999); w.now.add(8 * DAY); o = await w.reserve.reserveOpen(); assert.deepEqual([o.reserve_usd, o.covers_usd, o.pearls.waiting, o.pearls.waiting_a_week_or_more, o.pearls.ripe, o.coverage_pct.of_all_earned, o.rate_usd], [0, 0, 40, 40, 0, 0, 0.05]); assert.match(o.state, /paid as before/);
  const x = await w.ask(A, 30); assert.equal(x.usdc, 1.5); assert.equal(x.rate, '0.05 USD a pearl'); await w.land(); assert.equal((await w.p.payoutMine({ by: A, pass: 'p' })).payouts[0].state, 'paid'); o = await w.reserve.reserveOpen(); assert.deepEqual([o.pearls.waiting, o.paid_from_it_usd, o.paid_under_the_old_rule_usd], [10, 0, 1.5]);
  await w.income(1); await w.read(); o = await w.reserve.reserveOpen(); assert.deepEqual([o.reserve_usd, o.pearls.ripe, o.pearls.waiting, o.coverage_pct], [0.3, 6, 4, { of_ripe: 100, of_all_earned: 60 }]); assert.deepEqual((await w.reserve.reserveOf(A)).ripe, 6);
});
await proof('the wallet is the hard lid: a reserve of 3 USD and a wallet of 1 USD cover 20 pearls; a reading older than an hour covers none', async () => {
  const w = world({ usdc: 1_000_000 }); await w.earn(A, 50_000); w.now.add(8 * DAY); await w.income(10); assert.equal((await w.reserve.reserveOpen()).pearls.ripe, 0, 'a wallet nobody has read covers nothing');
  await w.read(); let o = await w.reserve.reserveOpen(); assert.deepEqual([o.reserve_usd, o.covers_usd, o.pearls.ripe], [3, 1, 20]); assert.match(o.in_words, /holds less than the reserve says/); w.chain.usdc = 9_000_000; w.now.add(2 * 3600e3); o = await w.reserve.reserveOpen(); assert.equal(o.wallet.stale, true); assert.equal(o.covers_usd, 0); assert.equal(o.pearls.ripe, 20); await w.read(); assert.equal((await w.reserve.reserveOpen()).pearls.ripe, 50);
});
await proof('a node that was stopped, or never told, catches up from the ledger at its first look', async () => {
  const kv = memoryKv(), now = clock(), a = world({ kv, now }); await a.earn(A, 5_000); assert.equal((await a.reserve.reserveOpen()).pearls.waiting, 5);
  const deaf = world({ kv, now, hook: false }); await deaf.earn(A, 2_000); await deaf.earn(B, 1_000); await deaf.pearls.pearlSpend({ from: A, n: 500, rec: 'sp' }); const b = world({ kv, now }); assert.equal((await b.reserve.reserveOpen()).pearls.waiting, 7.5);
});

console.log('on');
await proof('the day of the change takes nothing from anyone: free, locked and ripening pearls of that day are paid at 0.05 without any reserve, and only what comes after waits', async () => {
  const w = world({ usdc: 20_000_000 }); await w.open(A); await w.open(B); await w.earn(A, 29_999); await w.pearls.pearlMint({ to: B, n: 10_000, src: 'own', rec: 'week', mature: true }); w.now.add(3 * DAY); await w.pearls.pearlLock({ from: A, n: 5_000, id: 'job-aaaaaa' });
  w.mode = 'on'; let o = await w.reserve.reserveOpen(); assert.equal(o.state, 'on'); assert.deepEqual([o.pearls.as_before, o.pearls.waiting, o.reserve_usd], [40.001, 0, 0]); w.now.add(5 * DAY); await w.pearls.pearlSettle({ id: 'job-aaaaaa' }); await w.earn(A, 7_000); await w.pearls.pearlAccount(B);
  const no = await thrown(() => w.ask(A, 31)); assert.equal(no?.code, 'FAILED_PRECONDITION'); assert.match(no.message, /^30 of your pearls may be paid out now, 7 wait until money covers them/); assert.equal((await w.pearls.pearlAccount(A)).locked, 0);
  assert.equal((await w.ask(A, 30)).usdc, 1.5); assert.equal((await w.ask(B, 10)).usdc, 0.5); await w.land(); o = await w.reserve.reserveOpen(); assert.deepEqual([o.paid_under_the_old_rule_usd, o.paid_from_it_usd, o.pearls.waiting, o.pearls.as_before], [2, 0, 7, 0.001]);
});
await proof('then a pearl ripens with money: seven days old, covered in full, the oldest first; a payout is paid from the reserve and never above it, and one that fails gives the pearls back', async () => {
  const w = world({ mode: 'on', usdc: 3_000_000 }); await w.reserve.reserveOpen(); await w.open(B); await w.earn(B, 9_999); w.now.add(2 * DAY); await w.open(A); await w.earn(A, 39_999); await w.income(3); w.now.add(6 * DAY); await w.read();
  let o = await w.reserve.reserveOpen(); assert.deepEqual([(await w.reserve.reserveOf(B)).ripe, o.pearls.ripe], [10, 10], 'the older boat first, the younger one has not had its week'); assert.equal((await w.reserve.reserveOf(A)).ahead_of_you, 0); w.now.add(2 * DAY); await w.read(); o = await w.reserve.reserveOpen(); assert.deepEqual([o.pearls.ripe, o.pearls.waiting, o.coverage_pct.of_ripe], [18, 32, 100]);
  assert.equal((await thrown(() => w.ask(A, 9)))?.code, 'FAILED_PRECONDITION'); await w.ask(A, 8); await w.land('0x0'); assert.equal((await w.reserve.reserveOf(A)).ripe, 8, 'reverted on chain: the pearls are ripe again'); await w.ask(A, 8); await w.ask(B, 10); await w.land(); o = await w.reserve.reserveOpen(); assert.deepEqual([o.paid_from_it_usd, o.reserve_usd, o.pearls.ripe, o.pearls.waiting], [0.9, 0, 0, 32]); assert.equal((await w.pearls.pearlCheck()).holds, true);
  await w.pearls.pearlSpend({ from: A, n: 2_000, rec: 'door' }); assert.equal((await w.reserve.reserveOpen()).pearls.waiting, 30, 'a waiting pearl buys at the doors all along');
});
await proof('when money goes missing the rate falls for everyone alike, nobody gets less without saying yes, and nothing ripens until it is whole again', async () => {
  const w = world({ mode: 'on', usdc: 5_000_000 }); await w.reserve.reserveOpen(); for (const x of [A, B]) { await w.open(x); await w.earn(x, 19_999); } await w.income(5); await w.reserve.reserveEarned({ id: 'bad', micro: 5e6 }); await w.earn(C, 30_000); w.now.add(8 * DAY); await w.read(); assert.equal((await w.reserve.reserveOpen()).pearls.ripe, 60);
  await w.reserve.reserveTakenBack('bad'); let o = await w.reserve.reserveOpen(); assert.equal(o.rate_usd, 0.025); assert.equal(o.coverage_pct.of_ripe, 50); const e = await thrown(() => w.ask(A, 20)); assert.match(e?.message || '', /0\.025 USD today instead of 0\.05, the same for everyone/); assert.equal((await w.ask(A, 20, { rate: 0.025 })).usdc, 0.5); await w.land(); o = await w.reserve.reserveOpen(); assert.equal(o.rate_usd, 0.025, 'the rate of the others did not move'); assert.equal(o.pearls.waiting, 10); await w.income(7); await w.read(); o = await w.reserve.reserveOpen(); assert.equal(o.rate_usd, 0.05); assert.ok(o.pearls.ripe * 0.05 <= o.reserve_usd + 1e-9);
});
await proof('switched on, what the reserve holds never goes on to the house wallet, and the ceiling of a day breathes with it but is never tighter than before', async () => {
  const w = world({ mode: 'on', usdc: 120_000_000 }); await w.reserve.reserveOpen(); await w.income(300); await w.p.payoutTick(); assert.equal(w.chain.sent[0].value, 30_000_000, '120 in the wallet, 90 of the reserve stay'); assert.equal(await w.reserve.reserveDay(PAYOUT.seaDayMilli), PAYOUT.seaDayMilli); await w.income(100_000); assert.equal(await w.reserve.reserveDay(PAYOUT.seaDayMilli), 60_180_000);
  const s = world({ usdc: 120_000_000 }); await s.income(300); await s.p.payoutTick(); assert.equal(s.chain.sent[0].value, 95_000_000, 'while it is only shown, as before');
});

console.log('over HTTP');
await proof('the till tells the reserve: settled counts, on its way does not, unsettled is taken out, the sea\'s own try and the operator\'s named payment never; the open picture is signed; off means off', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mare-rsv-')); process.env.MARE_STATE = dir; try {
    const db = createMem({ file: '/nonexistent/sea.tsv', base: 'https://sea.test' }), kv = memoryKv(), ledger = createLedger({}), cfg = { kv, base: 'https://sea.test', ledger, creditSweepMs: 0 }, call = async (p, ua = 'proof/1') => { const r = await handle(new Request(`https://sea.test${p}`, { headers: { 'x-forwarded-for': '198.51.100.7', 'user-agent': ua } }), db, cfg), t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { status: r.status, t, j }; }, look = async () => { await new Promise((r) => setTimeout(r, 20)); return (await call('/perlen/reserve.json')).j; };
    let o = await look(); assert.deepEqual([o.payments, o.reserve_usd, o.pearls.waiting], [0, 0, 0]); const a = ledger.sale({ q: 'x', amount_cents: 100, status: 'pending', method: 'x402-v2' }); assert.equal((await look()).payments, 0); ledger.saleSet(a.id, { status: 'settled', tx: '0x1' }); o = await look(); assert.deepEqual([o.payments, o.revenue_usd, o.reserve_usd], [1, 1, 0.3]);
    ledger.sale({ q: 'card', amount_cents: 99, status: 'settled', method: 'host_link', network: 'stripe', tx: 'pi_1' }); ledger.sale({ q: 'fair', amount_cents: 0, amount_micro: 50_000, kind: 'fair', status: 'settled', tx: '0x3' }); ledger.sale({ id: OWN_PAID[0].id, q: 'own', amount_cents: 99, status: 'settled', tx: 'pi_2' }); ledger.sale({ q: 'try', amount_cents: 5000, status: 'settled', tx: '0x4', own: true }); ledger.sale({ q: 'free', amount_cents: 0, status: 'free_sample' }); ledger.sale({ q: 'unseen', amount_cents: 900, status: 'unverified', tx: '0x5' });
    o = await look(); assert.deepEqual([o.payments, o.revenue_usd, o.own_payments_left_out], [3, 2.04, 2]); ledger.saleSet(a.id, { status: 'unsettled' }); assert.equal((await look()).revenue_usd, 1.04);
    const key = (await call('/.well-known/jwks.json')).j.keys[0]; o = await look(); assert.ok(verifyWith(key, reserveBytes(o), o.signed.sig)); assert.ok(!verifyWith(key, reserveBytes({ ...o, reserve_usd: 99 }), o.signed.sig));
    const all = (await call('/perlen.json')).j; assert.equal(all.reserve.revenue_usd, 1.04); assert.equal(all.ledger.holds, true); const page = (await call('/perlen')).t; assert.match(page, /The money behind them/); assert.match(page, /earned pearls are paid out as before/); assert.ok(!/undefined|NaN/.test(page));
    process.env.MARE_RESERVE = 'off'; assert.equal((await call('/perlen/reserve.json')).status, 404); assert.equal((await call('/perlen.json')).j.reserve, undefined); assert.ok(!(await call('/perlen')).t.includes('The money behind them'));
  } finally { delete process.env.MARE_RESERVE; delete process.env.MARE_STATE; rmSync(dir, { recursive: true, force: true }); }
});

if (!process.argv.includes('--no-controls') && !failed) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const d2 = mkdtempSync(join(tmpdir(), 'mare-rsc-')); for (const x of ['node', 'config', 'site', 'schemas', 'lakes', 'skills', 'archive', 'clients', 'package.json', 'tools/reserve-proof.mjs']) if (existsSync(join(ROOT, x))) cpSync(join(ROOT, x), join(d2, x), { recursive: true });
  // the copy as it is has to hold first: else every broken rule would look caught (since 3.248, after a copy without proof/ did just that)
  { const r = spawnSync(process.execPath, [join(d2, 'tools/reserve-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }); if (r.status) { failed++; console.log(`  FAIL the untouched copy does not hold, so no control says anything\n${String(r.stdout).split('\n').filter((x) => /FAIL/.test(x)).join('\n')}`); } else console.log('  ok   the untouched copy holds'); }
  if (!failed) for (const [name, file, from, to] of [
    ['half of the income goes to the reserve', 'node/reserve.mjs', 'share: 0.30,', 'share: 0.50,'],
    ['pearls ripen without their week', 'node/reserve.mjs', 'S.lots[0][2] <= at - WEEK', 'true'],
    ['pearls ripen without cover', 'node/reserve.mjs', 'Math.floor(backsOf(S, wallet) / RESERVE.par) - sumOf(S).r', 'Infinity'],
    ['the wallet is no lid', 'node/reserve.mjs', 'return wallet == null ? 0 : Math.min(heldOf(S),', 'return wallet == null ? 0 : Math.max(heldOf(S),'],
    ['an old reading of the wallet still covers', 'node/reserve.mjs', '<= RESERVE.walletFreshS * 1000 ?', '<= Infinity ?'],
    ['a payment counts as often as it is told', 'node/reserve.mjs', 'if (await kv.get(payKey(id))) return { again: true };', ''],
    ['an own try fills the reserve', 'node/reserve.mjs', 'part = mine ? 0 :', 'part = false ? 0 :'],
    ['the change of the rule takes the old promise away', 'node/reserve.mjs', 'a.o += a.w; a.w = 0; a.m = whole(h.mat);', 'a.m = 0;'],
    ['who asks first is paid in full when money is missing', 'node/reserve.mjs', 'Math.floor(ripe * rate)', 'ripe * RESERVE.par'],
    ['a lower rate is paid without asking', 'node/payout.mjs', "if (c?.no === 'rate') throw", 'if (false) throw'],
    ['the payouts hang on the reserve while it is only shown', 'node/reserve.mjs', "reserveOn: () => mode() === 'on',", "reserveOn: () => mode() !== 'off',"],
    ['the reserve goes on to the house wallet', 'node/payout.mjs', 'stay = own > PAYOUT.keepAtomic ? own : PAYOUT.keepAtomic', 'stay = PAYOUT.keepAtomic'],
    ['a payment on its way is counted', 'node/core.mjs', "if (row?.status === 'settled') earnedIn(", "if (row?.status) earnedIn("],
    ['ripe pearls are spent before waiting ones', 'node/reserve.mjs', 'for (let i = S.lots.length - 1; i >= 0 && d > 0; i--)', 'for (const k of [\'r\']) { const n = Math.min(a[k], d); a[k] -= n; d -= n; } for (let i = S.lots.length - 1; i >= 0 && d > 0; i--)'],
  ]) {
    const fp = join(d2, file), txt = readFileSync(fp, 'utf8'); if (txt.split(from).length !== 2) { failed++; console.log(`  FAIL control "${name}": its line stands ${txt.split(from).length - 1} times in ${file}`); continue; }
    writeFileSync(fp, txt.replace(from, () => to)); const r = spawnSync(process.execPath, [join(d2, 'tools/reserve-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 120_000, cwd: d2 }); writeFileSync(fp, txt);
    const broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length; if (broke && r.status) { passed++; console.log(`  ok   caught (${broke}): ${name}`); } else { failed++; console.log(`  FAIL not caught: ${name}\n${String(r.stderr).slice(-300)}`); }
  }
  rmSync(d2, { recursive: true, force: true });
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
