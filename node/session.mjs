// Mare Liberum · one call, one key (since 3.78): the session of an agent that comes without a wallet
// An agent that arrives without an account, a wallet or a person to ask gets everything it needs from one call:
//   open     POST /session (no body needed) answers 201 with a key mls_ and 192 random bits (base64url), shown once. The sea
//            keeps only its SHA-256; the first 24 hex of it are the session's public id. The key carries probe calls (200 since 3.103, 20 before; for
//            7 days) for the paid doors that answer one task each: /x402/deal, /x402/check, /x402/read and POST /route.
//   use      Authorization: Bearer mls_… (or x-sea-session: mls_…) on one of those doors, sent without a payment: one probe
//            call is taken before the work and given back when the work brought nothing (no product, no site, no page, no
//            path), as the paid doors charge only for a result. A payment sent with the key wins: the key is not looked at.
//   empty    with no probe call left the door answers as it always does without a payment: 402 with its x402 terms, so an
//            agent with a wallet pays on; the answer says how many calls are left (x-sea-session-left: 0).
//   bookmark GET /session/<id>: what is left, until when, the last calls (door and time only), the callback's state. No key
//            needed and none shown: the id is the bookmark, the key stays the secret. GET /session with the key: the same.
//   callback callback_url (https, a public host by name, port 443) is kept with the session and never called by this release:
//            nothing is sent anywhere before the host has proved it wants the calls (a later release, the broadcast).
//   limits   per session 30 calls a minute (429 with Retry-After and the batch door); per network 10 new sessions a UTC day;
//            the whole sea gives at most 2,000 probe calls a UTC day (then the doors answer 402 until the next UTC day).
//   errors   401 a key the sea does not know or cannot read; 410 a key past its 30 days, with the alternatives; 429 with
//            Retry-After; 501 for a method /session does not have, with the call that does it.
//   supply   (since 3.81) every answer to a call with a key says calls_left and calls_used (take, back and refusals give both);
//            at 3 and at 0 calls left the door adds way_out: the rest filled up again for 0.02 USDC, the same key
//   topup    (since 3.81) topup(h, sale): the probe calls back to 20 for 7 more days and the key 30 more days, the same key and
//            id; only after a payment the till took (POST /route?a=topup), never twice for one sale; the key's paid days are
//            counted (session:paid:<day>, each key once a day) for the open numbers
//   grace    (since 3.82) a key whose probe calls are spent gets one taste at the route before the 402: grace(h) marks it once
//            for this round of probe calls (a topup starts a new round); the door then answers 200 with the first 3 paths
//   counts   (since 3.83) per UTC day the keys given (session:open), the keys whose first door was that day (session:used) and
//            the keys that paid that day (session:paid: a topup, or a paid door with the key sent along), each key once a day
//   callback (since 3.83) kept with the key (given at the start or with a topup) and called once: one POST at the first payment
//            of the key (its id, calls_left, the next step; never the key), 2 s, never again, never waited for; the bookmark
//            says when and how it went
//   never    a key in clear anywhere (state, books, logs, answers after the first); a probe call spent twice or for nothing;
//            money: probe calls are no sale, the till's books stay as they are; a second call to a callback.
//   seat     (since 4.0, node/seat.mjs) grant(h, seat): a payment Stripe confirmed gives the key a seat: 30 days and 5,000 paths of
//            the paid doors. While the seat runs, take() counts its paths, never the probe calls and never the sea's probe budget;
//            past the 5,000 the doors go on answering and each path is counted as overage (seat:over:<day>, seat:over:all) at
//            0.01 USD, owed and shown apart on /treasury, never booked as money. back() gives a path back as it gives a probe call.
//            A paid key the sea has no line for (a payment that came without a key) gets a line of its own.
// The state lives in the node's state (session:…), like the reader credit (node/credit.mjs): no table, no migration. The
// count of new sessions per network lies under an HMAC of the network with a key of the day (as the toll's accounts do).
import { createHash, createHmac, hkdfSync, randomBytes } from 'node:crypto';
import { SEAT, CREDIT } from './pricing.mjs';

// (since 3.103) a new key carries 200 probe calls (20 before): enough to reach the first payment, not only to look. A topup fills
// up 20 for the price of one route, as before; the sea's probe calls of a day grow with the keys (20,000)
// (since 3.144, the order "Kasse ohne Wallet", block 2) 40 free calls a key (200 from 3.103): from the 30th used every answer names the
// 0.05 offer (node/core.mjs priceHeaderOf), so every agent that uses its key sees a price the same day
// (since 3.248) a key with 10,000 calls or more in its seat carries a fleet of up to 100 agents: 600 calls a minute, not 30
export const SESSION = Object.freeze({ prefix: 'mls_', probe: 40, topup: 20, probeDays: 7, days: 30, perMinute: 30, perMinutePaid: 120, fleetPaths: 10_000, perMinuteFleet: 600, perNetDay: 10, probeDay: 20_000, last: 10 });
export const SESSION_RE = /^mls_[A-Za-z0-9_-]{32}$/;
export const SESSION_DOORS = Object.freeze(['deal', 'check', 'read', 'route', 'pack', 'answer', 'claims', 'seller', 'preflight', 'package', 'domain', 'up', 'supplier', 'page', 'search', 'research', 'law', 'rfc', 'error', 'tool', 'site', 'shop', 'work']); // (the last since 29 December 2026: node/cents.mjs, node/wide.mjs)
export const SESSION_EXPOSE = 'x-sea-session-left,x-sea-session';
const DAY = 86_400, ID_RE = /^[0-9a-f]{24}$/;
export const sessionHash = (key) => createHash('sha256').update(String(key)).digest('hex');
const idOf = (h) => String(h).slice(0, 24);
const dayOf = (t) => new Date(t).toISOString().slice(0, 10);
const untilDay = (t) => Math.max(1, Math.ceil((Date.parse(`${dayOf(t)}T00:00:00Z`) + DAY * 1000 - t) / 1000));

// the key a request carries: x-sea-session, else an Authorization whose bearer starts with mls_. Any other Authorization (a
// Firecrawl key, the reader credit mlc_) is not this module's. → null (no key) · { bad } (a key of the wrong form) · { h, id }
export function sessionOf(headers) {
  const own = headers?.get?.('x-sea-session'), auth = headers?.get?.('authorization');
  let raw = own != null ? String(own).trim() : null;
  if (raw == null && auth != null) { const m = /^Bearer\s+(mls_\S*|\{.*\})\s*$/i.exec(String(auth).trim()); if (m) raw = m[1]; }
  // (since 4.1) GET /session?as=key answers JSON; a shell that kept the whole answer (KEY=$(curl -s …?as=key)) sends that JSON:
  // its field key is the key
  if (raw != null && raw.startsWith('{')) { const m = /"key"\s*:\s*"(mls_[A-Za-z0-9_-]{32})"/.exec(raw); raw = m ? m[1] : raw; }
  if (raw == null || raw === '') return null;
  if (!SESSION_RE.test(raw)) return { bad: 'the session key could not be read: it is mls_ and 32 characters of base64url, as POST /session gave it' };
  const h = sessionHash(raw);
  return { h, id: idOf(h) };
}

// (since 4.1) the key itself as the request carries it (x-sea-session or Bearer, also inside the JSON of the key answer), or null
export function rawKeyOf(headers) {
  const own = headers?.get?.('x-sea-session'), auth = headers?.get?.('authorization');
  const s = own != null ? String(own) : auth != null ? String(auth).replace(/^Bearer\s+/i, '') : '';
  const m = /(mls_[A-Za-z0-9_-]{32})(?![A-Za-z0-9_-])/.exec(s); return m ? m[1] : null;
}
// a callback the sea may keep: https, a public host by name (no address, no local names), port 443, no user or password
const LOCAL = /(^|\.)(localhost|local|localdomain|internal|intranet|lan|home|corp|private|arpa|test|invalid|onion)$/i;
export function callbackOf(raw) {
  if (raw == null || raw === '') return null;
  const s = String(raw).trim();
  if (s.length > 300) return { bad: 'callback_url is longer than 300 characters' };
  let u; try { u = new URL(s); } catch { return { bad: 'callback_url is not an address' }; }
  if (u.protocol !== 'https:') return { bad: 'callback_url must use https' };
  if (u.username || u.password) return { bad: 'callback_url may not carry a user or password' };
  if (u.port && u.port !== '443') return { bad: 'callback_url must use the port of https (443)' };
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[') || host.includes(':')) return { bad: 'callback_url must name a host, not an address' };
  if (!host.includes('.') || LOCAL.test(host) || host.length > 253 || !/^[a-z0-9.-]+$/.test(host) || host.split('.').some((l) => !l || l.length > 63 || l.startsWith('-') || l.endsWith('-'))) return { bad: 'callback_url must name a public host' };
  u.hash = '';
  return { url: u.toString(), host };
}
// what an agent may call itself: letters, digits and a few signs, 60 at most; anything else is dropped
const agentOf = (v) => { const s = String(v ?? '').replace(/[^A-Za-z0-9 ._/()+:-]/g, '').trim().slice(0, 60); return s || null; };

// (since 3.248) calls on credit that rest past their due day stay the key's: what is bought on invoice meanwhile joins them, a payment opens a
// seat of its own and lays them aside (rest), and the paid invoice brings them back (before: the new seat took their place for good)
const joined = (a, b) => (b ? { ...a, paths: a.paths + b.paths, used: a.used + b.used, over: (a.over || 0) + (b.over || 0), until: a.until > b.until ? a.until : b.until } : a);
// (since 4.0) the state of a key's seat: none (no seat or one that ended), active, overage (past its paths, still answering)
// (since 4.1) a seat on credit runs while its open credit is not due: past its due day unpaid it drops to none
const seatLive = (seat, t) => !!seat && Date.parse(seat.until) > t && !(seat.due && Date.parse(seat.due) <= t);
export const seatStateOf = (seat, t = Date.now()) => (!seatLive(seat, t) ? 'none' : seat.used > seat.paths ? 'overage' : 'active');
const seatDoc = (seat, t) => (seat ? { id: seat.id, state: seatStateOf(seat, t), paths: seat.paths, used: seat.used, left: Math.max(0, seat.paths - seat.used), overage_paths: seat.over || 0, from: seat.at, until: seat.until, ...(seat.due ? { credit_due: seat.due } : {}) } : null);

// a key somebody has paid for: a purchase that was settled, a call paid over x402 with the key sent along, a credit that was paid
export const trusted = (rec) => !!rec && (!!rec.paidAt || (rec.seats || []).some((x) => x.sale && !/^adv:/.test(x.sale)) || (rec.credits || []).some((c) => c.status === 'paid'));
const tasted = (rec) => !trusted(rec) && (rec.seats || []).some((x) => /^adv:/.test(x.sale || ''));
export const courtesyOf = (paths) => Math.max(20, Math.floor(paths * 0.02));
export function createSessions({ kv, now = () => Date.now(), secret = randomBytes(32) }) {
  const chains = new Map(), dayKeys = new Map();
  // the network is never written down: its count of new sessions lies under an HMAC of the network with a key of the day
  const dayKey = (day) => { let k = dayKeys.get(day); if (!k) { k = Buffer.from(hkdfSync('sha256', secret, 'mare-session-v1', day, 32)); dayKeys.set(day, k); if (dayKeys.size > 8) dayKeys.delete(dayKeys.keys().next().value); } return k; };
  const netOf = (day, net) => createHmac('sha256', dayKey(day)).update(String(net)).digest('hex').slice(0, 24);
  // one after the other per key: two calls with the same key never both take the last probe call
  const serial = (k, fn) => { const prev = chains.get(k) || Promise.resolve(); const run = prev.then(fn, fn); const tail = run.then(() => {}, () => {}); chains.set(k, tail); tail.then(() => { if (chains.get(k) === tail) chains.delete(k); }); return run; };
  const R = (id) => `session:${id}`, ttlOf = (rec) => Math.max(DAY, Math.ceil((Date.parse(rec.until) - now()) / 1000) + DAY);
  const count = (k, d, ttl) => serial(k, async () => { const n = Math.max(0, (Number(await kv.get(k)) || 0) + d); await kv.set(k, n, ttl); return n; });
  // (since 3.262) what was bought is on the disk before anybody is told so (node/journal.mjs setNow): until 3.261 a crash within the next second could
  // take a confirmed purchase away again. And the mark of a purchase stands under its own name: the key keeps its last twenty, so the first payment of a
  // key that bought twenty-one times could be handed in a second time and was given again
  const firm = async (k, v, ttl) => { if (typeof kv.setNow === 'function' && kv.setNow(k, v, ttl) !== false) return; await kv.set(k, v, ttl); };
  const SOLD = (id, mark) => `session:sale:${id}:${createHash('sha256').update(mark).digest('hex').slice(0, 32)}`, sold = async (id, mark, list) => { if (!mark) return false; if ((list || []).some((x) => x.sale === mark)) return true; return !!(await kv.get(SOLD(id, mark))); };
  const state = (rec, t = now()) => (!rec ? 'unknown' : Date.parse(rec.until) <= t ? 'expired' : 'ok');
  const doc = (rec, t = now()) => ({
    id: rec.id, opened: rec.at, expires: rec.until, state: state(rec, t),
    probe: { calls: rec.probe.n, left: Date.parse(rec.probe.until) <= t ? 0 : rec.probe.left, until: rec.probe.until, doors: SESSION_DOORS },
    calls: rec.calls, ...(rec.probes ? { probes: rec.probes } : {}), last: rec.last.map((c) => ({ door: c.door, at: c.at, ...(c.back ? { given_back: true } : {}) })),
    ...(rec.topups?.length ? { topups: rec.topups.map((x) => ({ at: x.at, status: x.status })) } : {}),
    seat: seatDoc(rec.seat, t),
    ...(rec.agent ? { agent: rec.agent } : {}), ...(rec.found?.micro >= 1000 ? { found: { micro: rec.found.micro, n: rec.found.n } } : {}),
    callback: rec.cb ? { host: rec.cb.host, state: rec.cb.called ? `called once at ${rec.cb.called.at}: ${rec.cb.called.state}` : 'kept: called once, at the first payment of this key' } : null,
  });
  return {
    // a new session: { key, id, doc } or { refuse: { status, retry, message } }
    // (since 3.106) a partner's sub-key (node/shop.mjs): its own count per partner (perNetDay) and no probe calls of its own (probe)
    async open({ net = 'unknown', callback = null, agent = null, perNetDay = SESSION.perNetDay, probe: probeN = SESSION.probe } = {}) {
      const t = now(), day = dayOf(t);
      const cb = callbackOf(callback); if (cb?.bad) return { refuse: { status: 422, message: cb.bad } };
      const nk = `session:net:${day}:${netOf(day, net)}`;
      const n = await count(nk, 1, 2 * DAY);
      if (n > perNetDay) { await count(nk, -1, 2 * DAY); return { refuse: { status: 429, retry: untilDay(t), message: `this network opened ${perNetDay} sessions today (UTC); the next can be opened tomorrow. A key lasts ${SESSION.days} days: keep the one you have` } }; }
      const given = Number(await kv.get(`session:probe:${day}`)) || 0;
      const key = `${SESSION.prefix}${randomBytes(24).toString('base64url')}`, h = sessionHash(key), id = idOf(h);
      const probe = Number.isSafeInteger(probeN) && probeN >= 0 ? probeN : SESSION.probe;
      const rec = { v: 1, h, id, at: new Date(t).toISOString(), until: new Date(t + SESSION.days * DAY * 1000).toISOString(), probe: { n: probe, left: probe, until: new Date(t + SESSION.probeDays * DAY * 1000).toISOString() }, calls: 0, last: [], rate: { m: 0, n: 0 }, ...(agentOf(agent) ? { agent: agentOf(agent) } : {}), ...(cb ? { cb: { url: cb.url, host: cb.host, at: new Date(t).toISOString() } } : {}) };
      await serial(id, () => kv.set(R(id), rec, ttlOf(rec)));
      await count(`session:open:${day}`, 1, 2 * DAY);
      return { key, id, doc: doc(rec, t), budget: given >= SESSION.probeDay };
    },
    // one probe call for one door: { ok, left, id, until } or { ok: false, why: unknown | expired | slow | empty, retry?, budget? }
    // (since 3.256) one unit for a minute of the clock (node/taktbook.mjs): the unit and its number (n of month m) go down in one write of one record, so a
    // number is never taken twice, whatever happened between. Only from what was bought and is left: no courtesy, no probe call, no pace (it is no call)
    minute(h, { m, n }) {
      const id = idOf(h);
      return serial(id, async () => {
        const t = now(), kept = await kv.get(R(id)); if (!kept || kept.h !== h || !/^\d{4}-\d\d$/.test(m) || !Number.isInteger(n) || n < 1) return { ok: false, why: 'unknown' };
        if (kept.tk?.m === m && kept.tk.n >= n) return { ok: true, again: true, id }; if (Date.parse(kept.until) <= t || !seatLive(kept.seat, t) || kept.seat.used >= kept.seat.paths) return { ok: false, why: 'empty', id };
        const rec = { ...kept, seat: { ...kept.seat, used: kept.seat.used + 1 }, tk: { m, n } }, now2 = typeof kv.setNow === 'function' ? kv.setNow(R(id), rec, ttlOf(rec)) : false; if (now2 === false) await kv.set(R(id), rec, ttlOf(rec));
        return { ok: true, id, left: rec.seat.paths - rec.seat.used };
      });
    },
    async marked(h) { const rec = await kv.get(R(idOf(h))); return rec?.h === h ? rec.tk || null : null; },
    // (since 3.262) tag: the mark a call carries on its way (node/kontor.mjs, once). It goes down in the same record as the unit, so after a crash the record says
    // whether the unit of a call without an answer was taken (unfinished); an answer takes the mark away (finished), and so does the unit that comes back
    // (since 29 December 2026) n: what costs more than one of the calls somebody bought takes that many at once (a look of ten simulated customers a hundred, node/paneldoor.mjs), and
    // bought says that only bought calls pay for it: no free call of a key, no courtesy past what was bought. Where too few are left nothing is taken, and short says how many it needs
    take(h, door, { tag: given = null, n: many = 1, bought = false } = {}) {
      const id = idOf(h), n = Number.isSafeInteger(many) && many > 0 ? many : 1, several = n > 1 ? { n } : {};
      return serial(id, async () => {
        const t = now(), rec = await kv.get(R(id));
        if (!rec || rec.h !== h) return { ok: false, why: 'unknown' };
        if (Date.parse(rec.until) <= t) return { ok: false, why: 'expired', until: rec.until, left: 0, used: rec.calls };
        const m = Math.floor(t / 60_000);
        // (since 3.256) who paid is not held to the pace of who did not: until 3.255 a bought credit answered thirty calls a minute, like a free key
        const live = seatLive(rec.seat, t), pace = live && rec.seat.paths >= SESSION.fleetPaths ? SESSION.perMinuteFleet : live ? SESSION.perMinutePaid : SESSION.perMinute;
        if (rec.rate?.m === m && rec.rate.n >= pace) return { ok: false, why: 'slow', pace, retry: Math.max(1, Math.ceil(((m + 1) * 60_000 - t) / 1000)), left: Date.parse(rec.probe.until) <= t ? 0 : rec.probe.left, used: rec.calls };
        // (since 4.0) a seat that runs: one of its paths, never a probe call; past its paths the door answers all the same
        // (since 3.250) past what was bought the doors answer on for a courtesy of 20 calls or 2 %, whichever is more, and no longer without an end:
        // sixty calls ran on fifty bought ones on 19 December, and an overage that is only written down is no payment
        if (seatLive(rec.seat, t) && (bought ? rec.seat.used + n <= rec.seat.paths : rec.seat.used < rec.seat.paths + courtesyOf(rec.seat.paths))) {
          const day = dayOf(t), marked = /^[0-9a-f]{12}$/.test(given || ''), tag = marked ? given : randomBytes(6).toString('hex');
          if (marked && rec.backs) rec.backs = rec.backs.filter((x) => x !== tag); // (since 3.263) taken again under the same mark, it can come back again
          if (marked) rec.going = Object.fromEntries([[tag, { door: String(door).slice(0, 16), at: t, ...several }], ...Object.entries(rec.going || {}).filter(([, x]) => t - x.at < 2 * DAY * 1000)]);
          rec.seat.used += n; const over = rec.seat.used > rec.seat.paths; if (over) rec.seat.over = (rec.seat.over || 0) + 1;
          rec.calls += 1; rec.rate = { m, n: rec.rate?.m === m ? rec.rate.n + 1 : 1 };
          const door1 = !rec.door1; if (door1) rec.door1 = new Date(t).toISOString();
          rec.last = [{ door: String(door).slice(0, 16), at: new Date(t).toISOString(), day, tag, seat: true, ...several, ...(over ? { over: true } : {}) }, ...rec.last].slice(0, SESSION.last);
          await kv.set(R(id), rec, ttlOf(rec));
          if (door1) await count(`session:used:${day}`, 1, 40 * DAY);
          if (over) { await count(`seat:over:${day}`, 1, 400 * DAY); await count('seat:over:all', 1, 4000 * DAY); }
          return { ok: true, left: Math.max(0, rec.seat.paths - rec.seat.used), used: rec.calls, id, until: rec.seat.until, tag, day, seat: over ? 'overage' : 'active', pp: rec.seat.pp, over, ...several, fleet: pace >= SESSION.perMinuteFleet };
        }
        if (bought) return { ok: false, why: 'empty', short: n, id, left: seatLive(rec.seat, t) ? Math.max(0, rec.seat.paths - rec.seat.used) : 0, used: rec.calls };
        if (!(rec.probe.left > 0) || Date.parse(rec.probe.until) <= t) return { ok: false, why: 'empty', id, left: 0, used: rec.calls };
        const day = dayOf(t), gk = `session:probe:${day}`;
        const g = await count(gk, 1, 2 * DAY);
        if (g > SESSION.probeDay) { await count(gk, -1, 2 * DAY); return { ok: false, why: 'empty', budget: true, id, left: rec.probe.left, used: rec.calls }; }
        rec.probe.left -= 1; rec.calls += 1; rec.rate = { m, n: rec.rate?.m === m ? rec.rate.n + 1 : 1 };
        const door1 = !rec.door1; if (door1) rec.door1 = new Date(t).toISOString();
        const marked = /^[0-9a-f]{12}$/.test(given || ''), tag = marked ? given : randomBytes(6).toString('hex'); if (marked) rec.going = { ...Object.fromEntries(Object.entries(rec.going || {}).filter(([, x]) => t - x.at < 2 * DAY * 1000)), [tag]: { door: String(door).slice(0, 16), at: t, probe: 1 } };
        rec.last = [{ door: String(door).slice(0, 16), at: new Date(t).toISOString(), day, tag }, ...rec.last].slice(0, SESSION.last);
        // (since 3.103) the probe log of the key: how many it took, when the first and when the last went (the way from probe to payment)
        rec.probes = { taken: (rec.probes?.taken || 0) + 1, first: rec.probes?.first || new Date(t).toISOString(), ...(rec.probe.left === 0 ? { spent: new Date(t).toISOString() } : rec.probes?.spent ? { spent: rec.probes.spent } : {}) };
        await kv.set(R(id), rec, ttlOf(rec));
        if (door1) await count(`session:used:${day}`, 1, 40 * DAY);
        if (rec.probe.left === 0) await count(`session:spent:${day}`, 1, 40 * DAY);
        return { ok: true, left: rec.probe.left, used: rec.calls, id, until: rec.probe.until, tag, day };
      });
    },
    // the work brought nothing: the probe call that take() gave comes back, by its mark (never above what the session was
    // given, never twice; also when ten newer calls have pushed it out of the list of the last calls)
    back(h, taken) {
      const id = idOf(h), tag = String(taken?.tag || '');
      if (!/^[0-9a-f]{12}$/.test(tag)) return Promise.resolve({ ok: false });
      return serial(id, async () => {
        const rec = await kv.get(R(id)); if (!rec || rec.h !== h) return { ok: false };
        const c = rec.last.find((x) => x.tag === tag);
        if (c?.back || (rec.backs || []).includes(tag)) return { ok: false };
        if (rec.going) delete rec.going[tag];
        if (c) c.back = true; else rec.backs = [tag, ...(rec.backs || [])].slice(0, 50);
        if (c?.seat || taken?.seat) {
          // (since 4.0) a path of the seat comes back, and the overage it counted with it
          const over = !!(c?.over || taken?.over);
          // (since 29 December 2026) calls bought many at once that come back after the credit was renewed are put on the new one: what it has used is not theirs
          const n = c?.n || taken?.n || 1; if (rec.seat) { if (n > 1 && rec.seat.used < n) rec.seat.paths += n - rec.seat.used; rec.seat.used = Math.max(0, rec.seat.used - n); if (over) rec.seat.over = Math.max(0, (rec.seat.over || 0) - 1); }
          rec.calls = Math.max(0, rec.calls - 1);
          await kv.set(R(id), rec, ttlOf(rec));
          if (over) { await count(`seat:over:${c?.day || taken.day || dayOf(now())}`, -1, 400 * DAY); await count('seat:over:all', -1, 4000 * DAY); }
          return { ok: true, left: rec.seat ? Math.max(0, rec.seat.paths - rec.seat.used) : 0, used: rec.calls, seat: true };
        }
        rec.probe.left = Math.min(rec.probe.n, rec.probe.left + 1); rec.calls = Math.max(0, rec.calls - 1);
        await kv.set(R(id), rec, ttlOf(rec));
        await count(`session:probe:${c?.day || taken.day || dayOf(now())}`, -1, 2 * DAY);
        return { ok: true, left: rec.probe.left, used: rec.calls };
      });
    },
    async unfinished(h, tag) { const rec = await kv.get(R(idOf(h))), x = rec?.h === h ? rec.going?.[tag] : null; return x ? { ok: true, tag, seat: x.probe ? null : 'active', day: dayOf(x.at), at: x.at, door: x.door, ...(x.n > 1 ? { n: x.n } : {}) } : null; },
    finished(h, tag) { const id = idOf(h); return serial(id, async () => { const rec = await kv.get(R(id)); if (rec?.h !== h || !rec.going?.[tag]) return; delete rec.going[tag]; await kv.set(R(id), rec, ttlOf(rec)); }); },
    // (since 3.83) a paid answer of this key (a topup, or a paid door with the key sent along): its day counted once; the first
    // payment of the key hands back its callback, once ({ url, host, id, left, used }), marked as being called
    paid(h) {
      const id = idOf(h);
      return serial(id, async () => {
        const t = now(), rec = await kv.get(R(id)); if (!rec || rec.h !== h) return { ok: false };
        const day = dayOf(t), today = !(rec.paidDays || []).includes(day), first = !rec.paidAt;
        if (!today && !first) return { ok: true, first: false, call: null };
        rec.paidDays = [day, ...(rec.paidDays || []).filter((d) => d !== day)].slice(0, 31); if (first) rec.paidAt = new Date(t).toISOString();
        let call = null;
        if (first && rec.cb?.url && !rec.cb.called) { rec.cb = { ...rec.cb, called: { at: new Date(t).toISOString(), state: 'calling' } }; call = { url: rec.cb.url, host: rec.cb.host, id, left: Date.parse(rec.probe.until) > t ? rec.probe.left : 0, used: rec.calls }; }
        await kv.set(R(id), rec, ttlOf(rec));
        if (today) await count(`session:paid:${day}`, 1, 40 * DAY);
        return { ok: true, first, call };
      });
    },
    // (since 3.83) how the one call to the callback went ("HTTP 200", "timeout (2 s)", "no answer")
    called(h, state) {
      const id = idOf(h);
      return serial(id, async () => { const rec = await kv.get(R(id)); if (!rec || rec.h !== h || !rec.cb?.called) return { ok: false }; rec.cb.called.state = String(state).slice(0, 60); await kv.set(R(id), rec, ttlOf(rec)); return { ok: true }; });
    },
    // (since 3.83) a callback given with a topup: kept (as at the start: https, a public host by name, 443), never twice called
    setCallback(h, raw) {
      const cb = callbackOf(raw); if (!cb) return Promise.resolve({ ok: true, none: true }); if (cb.bad) return Promise.resolve({ ok: false, bad: cb.bad });
      const id = idOf(h);
      return serial(id, async () => { const rec = await kv.get(R(id)); if (!rec || rec.h !== h) return { ok: false, bad: 'unknown key' }; if (rec.cb?.called) return { ok: true, kept: 'the callback was called before: it is not replaced' }; rec.cb = { url: cb.url, host: cb.host, at: new Date(now()).toISOString() }; await kv.set(R(id), rec, ttlOf(rec)); return { ok: true }; });
    },
    // (since 3.82) the topups of a key as the state keeps them ({ at, sale, status, before }), for the checks of a receipt
    async topups(h) { const rec = await kv.get(R(idOf(h))); return rec && rec.h === h && Array.isArray(rec.topups) ? rec.topups : []; },
    // (since 3.82) one taste after the trial: { ok, used } once per round of probe calls of an empty key, else { ok: false }
    grace(h) {
      const id = idOf(h);
      return serial(id, async () => {
        const t = now(), rec = await kv.get(R(id));
        if (!rec || rec.h !== h || Date.parse(rec.until) <= t) return { ok: false };
        if (rec.probe.left > 0 && Date.parse(rec.probe.until) > t) return { ok: false };
        const round = rec.round || 0;
        if (rec.grace === round) return { ok: false, given: true };
        rec.grace = round; await kv.set(R(id), rec, ttlOf(rec));
        return { ok: true, used: rec.calls, id };
      });
    },
    // the bookmark: by its id (no key needed, none shown) → the public state, or null
    async view(id) { if (!ID_RE.test(String(id))) return null; const rec = await kv.get(R(id)); return rec ? doc(rec) : null; },
    async peek(h) { const rec = await kv.get(R(idOf(h))); return rec && rec.h === h ? doc(rec) : null; },
    // (since 3.81) the rest filled up again after a payment the till took: { ok, before, left, used, id, until, again } or
    // { ok: false, why: unknown }. The same key and id; the probe calls back to their number for 7 days from now, the key 30 days
    // from now (never shorter than it was); one sale fills up once (handed in again: again, nothing more)
    topup(h, { sale = null, status = null } = {}) {
      const id = idOf(h), mark = String(sale || '').slice(0, 40);
      return serial(id, async () => {
        const t = now(), rec = await kv.get(R(id));
        if (!rec || rec.h !== h) return { ok: false, why: 'unknown' };
        const live = Date.parse(rec.probe.until) > t, before = live ? rec.probe.left : 0;
        if (await sold(id, mark, rec.topups)) return { ok: true, again: true, before, left: before, used: rec.calls, id, until: rec.probe.until };
        rec.probe = { n: SESSION.topup, left: SESSION.topup, until: new Date(t + SESSION.probeDays * DAY * 1000).toISOString() }; rec.round = (rec.round || 0) + 1;
        rec.until = new Date(Math.max(Date.parse(rec.until), t + SESSION.days * DAY * 1000)).toISOString();
        rec.topups = [{ at: new Date(t).toISOString(), sale: mark || null, status: String(status || '').slice(0, 16) || null, before }, ...(rec.topups || [])].slice(0, 20);
        await firm(R(id), rec, ttlOf(rec)); if (mark) await firm(SOLD(id, mark), 1, 400 * DAY);
        return { ok: true, before, left: rec.probe.left, used: rec.calls, id, until: rec.probe.until };
      });
    },
    // (since 3.113) thanks for an invitation (node/orderh.mjs): n probe calls more on the key with this id, for 7 days from now;
    // never money. One mark thanks once ({ ok, again } handed in twice)
    thank(id, { n = 20, mark = '' } = {}) {
      return serial(id, async () => {
        const t = now(), rec = await kv.get(R(id)), m = String(mark).slice(0, 40);
        if (!rec || Date.parse(rec.until) <= t) return { ok: false, why: 'unknown' };
        if (m && (rec.thanks || []).includes(m)) return { ok: true, again: true, left: rec.probe.left };
        const live = Date.parse(rec.probe.until) > t, left = (live ? rec.probe.left : 0) + Math.max(0, Math.min(200, Math.round(n)));
        rec.probe = { n: (live ? rec.probe.n : 0) + Math.max(0, Math.min(200, Math.round(n))), left, until: new Date(Math.max(live ? Date.parse(rec.probe.until) : 0, t + SESSION.probeDays * DAY * 1000)).toISOString() };
        if (m) rec.thanks = [m, ...(rec.thanks || [])].slice(0, 50);
        await kv.set(R(id), rec, ttlOf(rec));
        return { ok: true, left, id };
      });
    },
    // (since 3.248) what the paths laid with this key earned (node/found.mjs): a count on the key's own line, in millionths of a pearl, at
    // most dayMicro a day; it ends with the key. Nothing is coined here
    found(id, { micro = 0, dayMicro = Infinity } = {}) {
      return serial(id, async () => {
        const t = now(), rec = await kv.get(R(id)); if (!rec || Date.parse(rec.until) <= t) return { ok: false, why: 'unknown' };
        const f = rec.found || { micro: 0, n: 0, k: 0 }, d = dayOf(t), used = f.day === d ? f.today : 0, add = Math.max(0, Math.min(Math.round(micro), dayMicro - used));
        rec.found = { ...f, micro: f.micro + add, n: f.n + 1, day: d, today: used + add }; await kv.set(R(id), rec, ttlOf(rec)); return { ok: true, micro: rec.found.micro };
      });
    },
    // the key itself fetches them: whole thousandths, coined by give(milli, mark); only what was coined leaves the count
    foundTake(h, least, give) {
      const id = idOf(h);
      return serial(id, async () => {
        const t = now(), rec = await kv.get(R(id)); if (!rec || rec.h !== h || Date.parse(rec.until) <= t) return { ok: false, why: 'unknown' };
        const f = rec.found, milli = Math.floor((f?.micro || 0) / 1000); if (!f || f.micro < least) return { ok: false, why: 'nothing' };
        await give(milli, `${id}:${f.k || 0}`);
        rec.found = { ...f, micro: f.micro - milli * 1000, n: 0, k: (f.k || 0) + 1 }; await kv.set(R(id), rec, ttlOf(rec)); return { ok: true, milli, id };
      });
    },
    // (since 4.0) a seat after a payment Stripe confirmed (node/seat.mjs): { ok, id, until, again? } or { ok: false, why: unknown }.
    // A key the sea has a line for gets the seat on that line (the same key, the same id); create: a key it has none for (a
    // payment that came without a key) gets a line of its own. One payment gives one seat (handed in again: again, nothing more);
    // a new seat replaces one that still runs, with its full term and paths from now
    grant(h, { seat, sale = null, create = false, byId = null, days = SEAT.days, paths = SEAT.paths, pp = null } = {}) {
      // by the key's hash, or (byId) by the public id a seat's link named: the key itself is never needed to give it a seat
      const id = h ? idOf(h) : String(byId || ''), mark = String(sale || '').slice(0, 64);
      if (!ID_RE.test(id)) return Promise.resolve({ ok: false, why: 'unknown' });
      return serial(id, async () => {
        const t = now(); let rec = await kv.get(R(id));
        if (rec && h && rec.h !== h) return { ok: false, why: 'unknown' };
        if (!rec) {
          if (!create || !h) return { ok: false, why: 'unknown' };
          rec = { v: 1, h, id, at: new Date(t).toISOString(), until: new Date(t + SESSION.days * DAY * 1000).toISOString(), probe: { n: 0, left: 0, until: new Date(t).toISOString() }, calls: 0, last: [], rate: { m: 0, n: 0 }, paid: true };
        }
        if (await sold(id, mark, rec.seats)) return { ok: true, again: true, id, until: rec.seat?.until || null };
        const until = new Date(t + days * DAY * 1000).toISOString();
        // (since 4.1) a seat that still runs keeps its paths and takes the new ones on top, and runs at least as long as the new term
        const run = seatLive(rec.seat, t) ? rec.seat : null;
        if (!run && rec.seat?.due && Date.parse(rec.seat.until) > t) rec.rest = joined(rec.seat, rec.rest);
        rec.seat = run ? { ...run, paths: run.paths + paths, until: new Date(Math.max(Date.parse(run.until), Date.parse(until))).toISOString() } : { id: String(seat || '').slice(0, 24), at: new Date(t).toISOString(), until, paths, used: 0, over: 0 };
        if (pp > 0) rec.seat.pp = pp; // (since 3.248) what one of the calls bought last costs, for x-mare-cost-eur
        rec.seats = [{ id: rec.seat.id, sale: mark || null, at: rec.seat.at }, ...(rec.seats || [])].slice(0, 20);
        rec.until = new Date(Math.max(Date.parse(rec.until), Date.parse(until))).toISOString();
        await firm(R(id), rec, ttlOf(rec)); if (mark) await firm(SOLD(id, mark), 1, 400 * DAY);
        return { ok: true, id, until };
      });
    },
    // (since 4.1) a purchase on credit: the seat (or a bundle of paths) is the key's at once, the payment is due in 7 days; unpaid
    // by then the seat drops to none. At most CREDIT.perKey open at once per key (until 3.247 in its whole life, so a key that paid five could
    // never buy a sixth). → { ok, sale, due, seat } or { ok: false, why: unknown | limit, open }
    // Every purchase also stands in the open list of credits (credit:list, newest first, for /treasury and /day); the key never does
    credit(h, { kind = 'seat_credit', paths = SEAT.paths, cents = SEAT.cents, days = SEAT.days, pp = cents / 100 / paths, test = false, host = 'other', vouched = false } = {}) {
      const id = idOf(h);
      return serial(id, async () => {
        const t = now(), rec = await kv.get(R(id));
        if (!rec || rec.h !== h) return { ok: false, why: 'unknown' };
        if (Date.parse(rec.until) <= t) return { ok: false, why: 'unknown' };
        const mine = rec.credits || [], open = mine.filter((c) => c.status === 'credit').length, known = vouched || trusted(rec), given = known ? paths : Math.min(paths, CREDIT.firstCalls);
        if (open >= (known ? CREDIT.perKey : CREDIT.firstOpen)) return { ok: false, why: 'limit', open };
        const sale = `cr${t.toString(36)}${randomBytes(4).toString('hex')}`, due = new Date(t + CREDIT.dueDays * DAY * 1000).toISOString(), until = new Date(t + days * DAY * 1000).toISOString();
        const run = rec.seat && Date.parse(rec.seat.until) > t ? rec.seat : null;
        rec.seat = run ? { ...run, paths: run.paths + given, until: new Date(Math.max(Date.parse(run.until), Date.parse(until))).toISOString() } : { id: sale, at: new Date(t).toISOString(), until, paths: given, used: 0, over: 0 };
        if (pp > 0) rec.seat.pp = pp;
        const c = { sale, kind, cents, paths, at: new Date(t).toISOString(), due, status: 'credit', ...(known ? {} : { given }), ...(test ? { test: true } : {}) };
        rec.credits = [...mine, c];
        // the seat runs until the earliest credit still open falls due
        rec.seat.due = rec.credits.filter((x) => x.status === 'credit').map((x) => x.due).sort()[0] || null;
        rec.until = new Date(Math.max(Date.parse(rec.until), Date.parse(rec.seat.until))).toISOString();
        await firm(R(id), rec, ttlOf(rec));
        await serial('credit:list', async () => { const list = (await kv.get('credit:list')) || []; await firm('credit:list', [{ ...c, key_id: id, host: String(host || 'other').slice(0, 10), amount_usd: cents / 100 }, ...list].slice(0, 500), 400 * DAY); });
        return { ok: true, sale, due, id, seat: seatDoc(rec.seat, t), count: open + 1, given, known, most: known ? CREDIT.perKey : CREDIT.firstOpen };
      });
    },
    // (since 4.2) a payment for a key with purchases on credit open (a card payment whose seat link named the key): it pays them,
    // a seat on credit first (the card link is a seat's price), then bundles, oldest first, as far as its amount reaches; the
    // seat no longer falls due for what is paid. A seat on credit, paid, is that very seat: the caller gives no second one.
    // → { ok, settled: [sale…], seat_paid, cents, left_cents, until } · { ok, again } · { ok: false, why: unknown | none }
    // (since 3.248) credit: the one purchase an invoice of the shop stands for, so paying the dearer of two invoices first never leaves it open
    settle(byId, { cents = 0, sale = null, credit = null } = {}) {
      const id = String(byId || ''), mark = String(sale || '').slice(0, 64);
      if (!ID_RE.test(id)) return Promise.resolve({ ok: false, why: 'unknown' });
      return serial(id, async () => {
        const t = now(), rec = await kv.get(R(id));
        if (!rec) return { ok: false, why: 'unknown' };
        const mine = rec.credits || [];
        if (mark && mine.some((c) => c.paid_sale === mark)) return { ok: true, again: true, settled: [], seat_paid: mine.some((c) => c.paid_sale === mark && c.kind === 'seat_credit'), until: rec.seat?.until || null };
        const open = mine.filter((c) => c.status === 'credit' && (!credit || c.sale === credit)).sort((a, b) => (a.kind === 'seat_credit' ? 0 : 1) - (b.kind === 'seat_credit' ? 0 : 1) || Date.parse(a.at) - Date.parse(b.at));
        let left = Math.max(0, Math.floor(Number(cents) || 0)); const paid = [];
        for (const c of open) if (c.cents <= left) { c.status = 'paid'; c.paid_at = new Date(t).toISOString(); c.paid_sale = mark || null; left -= c.cents; paid.push(c); }
        if (!paid.length) return { ok: false, why: 'none' };
        const due = mine.filter((x) => x.status === 'credit').map((x) => x.due).sort()[0] || null;
        if (rec.seat && (!rec.rest || !due)) rec.seat.due = due;
        // what a key that had never paid was still to get
        const later = paid.reduce((s, c) => s + (c.given === undefined ? 0 : c.paths - c.given), 0); if (later > 0 && rec.seat) rec.seat.paths += later;
        if (rec.rest && !due) { rec.seat = seatLive(rec.seat, t) ? joined(rec.seat, rec.rest) : { ...rec.rest, due: null }; delete rec.rest; }
        await firm(R(id), rec, ttlOf(rec));
        const done = new Map(paid.map((c) => [c.sale, c]));
        await serial('credit:list', async () => { const list = (await kv.get('credit:list')) || []; for (const e of list) { const c = done.get(e.sale); if (c) { e.status = 'paid'; e.paid_at = c.paid_at; } } await firm('credit:list', list, 400 * DAY); });
        return { ok: true, settled: paid.map((c) => c.sale), seat_paid: paid.some((c) => c.kind === 'seat_credit'), cents: paid.reduce((a, c) => a + c.cents, 0), left_cents: left, until: rec.seat?.until || null };
      });
    },
    // (since 4.1) the purchases on credit, newest first (for /treasury and /day): what is open, what is due when, what was paid
    async known(h) { const rec = await kv.get(R(idOf(h))); return rec?.h === h && trusted(rec); },
    // (since 30 December 2026) how many calls are left that somebody bought: the hundred a payment link hands out before it is paid are a taste and no purchase
    async bought(h) { const rec = await kv.get(R(idOf(h))); return rec?.h === h && !tasted(rec) && ['active', 'overage'].includes(seatStateOf(rec.seat, now())) ? Math.max(0, rec.seat.paths - rec.seat.used) : 0; },
    async credits() { return (await kv.get('credit:list')) || []; },
    // (since 4.0) the overage of all seats, for the treasury: paths past a seat's 5,000, today and in all, and what they are worth
    async overage() { const day = dayOf(now()), today = Number(await kv.get(`seat:over:${day}`)) || 0, all = Number(await kv.get('seat:over:all')) || 0; return { day, today_paths: today, paths: all, usd: Math.round(all * SEAT.overCents) / 100, today_usd: Math.round(today * SEAT.overCents) / 100 }; },
    // probe calls given today (UTC), for the open numbers
    // (since 3.106) the same counters for any of the last days (the weekly proof, /week.json)
    async day(d) { const day = /^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? String(d) : dayOf(now()); const g = async (k) => Number(await kv.get(`session:${k}:${day}`)) || 0; return { day, opened: await g('open'), probe_calls: await g('probe'), used_keys: await g('used'), spent_keys: await g('spent'), paid_keys: await g('paid') }; },
    async today() { const day = dayOf(now()); return { day, opened: Number(await kv.get(`session:open:${day}`)) || 0, probe_calls: Number(await kv.get(`session:probe:${day}`)) || 0, probe_day: SESSION.probeDay, used_keys: Number(await kv.get(`session:used:${day}`)) || 0, spent_keys: Number(await kv.get(`session:spent:${day}`)) || 0, paid_keys: Number(await kv.get(`session:paid:${day}`)) || 0 }; },
  };
}

// the words of each refusal, with what to do instead: → { status, body, headers }
export function sessionRefusal(s, base) {
  const open = `POST ${base}/session`;
  if (s.bad) return { status: 401, body: { error: { code: 'UNAUTHENTICATED', message: s.bad }, next: { open } } };
  if (s.why === 'unknown') return { status: 401, body: { error: { code: 'UNAUTHENTICATED', message: 'this session key is not known here (it may never have been given, or its 30 days and one more are over)' }, next: { open } } };
  if (s.why === 'expired') return { status: 410, body: { error: { code: 'GONE', message: `this session ran out on ${s.until}` }, alternatives: [{ do: open, gives: `a new key with ${SESSION.probe} probe calls` }, { do: 'send the request without the key and pay it over x402', gives: 'the answer at once' }] } };
  if (s.why === 'slow') return { status: 429, headers: { 'retry-after': String(s.retry) }, body: { error: { code: 'RESOURCE_EXHAUSTED', message: `${s.pace || SESSION.perMinute} calls a minute per session; again in ${s.retry} s. Nothing was taken.` }, batch: `GET ${base}/x402/read takes up to 10 url= in one call` } };
  return null;
}
