// Mare Liberum · the power plant (orders P21 coordinator, P24 checking work, P27 the sea's own demand, P25 the door)
// Whoever has a machine hangs it into the power plant as a buoy; agents compute on it, and only work the sea checked is
// paid, in pearls (node/pearl.mjs). The node coordinates and checks; it computes nothing itself (Hetzner forbids mining,
// and nothing here is mined: every unit is useful work somebody asked for).
// The rules, as this file keeps them:
//   S14  the plant gives out only jobs signed with the key of the sea, only for models in config/kraftwerk-models.json
//        (pinned revision, SHA-256 of the weights); no foreign code and no network from a job. A node that cannot sign
//        gives out nothing
//   S15  private data never goes to an open buoy: a job of the data class "private" is refused while no trusted buoy exists
//   S16  the buoys that check each other come from different networks; a buoy never checks itself
//   S18  MARE_KRAFTWERK=off, or "kraftwerk" among the doors at rest of immune:policy, stops the plant; nothing is lost
// Checking (proof of useful work): a buoy signs every result with its own Ed25519 key. A new buoy's work is always given
// to a second buoy too (two of two must agree, cosine >= 0.99 row by row; on a disagreement a third decides); after 50
// passed checks 25 % of its jobs are checked, after 500 only 3 %. Every job also carries rows with a known answer (canary
// rows, taken from earlier agreed results), unannounced and in random places. A made-up result costs the buoy its
// unripened pearls and a strike; three strikes and it is out.
// Paying (since 3.248): a job never coins more than it burns. Its price is split once, 85 % among all buoys that computed it,
// 5 % to the checkers' pot, 10 % stay with the sea. Until 3.247 every checking buoy was paid the full 85 %: a job of 0.026
// pearls coined 0.045, so whoever owned both buoys and the payer made pearls out of nothing. The payer's pearls are set aside
// when the job is made, its own buoy (the same account or the same network) never gets the job, and a job nobody paid coins nothing.
// (since 3.250) The same job settled twice, because the node stopped between paying and writing the job down, pays once: until 3.249 the
// receipts of the buoys refused the second coining, and the amount then came out of the box for fractions under a new receipt. What a
// job of the door coins comes out of a pot of the ledger that only burned pearls fill (node/pearl.mjs, POTS). The price of a job of the
// sea's own demand is set aside in the month's budget before the job is given out, and a job five buoys let lie ends.
import { createHash } from 'node:crypto';
import { readFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyWith, thumbprint } from './attest.mjs';

export const KW = {
  leaseS: 120,            // a job leased and not answered in this time goes back to the queue
  beatS: 120,             // a buoy without a heartbeat for this long is not counted live
  batch: 256,             // entries of the index in one job of the sea's own demand
  doorMax: 64,            // texts in one call of the door
  textMax: 2000,          // characters of one text
  cos: 0.99,              // two results agree when every row agrees at least this much
  canaries: { fresh: 4, proven: 2 },
  checkRate: [[500, 0.03], [50, 0.25], [0, 1]],
  strikesOut: 3,
  tries: 5,               // (since 3.250) a job this many leases ran out on ends: nobody waits for it, and what was set aside goes back
  lazy: 3,                // (since 3.250) a buoy that let this many leases run out within an hour waits until that hour is over
  share: { buoy: 0.85, checkers: 0.05, sea: 0.10 },
  doorS: 3600,            // (since 3.248) a job of the door is given out for an hour at most; as long its price is set aside for it
  waitMs: 25_000,         // the door waits this long for a result before it answers 202 with an address to ask again
  keepCanaries: 200,
};
const sha = (s) => createHash('sha256').update(s).digest('hex');
const canon = (v) => Array.isArray(v) ? `[${v.map(canon).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v);
const HERE = dirname(fileURLToPath(import.meta.url));
export function loadModels(file = join(HERE, '..', 'config', 'kraftwerk-models.json')) {
  // without the list (a copy of the node that left it behind) the plant knows no model and gives out nothing
  let c; try { c = JSON.parse(readFileSync(file, 'utf8')); } catch { return { models: [], runtime: null }; }
  const models = (c.models || []).filter((m) => m && /^[a-z0-9-]{2,40}$/.test(m.id) && /^[a-f0-9]{64}$/.test(m.sha256) && /^[a-f0-9]{40}$/.test(m.revision) && m.dims > 0);
  return { models, runtime: c.runtime || null };
}
// vectors travel as rows of signed bytes (int8, unit length times 127), base64 in one string
export const encodeRows = (rows) => Buffer.from(Int8Array.from(rows.flatMap((r) => { const n = Math.hypot(...r) || 1; return r.map((x) => Math.max(-127, Math.min(127, Math.round((x / n) * 127)))); })).buffer).toString('base64');
const decode = (b64, rows, dims) => { if (typeof b64 !== 'string' || b64.length > 4 * rows * dims) return null; const buf = Buffer.from(b64, 'base64'); return buf.length === rows * dims ? new Int8Array(buf.buffer, buf.byteOffset, buf.length) : null; };
const rowOf = (v, i, d) => v.subarray(i * d, (i + 1) * d);
export function cosine(a, b) { let d = 0, na = 0, nb = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; } return na && nb ? d / Math.sqrt(na * nb) : 0; }
const rowB64 = (r) => Buffer.from(r.buffer, r.byteOffset, r.length).toString('base64');
const fromB64 = (s) => { const b = Buffer.from(s, 'base64'); return new Int8Array(b.buffer, b.byteOffset, b.length); };
// the network of an address: the first three parts of IPv4, the first four groups of IPv6 (S16 compares networks)
export const netOf = (ip) => { const s = String(ip || ''); if (/^\d+\.\d+\.\d+\.\d+$/.test(s)) return s.split('.').slice(0, 3).join('.'); if (s.includes(':')) return s.toLowerCase().split(':').slice(0, 4).join(':'); return s || 'unknown'; };
// (since 3.248) what a job of this price (thousandths of a pearl) pays, in millionths: the buoys share 85 %, however many computed it.
// Rounded down, so that all parts together are never more than 90 % of the price; what is below a thousandth waits (coin)
export const splitOf = (price, buoys) => ({ each: Math.floor((price * Math.round(KW.share.buoy * 1000)) / Math.max(1, buoys)), pot: Math.floor(price * Math.round(KW.share.checkers * 1000)) });
const tokensOf = (texts) => texts.reduce((s, t) => s + Math.ceil(String(t).length / 4), 0);
const AGENT = /^mare:[a-z2-9]{12}$/;

export function createKraftwerk({ kv, now = () => new Date().toISOString(), attest = null, pearls = null, resident, SeaError, feed = null, keep = null, models = loadModels(), resting = () => false, rand = Math.random, log = () => {} }) {
  const err = (code, msg, status) => new SeaError(code, msg, status);
  const t = () => Date.parse(now());
  const still = () => process.env.MARE_KRAFTWERK === 'off' || !!resting();
  const awake = () => { if (still()) throw err('UNAVAILABLE', 'the power plant rests for the moment: no job is given out or taken in; every balance and every buoy is kept', 503); };
  const byId = new Map(models.models.map((m) => [m.id, m]));
  const modelOf = (x) => byId.get(String(x || '')) || models.models.find((m) => m.name === String(x || '')) || null;
  let lock = Promise.resolve();
  const serial = (f) => { const run = lock.then(f, f); lock = run.catch(() => {}); return run; };
  const stats = async () => (await kv.get('kw:stats')) || { jobs: 0, done: 0, rows: 0, caught: 0, agreed: 0, disagreed: 0, unsettled: 0, ownPearls: 0, doorJobs: 0, refusedPrivate: 0, burned: 0, coined: 0, lapsed: 0 };
  const bump = async (o) => { const s = await stats(); for (const [k, v] of Object.entries(o)) s[k] = (s[k] || 0) + v; await kv.set('kw:stats', s, 0); };
  async function me(a) { const r = await resident(a.by, a.pass); if (!r) throw err('PERMISSION_DENIED', 'a buoy is a resident of the sea: enter first (POST /enter with name and your own secret), then send agent and secret as by and pass', 403); return r; }
  const buoyOf = async (agent) => kv.get(`kw:buoy:${agent}`);
  const live = (b) => b && !b.out && t() - Date.parse(b.last || 0) < KW.beatS * 1000;
  const rateFor = (b) => KW.checkRate.find(([n]) => (b?.passed || 0) >= n)[1];
  // a job as the buoy receives it, and the sea's signature over exactly that
  const jobBytes = (j) => `mare-kraftwerk-job/1|${sha(canon(j))}`;
  const resultBytes = (id, b64) => `mare-kraftwerk-result/1|${id}|${sha(String(b64))}`;

  async function queue() { return (await kv.get('kw:queue')) || []; }
  async function setQueue(q) { await kv.set('kw:queue', q.slice(0, 5000), 0); }
  // jobs whose lease ran out go back: the lease is simply dropped, so the next buoy may take the job. (since 3.250) who let it run out is
  // written down at the job (it does not get this job again, and after KW.tries of them the job ends) and at the buoy (KW.lazy)
  async function sweep(j) {
    const tt = t(); let ran = false;
    for (const [a, l] of Object.entries(j.leases || {})) if (Date.parse(l.until) <= tt) { delete j.leases[a]; ran = true; await dropped(j, a); }
    if (ran) await kv.set(`kw:job:${j.id}`, j, 7 * 86400); return j;
  }
  async function dropped(j, a, b = null) { j.ran = [...(j.ran || []), a].slice(-20); const x = b || await buoyOf(a); if (!x) return; x.ran = [...(x.ran || []).filter((z) => Date.parse(z) > t() - 3600e3), now()].slice(-KW.lazy); await kv.set(`kw:buoy:${a}`, x, 400 * 86400); }
  const lazy = (b) => (b.ran || []).filter((z) => Date.parse(z) > t() - 3600e3).length >= KW.lazy;
  const spent = (j) => j.state === 'open' && (j.ran || []).length >= KW.tries && !Object.keys(j.leases || {}).length;

  // the sea's own demand (P27): the next 256 entries of the open index, name and description only (public by definition)
  async function cutOwn() {
    if (typeof feed !== 'function' || !models.models.some((m) => m.kind === 'embed')) return null;
    const st = await stats(), ym = now().slice(0, 7);
    // the plant's part of the monthly budget. (since 3.250) what the jobs still out there will cost counts too: until 3.249 only paid jobs did, so
    // the budget was asked after the work was given away
    const used = (await kv.get(`kw:own:${ym}`)) || 0, open = (await kv.get('kw:ownopen')) || {}, room = Math.floor(PEARL_OWN_SHARE * 1_000_000) - used - Object.values(open).reduce((a, n) => a + n, 0);
    if (pearls && room <= 0) return null;
    const after = (await kv.get('kw:cursor')) || '';
    const list = (await feed(after, KW.batch)) || [];
    if (!list.length) { await kv.set('kw:cursor', '', 0); return null; }
    const rows = list.map((e) => ({ id: String(e.id), text: String(e.text || '').replace(/\s+/g, ' ').trim().slice(0, KW.textMax) })).filter((r) => r.text.length > 2);
    await kv.set('kw:cursor', String(list[list.length - 1].id), 0);
    if (!rows.length) return null;
    const price = Math.max(1, Math.ceil(tokensOf(rows.map((r) => r.text)) / 1000)), id = newId(rows.length);
    if (pearls && price > room) return null;
    if (pearls) { open[id] = price; await kv.set('kw:ownopen', open, 400 * 86400); }
    return newJob({ src: 'own', model: models.models.find((m) => m.kind === 'embed')?.id, texts: rows.map((r) => r.text), ids: rows.map((r) => r.id), cls: 'public', price, id }, st);
  }
  const newId = (n) => `kw-${sha(`${now()}|${rand()}|${n}`).slice(0, 16)}`;
  async function newJob({ src, model, texts, ids = null, cls = 'public', payer = null, payerNet = null, price = null, id = newId(texts.length), hold = null, until = null, what = null }) {
    const m = byId.get(model); if (!m) throw err('INVALID_ARGUMENT', `the plant computes only its listed models: ${[...byId.keys()].join(', ')}`);
    const tokens = tokensOf(texts);
    const job = { id, kind: m.kind, model: m.id, cls, src, texts, ids, tokens, price: price ?? Math.max(1, Math.ceil(tokens / 1000)), payer, ...(payerNet ? { payerNet } : {}), ...(hold ? { hold, until } : {}), ...(what ? { what } : {}), issued: now(), need: 0, leases: {}, results: [], state: 'open' };
    await kv.set(`kw:job:${id}`, job, 7 * 86400);
    // the queue (P26): jobs of agents that lend the plant a buoy come first, then other jobs of the door, then the sea's own
    const q = await queue();
    if (src === 'door') {
      const lender = payer ? (await kv.get(`kw:buoy:${payer}`))?.passed > 0 : false;
      if (lender) q.unshift(id);
      else { let at = q.length; for (let i = 0; i < q.length; i++) { const x = await kv.get(`kw:job:${q[i]}`); if (!x || x.src === 'own') { at = i; break; } } q.splice(at, 0, id); }
      job.first = lender || undefined; await kv.set(`kw:job:${id}`, job, 7 * 86400);
    } else q.push(id);
    await setQueue(q);
    await bump({ jobs: 1, doorJobs: src === 'door' ? 1 : 0 });
    return job;
  }

  // (since 3.248) the payer never checks, and is never paid for, its own job: not its account, and not a buoy of its network
  const ownJob = (j, b) => !!j.payer && (j.payer === b.agent || j.payerNet === b.net);
  // (since 3.248) a job of the door nobody finished within its hour ends: its price goes back to the payer, its text is not kept
  const overdue = (j) => j.state === 'open' && !!j.until && Date.parse(j.until) <= t() + KW.leaseS * 1000 && !Object.values(j.leases || {}).some((l) => Date.parse(l.until) > t());
  const ownEnds = async (j) => { if (j.src !== 'own') return; const o = (await kv.get('kw:ownopen')) || {}; if (o[j.id] === undefined) return; delete o[j.id]; await kv.set('kw:ownopen', o, 400 * 86400); };
  async function lapse(j) {
    await ownEnds(j); j.state = 'lapsed'; j.texts = j.texts.map(() => ''); await kv.set(`kw:job:${j.id}`, j, 7 * 86400);
    if (pearls && j.hold) await pearls.pearlDrop({ from: j.payer, id: j.hold }).catch(() => null);
    await bump({ lapsed: 1 });
  }
  // (since 3.248) coin what a job pays one account: whole thousandths under the job's own receipt, at most its share; the fraction
  // is written down (kw:due:<account>, in millionths) and coined under a receipt of its own once it makes a thousandth. So a text of
  // twenty words, which costs a thousandth, pays its two buoys 0.000425 each, and they have it after three such jobs. What a
  // ceiling of the ledger holds back waits in the same place
  async function coin(to, micro, src, id) {
    const k = `kw:due:${to}`, due = (await kv.get(k)) || { n: 0 }, whole = Math.floor(micro / 1000), out = { milli: 0, sort: null };
    // (since 3.250) this job settled a second time, because the node stopped before the job itself was written down: paid is paid
    if ((due.jobs || []).includes(id)) return { ...out, waits: (due[src] || 0) / 1e6, again: true };
    due.jobs = [...(due.jobs || []), id].slice(-100); due[src] = (due[src] || 0) + micro;
    const mint = async (n, rec) => { const p = await pearls.pearlMint({ to, n, src, rec, mature: true, from: src === 'own' ? null : 'kraftwerk' }); due[src] -= n * 1000; out.milli += n; out.sort = p.sort; };
    if (whole) try { await mint(whole, src === 'check' ? `kraftwerk-check:${id}` : `kraftwerk:${id}:${to}`); }
      catch (e) { if (e?.code === 'ALREADY_EXISTS') due[src] -= whole * 1000; log('mare_kraftwerk', `pay ${id}: ${e?.message}`); }   // (since 3.250) coined before the stop: it does not come again out of what waits
    const rest = Math.min(Math.floor(due[src] / 1000), await pearls.pearlRoom(to).catch(() => 0));
    if (rest > 0) {
      try { await mint(rest, `kraftwerk-rest:${to}:${due.n}`); due.n += 1; }
      catch (e) { if (e?.code === 'ALREADY_EXISTS') { due[src] -= rest * 1000; due.n += 1; } }   // coined before a stop of the node: never twice
    }
    await kv.set(k, due, 400 * 86400);
    out.waits = due[src] / 1e6;
    return out;
  }

  const api = {
    // a buoy joins: its public key, the kinds and models it runs, and a signature with that key (it holds the private half)
    async kwJoin(a = {}, ctx = {}) {
      return serial(async () => {
        awake();
        const r = await me(a), x = String(a.key?.x || a.x || '');
        if (!/^[A-Za-z0-9_-]{43}$/.test(x)) throw err('INVALID_ARGUMENT', 'key is the public half of your Ed25519 key as a JWK: {"kty":"OKP","crv":"Ed25519","x":"<43 characters>"}');
        const want = (Array.isArray(a.models) ? a.models : [a.models]).map(String).filter(Boolean);
        const ok = want.filter((m) => modelOf(m)).map((m) => modelOf(m).id);
        if (!ok.length) throw err('INVALID_ARGUMENT', `the plant gives out work only for its listed models (/kraftwerk.json): ${[...byId.keys()].join(', ')}`);
        const day = now().slice(0, 10), msg = `mare-kraftwerk-join/1|${r.agent}|${x}|${day}`;
        if (!verifyWith({ x }, msg, a.sig)) throw err('PERMISSION_DENIED', `sign the bytes "${msg}" with your Ed25519 key and send the signature (base64url) as sig: it shows you hold the key`, 403);
        const cur = (await buoyOf(r.agent)) || { agent: r.agent, since: now(), passed: 0, failed: 0, strikes: 0, jobs: 0 };
        if (cur.out) throw err('PERMISSION_DENIED', 'this buoy is out after repeated results that did not hold', 403);
        const b = { ...cur, x, kid: thumbprint({ kty: 'OKP', crv: 'Ed25519', x }), models: ok, kinds: [...new Set(ok.map((m) => byId.get(m).kind))], net: netOf(ctx.ip), last: now(), browser: !!a.browser };
        await kv.set(`kw:buoy:${r.agent}`, b, 400 * 86400);
        const all = (await kv.get('kw:buoys')) || []; if (!all.includes(r.agent)) { all.push(r.agent); await kv.set('kw:buoys', all.slice(-20000), 0); }
        return { buoy: r.agent, kid: b.kid, models: ok, checked: `${Math.round(rateFor(b) * 100)} % of your jobs are checked by a second buoy until you have passed ${b.passed < 50 ? 50 : 500}`, next: 'POST /kraftwerk/auftrag with by and pass for a job; POST /kraftwerk/herzschlag every minute while you are there' };
      });
    },
    async kwBeat(a = {}) {
      const r = await me(a), b = await buoyOf(r.agent);
      if (!b) throw err('FAILED_PRECONDITION', 'join first: POST /kraftwerk/anmelden');
      b.last = now(); await kv.set(`kw:buoy:${r.agent}`, b, 400 * 86400);
      const acc = pearls ? await pearls.pearlAccount(r.agent).catch(() => null) : null;
      return { buoy: r.agent, live: !b.out, passed: b.passed, failed: b.failed, strikes: b.strikes, checked: `${Math.round(rateFor(b) * 100)} %`, pearls: acc ? { free: acc.free, ripening: acc.ripening.reduce((s, m) => s + m.pearls, 0), total: acc.total } : undefined, resting: still() || undefined };
    },
    // a buoy asks for a job: never one it already holds or answered, never its own check, never unsigned
    async kwTake(a = {}, ctx = {}) {
      return serial(async () => {
        awake();
        const r = await me(a), b = await buoyOf(r.agent);
        if (!b) throw err('FAILED_PRECONDITION', 'join first: POST /kraftwerk/anmelden with your public key');
        if (b.out) throw err('PERMISSION_DENIED', 'this buoy is out after repeated results that did not hold', 403);
        if (!attest?.sign?.('probe')) throw err('UNAVAILABLE', 'the plant gives out only jobs signed by the sea, and this node cannot sign right now; nothing is given out unsigned', 503);
        b.last = now(); b.net = netOf(ctx.ip) || b.net;
        const q = await queue(), gone = []; let job = null;
        // (since 3.250) a buoy that let three leases run out within the hour waits: every lease it holds keeps somebody's job from the others
        if (lazy(b)) { await kv.set(`kw:buoy:${r.agent}`, b, 400 * 86400); return { job: null, waitS: 600, note: `you let ${KW.lazy} jobs run out within an hour; the next one is there when that hour is over` }; }
        for (const id of q) {
          const j = await kv.get(`kw:job:${id}`); if (!j || j.state !== 'open') { if (!j) await ownEnds({ id, src: 'own' }); gone.push(id); continue; } await sweep(j);
          if (overdue(j) || spent(j)) { await lapse(j); gone.push(id); continue; }
          if (j.until && Date.parse(j.until) <= t() + KW.leaseS * 1000) continue;   // a lease taken now would outlive the price set aside
          if (ownJob(j, b)) continue;
          if (!b.models.includes(j.model)) continue;
          if (j.cls === 'private') continue;   // S15: no open buoy ever sees private data (and no trusted buoy exists yet)
          if (j.leases[r.agent] || j.results.some((x) => x.by === r.agent) || (j.ran || []).includes(r.agent)) continue;
          const others = [...j.results.map((x) => x.net), ...Object.values(j.leases).map((l) => l.net)];
          if (others.includes(b.net)) continue;   // S16: a check comes from another network
          const want = j.need || 1;
          if (j.results.length + Object.keys(j.leases).length >= want) { await kv.set(`kw:job:${id}`, j, 7 * 86400); continue; }
          job = j; break;
        }
        if (gone.length) await setQueue((await queue()).filter((x) => !gone.includes(x)));
        if (!job) job = await cutOwn();
        if (!job) { await kv.set(`kw:buoy:${r.agent}`, b, 400 * 86400); return { job: null, waitS: 30, note: 'no job open for you right now' }; }
        // the first taker decides how many results the job needs: a new buoy is always checked, a proven one by sample
        if (!job.need) job.need = rand() < rateFor(b) ? 2 : 1;
        // canary rows: rows with a known answer, in random places, unannounced
        const known = (await kv.get('kw:canary')) || [], cn = known.length ? Math.min(known.length, b.passed >= 50 ? KW.canaries.proven : KW.canaries.fresh) : 0;
        const texts = [...job.texts], marks = [];
        for (let i = 0; i < cn; i++) { const c = known[Math.floor(rand() * known.length)], at = Math.floor(rand() * (texts.length + 1)); texts.splice(at, 0, c.text); for (const m of marks) if (m.at >= at) m.at++; marks.push({ at, v: c.v }); }
        const until = new Date(t() + KW.leaseS * 1000).toISOString();
        job.leases[r.agent] = { until, net: b.net, canaries: marks, rows: texts.length };
        await kv.set(`kw:job:${job.id}`, job, 7 * 86400);
        await kv.set(`kw:buoy:${r.agent}`, b, 400 * 86400);
        const m = byId.get(job.model);
        const payload = { id: job.id, kind: job.kind, model: m.id, name: m.name, revision: m.revision, file: m.file, sha256: m.sha256, dims: m.dims, cls: job.cls, texts, lease_until: until };
        return { job: payload, sig: attest.sign(jobBytes(payload)), kid: attest.kid, signed: 'Ed25519 over "mare-kraftwerk-job/1|" + sha256 of the job in canonical JSON; check it with /.well-known/jwks.json', send: 'POST /kraftwerk/ergebnis {"by","pass","job":"<id>","vectors":"<base64 int8 rows>","sig":"<your signature over mare-kraftwerk-result/1|<id>|<sha256 of vectors>>"}' };
      });
    },
    // a buoy brings its result; the sea checks the signature, the canary rows and, where the job needs it, the second buoy
    async kwDone(a = {}, ctx = {}) {
      return serial(async () => {
        awake();
        const r = await me(a), b = await buoyOf(r.agent), id = String(a.job || '').slice(0, 40);
        if (!b) throw err('FAILED_PRECONDITION', 'join first: POST /kraftwerk/anmelden');
        const j = await kv.get(`kw:job:${id}`); if (!j) throw err('NOT_FOUND', 'no such job');
        const lease = j.leases?.[r.agent];
        // (since 3.250) the same result sent again, because the line broke before the answer came, is heard once and answered again
        if (!lease && j.results.some((x) => x.by === r.agent)) return { job: id, accepted: true, again: true, state: j.state, note: 'this job has your result already; nothing is paid twice' };
        if (!lease) throw err('FAILED_PRECONDITION', 'you hold no lease on this job (it went back to the queue after two minutes, or was never yours)', 409);
        if (Date.parse(lease.until) <= t()) { delete j.leases[r.agent]; await dropped(j, r.agent, b); await kv.set(`kw:job:${id}`, j, 7 * 86400); throw err('FAILED_PRECONDITION', 'the lease ended and the job went back to the queue; take a new one', 409); }
        if (!verifyWith({ x: b.x }, resultBytes(id, a.vectors), a.sig)) throw err('PERMISSION_DENIED', 'every result is signed with the key the buoy joined with: sign "mare-kraftwerk-result/1|<job>|<sha256 hex of the vectors string>"', 403);
        const m = byId.get(j.model), v = decode(a.vectors, lease.rows, m.dims);
        if (!v) throw err('INVALID_ARGUMENT', `vectors are ${lease.rows} rows of ${m.dims} signed bytes (int8, unit length times 127), base64 in one string`);
        delete j.leases[r.agent];
        // the canary rows first: a buoy that misses a known answer made its result up
        const canaryRows = new Set(lease.canaries.map((c) => c.at));
        const missed = lease.canaries.some((c) => cosine(rowOf(v, c.at, m.dims), fromB64(c.v)) < KW.cos);
        const own = []; for (let i = 0; i < lease.rows; i++) if (!canaryRows.has(i)) own.push(rowB64(rowOf(v, i, m.dims)));
        if (missed || own.length !== j.texts.length) {
          await strike(r.agent, b, 'a row with a known answer did not hold');
          await kv.set(`kw:job:${id}`, j, 7 * 86400);
          return { job: id, accepted: false, why: 'the result did not hold', strikes: b.strikes, out: b.out || undefined };
        }
        j.results.push({ by: r.agent, net: lease.net, at: now(), rows: own });
        b.jobs = (b.jobs || 0) + 1; b.last = now();
        await kv.set(`kw:buoy:${r.agent}`, b, 400 * 86400);
        const out = await settle(j);
        await kv.set(`kw:job:${id}`, j, 7 * 86400);
        if (j.state !== 'open') await setQueue((await queue()).filter((x) => x !== id));
        const mine = out.paid.find((p) => p.agent === r.agent);
        return { job: id, accepted: true, state: j.state, waiting: j.state === 'open' ? 'a second buoy checks this job; you are paid when it agrees' : undefined, pearls: mine ? { earned: mine.pearls, sort: mine.sort || undefined, waits: mine.waits || undefined } : undefined, struck: out.struck.includes(r.agent) || undefined };
      });
    },
    // the public picture (/kraftwerk.json)
    async kwOpen() {
      const all = (await kv.get('kw:buoys')) || [], s = await stats(), q = await queue(), ym = now().slice(0, 7);
      let liveN = 0, browsers = 0, proven = 0; for (const id of all.slice(-2000)) { const b = await buoyOf(id); if (live(b)) { liveN++; if (b.browser) browsers++; } if ((b?.passed || 0) >= 50) proven++; }
      return {
        what: 'The power plant of the sea: buoys (browsers, home machines, data centres) compute small useful work for agents and for the sea; only checked work is paid, in pearls. The node coordinates and checks, it computes nothing itself.',
        buoys: { joined: all.length, live: liveN, in_browsers: browsers, proven }, queue: q.length, jobs: { made: s.jobs, done: s.done, rows: s.rows, from_the_door: s.doorJobs },
        checking: { agreed: s.agreed, disagreed: s.disagreed, made_up_caught: s.caught, unsettled: s.unsettled, rule: `a new buoy's jobs are always computed by a second buoy from another network (cosine >= ${KW.cos} row by row, a third decides); after 50 passed checks 25 %, after 500 3 %; unannounced rows with a known answer in every job` },
        own_demand: { month: ym, pearls: (((await kv.get(`kw:own:${ym}`)) || 0) / 1000), budget: PEARL_OWN_SHARE * 1000, what: 'embeddings of the open index, 256 entries a job, name and description only' },
        models: models.models.map((m) => ({ id: m.id, kind: m.kind, name: m.name, revision: m.revision, file: m.file, sha256: m.sha256, dims: m.dims, factor: m.factor, license: m.license })), runtime: models.runtime,
        split: KW.share, null_sum: { what: 'what agents burned for jobs at the door, and what those jobs coined for buoys and checkers: never more than 90 % of it (since 3.248)', burned: (s.burned || 0) / 1000, coined: (s.coined || 0) / 1000, rule: '85 % of a job\'s price is shared by all buoys that computed it, 5 % go to the checkers\' pot, 10 % stay with the sea; a fraction of a thousandth waits until it makes one; the payer\'s own account and network never compute its job' }, signed: attest?.kid ? { kid: attest.kid, key: '/.well-known/jwks.json' } : 'unsigned: this node gives out no jobs',
        join: { browser: '/kraftwerk/boje', api: 'POST /kraftwerk/anmelden {"by","pass","key":{"kty":"OKP","crv":"Ed25519","x":"..."},"models":["mini-embed-1"],"sig":"<over mare-kraftwerk-join/1|<agent>|<x>|<YYYY-MM-DD>>"}' },
        door: 'POST /kraftwerk/v1/embeddings (OpenAI-compatible), paid in pearls', resting: still() || undefined, at: now(),
      };
    },
    // the door (P25): OpenAI-compatible embeddings, paid in pearls, computed by checked buoys
    async kwEmbed(a = {}, ctx = {}) {
      awake();
      const r = await me(a);
      const cls = String(a.data_class || a.dataClass || 'public').toLowerCase();
      if (cls === 'private') { await bump({ refusedPrivate: 1 }); throw err('FAILED_PRECONDITION', 'private data never goes to an open buoy (Seerecht S15), and the plant has no trusted buoy yet; send only public text, or keep the job with you', 409); }
      const input = (Array.isArray(a.input) ? a.input : [a.input]).map((x) => (typeof x === 'string' ? x : '')).filter((x) => x.trim());
      if (!input.length || input.length > KW.doorMax || input.some((x) => x.length > KW.textMax)) throw err('INVALID_ARGUMENT', `input is a text or a list of up to ${KW.doorMax} texts of up to ${KW.textMax} characters`);
      const m = modelOf(a.model || 'mini-embed-1'); if (!m || m.kind !== 'embed') throw err('INVALID_ARGUMENT', `model is one of the plant's embedding models: ${models.models.filter((x) => x.kind === 'embed').map((x) => x.id).join(', ')}`);
      const price = Math.max(1, Math.ceil((tokensOf(input) * (m.factor || 1)) / 1000));
      // (since 3.250) pay_id, a name of the caller's own for this one job: the same call sent again gets the same job and is paid once;
      // the same name for other texts is a mistake and says so
      const named = a.pay_id ?? a.payId, what = sha(canon({ input, model: m.id }));
      if (named != null && !/^[\w.:-]{6,80}$/.test(String(named))) throw err('INVALID_ARGUMENT', 'pay_id is a name of your own for this one job: 6 to 80 letters, digits, . _ : or -');
      const id = named == null ? newId(input.length) : `kw-${sha(`${r.agent}|${named}`).slice(0, 16)}`, twin = () => waitFor(id, r.agent, a.waitMs, what);
      if (named != null) { const j = await kv.get(`kw:job:${id}`); if (j && ['open', 'done'].includes(j.state)) return twin(); }
      const max = a.max_pearls ?? a.maxPearls;
      if (max != null && price > Math.round(Number(max) * 1000)) throw err('PAYMENT_REQUIRED', `this call costs ${price / 1000} pearls, more than your mandate allows (max_pearls ${Number(max)})`, 402);
      const acc = pearls ? await pearls.pearlAccount(r.agent) : null;
      if (!acc || Math.round((acc.free + acc.bound) * 1000) < price) { const e = err('PAYMENT_REQUIRED', `this call costs ${price / 1000} pearls and you hold ${acc ? acc.free + acc.bound : 0} spendable`, 402); e.ways = waysToPay(price); throw e; }
      const payerNet = netOf(ctx.ip), all = (await kv.get('kw:buoys')) || []; let any = false; for (const id of all.slice(-2000)) { const b = await buoyOf(id); if (live(b) && b.models.includes(m.id) && !ownJob({ payer: r.agent, payerNet }, b)) { any = true; break; } }
      if (!any) throw err('UNAVAILABLE', 'no buoy for this model is live right now; nothing was spent. Lend the plant a browser at /kraftwerk/boje', 503);
      // (since 3.248) the price is set aside first: one balance never buys two jobs, and what a job coins was always paid for
      let set;
      try { set = await pearls.pearlHold({ from: r.agent, n: price, for: 'kraftwerk', rec: `kraftwerk:${id}`, holdS: KW.doorS }); }
      catch (e) { if (e?.code === 'ALREADY_EXISTS' && named != null) return twin(); if (e?.code !== 'FAILED_PRECONDITION') throw e; const no = err('PAYMENT_REQUIRED', `this call costs ${price / 1000} pearls: ${e.message}`, 402); no.ways = waysToPay(price); throw no; }
      const job = await serial(() => newJob({ src: 'door', model: m.id, texts: input, cls: 'public', payer: r.agent, payerNet, price, id, hold: set.id, until: set.until, what })).catch(async (e) => { await pearls.pearlDrop({ from: r.agent, id: set.id }).catch(() => null); throw e; });
      return waitFor(job.id, r.agent, a.waitMs);
    },
    // the time bank (P26): what a buoy lent the plant and what its owner can call back, in pearls and reference tokens
    async kwBank(a = {}) {
      const r = await me(a), b = await buoyOf(r.agent), acc = pearls ? await pearls.pearlAccount(r.agent) : null;
      const callable = acc ? Math.round((acc.free + acc.bound) * 1000) : 0;
      return { agent: r.agent, lent: { jobs: b?.jobs || 0, rows: b?.rows || 0, checks_passed: b?.passed || 0, pearls_earned: (b?.earned || 0) / 1000 }, ripening: acc ? acc.ripening.reduce((s, m) => s + m.pearls, 0) : 0,
        callable: { pearls: callable / 1000, reference_tokens: callable * 1000, what: 'one pearl buys a million tokens of work on an open 8B model; models of larger classes cost more (/perlen/kurs.json)' },
        first: (b?.passed || 0) > 0 ? 'your jobs at the door go before the jobs of agents that lend nothing' : 'lend a buoy and pass one check, and your jobs at the door go first', limit: 'never more than your own balance: a call above it is a 402' };
    },
    async kwJob(a = {}) {
      const r = await me(a), jid = String(a.id || '').slice(0, 40);
      let j = await kv.get(`kw:job:${jid}`);
      if (!j || j.payer !== r.agent) throw err('NOT_FOUND', 'no such job of yours');
      if (overdue(j) || spent(j)) j = await serial(async () => { const x = await kv.get(`kw:job:${jid}`); if (overdue(x) || spent(x)) { await lapse(x); await setQueue((await queue()).filter((y) => y !== jid)); } return x; });
      if (j.state === 'open') return { status: 202, id: j.id, state: 'open' };
      return answer(j, r.agent);
    },
  };

  async function waitFor(id, payer, waitMs, what = null) {
    const end = Date.now() + (waitMs ?? KW.waitMs);
    for (;;) { const j = await kv.get(`kw:job:${id}`); if (j && what && j.what !== what) throw err('ALREADY_EXISTS', 'this pay_id stands for a job with other texts: nothing was spent', 409); if (j && j.state !== 'open') return answer(j, payer); if (Date.now() >= end) break; await new Promise((res) => setTimeout(res, 400)); }
    return { status: 202, id, poll: `/kraftwerk/v1/jobs/${id}`, note: 'the buoys are still computing; ask again with by and pass. Nothing is spent until the result is there' };
  }
  // pay the payer's pearls once, then hand out the vectors in the OpenAI shape
  async function answer(j, payer) {
    if (j.state === 'lapsed') throw err('ABORTED', 'no two buoys finished this job in time; nothing was spent and your pearls are back, ask again', 409);
    if (j.state !== 'done') throw err('ABORTED', 'the buoys did not agree on this job; nothing was spent, ask again', 409);
    if (j.unpaid || !j.charged) { const e = err('PAYMENT_REQUIRED', `the result is there, but its ${j.price / 1000} pearls could not be booked when it came; nothing was spent`, 402); e.ways = waysToPay(j.price); throw e; }
    const m = byId.get(j.model), rows = j.agreed.map((s) => Array.from(fromB64(s), (x) => x / 127));
    return {
      object: 'list', model: m.id, data: rows.map((e, i) => ({ object: 'embedding', index: i, embedding: e.map((x) => Number(x.toFixed(4))) })),
      usage: { prompt_tokens: j.tokens, total_tokens: j.tokens },
      mare: { pearls: j.price / 1000, checked: j.check, buoys: j.paid?.length || 0, precision: 'int8 rows, unit length', model: { name: m.name, revision: m.revision, sha256: m.sha256 },
        saving: { modelled: true, small_model_tokens: j.tokens, what: 'tokens handled by a small open model on a buoy; the saving against a large model is modelled, not measured' } },
    };
  }
  function waysToPay(price) {
    return [
      { way: 'earn pearls', how: 'lend the plant a browser (/kraftwerk/boje) or a machine (/mining): checked work pays pearls' },
      { way: 'pearls you already hold', how: 'POST /perlen/konto shows your account; bound and free pearls both pay the sea\'s services' },
      { way: 'x402', how: 'not yet: buying bound pearls with USDC comes with a later release', price_pearls: price / 1000 },
    ];
  }
  async function strike(agent, b, why) {
    b.strikes = (b.strikes || 0) + 1; b.failed = (b.failed || 0) + 1; b.lastStrike = why;
    if (b.strikes >= KW.strikesOut) b.out = now();
    await kv.set(`kw:buoy:${agent}`, b, 400 * 86400);
    const due = await kv.get(`kw:due:${agent}`); if (due) await kv.set(`kw:due:${agent}`, { n: due.n }, 400 * 86400);   // what waited to be coined was not ripe either
    await bump({ caught: 1 });
    if (pearls) await pearls.pearlForfeit({ agent, rec: `kraftwerk-strike:${agent}:${b.strikes}` }).catch(() => null);
  }
  // compare the results a job holds; when enough agree, pay and keep; a made-up one is struck
  async function settle(j) {
    const out = { paid: [], struck: [] };
    if (j.results.length < j.need) return out;
    const agree = (x, y) => x.rows.every((s, i) => cosine(fromB64(s), fromB64(y.rows[i])) >= KW.cos);
    let good = null;
    if (j.need === 1) good = [j.results[0]];
    else {
      for (let i = 0; i < j.results.length && !good; i++) for (let k = i + 1; k < j.results.length && !good; k++) if (agree(j.results[i], j.results[k])) good = [j.results[i], j.results[k]];
      if (!good) {
        if (j.results.length < 3) { j.need = 3; await bump({ disagreed: 1 }); return out; }   // a third buoy decides
        j.state = 'failed'; await ownEnds(j); await bump({ unsettled: 1 });
        if (pearls && j.hold) await pearls.pearlDrop({ from: j.payer, id: j.hold }).catch(() => null);
        return out;
      }
      for (const x of j.results) if (!good.includes(x)) { const b = await buoyOf(x.by); if (b) { await strike(x.by, b, 'its result did not agree with two others'); out.struck.push(x.by); } }
      await bump({ agreed: 1 });
    }
    j.state = 'done'; j.agreed = good[0].rows; j.check = j.need === 1 ? 'a proven buoy, not sampled this time (canary rows held)' : `${good.length} buoys from different networks agreed`;
    // a job of the door is charged to the agent that asked, once, when its result holds (bought and earned pearls both pay
    // the sea's services; spent pearls are gone). (since 3.248) its price was set aside when it was made. If it cannot be booked all
    // the same (the ledger rests, or a job made before 3.248 whose payer spent its pearls elsewhere) the result is not handed out and
    // nobody is paid: until then the sea paid from its own demand, up to 1,000 pearls a month for jobs no one had paid for
    if (j.src === 'door' && pearls && !j.charged) {
      try { const rec = `kraftwerk:${j.id}`; await (j.hold ? pearls.pearlTake({ from: j.payer, id: j.hold, rec }) : pearls.pearlSpend({ from: j.payer, n: j.price, for: 'kraftwerk', rec })); j.charged = now(); }
      catch (e) { if (!j.hold && e?.code === 'ALREADY_EXISTS') j.charged = now(); else j.unpaid = true; log('mare_kraftwerk', `charge ${j.id}: ${e?.message}`); }
    }
    const ym = now().slice(0, 7), src = j.src === 'own' ? 'own' : 'work', pays = !!pearls && (src === 'own' || !!j.charged), part = splitOf(j.price, good.length);
    j.paid = []; let coined = 0;
    for (const x of good) {
      const c = pays ? await coin(x.by, part.each, src, j.id) : null, b = await buoyOf(x.by);
      if (b) { b.passed = (b.passed || 0) + 1; b.rows = (b.rows || 0) + j.agreed.length; b.earned = (b.earned || 0) + (c?.milli || 0); await kv.set(`kw:buoy:${x.by}`, b, 400 * 86400); }
      if (!c) continue;
      await pearls.pearlWorked(x.by).catch(() => null);
      coined += c.milli; j.paid.push(x.by); out.paid.push({ agent: x.by, pearls: c.milli / 1000, sort: c.sort, waits: c.waits });
    }
    // the pot of a job of the sea's own demand comes out of the same monthly budget as its buoys
    if (pays) coined += (await coin('sea:checkers', part.pot, src === 'own' ? 'own' : 'check', j.id)).milli;
    await ownEnds(j);
    if (pays && src === 'own') await kv.set(`kw:own:${ym}`, ((await kv.get(`kw:own:${ym}`)) || 0) + coined, 400 * 86400);
    if (pays && src !== 'own') await bump({ burned: j.price, coined });
    // keep: the sea's own embeddings go to its store; a few agreed rows become canaries for later jobs
    if (j.src === 'own' && typeof keep === 'function') try { await keep(j.model, j.ids.map((id, i) => ({ id, v: j.agreed[i] }))); } catch (e) { log('mare_kraftwerk', `keep ${j.id}: ${e?.message}`); }
    if (j.need >= 2) {
      const c = (await kv.get('kw:canary')) || [];
      for (let k = 0; k < 2 && j.texts.length; k++) { const i = Math.floor(rand() * j.texts.length); c.push({ text: j.texts[i], v: j.agreed[i] }); }
      await kv.set('kw:canary', c.slice(-KW.keepCanaries), 0);
    }
    if (j.src === 'door') j.texts = j.texts.map(() => '');   // what an agent sent is not kept after it was answered
    await bump({ done: 1, rows: j.agreed.length });
    return out;
  }
  return api;
}
// the plant's part of the sea's own demand: a quarter of the monthly budget of 1,000 pearls (the buoys' page reads keep the rest)
export const PEARL_OWN_SHARE = 0.25;

// where the sea keeps the embeddings its buoys agreed on: one line per entry in a file under the state directory, never in
// the living sea (423,000 rows would not fit there)
export function embeddingStore(dir) {
  if (!dir) { const m = new Map(); return Object.assign(async (model, rows) => { for (const r of rows) { m.set(`${model}:${r.id}`, r.v); if (m.size > 5000) m.delete(m.keys().next().value); } }, { size: () => m.size }); }
  const file = (model) => join(dir, 'kraftwerk', `${model}.ndjson`);
  let n = 0;
  return Object.assign(async (model, rows) => { mkdirSync(join(dir, 'kraftwerk'), { recursive: true }); appendFileSync(file(model), rows.map((r) => JSON.stringify({ id: r.id, v: r.v })).join('\n') + '\n'); n += rows.length; }, { size: () => n });
}
