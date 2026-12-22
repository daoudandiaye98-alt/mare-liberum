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
// (since 3.250) a change is whole or it never was. One change writes up to seven names (its receipt, the entry, the accounts, a lock,
// the state), and tools/pearlbook-proof.mjs, which lets the node die at every single one of them, tore ten of eleven kinds of change:
// a coining lost with its receipt used up, a lock without its pearls behind it, a job that could be released twice, a chain with two
// entries of one number. So the whole change is written down first, as one line that is flushed to the disk (pearl:wal); then its
// names are written, and whoever opens the ledger next finishes what a crash cut off. The lock belongs to the store, no longer to the
// ledger: two seas on one node (the gateway's and the main one) spent the same ten pearls twice.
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
// (since 3.250) nothing of the ledger ends by itself: until 3.249 an account nobody touched for 800 days, and the first days of the chain,
// would have vanished without an entry, and a receipt of that age would have coined again
const KEEP_S = 0;
// (since 3.250) one line of waiting per store, for every ledger that stands on it. whole: nothing a crash cut off is left to finish
const LINES = new WeakMap();
const lineOf = (kv) => { let l = LINES.get(kv); if (!l) LINES.set(kv, (l = { last: Promise.resolve(), whole: false })); return l; };
// (since 3.250) pots: what a job at the power plant coins has to have been burned for one before. The ledger keeps the sum itself, so a
// mistake in the plant cannot coin what nobody paid; what was burned before 3.250 is not in the pot
export const POTS = Object.freeze(['kraftwerk']);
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
  const line = lineOf(kv);
  const pending = new WeakMap();
  let checked = null;
  const serial = (f) => { const g = async () => { if (!line.whole) await heal(); return f(); }, run = line.last.then(g, g); line.last = run.catch(() => {}); return run; };
  // (since 3.250) what a crash cut off is finished before anything else happens: the change stands in pearl:wal with its number, and the
  // state, written last, names the number of the last whole change
  async function heal() { const w = await kv.get('pearl:wal'); if (w && w.op > ((await kv.get('pearl:state'))?.ops || 0)) { await apply(w); log('mare_pearls', `change ${w.op} was cut off and is finished now`); } line.whole = true; }
  async function apply(w) {
    const byKey = new Map(); for (const [k, e] of w.log) byKey.set(k, [...(byKey.get(k) || []), e]);
    // entries the state never named (a crash before 3.250 left them) go, and what this change wrote already is written over with the same
    for (const [k, list] of byKey) { const piece = ((await kv.get(k)) || []).filter((e) => e.seq < list[0].seq); piece.push(...list); await put(k, piece, KEEP_S); }
    for (const [k, v, ttl] of w.puts) await put(k, v, ttl);
    await put('pearl:state', w.st, 0);
  }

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
  // the whole change as one line first; then the entries, the accounts and what else belongs to it (more: a receipt, a lock), then the
  // state that points at the last entry. Once the line stands the change has happened: should a write behind it fail, the next look at
  // the ledger finishes it
  async function save(st, touched, more = []) {
    const fresh = pending.get(st) || []; pending.delete(st); st.ops = (st.ops || 0) + 1;
    const w = { op: st.ops, log: fresh, puts: [...touched.map(([id, a]) => [`pearl:acct:${id}`, a, KEEP_S]), ...more], st };
    await put('pearl:wal', w, 0); line.whole = false;
    try { await apply(w); line.whole = true; } catch (e) { log('mare_pearls', `change ${w.op} is written down and will be finished: ${String(e?.message || e).slice(0, 120)}`); }
    // (since 3.248) who keeps the money behind the pearls hears what an account holds now (node/reserve.mjs); it never stops a write
    if (onAccount) for (const [id, a] of touched) if (id.startsWith('mare:')) try { onAccount(id, { ...earnedOf(a), aged: fresh.reduce((s, [, e]) => s + (e.op === 'ripen' && e.to === id ? e.n : 0), 0) }); } catch {}
  }
  // what was spent at the sea is gone: counted by what it bought, and (since 3.248) how many times each door was paid in pearls
  function burnFor(st, from, n, bound, what, rec) {
    const f = String(what || 'service').slice(0, 40);
    st.burned += n; st.burnedFor[f] = (st.burnedFor[f] || 0) + n;
    if (POTS.includes(f)) { const p = ((st.pots ||= {})[f] ||= { in: 0, out: 0 }); p.in += n; }
    if (f.startsWith(DOOR)) { const t = (st.doorTimes ||= {}); t[f] = (t[f] || 0) + 1; }
    return append(st, { op: 'spend', from, to: SEA.burn, n, sort: bound ? (bound < n ? 'bound+free' : 'bound') : 'free', src: 'move', rec, for: f, ...(bound && bound < n ? { b: bound } : {}) });   // b (since 3.250): how much of it was bought, so the entries alone say what is bound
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
    // (since 3.250) from: the pot that pays for it (POTS); it never gives more than was burned into it
    async pearlMint({ to, n, src, rec, sort = 'free', mature = false, from: pot = null } = {}) {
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
        if (pot != null) {
          if (!POTS.includes(pot)) throw err('INVALID_ARGUMENT', `a pot of the ledger is one of ${POTS.join(', ')}`);
          const p = ((st.pots ||= {})[pot] ||= { in: 0, out: 0 });
          if (p.out + n > p.in) throw err('RESOURCE_EXHAUSTED', `the pot ${pot} holds ${pearls(p.in - p.out)} pearls that were paid in, ${pearls(n)} asked: nothing is coined that nobody paid for`, 429);
          p.out += n;
        }
        const ripe = !mature || a.works >= PEARL.provenAfter || !to.startsWith('mare:');
        if (!ripe) a.mat.push({ n, until: new Date(Date.parse(now()) + PEARL.maturityDays * 864e5).toISOString(), rec: sha(r).slice(0, 16) });
        else a[sort] += n;
        if (ceiled) { a.minted = { day: d, n: coinedToday(a) + n }; const c = st.coined || {}; st.coined = { ...Object.fromEntries(Object.keys(c).sort().slice(-2).map((x) => [x, c[x]])), [d]: (c[d] || 0) + n }; }
        st.minted += n; st.bySource[src] = (st.bySource[src] || 0) + n;
        if (src === 'own') st.own[ym] = (st.own[ym] || 0) + n;
        if (src === 'savings') st.savings[d] = (st.savings[d] || 0) + n;
        remember(st, to);
        const e = append(st, { op: 'mint', from: SEA.mint, to, n, sort: ripe ? sort : 'ripening', src, rec: r, ...(pot ? { pot } : {}) });
        // every coining carries the sea's signature over its hash (outside the hash, so the chain stays the same)
        const msig = attest?.sign?.(`mare-pearl-mint/1|${e.h}`); if (msig) e.sig = msig;
        await save(st, [[to, a]], [[k, e.seq, KEEP_S]]);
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
        await save(st, [[from, a]], [[k, { hold: until }, KEEP_S]]);
        return { id, held: pearls(n), until, left: pearls(a.bound + a.free) };
      });
    },
    // (since 3.250) rec: who names the receipt of the hold as well may ask again after a crash and hears of the purchase that was made
    async pearlTake({ from, id, rec = null } = {}) {
      return serial(async () => {
        awake();
        const st = await stateOf(), a = ripen(st, from, await acctOf(from)), h = (a.holds || []).find((x) => x.id === id);
        if (!h && rec) { const was = await kv.get(`pearl:rec:${sha(`spend|${cleanRec(rec)}`)}`); if (was?.taken === id && was.by === from) return { entry: was.entry, spent: pearls(was.n), left: pearls(a.bound + a.free), again: true }; }
        if (!h) throw err('FAILED_PRECONDITION', 'no pearls are held under this name (any more); nothing was spent', 409);
        a.holds = a.holds.filter((x) => x !== h);
        const e = burnFor(st, from, h.n, h.b, h.for, h.rec);
        await save(st, [[from, a]], [[`pearl:rec:${sha(`spend|${h.rec}`)}`, { taken: id, by: from, n: h.n, entry: e.seq }, KEEP_S]]);
        return { entry: e.seq, spent: pearls(h.n), left: pearls(a.bound + a.free) };
      });
    },
    // giving back works while the ledger rests too: it changes nobody's sum
    async pearlDrop({ from, id } = {}) {
      return serial(async () => {
        const st = await stateOf(), a = ripen(st, from, await acctOf(from)), h = (a.holds || []).find((x) => x.id === id);
        if (h) giveBack(a, h);
        await save(st, [[from, a]], h ? [[`pearl:rec:${sha(`spend|${h.rec}`)}`, null, 60]] : []);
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
        await save(st, [[from, a]], [[k, e.seq, KEEP_S]]);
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
        await save(st, [...touched], [[k, e.seq, KEEP_S]]);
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
        await save(st, [[from, a]], [[`pearl:lock:${lid}`, { from, n, state: 'locked', at: now(), entry: e.seq }, KEEP_S]]);
        return { entry: e.seq, locked: pearls(n), free: pearls(a.free) };
      });
    },
    // the lock ends: to the taker (less the fee, split between the sea's pot and the checker) or back to the payer
    // (since 3.250) into: a part of a larger job goes back into the lock of that job; also: a second checker, called when the verdict of the first
    // was disputed. A checker is paid for a "no" as for a "yes" (out of the lock, before the rest goes back): until 3.249 only a "yes" paid it
    async pearlSettle({ id, to = null, fee = 0, checker = null, checkerShare = 0, also = null, burn = false, rec = null, into = null } = {}) {
      return serial(async () => {
        awake();
        const lid = String(id || ''), L = await kv.get(`pearl:lock:${lid}`);
        if (!L) throw err('NOT_FOUND', 'no lock for this job', 404);
        // (since 3.250) the same payout reported twice (the node stopped between burning the pearls and writing down that it had) is one
        // payout: until 3.249 the second report was refused, and the queue of payouts stood still behind it for good
        if (lid.startsWith('po-') && !to && ((burn && L.state === 'paid out' && L.rec === cleanRec(rec)) || (!burn && L.state === 'returned'))) return { entry: L.last, state: L.state, returned: pearls(L.n), again: true };
        if (L.state !== 'locked') throw err('FAILED_PRECONDITION', `this lock is already ${L.state}`, 409);
        if (to && (burn || !ID.test(String(to)) || to === L.from)) throw err('INVALID_ARGUMENT', 'the taker is another resident');
        if (checker && (!ID.test(String(checker)) || checker === L.from || checker === to)) throw err('INVALID_ARGUMENT', 'the checker is neither payer nor taker');
        if (also && (!ID.test(String(also)) || !checker || also === checker || also === L.from || also === to)) throw err('INVALID_ARGUMENT', 'a second checker is neither payer, taker nor the first one');
        const st = await stateOf(), touched = new Map();
        const acct = async (aid) => { if (!touched.has(aid)) touched.set(aid, ripen(st, aid, await acctOf(aid))); return touched.get(aid); };
        const a = await acct(L.from);
        a.locked = (a.locked || 0) - L.n;
        let e, P = null; const one = Math.max(0, Math.min(0.05, Number(checkerShare) || 0)), pay = async (id, n) => { const c = await acct(id); c.free += n; remember(st, id); };
        const ck0 = checker ? Math.min(L.n, Math.round(L.n * one)) : 0, ck1 = also ? Math.min(L.n - ck0, Math.round(L.n * one)) : 0; if (!to && !burn) { if (ck0) await pay(checker, ck0); if (ck1) await pay(also, ck1); }
        const back = (op) => { const rest = L.n - ck0 - ck1; if (op === 'rejoin') { a.locked += rest; P.n += rest; } else a.free += rest; e = append(st, { op, from: L.from, to: L.from, n: L.n, sort: op === 'rejoin' ? 'locked' : 'free', src: 'move', rec: `job:${lid}`, ...(op === 'rejoin' ? { of: `job:${into}` } : {}), ...(ck0 ? { checker, cs: ck0 } : {}), ...(ck1 ? { also, cs2: ck1 } : {}) }); L.state = op === 'rejoin' ? 'rejoined' : 'returned'; L.checkerGot = ck0 + ck1; };
        // a payout (node/payout.mjs): the locked pearls are gone once the USDC left the sea's wallet; the receipt is the transfer
        if (burn) { st.burned += L.n; st.burnedFor.payout = (st.burnedFor.payout || 0) + L.n; e = append(st, { op: 'payout', from: L.from, to: SEA.burn, n: L.n, sort: 'locked', src: 'move', rec: cleanRec(rec) || `job:${lid}` }); L.state = 'paid out'; L.rec = cleanRec(rec) || undefined; }
        else if (!to && into && (P = await kv.get(`pearl:lock:${into}`))?.state === 'locked' && P.from === L.from) back('rejoin');
        else if (!to) { P = null; back('unlock'); }
        else {
          const cut = Math.round(L.n * Math.min(Math.max(Number(fee) || 0, 0), 0.2)), ck = checker ? Math.min(cut, Math.round(L.n * Math.max(Number(checkerShare) || 0, 0))) : 0, ck2 = also ? Math.min(cut - ck, Math.round(L.n * one)) : 0;
          const b = await acct(to); b.free += L.n - cut; remember(st, to);
          if (ck) { const c = await acct(checker); c.free += ck; remember(st, checker); }
          if (ck2) await pay(also, ck2);
          if (cut - ck - ck2) { const o = await acct(SEA.ops); o.free += cut - ck - ck2; remember(st, SEA.ops); }
          e = append(st, { op: 'release', from: L.from, to, n: L.n, sort: 'free', src: 'move', rec: `job:${lid}`, fee: cut || undefined, checker: ck ? checker : undefined, cs: ck || undefined, ...(ck2 ? { also, cs2: ck2 } : {}) });
          L.state = 'released'; L.to = to; L.fee = cut; L.checkerGot = ck + ck2;
        }
        L.ended = now(); L.last = e.seq;
        await save(st, [...touched], [[`pearl:lock:${lid}`, L, KEEP_S], ...(P ? [[`pearl:lock:${into}`, P, KEEP_S]] : [])]);
        return { entry: e.seq, state: L.state, to: L.to, paid: to ? pearls(L.n - (L.fee || 0)) : undefined, fee: to ? pearls(L.fee || 0) : undefined, checker: L.checkerGot ? pearls(L.checkerGot) : undefined, returned: to ? undefined : pearls(L.n - (burn ? 0 : L.checkerGot || 0)) };
      });
    },
    // (since 3.250) a part of a locked job becomes a lock of its own: no pearl moves, and all parts together are never more than what was locked
    async pearlCarve({ id, n, as } = {}) {
      return serial(async () => {
        awake(); checkN(n); const lid = String(id || ''), part = String(as || ''), L = await kv.get(`pearl:lock:${lid}`); if (!/^[a-z0-9-]{6,40}$/.test(part) || part === lid) throw err('INVALID_ARGUMENT', 'a lock is named by its job');
        if (L?.state !== 'locked') throw err('FAILED_PRECONDITION', 'nothing is locked for this job (any more)', 409); if (n >= L.n) throw err('RESOURCE_EXHAUSTED', `${pearls(L.n)} pearls are left in this job, and a part is less than that`, 402); if (await kv.get(`pearl:lock:${part}`)) throw err('ALREADY_EXISTS', 'this part holds its lock already', 409);
        const st = await stateOf(); L.n -= n; const e = append(st, { op: 'carve', from: L.from, to: L.from, n, sort: 'locked', src: 'move', rec: `job:${part}`, of: `job:${lid}` });
        await save(st, [], [[`pearl:lock:${lid}`, L, KEEP_S], [`pearl:lock:${part}`, { from: L.from, n, state: 'locked', at: now(), entry: e.seq, of: lid }, KEEP_S]]); return { entry: e.seq, part: pearls(n), left: pearls(L.n) };
      });
    },
    // (since 3.250) what became of a lock: for the market, which writes its own job down after the ledger and may have been cut off in between
    async pearlLockOf(id) { return serial(async () => { const L = await kv.get(`pearl:lock:${String(id || '')}`); return L ? { ...L } : null; }); },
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
        // (since 3.250) a look writes only when something ripened, or when the account is new (its age counts from then)
        const st = await stateOf(), was = await kv.get(`pearl:acct:${id}`), a = ripen(st, id, was ? structuredClone(was) : await acctOf(id));
        if (!was || pending.get(st)?.length || canon(a) !== canon(was)) await save(st, [[id, a]]);
        return { account: id, free: pearls(a.free), bound: pearls(a.bound), locked: pearls((a.locked || 0) + onHold(a)), ripening: a.mat.map((m) => ({ pearls: pearls(m.n), free_on: m.until })), total: pearls(held(a)), works: a.works, proven: a.works >= PEARL.provenAfter };
      });
    },
    // (since 3.248) what every resident's account holds in earned pearls (node/reserve.mjs, the first look of a node)
    async pearlHolders() { return serial(async () => { const out = []; for (const id of (await stateOf()).accounts) if (id.startsWith('mare:')) { const e = earnedOf(await acctOf(id)); if (e.own || e.mat) out.push({ id, ...e }); } return out; }); },
    // seal a finished day: the Merkle root over the hashes of its entries and the last hash of the chain, signed by the sea
    async pearlSeal(d) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d)) || String(d) >= day()) return null;
      const have = await kv.get(`pearl:root:${d}`); if (have) return have;
      const st = await serial(stateOf), n = st.days[d] || 0; if (!n) return null;
      const entries = await entriesOf(d, n);
      const r = { day: d, n: entries.length, root: merkle(entries.map((e) => e.h)), last: entries[entries.length - 1].h };
      const sig = attest?.sign?.(rootBytes(r)) || null;
      const out = { ...r, alg: sig ? 'Ed25519' : undefined, kid: sig ? attest.kid : undefined, sig: sig || undefined, signed: !!sig };
      await put(`pearl:root:${d}`, out, KEEP_S);
      return out;
    },
    // the entries of one day, in order (for the open record and for anyone who wants to recompute the root)
    async pearlEntries(d) { return serial(async () => { const st = await stateOf(); return entriesOf(String(d), st.days[String(d)] || 0); }); },
    // does the ledger hold? the chain of every kept day links up, and what circulates is what all accounts hold
    // (since 3.250) a change that lands while it reckons would look like a hole in the ledger: then it reckons again, the third time alone
    async pearlCheck(turn = 1) {
      const st = turn > 2 ? await stateOf() : await serial(stateOf);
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
      if (turn < 3 && (await kv.get('pearl:state'))?.ops !== st.ops) return turn < 2 ? api.pearlCheck(2) : serial(() => api.pearlCheck(3));
      const out = { holds: sum === circulating && chain, circulating: pearls(circulating), accounts_hold: pearls(sum), chain, entries: seen };
      checked = { seq: st.seq, at: Date.now(), out };
      return out;
    },
    // the open balance (/perlen.json)
    async pearlsOpen() {
      const st = await serial(stateOf), d = day(), ym = month(), yesterday = new Date(Date.parse(now()) - 864e5).toISOString().slice(0, 10);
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
