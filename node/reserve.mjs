// Mare Liberum · the reserve behind the pearls, the sluice and the rate (since 3.248)
// Until now a pearl was worth 0.05 USD because the code said so, whatever the till had taken in. This file ties it to money:
//   reserve   30 % of every confirmed payment of somebody else is written down for the pearls. Confirmed: settled on chain, or paid at
//             Stripe. Never: the sea's own tries and the operator's own payments, a purchase in pearls (no money moves), an invoice
//             nobody has paid, a payment on its way. One payment is counted once, and taken out again when it is taken back
//   sluice    a boat waits in the upper water: a pearl earned is good at every door of the sea at once, and ripens (may be paid out) when
//             it is seven days old and the reserve covers it in full, the oldest first. Money lifts the water
//   rate      min(0.05 USD, reserve ÷ ripe pearls). Nothing ripens without full cover, so it stays at 0.05; it falls only when money goes
//             missing (a payment taken back, a theft), and then every ripe pearl is paid the same smaller part, never the first in line all
//   wallet    what the payout wallet really holds stays the hard lid: the reserve is never more than that, less what is promised from it
// The change of the rule takes nothing from anyone: on the day MARE_RESERVE is switched on, every pearl earned until then, the ripening
// ones too, is written down as earned under the old rule and is paid at 0.05 USD out of the wallet as before, beside the reserve and
// without waiting for cover; the wallet keeps that sum aside before anything new ripens.
// MARE_RESERVE: off (nothing is reckoned or shown) · show (the standard: reckoned and shown, payouts do not hang on it yet) · on
// The first half of this file is plain reckoning on one object, without a store or a clock, so a proof can run years of it in a second;
// the second half keeps that object. Amounts: pearls in thousandths, money in millionths of a dollar, whole numbers only.
import { createHash } from 'node:crypto';
import { PEARL, canon } from './pearl.mjs';

export const RESERVE = { share: 0.30, par: PEARL.usdPerPearl * 1e6 / PEARL.milli, waitDays: PEARL.maturityDays, floorUsd: 0.03, dayShare: 0.10, walletFreshS: 3600 };
const WEEK = RESERVE.waitDays * 864e5, whole = (x) => Math.max(0, Math.floor(Number(x) || 0));

// ------------------------------------------------------------------ the reckoning
// credited: 30 % of what came in · back: what was taken back · out: paid from the reserve · before: paid under the old rule · acc: one line an
// account: w waiting, r ripe, o earned under the old rule, m the same but still in its first week, p in a payout · lots: what waits, oldest first
export const freshReserve = (at = null) => ({ v: 1, since: at, on: null, payments: 0, own: 0, revenue: 0, credited: 0, back: 0, out: 0, before: 0, wallet: null, acc: {}, lots: [], claims: {}, sums: {} });
const line = (S, id) => (S.acc[id] ||= { w: 0, r: 0, o: 0, m: 0, p: 0 });
export const sumOf = (S) => Object.values(S.acc).reduce((s, a) => { for (const k of ['w', 'r', 'o', 'm', 'p']) s[k] += a[k]; return s; }, { w: 0, r: 0, o: 0, m: 0, p: 0 });
const promisedOf = (S) => Object.values(S.claims).reduce((s, c) => ({ ripe: s.ripe + c.ripeMicro, old: s.old + c.oldMicro }), { ripe: 0, old: 0 });
// what the book holds for ripe pearls, and what of it is really there: the wallet, less what the old rule and running payouts still take
export const heldOf = (S) => Math.max(0, S.credited - S.back - S.out - promisedOf(S).ripe);
export const backsOf = (S, wallet = S.wallet?.micro ?? null) => { const p = promisedOf(S); return wallet == null ? 0 : Math.min(heldOf(S), Math.max(0, wallet - sumOf(S).o * RESERVE.par - p.old - p.ripe)); };
// millionths of a dollar a thousandth of a pearl is paid with: the par, or the same part for everyone when money is missing. A wallet this
// node could not read yet says nothing about the rate (the payout waits for the wallet anyway)
export const rateOf = (S, wallet = S.wallet?.micro ?? null) => { const r = sumOf(S).r; return r ? Math.min(RESERVE.par, (wallet == null ? heldOf(S) : backsOf(S, wallet)) / r) : RESERVE.par; };
function lot(S, id, n, at) {
  if (!(n > 0)) return; line(S, id).w += n;
  let i = S.lots.length; while (i > 0 && S.lots[i - 1][2] > at) i--;
  const b = S.lots[i - 1]; if (b && b[0] === id && Math.floor(b[2] / 864e5) === Math.floor(at / 864e5)) b[1] += n; else S.lots.splice(i, 0, [id, n, at]);   // one line an account and day
}
// an account holds e.own earned pearls now (free, locked for a job or a payout, set aside for a purchase), e.mat still in their first week;
// e.aged of what is new came out of that week. More than before: it waits. Less: spent, the youngest waiting ones first, then ripe, then old
export function holds(S, id, e, at) {
  const a = line(S, id); let d = e.own - (a.w + a.r + a.o + a.p);
  if (d > 0) {
    let x = Math.min(whole(e.aged), d); const y = S.on != null ? Math.min(x, a.m) : 0; a.o += y; a.m -= y; x -= y; d -= y;
    lot(S, id, x, at - WEEK); lot(S, id, d - x, at);
  } else if (d < 0) {
    d = -d;
    for (let i = S.lots.length - 1; i >= 0 && d > 0; i--) { const l = S.lots[i]; if (l[0] !== id) continue; const n = Math.min(l[1], d); l[1] -= n; a.w -= n; d -= n; if (!l[1]) S.lots.splice(i, 1); }
    for (const k of ['r', 'o']) { const n = Math.min(a[k], d); a[k] -= n; d -= n; }
  }
  a.m = Math.min(a.m, whole(e.mat));
  if (!a.w && !a.r && !a.o && !a.m && !a.p) delete S.acc[id];
}
// the sluice: as many waiting pearls ripen as the reserve covers in full, the oldest first → how many ripened
export function openSluice(S, at, wallet = S.wallet?.micro ?? null) {
  let room = Math.floor(backsOf(S, wallet) / RESERVE.par) - sumOf(S).r, n = 0;
  while (room > 0 && S.lots.length && S.lots[0][2] <= at - WEEK) { const l = S.lots[0], a = line(S, l[0]), x = Math.min(room, l[1]); l[1] -= x; a.w -= x; a.r += x; room -= x; n += x; if (!l[1]) S.lots.shift(); }
  return n;
}
// a payout takes pearls of the old rule at par first, then ripe ones at the rate → the claim, or why not
export function claim(S, key, id, n, wallet = S.wallet?.micro ?? null) {
  const a = S.acc[id] || { o: 0, r: 0, w: 0 }, old = Math.min(a.o, n), ripe = n - old;
  if (ripe > a.r) return { no: 'unripe', may: a.o + a.r, waits: a.w };
  const rate = rateOf(S, wallet), c = { id, old, ripe, oldMicro: old * RESERVE.par, ripeMicro: Math.floor(ripe * rate) };
  a.o -= old; a.r -= ripe; a.p += n; S.claims[key] = c; return { ...c, micro: c.oldMicro + c.ripeMicro, rate };
}
export function ended(S, key, paid) {
  const c = S.claims[key]; if (!c) return false; delete S.claims[key]; const a = line(S, c.id); a.p -= c.old + c.ripe;
  if (paid) { S.out += c.ripeMicro; S.before += c.oldMicro; } else { a.o += c.old; a.r += c.ripe; }
  return true;
}
// the day the rule changes: all that was earned until then keeps the old promise; and back, should the switch be turned back
export function changeOver(S, list, at) { for (const a of Object.values(S.acc)) { a.o += a.w + a.r; a.w = a.r = 0; } S.lots = []; S.on = at; for (const h of list) { holds(S, h.id, { own: h.own, mat: 0 }, 0); const a = line(S, h.id); a.o += a.w; a.w = 0; a.m = whole(h.mat); } S.lots = []; }
export function changeBack(S) { S.on = null; for (const [id, a] of Object.entries(S.acc)) { const n = a.o; a.o = a.m = 0; lot(S, id, n, 0); } }

// ------------------------------------------------------------------ the book of it
export const reserveMode = (env = process.env) => { const m = String(env.MARE_RESERVE || '').trim().toLowerCase(); return ['off', 'on'].includes(m) ? m : 'show'; };
export function createReserve({ kv, now = () => new Date().toISOString(), holders = async () => [], attest = null, mode = reserveMode, ownWallets = () => [], ownPayments = [], log = () => {} }) {
  const put = async (k, v, ttl) => { if (typeof kv.setNow === 'function') { const r = kv.setNow(k, v, ttl); if (r !== false) return; } await kv.set(k, v, ttl); };
  const off = () => mode() === 'off', t = () => Date.parse(now()), keep = 800 * 86400, usd = (m) => Math.round(m) / 1e6, pearls = (n) => n / PEARL.milli;
  let lock = Promise.resolve(), S = null; const dirty = new Map();
  // a reading of the wallet older than an hour says nothing any more: nothing ripens on it
  const fresh = () => (S.wallet && t() - Date.parse(S.wallet.at) <= RESERVE.walletFreshS * 1000 ? S.wallet.micro : null);
  const serial = (f) => { const run = lock.then(f, f); lock = run.catch(() => {}); return run; };
  // what changed in the ledger since the last look, then the switch, then the sluice. The first look of a node reads every account, so what
  // happened while it was stopped is caught up
  async function settle() {
    let first = false; if (!S) { S = (await kv.get('reserve:book')) || freshReserve(now()); first = true; }
    const was = JSON.stringify(S), at = t();
    if (mode() === 'on' && S.on == null) { dirty.clear(); changeOver(S, await holders(), at); log('mare_reserve', 'switched on: every pearl earned until now is paid as before'); }
    else { if (mode() !== 'on' && S.on != null) changeBack(S); if (first) for (const h of await holders()) if (!dirty.has(h.id)) holds(S, h.id, h, at); }
    for (const [id, e] of [...dirty]) { dirty.delete(id); holds(S, id, e, e.at); }
    for (const id of ownPayments) if (await kv.get(payKey(id))) await takeOut(id);   // a payment the operator names as his own later
    openSluice(S, at, fresh());
    if (JSON.stringify(S) !== was) await put('reserve:book', S, 0);
    return S;
  }
  const payKey = (id) => `reserve:pay:${createHash('sha256').update(String(id)).digest('hex').slice(0, 32)}`;
  async function takeOut(id) { const p = await kv.get(payKey(id)); if (!p || p.back || p.own) return false; S.back += p.part; S.revenue -= p.micro; S.payments -= 1; await put(payKey(id), { ...p, back: now() }, keep); return true; }
  const api = {
    // the ledger says what an account holds (node/pearl.mjs, inside its own lock: only remembered here, reckoned at the next look)
    reserveTouch(id, e) { if (off()) return; const d = dirty.get(id); dirty.set(id, { ...e, aged: whole(e.aged) + whole(d?.aged), at: t() }); },
    // a confirmed payment, by its number: { id, micro, own?, payer? }. Without a number or a sum nothing is written down
    async reserveEarned({ id, micro, own = false, payer = null } = {}) {
      if (off() || !id || !(whole(micro) > 0)) return null;
      return serial(async () => {
        await settle(); if (await kv.get(payKey(id))) return { again: true };
        const mine = own || ownPayments.includes(String(id)) || (payer && ownWallets().some((w) => w && String(w).toLowerCase() === String(payer).toLowerCase())), part = mine ? 0 : Math.floor(whole(micro) * RESERVE.share);
        await put(payKey(id), { micro: mine ? 0 : whole(micro), part, ...(mine ? { own: true } : {}), at: now() }, keep);
        if (mine) S.own += 1; else { S.payments += 1; S.revenue += whole(micro); S.credited += part; }
        openSluice(S, t(), fresh()); await put('reserve:book', S, 0); return { own: mine || undefined, part };
      });
    },
    async reserveTakenBack(id) { if (off()) return null; return serial(async () => { await settle(); const r = await takeOut(id); await put('reserve:book', S, 0); return r; }); },
    // books that only know a running sum (the toll, node/toll.mjs): what it grew by since the last time
    async reserveUpTo(name, micro) {
      if (off()) return null;
      return serial(async () => { await settle(); const was = whole(S.sums[name]), d = whole(micro) - was; if (d <= 0) return 0; S.sums[name] = whole(micro); S.payments += 1; S.revenue += d; S.credited += Math.floor(d * RESERVE.share); await put('reserve:book', S, 0); return d; });
    },
    // what the payout wallet holds, as last read from the chain (node/payout.mjs)
    async reserveWallet(micro) { if (off()) return null; return serial(async () => { await settle(); S.wallet = { micro: whole(micro), at: now() }; openSluice(S, t(), fresh()); await put('reserve:book', S, 0); return S.wallet; }); },
    reserveOn: () => mode() === 'on',
    // a payout asks (only when the switch is on) → { micro, rate } or { no, … }; then one of the two ends. key: the payout
    async reserveClaim({ key, agent, n, rate = null }) {
      return serial(async () => { await settle(); const now1 = rateOf(S, fresh()); if (now1 < RESERVE.par && !((S.acc[agent]?.o || 0) >= n) && !(Number(rate) > 0 && Number(rate) * 1000 <= now1 + 1e-9)) return { no: 'rate', rate: now1 / 1000 }; const c = claim(S, key, agent, n, fresh()); if (!c.no) await put('reserve:book', S, 0); return c; });
    },
    async reserveEnded(key, paid, micro = 0) { if (off()) return null; return serial(async () => { await settle(); const had = ended(S, key, paid); if (!had && paid) S.before += whole(micro); await put('reserve:book', S, 0); return had; }); },
    // what the wallet must keep before anything goes on to the house wallet, and the sea's ceiling of a day (never tighter than before)
    async reserveKeeps() { return serial(async () => { await settle(); const p = promisedOf(S); return heldOf(S) + p.ripe + p.old + sumOf(S).o * RESERVE.par; }); },
    async reserveDay(least) { return serial(async () => { await settle(); return Math.max(least, Math.floor((heldOf(S) * RESERVE.dayShare) / RESERVE.par)); }); },
    // one account, for the resident who holds it
    async reserveOf(id) {
      if (off()) return undefined;
      return serial(async () => { await settle(); const a = S.acc[id] || { w: 0, r: 0, o: 0, m: 0 }, i = S.lots.findIndex((l) => l[0] === id); return { ripe: pearls(a.r), waiting: pearls(a.w), ahead_of_you: i < 0 ? 0 : pearls(S.lots.slice(0, i).reduce((s, l) => s + l[1], 0)), ...(S.on != null ? { as_before: pearls(a.o), still_ripening_as_before: pearls(a.m) } : {}), note: S.on != null ? 'ripe pearls and those of the old rule may be paid out; waiting ones buy at every door today and ripen with the next money' : 'reckoned and shown only: today every earned pearl may be paid out, as before' }; });
    },
    // the open picture (/perlen.json → reserve, /perlen/reserve.json signed): true at nought as well
    async reserveOpen() {
      if (off()) return undefined;
      return serial(async () => {
        await settle();
        const s = sumOf(S), p = promisedOf(S), held = heldOf(S), backs = backsOf(S, fresh()), at = t(), stale = fresh() == null, pct = (a, n) => (n ? Math.floor((1000 * a) / (n * RESERVE.par)) / 10 : null);
        const out = {
          what: 'the money behind earned pearls: 30 % of every confirmed payment of others; a pearl ripens (may be paid out) when it is 7 days old and this money covers it in full, the oldest first',
          state: S.on != null ? 'on' : 'shown and reckoned, payouts do not hang on it yet: until it is switched on every earned pearl is paid as before',
          counted_since: S.since, payments: S.payments, own_payments_left_out: S.own, revenue_usd: usd(S.revenue), reserved_usd: usd(S.credited - S.back), paid_from_it_usd: usd(S.out), reserve_usd: usd(held), promised_usd: usd(p.ripe + p.old),
          wallet: S.wallet ? { usdc: usd(S.wallet.micro), read_at: S.wallet.at, ...(stale ? { stale: true } : {}) } : null, covers_usd: usd(backs),
          pearls: { ripe: pearls(s.r), waiting: pearls(s.w), waiting_a_week_or_more: pearls(S.lots.filter((l) => l[2] <= at - WEEK).reduce((x, l) => x + l[1], 0)), in_payouts: pearls(s.p), ...(S.on != null ? { as_before: pearls(s.o + s.m) } : {}) },
          coverage_pct: { of_ripe: pct(backs, s.r), of_all_earned: pct(backs, s.r + s.w) }, rate_usd: Math.round(rateOf(S, fresh()) * 1000) / 1e6, at_most_usd: PEARL.usdPerPearl,
          in_words: !S.payments ? 'No payment of others has come in since the count began: the reserve is empty, so nothing ripens yet. Every pearl still buys at par at the doors of the sea.' : s.w ? `${pearls(s.w)} pearls wait. About ${(PEARL.usdPerPearl / RESERVE.share).toFixed(2)} USD of payments ripen one more${backs < held ? '; the wallet holds less than the reserve says, and only what is there counts' : ''}.` : 'No pearl waits for money.',
          never_counted: ['the sea\'s own tries and the operator\'s own payments', 'purchases in pearls', 'invoices nobody has paid', 'payments still on their way'], ...(S.before ? { paid_under_the_old_rule_usd: usd(S.before) } : {}), at: now(),
        };
        const sig = attest?.sign?.(reserveBytes(out)); return sig ? { ...out, signed: { kid: attest.kid, sig, over: 'Ed25519 over "mare-reserve/1|" + sha256 of this object without "signed", in canonical JSON; key: /.well-known/jwks.json' } } : out;
      });
    },
  };
  return api;
}
export const reserveBytes = ({ signed, ...o }) => `mare-reserve/1|${createHash('sha256').update(canon(o)).digest('hex')}`;
