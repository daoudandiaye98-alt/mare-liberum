// Mare Liberum · the pearl (order P16, decided by Daouda on 9 Dec 2026)
// The pearl is the kilowatt hour of the sea: one pearl is the claim on a million reference tokens of work in the power
// plant (an open model of up to 8 billion parameters). It is a unit of work, not an investment and not money. A drop
// (node/fair.mjs) measures work that did not have to be done; a pearl measures work that was done and buys new work.
// Stage 1 (now, without a licence): pearls are credit with the sea. Pearls bought with money are bound and buy only
// the sea's own services; pearls earned with work are free and may pay other agents through the sea's till. Nothing is
// ever paid out in money without Daouda's yes for each batch (A3), and the sea never holds anyone else's money.
// The five rules, as the ledger enforces them:
//   1 no pearl without a receipt   every coining carries the hash of a payment, checked work or measured saving, once
//   2 an open balance              /perlen.json shows what circulates, by source; a signed Merkle root seals every day
//   3 ceilings                     an identity younger than 14 days coins at most 50 pearls a day, an older one at most
//                                  5 % of what everyone coined that day or the day before, at least 100 (since 3.248);
//                                  savings have a cap a day for the whole sea; the sea's own demand has a budget a month
//   4 no promise of value          no trading; earned (free) pearls are paid out as USDC at the published rate
//                                  (node/payout.mjs, decided by Daouda on 9 Dec 2026); bought pearls are never paid back
//   5 origin visible               every entry names its source
// The ledger keeps double entry in thousandths of a pearl (integers only): what was coined less what was burned is
// exactly what all accounts hold, at every moment. Entries are only ever appended, each one carries the hash of the one
// before it, and a node writes them one after another (one lock), so no pearl can be spent twice.
import { createHash } from 'node:crypto';

export const PEARL = {
  milli: 1000,                 // the ledger counts in thousandths of a pearl
  tokens: 1_000_000,           // reference tokens of work behind one pearl
  maturityDays: 7,             // pearls an unproven buoy earned ripen this long before they are free
  provenAfter: 50,             // confirmed works after which a buoy's pearls are free at once
  newDays: 14,                 // an identity this young coins at most newCapPerDay
  newCapPerDay: 50_000,        // 50 pearls
  oldShare: 0.05,              // (since 3.248) an older identity: at most this part of what everyone coined that day or the day before ...
  oldFloorPerDay: 100_000,     // ... and never less than 100 pearls: 5 % of the 2,000 pearls the sea pays out a day (node/payout.mjs), twice a newcomer's ceiling, so a quiet day stops nobody
  holdS: 600,                  // (since 3.248) pearls held for a purchase come back by themselves after ten minutes
  savingsCapPerDay: 500_000,   // 500 pearls a day from savings, for the whole sea
  savingsPerMillion: { author: 200, verifier: 100 },   // 0.2 and 0.1 pearls per million measured tokens
  monthBudget: 1_000_000,      // 1,000 pearls a month for the sea's own demand (decided 9 Dec 2026)
  split: { buoy: 0.85, checkers: 0.05, sea: 0.10 },
  harbourFee: 0.03,
  usdPerPearl: 0.05,           // assumption: the market price of a million tokens of an open 8B model plus 10 %
  chunk: 500,                  // entries per stored piece of a day
  maxN: 1_000_000_000,         // no single entry moves more than a million pearls
};
export const SOURCES = ['work', 'own', 'savings', 'buy', 'check', 'move'];
const SEA = { mint: 'sea:mint', burn: 'sea:burn', checkers: 'sea:checkers', ops: 'sea:ops' };
const ID = /^(mare:[a-z2-9]{12}|sea:(checkers|ops))$/;
const KEEP_S = 800 * 86400;
const ROOT_TAG = 'mare-pearl-root/1';
// (since 3.248) what a paid door took is burned for "door:<name>" (node/pearlpay.mjs)
export const DOOR = 'door:';

const sha = (s) => createHash('sha256').update(s).digest('hex');
// the same object always gives the same bytes: keys in order, no spaces (the shape the hash and the signature cover)
export const canon = (v) => Array.isArray(v) ? `[${v.map(canon).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v);
export const pearls = (milli) => Math.round(Number(milli) || 0) / PEARL.milli;
// a Merkle root over hex leaves: pairs are hashed together, an odd one is carried up as it is
export function merkle(leaves) {
  let level = leaves.map(String);
  if (!level.length) return sha('');
  while (level.length > 1) { const next = []; for (let i = 0; i < level.length; i += 2) next.push(i + 1 < level.length ? sha(level[i] + level[i + 1]) : level[i]); level = next; }
  return level[0];
}
export const rootBytes = (r) => `${ROOT_TAG}|${r.day}|${r.n}|${r.root}|${r.last}`;

// receipts are names of public events (a unit of work, a payment on chain), never secrets: text that looks like a key is refused
const SECRETISH = /(sk|pk|rk)_(live|test)_[A-Za-z0-9]{8,}|\b[A-Fa-f0-9]{64}\b|-----BEGIN|seed phrase|\bxprv/i;
const cleanRec = (s) => { const t = String(s ?? '').replace(/[\p{Cc}\p{Cf}]/gu, '').trim(); return t && t.length <= 200 && !SECRETISH.test(t) ? t : null; };

export function createPearls({ kv, now = () => new Date().toISOString(), attest = null, SeaError, transfer = process.env.MARE_PEARL_TRANSFER === 'on', resting = () => false, onAccount = null, log = () => {} }) {
  const err = (code, msg, status) => new SeaError(code, msg, status);
  // the switch (Seerecht S18): MARE_PEARLS=off on the node, or "pearls" among the doors at rest of immune:policy (read every
  // 30 seconds). The ledger then changes nothing; every balance is kept and every read still answers
  const still = () => process.env.MARE_PEARLS === 'off' || !!resting();
  const awake = () => { if (still()) throw err('UNAVAILABLE', 'the pearls rest for the moment: nothing is coined, spent or paid, and every balance is kept', 503); };
  // the ledger is written to the disk at once where the node keeps one (node/disk.mjs setNow), never only in memory
  const put = async (k, v, ttl) => { if (typeof kv.setNow === 'function') { const r = kv.setNow(k, v, ttl); if (r !== false) return; } await kv.set(k, v, ttl); };
  const day = () => now().slice(0, 10), month = () => now().slice(0, 7);
  // one write after another: the ledger is never read in the middle of a change
  let lock = Promise.resolve();
  const pending = new WeakMap();
  let checked = null;
  const serial = (f) => { const run = lock.then(f, f); lock = run.catch(() => {}); return run; };

  const stateOf = async () => (await kv.get('pearl:state')) || { seq: 0, head: sha('mare-pearl-genesis'), minted: 0, burned: 0, bySource: {}, burnedFor: {}, own: {}, savings: {}, days: {}, accounts: [] };
  const acctOf = async (id) => (await kv.get(`pearl:acct:${id}`)) || { free: 0, bound: 0, mat: [], since: now(), works: 0, minted: { day: '', n: 0 } };
  // locked: free pearls held for a job of the market until its checker frees them to the taker or back to the payer (P19)
  // holds: pearls set aside for a purchase that is being made (since 3.248, pearlHold)
  const onHold = (a) => (a.holds || []).reduce((s, h) => s + h.n, 0);
  // earned pearls that may be paid out one day: free ones, those locked for a job or a payout, and the free part of a purchase being made
  const earnedOf = (a) => ({ own: a.free + (a.locked || 0) + (a.holds || []).reduce((s, h) => s + h.n - h.b, 0), mat: a.mat.reduce((s, m) => s + m.n, 0) });
  const held = (a) => a.free + a.bound + (a.locked || 0) + onHold(a) + a.mat.reduce((s, m) => s + m.n, 0);
  // (since 3.248) what one identity coins a day, whatever its age: until then an identity older than 14 days had no ceiling at all.
  // Bought pearls were paid for: they count neither toward an identity's ceiling nor into what everyone coined
  const CEILED = new Set(['work', 'own', 'savings', 'check']);
  const ceilingOf = (st, a) => {
    if (Date.parse(now()) - Date.parse(a.since) < PEARL.newDays * 864e5) return { n: PEARL.newCapPerDay, young: true };
    const c = st.coined || {}, before = new Date(Date.parse(now()) - 864e5).toISOString().slice(0, 10);
    return { n: Math.max(PEARL.oldFloorPerDay, Math.floor(PEARL.oldShare * Math.max(c[day()] || 0, c[before] || 0))), young: false };
  };
  const coinedToday = (a) => (a.minted.day === day() ? a.minted.n : 0);

  // append one entry to the chain of the day. Nothing is written yet: the entries wait on the state until save(), so a
  // change that fails half way (a ceiling, too few pearls) leaves no trace in the chain
  function append(st, e) {
    const d = day(), i = st.days[d] || 0;
    const entry = { seq: st.seq + 1, t: now(), ...e, prev: st.head };
    entry.h = sha(canon(entry));
    pending.set(st, [...(pending.get(st) || []), [`pearl:log:${d}:${Math.floor(i / PEARL.chunk)}`, entry]]);
    st.seq = entry.seq; st.head = entry.h; st.days[d] = i + 1;
    return entry;
  }
  // pearls an unproven buoy earned become free once their week is over (written as an entry of its own)
  function ripen(st, id, a) {
    const t = now(), due = a.mat.filter((m) => m.until <= t);
    // (since 3.248) a hold nobody settled (the node stopped in between) goes back to where it came from
    for (const h of (a.holds || []).filter((x) => x.until <= t)) giveBack(a, h);
    if (!due.length) return a;
    const n = due.reduce((s, m) => s + m.n, 0);
    a.mat = a.mat.filter((m) => m.until > t); a.free += n;
    append(st, { op: 'ripen', from: id, to: id, n, sort: 'free', src: 'work' });
    return a;
  }
  const giveBack = (a, h) => { a.holds = a.holds.filter((x) => x !== h); a.bound += h.b; a.free += h.n - h.b; };
  // the entries first, then the accounts, then the state that points at the last entry
  async function save(st, touched) {
    const fresh = pending.get(st) || []; pending.delete(st);
    const byKey = new Map(); for (const [k, e] of fresh) byKey.set(k, [...(byKey.get(k) || []), e]);
    for (const [k, list] of byKey) { const piece = (await kv.get(k)) || []; piece.push(...list); await put(k, piece, KEEP_S); }
    for (const [id, a] of touched) await put(`pearl:acct:${id}`, a, KEEP_S);
    await put('pearl:state', st, 0);
    // (since 3.248) who keeps the money behind the pearls hears what an account holds now (node/reserve.mjs); it never stops a write
    if (onAccount) for (const [id, a] of touched) if (id.startsWith('mare:')) try { onAccount(id, { ...earnedOf(a), aged: fresh.reduce((s, [, e]) => s + (e.op === 'ripen' && e.to === id ? e.n : 0), 0) }); } catch {}
  }
  // what was spent at the sea is gone: counted by what it bought, and (since 3.248) how many times each door was paid in pearls
  function burnFor(st, from, n, bound, what, rec) {
    const f = String(what || 'service').slice(0, 40);
    st.burned += n; st.burnedFor[f] = (st.burnedFor[f] || 0) + n;
    if (f.startsWith(DOOR)) { const t = (st.doorTimes ||= {}); t[f] = (t[f] || 0) + 1; }
    return append(st, { op: 'spend', from, to: SEA.burn, n, sort: bound ? (bound < n ? 'bound+free' : 'bound') : 'free', src: 'move', rec, for: f });
  }
  const remember = (st, id) => { if (!st.accounts.includes(id)) st.accounts.push(id); };

  function checkN(n) {
    if (!Number.isInteger(n) || n < 1 || n > PEARL.maxN) throw err('INVALID_ARGUMENT', 'an amount is a whole number of thousandths of a pearl, at least 1');
  }
  async function receipt(src, rec) {
    const r = cleanRec(rec);
    if (!r) throw err('INVALID_ARGUMENT', 'no pearl without a receipt: name the payment, the checked work or the measured saving (public, at most 200 characters, never a key)');
    // (since 3.248) a receipt whose hold ran out without a purchase booked nothing and may be used again
    const k = `pearl:rec:${sha(`${src}|${r}`)}`, seen = await kv.get(k);
    if (seen && !(seen.hold && seen.hold <= now())) throw err('ALREADY_EXISTS', src === 'spend' ? 'this receipt has already paid: a receipt pays once' : 'this receipt has already coined its pearls', 409);
    return { r, k };
  }

  const api = {
    // coin pearls for a receipt: work and savings of a young identity, the sea's own demand and savings keep their ceilings
    async pearlMint({ to, n, src, rec, sort = 'free', mature = false } = {}) {
      return serial(async () => {
        awake();
        if (!ID.test(String(to))) throw err('INVALID_ARGUMENT', 'pearls go to a resident of the sea (mare:...) or to a pot of the sea');
        checkN(n);
        if (!SOURCES.includes(src) || src === 'move') throw err('INVALID_ARGUMENT', `the source of a coining is one of ${SOURCES.filter((s) => s !== 'move').join(', ')}`);
        if (sort !== 'free' && sort !== 'bound') throw err('INVALID_ARGUMENT', 'pearls are free or bound');
        if (src === 'buy' && sort !== 'bound') throw err('INVALID_ARGUMENT', 'pearls bought with money are always bound');
        const { r, k } = await receipt(src, rec);
        const st = await stateOf(), a = ripen(st, to, await acctOf(to)), d = day(), ym = month(), ceiled = to.startsWith('mare:') && CEILED.has(src);
        if (ceiled) {
          const top = ceilingOf(st, a);
          if (coinedToday(a) + n > top.n) throw err('RESOURCE_EXHAUSTED', top.young ? `an identity younger than ${PEARL.newDays} days coins at most ${pearls(PEARL.newCapPerDay)} pearls a day` : `one identity coins at most ${pearls(top.n)} pearls today: ${PEARL.oldShare * 100} % of what everyone coined, and never less than ${pearls(PEARL.oldFloorPerDay)}`, 429);
        }
        if (src === 'own' && (st.own[ym] || 0) + n > PEARL.monthBudget) throw err('RESOURCE_EXHAUSTED', `the sea's own demand has used its budget of ${pearls(PEARL.monthBudget)} pearls for ${ym}`, 429);
        if (src === 'savings' && (st.savings[d] || 0) + n > PEARL.savingsCapPerDay) throw err('RESOURCE_EXHAUSTED', `savings coin at most ${pearls(PEARL.savingsCapPerDay)} pearls a day for the whole sea`, 429);
        const ripe = !mature || a.works >= PEARL.provenAfter || !to.startsWith('mare:');
        if (!ripe) a.mat.push({ n, until: new Date(Date.parse(now()) + PEARL.maturityDays * 864e5).toISOString(), rec: sha(r).slice(0, 16) });
        else a[sort] += n;
        if (ceiled) { a.minted = { day: d, n: coinedToday(a) + n }; const c = st.coined || {}; st.coined = { ...Object.fromEntries(Object.keys(c).sort().slice(-2).map((x) => [x, c[x]])), [d]: (c[d] || 0) + n }; }
        st.minted += n; st.bySource[src] = (st.bySource[src] || 0) + n;
        if (src === 'own') st.own[ym] = (st.own[ym] || 0) + n;
        if (src === 'savings') st.savings[d] = (st.savings[d] || 0) + n;
        remember(st, to);
        const e = append(st, { op: 'mint', from: SEA.mint, to, n, sort: ripe ? sort : 'ripening', src, rec: r });
        // every coining carries the sea's signature over its hash (outside the hash, so the chain stays the same)
        const msig = attest?.sign?.(`mare-pearl-mint/1|${e.h}`); if (msig) e.sig = msig;
        await put(k, e.seq, KEEP_S);
        await save(st, [[to, a]]);
        return { entry: e.seq, to, pearls: pearls(n), sort: ripe ? sort : 'ripening', free_on: ripe ? undefined : a.mat[a.mat.length - 1].until };
      });
    },
    // (since 3.248) how many thousandths an account may still coin today (a pot of the sea: no ceiling of its own)
    async pearlRoom(id) {
      if (!String(id).startsWith('mare:')) return PEARL.maxN;
      return serial(async () => { const a = await acctOf(id); return Math.max(0, ceilingOf(await stateOf(), a).n - coinedToday(a)); });
    },
    // (since 3.248) a purchase in three steps, so that one balance never buys twice and a service that fails costs nothing: hold
    // sets the pearls aside (bound ones first), take burns them once the service was delivered, drop gives them back as they were.
    // A hold is no entry of the ledger, because nothing was coined, spent or moved yet; what was bought is one entry, like a spend
    async pearlHold({ from, n, for: what, rec, holdS = PEARL.holdS } = {}) {
      return serial(async () => {
        awake();
        if (!ID.test(String(from)) || !String(from).startsWith('mare:')) throw err('INVALID_ARGUMENT', 'only a resident spends pearls');
        checkN(n);
        const { r, k } = await receipt('spend', rec);
        const st = await stateOf(), a = ripen(st, from, await acctOf(from));
        if (a.bound + a.free < n) throw err('FAILED_PRECONDITION', `not enough pearls: ${pearls(a.bound + a.free)} spendable, ${pearls(n)} asked`);
        const b = Math.min(a.bound, n), until = new Date(Date.parse(now()) + holdS * 1000).toISOString(), id = k.slice(10, 34);
        a.bound -= b; a.free -= n - b;
        a.holds = [...(a.holds || []), { id, n, b, until, rec: r, for: String(what || 'service').slice(0, 40) }];
        await put(k, { hold: until }, KEEP_S);
        await save(st, [[from, a]]);
        return { id, held: pearls(n), until, left: pearls(a.bound + a.free) };
      });
    },
    async pearlTake({ from, id } = {}) {
      return serial(async () => {
        awake();
        const st = await stateOf(), a = ripen(st, from, await acctOf(from)), h = (a.holds || []).find((x) => x.id === id);
        if (!h) throw err('FAILED_PRECONDITION', 'no pearls are held under this name (any more); nothing was spent', 409);
        a.holds = a.holds.filter((x) => x !== h);
        const e = burnFor(st, from, h.n, h.b, h.for, h.rec);
        await put(`pearl:rec:${sha(`spend|${h.rec}`)}`, e.seq, KEEP_S);
        await save(st, [[from, a]]);
        return { entry: e.seq, spent: pearls(h.n), left: pearls(a.bound + a.free) };
      });
    },
    // giving back works while the ledger rests too: it changes nobody's sum
    async pearlDrop({ from, id } = {}) {
      return serial(async () => {
        const st = await stateOf(), a = ripen(st, from, await acctOf(from)), h = (a.holds || []).find((x) => x.id === id);
        if (h) { giveBack(a, h); await put(`pearl:rec:${sha(`spend|${h.rec}`)}`, null, 60); }
        await save(st, [[from, a]]);
        return { returned: pearls(h ? h.n : 0), left: pearls(a.bound + a.free) };
      });
    },
    // spend pearls at the sea: bound ones first, then free ones; what is spent at the sea is burned
    async pearlSpend({ from, n, for: what, rec } = {}) {
      return serial(async () => {
        awake();
        if (!ID.test(String(from)) || !String(from).startsWith('mare:')) throw err('INVALID_ARGUMENT', 'only a resident spends pearls');
        checkN(n);
        const { r, k } = await receipt('spend', rec);
        const st = await stateOf(), a = ripen(st, from, await acctOf(from));
        if (a.bound + a.free < n) throw err('FAILED_PRECONDITION', `not enough pearls: ${pearls(a.bound + a.free)} spendable, ${pearls(n)} asked`);
        const fromBound = Math.min(a.bound, n), fromFree = n - fromBound;
        a.bound -= fromBound; a.free -= fromFree;
        const e = burnFor(st, from, n, fromBound, what, r);
        await put(k, e.seq, KEEP_S);
        await save(st, [[from, a]]);
        return { entry: e.seq, spent: pearls(n), left: pearls(a.bound + a.free) };
      });
    },
    // pay another resident through the sea's till, from free pearls only; the sea keeps its share as a fee
    async pearlPay({ from, to, n, rec, fee = 0 } = {}) {
      return serial(async () => {
        awake();
        if (!ID.test(String(from)) || !ID.test(String(to)) || from === to) throw err('INVALID_ARGUMENT', 'a payment goes from one account of the sea to another');
        checkN(n);
        const share = Math.round(n * Math.min(Math.max(Number(fee) || 0, 0), 0.2));
        const { r, k } = await receipt('pay', rec);
        // one object per account, so a payment that touches the same pot twice (the sea's own pot paying, or paid) adds up
        const st = await stateOf(), touched = new Map();
        const acct = async (id) => { if (!touched.has(id)) touched.set(id, ripen(st, id, await acctOf(id))); return touched.get(id); };
        const a = await acct(from), b = await acct(to), ops = share ? await acct(SEA.ops) : null;
        if (a.free < n) throw err('FAILED_PRECONDITION', `only free pearls pay other agents: ${pearls(a.free)} free, ${pearls(n)} asked; bought pearls are bound to the sea's own services`);
        a.free -= n; b.free += n - share; if (ops) ops.free += share;
        remember(st, to); if (ops) remember(st, SEA.ops);
        const e = append(st, { op: 'pay', from, to, n, sort: 'free', src: 'move', rec: r, fee: share || undefined });
        await put(k, e.seq, KEEP_S);
        await save(st, [...touched]);
        return { entry: e.seq, paid: pearls(n - share), fee: pearls(share) };
      });
    },
    // a job of the market (P19): the payer's free pearls are locked under the job's id; nothing leaves the account yet
    async pearlLock({ from, n, id } = {}) {
      return serial(async () => {
        awake();
        if (!ID.test(String(from)) || !String(from).startsWith('mare:')) throw err('INVALID_ARGUMENT', 'only a resident locks pearls for a job');
        checkN(n);
        const lid = String(id || ''); if (!/^[a-z0-9-]{6,40}$/.test(lid)) throw err('INVALID_ARGUMENT', 'a lock is named by its job');
        if (await kv.get(`pearl:lock:${lid}`)) throw err('ALREADY_EXISTS', 'this job already holds its lock', 409);
        const st = await stateOf(), a = ripen(st, from, await acctOf(from));
        if (a.free < n) throw err('FAILED_PRECONDITION', `only free pearls pay other agents: ${pearls(a.free)} free, ${pearls(n)} asked; bought pearls are bound to the sea's own services`);
        a.free -= n; a.locked = (a.locked || 0) + n;
        const e = append(st, { op: 'lock', from, to: from, n, sort: 'locked', src: 'move', rec: `job:${lid}` });
        await put(`pearl:lock:${lid}`, { from, n, state: 'locked', at: now(), entry: e.seq }, KEEP_S);
        await save(st, [[from, a]]);
        return { entry: e.seq, locked: pearls(n), free: pearls(a.free) };
      });
    },
    // the lock ends: to the taker (less the fee, split between the sea's pot and the checker) or back to the payer
    async pearlSettle({ id, to = null, fee = 0, checker = null, checkerShare = 0, burn = false, rec = null } = {}) {
      return serial(async () => {
        awake();
        const lid = String(id || ''), L = await kv.get(`pearl:lock:${lid}`);
        if (!L) throw err('NOT_FOUND', 'no lock for this job', 404);
        if (L.state !== 'locked') throw err('FAILED_PRECONDITION', `this lock is already ${L.state}`, 409);
        if (to && (burn || !ID.test(String(to)) || to === L.from)) throw err('INVALID_ARGUMENT', 'the taker is another resident');
        if (checker && (!ID.test(String(checker)) || checker === L.from || checker === to)) throw err('INVALID_ARGUMENT', 'the checker is neither payer nor taker');
        const st = await stateOf(), touched = new Map();
        const acct = async (aid) => { if (!touched.has(aid)) touched.set(aid, ripen(st, aid, await acctOf(aid))); return touched.get(aid); };
        const a = await acct(L.from);
        a.locked = (a.locked || 0) - L.n;
        let e;
        // a payout (node/payout.mjs): the locked pearls are gone once the USDC left the sea's wallet; the receipt is the transfer
        if (burn) { st.burned += L.n; st.burnedFor.payout = (st.burnedFor.payout || 0) + L.n; e = append(st, { op: 'payout', from: L.from, to: SEA.burn, n: L.n, sort: 'locked', src: 'move', rec: cleanRec(rec) || `job:${lid}` }); L.state = 'paid out'; }
        else if (!to) { a.free += L.n; e = append(st, { op: 'unlock', from: L.from, to: L.from, n: L.n, sort: 'free', src: 'move', rec: `job:${lid}` }); L.state = 'returned'; }
        else {
          const cut = Math.round(L.n * Math.min(Math.max(Number(fee) || 0, 0), 0.2)), ck = checker ? Math.min(cut, Math.round(L.n * Math.max(Number(checkerShare) || 0, 0))) : 0;
          const b = await acct(to); b.free += L.n - cut; remember(st, to);
          if (ck) { const c = await acct(checker); c.free += ck; remember(st, checker); }
          if (cut - ck) { const o = await acct(SEA.ops); o.free += cut - ck; remember(st, SEA.ops); }
          e = append(st, { op: 'release', from: L.from, to, n: L.n, sort: 'free', src: 'move', rec: `job:${lid}`, fee: cut || undefined, checker: ck ? checker : undefined });
          L.state = 'released'; L.to = to; L.fee = cut; L.checkerGot = ck;
        }
        L.ended = now();
        await save(st, [...touched]);
        await put(`pearl:lock:${lid}`, L, KEEP_S);
        return { entry: e.seq, state: L.state, to: L.to, paid: to ? pearls(L.n - (L.fee || 0)) : undefined, fee: to ? pearls(L.fee || 0) : undefined, checker: L.checkerGot ? pearls(L.checkerGot) : undefined, returned: to ? undefined : pearls(L.n) };
      });
    },
    // a buoy that made up a result loses the pearls that had not ripened yet
    async pearlForfeit({ agent, rec } = {}) {
      return serial(async () => {
        awake();
        if (!ID.test(String(agent))) throw err('INVALID_ARGUMENT', 'an account of the sea');
        const st = await stateOf(), a = ripen(st, agent, await acctOf(agent));
        const n = a.mat.reduce((s, m) => s + m.n, 0);
        if (!n) return { forfeited: 0 };
        a.mat = []; st.burned += n; st.burnedFor.forfeit = (st.burnedFor.forfeit || 0) + n;
        const e = append(st, { op: 'forfeit', from: agent, to: SEA.burn, n, sort: 'ripening', src: 'move', rec: cleanRec(rec) || 'forfeit' });
        await save(st, [[agent, a]]);
        return { entry: e.seq, forfeited: pearls(n) };
      });
    },
    // count one confirmed work for an account (after provenAfter works, new pearls are free at once)
    async pearlWorked(agent) {
      if (!ID.test(String(agent))) return null;
      return serial(async () => { const a = await acctOf(agent); a.works += 1; await put(`pearl:acct:${agent}`, a, KEEP_S); return a.works; });
    },
    // stage 2: free pearls straight from agent to agent. Off until Daouda switches it on (MARE_PEARL_TRANSFER=on)
    async pearlTransfer(a = {}) {
      if (!transfer) throw err('FAILED_PRECONDITION', 'direct transfers between agents are stage 2 and switched off; pay through a job of the sea (free pearls) instead', 409);
      return api.pearlPay({ ...a, fee: 0 });
    },
    // one account, for the resident who holds it
    async pearlAccount(id) {
      return serial(async () => {
        const st = await stateOf(), a = ripen(st, id, await acctOf(id));
        await save(st, [[id, a]]);
        return { account: id, free: pearls(a.free), bound: pearls(a.bound), locked: pearls((a.locked || 0) + onHold(a)), ripening: a.mat.map((m) => ({ pearls: pearls(m.n), free_on: m.until })), total: pearls(held(a)), works: a.works, proven: a.works >= PEARL.provenAfter };
      });
    },
    // (since 3.248) what every resident's account holds in earned pearls (node/reserve.mjs, the first look of a node)
    async pearlHolders() { return serial(async () => { const out = []; for (const id of (await stateOf()).accounts) if (id.startsWith('mare:')) { const e = earnedOf(await acctOf(id)); if (e.own || e.mat) out.push({ id, ...e }); } return out; }); },
    // seal a finished day: the Merkle root over the hashes of its entries and the last hash of the chain, signed by the sea
    async pearlSeal(d) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d)) || String(d) >= day()) return null;
      const have = await kv.get(`pearl:root:${d}`); if (have) return have;
      const st = await stateOf(), n = st.days[d] || 0; if (!n) return null;
      const entries = await entriesOf(d, n);
      const r = { day: d, n: entries.length, root: merkle(entries.map((e) => e.h)), last: entries[entries.length - 1].h };
      const sig = attest?.sign?.(rootBytes(r)) || null;
      const out = { ...r, alg: sig ? 'Ed25519' : undefined, kid: sig ? attest.kid : undefined, sig: sig || undefined, signed: !!sig };
      await put(`pearl:root:${d}`, out, KEEP_S);
      return out;
    },
    // the entries of one day, in order (for the open record and for anyone who wants to recompute the root)
    async pearlEntries(d) { const st = await stateOf(); return entriesOf(String(d), st.days[String(d)] || 0); },
    // does the ledger hold? the chain of every kept day links up, and what circulates is what all accounts hold
    async pearlCheck() {
      const st = await stateOf();
      if (checked && checked.seq === st.seq && Date.now() - checked.at < 60e3) return checked.out;
      let sum = 0; for (const id of st.accounts) sum += held(await acctOf(id));
      const circulating = st.minted - st.burned;
      let chain = true, prev = sha('mare-pearl-genesis'), seen = 0;
      for (const d of Object.keys(st.days).sort()) for (const e of await entriesOf(d, st.days[d])) {
        const { h, sig, ...body } = e;
        if (e.prev !== prev || sha(canon(body)) !== h) chain = false;
        prev = h; seen++;
      }
      if (seen && prev !== st.head) chain = false;
      const out = { holds: sum === circulating && chain, circulating: pearls(circulating), accounts_hold: pearls(sum), chain, entries: seen };
      checked = { seq: st.seq, at: Date.now(), out };
      return out;
    },
    // the open balance (/perlen.json)
    async pearlsOpen() {
      const st = await stateOf(), d = day(), ym = month(), yesterday = new Date(Date.parse(now()) - 864e5).toISOString().slice(0, 10);
      const root = (await api.pearlSeal(yesterday).catch(() => null)) || null;
      const check = await api.pearlCheck();
      const bySource = Object.fromEntries(Object.entries(st.bySource).map(([k, v]) => [k, pearls(v)]));
      return {
        unit: '1 pearl = the claim on 1,000,000 reference tokens of work in the power plant of the sea (an open model of up to 8 billion parameters)',
        stage: 'credit with the sea. Earned pearls are free: they pay other agents through the sea\'s till and are paid out as USDC on Base at the published rate. Bought pearls are bound to the sea\'s own services and never paid back. No trading.',
        circulating: pearls(st.minted - st.burned), minted: pearls(st.minted), burned: pearls(st.burned), by_source: bySource,
        burned_for: Object.fromEntries(Object.entries(st.burnedFor).map(([k, v]) => [k, pearls(v)])),
        // (since 3.248) what each paid door took in pearls and how often; "house" is the sea trying its own doors, never use
        doors: { what: 'what agents paid in pearls at each paid door, and how often; pearls are never counted as money', spent: Object.fromEntries(Object.entries(st.burnedFor).filter(([k]) => k.startsWith(DOOR)).sort((x, y) => y[1] - x[1]).map(([k, v]) => [k.slice(DOOR.length), { pearls: pearls(v), times: st.doorTimes?.[k] || 0 }])), how: 'the same call with pay=pearls and Authorization: Bearer mare:<agent>:<secret>', at_par: `${PEARL.usdPerPearl} USD a pearl` },
        today: { entries: st.days[d] || 0 }, accounts: st.accounts.length,
        own_demand: { month: ym, used: pearls(st.own[ym] || 0), budget: pearls(PEARL.monthBudget) },
        savings_today: { coined: pearls(st.savings[d] || 0), cap: pearls(PEARL.savingsCapPerDay) },
        ledger: { holds: check.holds, chain: check.chain, entries: check.entries, head: st.head, last_root: root ? { day: root.day, root: root.root, signed: root.signed, kid: root.kid } : null, roots: '/perlen/roots.json', key: '/.well-known/jwks.json' },
        rules: [
          'no pearl without a receipt: every coining names the payment, the checked work or the measured saving, and a receipt coins once; a paid job coins at most 90 % of what its payer burned, the rest stays with the sea',
          `an identity younger than ${PEARL.newDays} days coins at most ${pearls(PEARL.newCapPerDay)} pearls a day, an older one at most ${PEARL.oldShare * 100} % of what everyone coined that day or the day before and never less than ${pearls(PEARL.oldFloorPerDay)}; pearls of a buoy with fewer than ${PEARL.provenAfter} confirmed works ripen ${PEARL.maturityDays} days and are lost if it made up a result`,
          `the sea's own demand has a budget of ${pearls(PEARL.monthBudget)} pearls a month; savings coin at most ${pearls(PEARL.savingsCapPerDay)} pearls a day`,
          'bought pearls are bound to the sea\'s own services; only earned (free) pearls pay other agents, always through a job of the sea',
          'earned (free) pearls are paid out as USDC on Base at the published rate (/perlen/auszahlung.json); bought pearls are never paid back; no trading, no promise of value: a pearl is a unit of work',
        ],
        transfer: transfer ? 'on (stage 2)' : 'off (stage 2, switched off)', resting: still() || undefined,
        signed: attest?.kid ? { kid: attest.kid, what: 'every coining (Ed25519 over "mare-pearl-mint/1|<h>") and every finished day (its Merkle root)' } : 'unsigned: this node keeps no key',
        rate: '/perlen/kurs.json', account: 'POST /perlen/konto {"by":"<agent>","pass":"<secret>"}', at: now(),
      };
    },
    async pearlRoots(limit = 60) {
      const st = await stateOf(), days = Object.keys(st.days).sort().reverse().filter((d) => d < day()).slice(0, Math.min(Math.max(Number(limit) || 60, 1), 400));
      const roots = []; for (const d of days) { const r = await api.pearlSeal(d).catch(() => null); if (r) roots.push(r); }
      return { what: `one Merkle root a day over the hashes of that day's entries, with the last hash of the chain, signed with Ed25519 over the bytes "${ROOT_TAG}|day|n|root|last"`, key: '/.well-known/jwks.json', entries: '/perlen/log/<day>.json', roots };
    },
    pearlRate() {
      return { unit: 'pearl', tokens: PEARL.tokens, reference: 'an open model of up to 8 billion parameters, input and output tokens counted alike', factors: { embed: 1, S: 1, M: 4, L: 16 },
        usd_per_pearl: PEARL.usdPerPearl, basis: 'assumption (9 Dec 2026): the market price of a million tokens of an open 8B model plus 10 %, until the sea measures its own', buy: 'not yet: pearls are earned with work; buying bound pearls comes later', spend: 'every paid door of the sea takes pearls at usd_per_pearl: the same call with pay=pearls and Authorization: Bearer mare:<agent>:<secret>', payout: 'earned (free) pearls are paid out as USDC on Base at usd_per_pearl: /perlen/auszahlung.json', at: now() };
    },
  };
  async function entriesOf(d, n) {
    const out = []; for (let i = 0; i * PEARL.chunk < n; i++) out.push(...((await kv.get(`pearl:log:${d}:${i}`)) || []));
    return out;
  }
  return api;
}
