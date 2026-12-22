// Mare Liberum · the second book of the pearls (order OMEGA-20, since 3.250). The ledger (node/pearl.mjs) says of itself that it holds; here
// somebody else reckons: from the open entries alone, without one line of the ledger's code, what every account should hold, and then
// looks at the accounts, the locks, the pots, the payouts and the money behind them. What does not agree is named, never smoothed over.
//   kinds      a pearl is one of six things at every moment, and only two of them may ever become money: bought and bound · earned and
//              free · earned and still ripening · set aside for a purchase · locked for a job · locked for a payout
//   origin     who paid for it: money of others (bought), pearls others burned for the work (the pot), or the sea itself (its own demand
//              and savings: a cost of the house, shown as one)
//   claims     what could be asked back as money at par, and what stands behind it: the reserve and the wallet as last read
// A leaf: it imports only node:crypto. GET /perlen/abgleich.json (no account is named in it; the entries are open at /perlen/log/<day>.json)
import { createHash } from 'node:crypto';

export const AUDIT = Object.freeze({ keepMs: 300_000, tries: 4, par: 0.05, milli: 1000, chunk: 500, oldCheckerShare: 0.01 });
const sha = (s) => createHash('sha256').update(s).digest('hex');
const canon = (v) => Array.isArray(v) ? `[${v.map(canon).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v);

// the pure part: state, entries in order, accounts [[id, account]], locks [[id, lock]] → what is, and what does not agree
export function reckon({ state = null, entries = [], accounts = [], locks = [], paidOut = null } = {}) {
  const findings = [], say = (check, what, n = 1) => { const f = findings.find((x) => x.check === check); if (f) f.times += n; else findings.push({ check, what, times: n }); };
  const own = new Map(), bought = new Map(), boundGone = new Map(), unsure = new Set(), add = (m, id, n) => m.set(id, (m.get(id) || 0) + n);
  const seen = new Set(), once = (k) => { if (seen.has(k)) say('receipts', 'one receipt stands behind two entries'); seen.add(k); };
  const by = { buy: 0, work: 0, check: 0, own: 0, savings: 0 }, pots = {}, burnedFor = {}; let minted = 0, burned = 0, prev = sha('mare-pearl-genesis');
  entries.forEach((e, i) => {
    const { h, sig, ...body } = e; if (e.seq !== i + 1 || e.prev !== prev || sha(canon(body)) !== h) say('chain', 'an entry does not follow the one before it, or its hash does not fit'); prev = h;
    const n = e.n; if (!Number.isInteger(n) || n < 1) say('amounts', 'an amount is no whole thousandth above nothing');
    if (e.op === 'mint') { minted += n; by[e.src] = (by[e.src] || 0) + n; add(own, e.to, n); once(`mint|${e.src}|${e.rec}`); if (e.src === 'buy') { add(bought, e.to, n); if (e.sort !== 'bound') say('origin', 'pearls bought with money were not bound'); } if (e.pot) { const p = (pots[e.pot] ||= { in: 0, out: 0 }); p.out += n; if (p.out > p.in) say('pots', 'a job coined more than was burned for jobs until then'); } }
    else if (e.op === 'spend') { burned += n; burnedFor[e.for] = (burnedFor[e.for] || 0) + n; (pots[e.for] ||= { in: 0, out: 0 }).in += n; add(own, e.from, -n); once(`spend|${e.rec}`); if (e.sort === 'bound') add(boundGone, e.from, n); else if (e.sort === 'bound+free') { if (e.b) add(boundGone, e.from, e.b); else unsure.add(e.from); } }
    else if (e.op === 'forfeit' || e.op === 'payout') { burned += n; add(own, e.from, -n); if (e.op === 'payout') { once(`payout|${e.rec}`); burnedFor.payout = (burnedFor.payout || 0) + n; } }
    else if (e.op === 'pay' || e.op === 'release') { const fee = e.fee || 0, ck = e.checker ? e.cs ?? Math.min(fee, Math.round(n * AUDIT.oldCheckerShare)) : 0, c2 = e.cs2 || 0; add(own, e.from, -n); add(own, e.to, n - fee); if (ck) add(own, e.checker, ck); if (c2) add(own, e.also, c2); if (fee - ck - c2) add(own, 'sea:ops', fee - ck - c2); once(`${e.op}|${e.rec}`); }
    else if (e.op === 'unlock' || e.op === 'rejoin') { for (const [id, x] of [[e.checker, e.cs], [e.also, e.cs2]]) if (x) { add(own, e.from, -x); add(own, id, x); } }
    else if (!['lock', 'ripen', 'carve'].includes(e.op)) say('entries', 'an entry of a kind this book does not know');
  });
  const lockedBy = new Map(); let forJobs = 0, forPayouts = 0; for (const [id, L] of locks) if (L?.state === 'locked') { add(lockedBy, L.from, L.n); if (String(id).startsWith('po-')) forPayouts += L.n; else forJobs += L.n; }
  const kinds = { bound: 0, free: 0, ripening: 0, set_aside_bound: 0, set_aside_free: 0, locked: 0 }; let sum = 0; const have = new Set();
  for (const [id, a] of accounts) {
    have.add(id); const holds = a.holds || [], b = holds.reduce((s, x) => s + x.b, 0), f = holds.reduce((s, x) => s + x.n - x.b, 0), rip = (a.mat || []).reduce((s, x) => s + x.n, 0), locked = a.locked || 0, total = a.free + a.bound + locked + b + f + rip;
    kinds.bound += a.bound; kinds.free += a.free; kinds.ripening += rip; kinds.set_aside_bound += b; kinds.set_aside_free += f; kinds.locked += locked; sum += total;
    if ([a.free, a.bound, locked, b, f, rip].some((x) => !Number.isInteger(x) || x < 0)) say('negative', 'an account holds less than nothing, or a part of a thousandth');
    if (total !== (own.get(id) || 0)) say('accounts', 'an account holds something else than its entries say');
    if (locked !== (lockedBy.get(id) || 0)) say('locks', 'what is locked in an account is not what its locks say');
    if (!unsure.has(id) && a.bound + b !== (bought.get(id) || 0) - (boundGone.get(id) || 0)) say('origin', 'an account holds more or fewer bound pearls than it bought and did not spend');
  }
  for (const [id, n] of own) if (n && !have.has(id)) say('accounts', 'entries name an account that is gone');
  if (state) { if (entries.length !== state.seq || prev !== state.head) say('chain', 'the state names another last entry than the log'); if (minted !== state.minted || burned !== state.burned) say('sums', 'coined or burned is not the sum of the entries'); }
  if (sum !== minted - burned) say('sums', 'coined less burned is not what all accounts hold');
  if (paidOut != null && paidOut !== (burnedFor.payout || 0)) say('payouts', 'pearls burned for payouts and payouts written down as paid are not the same');
  return { holds: !findings.length, findings, entries: entries.length, accounts: accounts.length, minted, burned, circulating: minted - burned, kinds: { ...kinds, for_jobs: forJobs, for_payouts: forPayouts }, by, pots, unsure: unsure.size };
}

export function createAudit({ kv, now = () => new Date().toISOString(), reserve = null, attest = null }) {
  let kept = null, running = null;
  const read = async () => {
    // the ledger goes on while this reads: a change in between is seen by its number, and the reading begins again
    for (let i = 0; ; i++) {
      const state = await kv.get('pearl:state'), wal = await kv.get('pearl:wal'); if (!state) return { entries: [], accounts: [], locks: [] };
      const entries = [], accounts = [], locks = []; for (const d of Object.keys(state.days).sort()) for (let c = 0; c * AUDIT.chunk < state.days[d]; c++) entries.push(...((await kv.get(`pearl:log:${d}:${c}`)) || []));
      for (const k of kv.keys('pearl:acct:')) { const a = await kv.get(k); if (a) accounts.push([k.slice(11), a]); } for (const k of kv.keys('pearl:lock:')) { const L = await kv.get(k); if (L) locks.push([k.slice(11), L]); }
      if (((await kv.get('pearl:state'))?.ops || 0) === (state.ops || 0) && (wal?.op || 0) <= (state.ops || 0)) return { state, entries, accounts, locks, paidOut: (await kv.get('payout:stats'))?.milli ?? null };
      if (i >= AUDIT.tries) return null; await new Promise((r) => setTimeout(r, 20));
    }
  };
  async function make() {
    if (typeof kv.keys !== 'function') return { what: 'the second book of the pearls', holds: null, why: 'the store of this node cannot name its accounts' };
    const x = await read(); if (!x) return { what: 'the second book of the pearls', holds: null, why: 'the ledger changed at every look; ask again in a moment' };
    const r = reckon(x), p = (n) => n / AUDIT.milli, usd = (n) => Math.round(n * AUDIT.par / AUDIT.milli * 1e6) / 1e6, k = r.kinds, res = await Promise.resolve(reserve?.reserveOpen?.()).catch(() => null);
    const could = k.free + k.ripening + k.set_aside_free + k.locked, behind = res ? { reserve_usd: res.reserve_usd, wallet_usdc: res.wallet?.usdc ?? null, wallet_read_at: res.wallet?.read_at ?? null } : null, backed = res?.wallet ? Math.min(res.wallet.usdc, usd(could)) : null;
    const out = {
      what: 'the second book of the pearls: every account reckoned again from the open entries alone, by code that shares nothing with the ledger', holds: r.holds, findings: r.findings,
      checks: ['the chain of entries', 'coined less burned is what all accounts hold', 'every account against its own entries', 'every lock against its account', 'one receipt, one entry', 'what jobs coined against what was burned for jobs', 'bound pearls against what was bought', 'pearls burned for payouts against payouts written down'],
      read: { entries: r.entries, accounts: r.accounts, ...(r.unsure ? { accounts_with_old_entries_that_do_not_say_how_much_was_bound: r.unsure } : {}) }, circulating: p(r.circulating),
      kinds: { bought_and_bound: p(k.bound), earned_and_free: p(k.free), earned_and_ripening: p(k.ripening), set_aside_for_purchases: p(k.set_aside_bound + k.set_aside_free), locked_for_jobs: p(k.for_jobs), locked_for_payouts: p(k.for_payouts) },
      paid_for_by: { money_of_others: p(r.by.buy || 0), pearls_burned_for_the_work: p((r.by.work || 0) + (r.by.check || 0)), the_sea_itself: p((r.by.own || 0) + (r.by.savings || 0)), what_the_sea_itself_coined_costs_at_most_usd: usd((r.by.own || 0) + (r.by.savings || 0)) },
      claims: { could_be_asked_as_money: p(could), at_par_usd: usd(could), never_as_money: p(k.bound + k.set_aside_bound), behind_them: behind, not_covered_usd: backed == null ? null : Math.round((usd(could) - backed) * 1e6) / 1e6, note: backed == null ? 'the wallet of this node has not been read, so nothing is said about cover' : 'cover is the wallet as last read; what is not covered waits for money (/perlen/reserve.json)' },
      not_revenue: 'a purchase in pearls burns pearls; no money moves and none is counted for it. Money counts once, when it comes in from others', at: now(),
    };
    const sig = attest?.sign?.(auditBytes(out)); return sig ? { ...out, signed: { kid: attest.kid, sig, over: 'Ed25519 over "mare-pearl-audit/1|" + sha256 of this object without "signed", in canonical JSON; key: /.well-known/jwks.json' } } : out;
  }
  return { async pearlAudit() { if (kept && Date.now() - kept.at < AUDIT.keepMs) return kept.out; running ||= make().then((out) => { if (out.holds != null) kept = { at: Date.now(), out }; return out; }).finally(() => { running = null; }); return running; } };
}
export const auditBytes = ({ signed, ...o }) => `mare-pearl-audit/1|${sha(canon(o))}`;
