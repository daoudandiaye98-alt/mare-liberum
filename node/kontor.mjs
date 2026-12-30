// Mare Liberum · the counting-house (since 3.250, orders OMEGA-21 and G-08): who may spend what of whose credit, and what became of it.
// Until 3.249 a key that held credit was all or nothing: whoever had it could spend all of it, on every door, until it was empty. So nobody
// gave it to an agent. A mandate for an agent usually means an account, a consent page and a card on file; the sea has no accounts. Here a
// mandate is simply a second key with a limit, like pocket money: the holder of a key with credit cuts a smaller key from it.
//   POST   /mandate {label?, doors?, cap_call_usd?, cap_day_usd?, cap_month_usd?, cap_total_usd?, days?}   with the key that holds the credit
//          → 201 and a new key mls_…, shown once. It spends the first key's credit, only at the doors named, never past a limit
//   GET    /mandate             with the first key: its mandates and what each has spent · with a small key: its own limits and what is left
//   DELETE /mandate/<id>        with the first key: ends it at once, also in the middle of the day
//   GET    /statement?month=    with the first key: what was taken this month, by door and by mandate, the last 200 single calls; &fmt=csv
//   GET    /quote?door=|sku=    what it will cost at most, before the work (mare.quote/1), good for 15 minutes
// Prepaid only: a mandate can never spend what was not paid before, so there is no debt, no card on file and nothing to collect. That is why
// the sea can do without the consent machinery a mandate over somebody's bank account needs.
// The rules the code keeps:
//   caps      day, month and total are checked before the work, with what is reserved counted as spent, one call after the other for one
//             holder: fifty agents on one credit cannot pass a limit together (tools/kontor-proof.mjs runs it with 400 at once)
//   back      an answer that brought nothing gives the call back, to the credit and to the limit
//   once      a call sent again with the same Idempotency-Key is answered again and taken once; the same mark on another request is refused.
//             The answer itself waits in memory for ten minutes and is never written down; after a restart the work is done again, unpaid.
//             (since 3.256, order OMEGA II P0-C) The mark is on the disk before anything is taken, and stays for 400 days: a node killed between the
//             payment and its note does the work again unpaid, and a mark that is older than a day or was answered three times more is told so and never
//             becomes a second purchase. Until 3.255 both were silently paid again
//   units     money is counted in millionths of a dollar at the price list of the day, whole numbers only
//   nothing   a small key cannot cut a smaller one, cannot buy, cannot see the first key and does not know whose credit it spends
// Kept: the hash of a small key, its limits and sums (kontor:…). No question, no address, no answer. A leaf: node/omega.mjs and node:crypto.
import { createHash, randomBytes } from 'node:crypto';
import { OMEGA, idOf, problems } from './omega.mjs';
import { WIDE } from './wide.mjs';

export const KONTOR = Object.freeze({ door: '/mandate', statement: '/statement', quote: '/quote', perHolder: 100, days: 30, maxDays: 400, lines: 200, quoteMs: 15 * 60_000, idemS: 86_400, idemKeep: 400 * 86_400, idemMs: 10 * 60_000, idemMany: 500, idemBytes: 256 * 1024, reruns: 3, keepMonths: 14 });
// what one call of a door costs at the price list (node/takt.mjs: 1 Takt = 1,000 millionths): a page 1, a check, a price check, a way 10, a pack 50
export const DOOR_MICRO = Object.freeze({ read: 1_000, pull: 1_000, minute: 1_000, route: 10_000, check: 10_000, deal: 10_000, pack: 50_000, answer: 10_000, claims: 10_000, seller: 10_000, preflight: 10_000, customers: 100_000, 'customers-ten': 990_000, pick: 10_000, swarm: 990_000 /* 25 agents on one page, since 30 December 2026: node/swarmdoor.mjs */, frontdesk: 490_000 /* a question of a visitor that was settled, node/frontdesk.mjs */, ...Object.fromEntries(WIDE.map((d) => [d.id, d.micro])) }); // (the last six since 29 December 2026: node/cents.mjs, node/paneldoor.mjs; and the wide shelf, node/wide.mjs)
// (since 3.256) a door without a price in the list sells nothing: until 3.255 it was taken for ten units, a price nobody had read anywhere
export const doorPrice = (door) => { const n = Object.hasOwn(DOOR_MICRO, String(door)) ? DOOR_MICRO[door] : null; if (n === null) throw Object.assign(new Error(`the door ${String(door).slice(0, 40)} has no price`), { code: 'NO_PRICE' }); return n; };
export const DOORS = Object.freeze(Object.keys(DOOR_MICRO).filter((d) => d !== 'minute'));
const DAY = 86_400, sha = (s) => createHash('sha256').update(String(s)).digest('hex'), dayOf = (t) => new Date(t).toISOString().slice(0, 10), monthOf = (t) => new Date(t).toISOString().slice(0, 7);
// dollars as somebody writes them (0.5, "0.50") → whole millionths; null: no limit; undefined: not a sum of money
export function micro(v) { if (v === null || v === undefined || v === '') return null; const s = String(v).trim().replace(/^\$/, ''); if (!/^\d{1,6}(\.\d{1,6})?$/.test(s)) return undefined; const [a, b = ''] = s.split('.'); return Number(a) * OMEGA.microPerUsd + Number(b.padEnd(6, '0')); }
export const usd = (m) => (m === null || m === undefined ? null : Number((m / OMEGA.microPerUsd).toFixed(6)));

// the store of the keys (node/session.mjs) with the mandates over it: take, back and peek understand a small key; everything else is as before
export function withMandates(store, { kv, now = () => Date.now(), priceOf = doorPrice } = {}) {
  const M = (id) => `kontor:m:${id}`, H = (hid) => `kontor:of:${hid}`, B = (hid, m) => `kontor:b:${hid}:${m}`, L = (hid, m) => `kontor:l:${hid}:${m}`, short = (h) => String(h).slice(0, 24);
  const chains = new Map(), serial = (k, fn) => { const run = (chains.get(k) || Promise.resolve()).then(fn, fn), tail = run.then(() => {}, () => {}); chains.set(k, tail); tail.then(() => { if (chains.get(k) === tail) chains.delete(k); }); return run; };
  const firm = async (k, v, ttl) => { if (typeof kv.setNow === 'function') { const r = kv.setNow(k, v, ttl); if (r !== false) return r; } return kv.set(k, v, ttl); };
  const ttlOf = (m) => Math.max(DAY, Math.ceil((Date.parse(m.until) - now()) / 1000) + 40 * DAY);
  const stateOf = (m, t = now()) => (m.revoked ? 'revoked' : Date.parse(m.until) <= t ? 'expired' : 'active');
  const usedOf = (m, t = now()) => ({ day: m.used.d === dayOf(t) ? m.used.day : 0, month: m.used.m === monthOf(t) ? m.used.month : 0, total: m.used.total });
  const docOf = (m, t = now()) => ({ schema: OMEGA.mandate, mandate_id: m.id, label: m.label, doors: m.doors, cap_call: m.caps.call, cap_day: m.caps.day, cap_month: m.caps.month, cap_total: m.caps.total, valid_until: m.until, state: stateOf(m, t), used: usedOf(m, t), created_at: m.at });
  const leftOf = (m, t = now()) => { const u = usedOf(m, t), l = [m.caps.day === null ? null : m.caps.day - u.day, m.caps.month === null ? null : m.caps.month - u.month, m.caps.total === null ? null : m.caps.total - u.total].filter((x) => x !== null); return l.length ? Math.max(0, Math.min(...l)) : null; };
  const of = async (h) => { const m = await kv.get(M(short(h))); return m && m.h === h ? m : null; };
  // (since 3.262) going: the marks of calls on their way whose price stands in the limit already, so a call done again after a crash is not counted twice there
  const goes = (m, tag) => { if (tag) m.going = { ...Object.fromEntries(Object.entries(m.going || {}).filter(([, t]) => now() - t < 2 * DAY * 1000)), [tag]: now() }; }, gone = (m, tag) => { if (m.going) delete m.going[tag]; };
  // (since 3.263) what belongs to a day that is over changes that day no more, and never the one that runs: a unit taken before midnight and given back after it wiped
  // out what the new day had spent
  const add = (m, n, t) => { const u = m.used, d = dayOf(t), mo = monthOf(t), on = (was, is, sum) => (is > was ? Math.max(0, n) : is === was ? Math.max(0, sum + n) : sum); m.used = { d: d > u.d ? d : u.d, day: on(u.d, d, u.day), m: mo > u.m ? mo : u.m, month: on(u.m, mo, u.month), total: Math.max(0, u.total + n) }; };
  // the account of a holder: one record a month. (since 3.262) the sums and the last lines stand under two names: the sums are small, so they go down with every
  // payment (node/journal.mjs, along), and ids says which calls they hold. (since 3.263) a call stands in the sums once, whatever a crash left of it: ids are the calls
  // whose price is in them, outs those whose price went out again. Killed in the middle of a writing, a unit was back and its line was not; asked again, it stood there twice
  const lineOf = (line, t) => ({ id: line.id, at: new Date(t).toISOString(), door: line.door, micro: line.micro, ...(line.mandate ? { mandate: line.mandate } : {}) });
  const book = async (hid, line, t) => { const k = B(hid, monthOf(t)), lk = L(hid, monthOf(t)), b = (await kv.get(k)) || { v: 1, month: monthOf(t), calls: 0, micro: 0, back: 0, doors: {}, mandates: {} }; let lines = b.lines || (await kv.get(lk)) || []; delete b.lines; const d = (b.doors[line.door] ||= { calls: 0, micro: 0 }), s = line.mandate ? (b.mandates[line.mandate] ||= { calls: 0, micro: 0 }) : null;
    if (line.back) { if (b.outs?.includes(line.id)) return; const x = lines.find((l) => l.id === line.id); if (x) x.back = true; b.ids = (b.ids || []).filter((i) => i !== line.id); b.outs = [line.id, ...(b.outs || [])].slice(0, 100); b.back++; b.calls--; b.micro -= line.micro; d.calls--; d.micro -= line.micro; if (s) { s.calls--; s.micro -= line.micro; } }
    else if (b.ids?.includes(line.id)) { if (lines.some((l) => l.id === line.id && !l.back)) return; lines = [lineOf(line, t), ...lines.filter((l) => l.id !== line.id)].slice(0, KONTOR.lines); }
    else { if (b.outs?.includes(line.id)) { b.outs = b.outs.filter((i) => i !== line.id); b.back--; } b.calls++; b.micro += line.micro; d.calls++; d.micro += line.micro; if (s) { s.calls++; s.micro += line.micro; } b.ids = [line.id, ...(b.ids || [])].slice(0, 100); lines = [lineOf(line, t), ...lines.filter((l) => l.id !== line.id)].slice(0, KONTOR.lines); }
    await kv.set(lk, lines, KONTOR.keepMonths * 31 * DAY);
    await kv.set(k, b, KONTOR.keepMonths * 31 * DAY); };

  // the month a unit was taken in is the month it goes back into
  const whenOf = (s) => (Number.isFinite(s?.at) ? s.at : s?.day && s.day !== dayOf(now()) ? Date.parse(s.day) : now());
  const take = async (h, door, o = {}) => {
    // a key the store knows is taken as ever; the account is kept for keys that run on something that was bought
    const n = priceOf(door), rid = o.tag ? `c_${o.tag}` : idOf('c', 12), s = await store.take(h, door, o); if (s.ok || s.why !== 'unknown') { if (s.ok && s.seat) { const hid = short(h), id = rid; s.receipt = id; s.micro = n; await serial(`b:${hid}`, () => book(hid, { id, door, micro: n }, whenOf(s))); } return s; }
    const m0 = await of(h); if (!m0) return s;
    return serial(m0.holder.slice(0, 24), async () => {
      const t = now(), m = await of(h), hid = short(m.holder), st = stateOf(m, t); if (st !== 'active') return { ok: false, why: 'mandate', reason: st, id: short(h) };
      if (!m.doors.includes(door)) return { ok: false, why: 'mandate', reason: 'door', door, doors: m.doors, id: short(h) };
      const u = usedOf(m, t), over = m.caps.call !== null && n > m.caps.call ? 'call' : m.caps.day !== null && u.day + n > m.caps.day ? 'day' : m.caps.month !== null && u.month + n > m.caps.month ? 'month' : m.caps.total !== null && u.total + n > m.caps.total ? 'total' : null;
      if (over) return { ok: false, why: 'mandate', reason: over, cap: m.caps[over], used: over === 'call' ? n : u[over], price: n, id: short(h) };
      // (since 3.256) the limit is written before the credit is asked: killed between the two, a small key has less left, never more
      if (!o.tag || !m.going?.[o.tag]) add(m, n, t); goes(m, o.tag); await kv.set(M(m.idh), m, ttlOf(m)); const undo = async () => { add(m, -n, t); gone(m, o.tag); await kv.set(M(m.idh), m, ttlOf(m)); }; const p = await store.take(m.holder, door, o);
      // the first key has to hold something that was bought: a small key never lives on the free calls of another
      if (p.ok && (!p.seat || p.over)) { await store.back(m.holder, p); await undo(); return { ok: false, why: 'mandate', reason: 'credit', id: short(h) }; }
      if (!p.ok) { await undo(); return { ok: false, why: p.why === 'slow' ? 'slow' : 'mandate', reason: p.why === 'slow' ? undefined : 'credit', retry: p.retry, pace: p.pace, id: short(h) }; }
      const id = rid; await serial(`b:${hid}`, () => book(hid, { id, door, micro: n, mandate: m.id }, t));
      const left = leftOf(m, t); return { ...p, id: short(h), left: left === null ? p.left : Math.min(p.left, Math.floor(left / n)), until: m.until, receipt: id, micro: n, mandate: { id: m.id, holder: m.holder, left_micro: left }, at: t };
    });
  };
  // (since 3.256) a minute of the clock: the unit once (node/session.mjs, minute), its line in the account once. Asked again after a crash, it writes the line that is
  // missing and takes nothing
  const minute = async (h, mark) => { const s = await store.minute(h, mark); if (!s.ok) return s; const hid = short(h); await serial(`b:${hid}`, async () => { const k = B(hid, mark.m), b = await kv.get(k); if ((b?.tk || 0) >= mark.n) return; const at = monthOf(now()) === mark.m ? now() : Date.parse(`${mark.m}-28T00:00:00Z`); await book(hid, { id: `t${mark.m.replace('-', '')}${String(mark.n).padStart(4, '0')}`, door: 'minute', micro: priceOf('minute') }, at); const c = await kv.get(k); await firm(L(hid, mark.m), (await kv.get(L(hid, mark.m))) || [], KONTOR.keepMonths * 31 * DAY); await firm(k, { ...c, tk: mark.n }, KONTOR.keepMonths * 31 * DAY); }); return s; };
  const back = async (h, taken) => {
    const done = async (hid, mandate) => { if (taken?.receipt) await serial(`b:${hid}`, () => book(hid, { id: taken.receipt, door: taken.door || 'read', micro: taken.micro || 0, mandate, back: true }, whenOf(taken))); };
    if (!taken?.mandate) { const r = await store.back(h, taken); if (r.ok && taken?.receipt) await done(short(h), null); return r; }
    return serial(taken.mandate.holder.slice(0, 24), async () => { const r = await store.back(taken.mandate.holder, taken); if (!r.ok) return r; const m = await of(h); if (m) { add(m, -taken.micro, taken.at); gone(m, taken.tag); await kv.set(M(m.idh), m, ttlOf(m)); } await done(short(taken.mandate.holder), taken.mandate.id); const left = m ? leftOf(m) : null; return { ok: true, left: left === null ? r.left : Math.min(r.left, Math.floor(left / (taken.micro || 1))), used: r.used, seat: true }; });
  };
  // a call a crash cut off: null, its unit never went; else what was taken for it, in the form back() gives back. Its line in the account is written if it is missing,
  // and so is (since 3.263) its price in the limit of a small key
  const resume = async (h, tag) => {
    const own = await store.unfinished(h, tag), m = own ? null : await of(h), x = own || (m ? await store.unfinished(m.holder, tag) : null); if (!x) return null; if (!x.seat) return x;
    const micro = priceOf(x.door), hid = short(m ? m.holder : h), id = `c_${tag}`; await serial(`b:${hid}`, () => book(hid, { id, door: x.door, micro, ...(m ? { mandate: m.id } : {}) }, x.at));
    const y = m ? await serial(hid, async () => { const y = await of(h); if (y && !y.going?.[tag]) { add(y, micro, x.at); goes(y, tag); await kv.set(M(y.idh), y, ttlOf(y)); } return y; }) : null;
    return { ...x, receipt: id, micro, ...(m ? { mandate: { id: m.id, holder: m.holder, left_micro: leftOf(y || m) } } : {}) };
  };
  const finished = async (h, tag) => { const m = await of(h); if (m?.going?.[tag]) await serial(m.holder.slice(0, 24), async () => { const x = await of(h); if (x) { gone(x, tag); await kv.set(M(x.idh), x, ttlOf(x)); } }); return store.finished(m ? m.holder : h, tag); };
  const withDoor = async (h, door, o) => { const s = await take(h, door, o); if (s.ok) s.door = door; return s; };
  return {
    ...store, take: withDoor, back, minute, resume, finished,
    // money that was paid with a small key at any other door is never lost on it: it goes to the credit the small key lives on
    async grant(h, o) { const m = h ? await of(h) : null; return store.grant(m ? m.holder : h, o); },
    // a small key as others see a key: what is left is the smaller of its limit and the credit behind it
    async peek(h) { const d = await store.peek(h); if (d) return d; const m = await of(h); if (!m) return null; const p = await store.peek(m.holder), left = leftOf(m); return { id: short(h), opened: m.at, expires: m.until, state: stateOf(m) === 'active' ? 'ok' : stateOf(m), probe: { calls: 0, left: 0, until: m.at, doors: m.doors }, calls: m.calls || 0, last: [], seat: p?.seat ? { ...p.seat, id: m.id } : null, mandate: docOf(m), left_micro: left, callback: null }; },
    // whose credit a key spends: itself, or the holder of its mandate. For the reader, whose bought pages hang on the holder
    async payer(h) { const m = await of(h); return m && stateOf(m) === 'active' ? { h: m.holder, id: short(m.holder), mandate: m } : { h, id: short(h), mandate: null }; },
    mandates: {
      async cut(h, asked = {}) {
        const holder = await store.peek(h); if (!holder) return { refuse: { status: 401, code: (await of(h)) ? 'A_SMALL_KEY_CUTS_NONE' : 'UNKNOWN_KEY', message: (await of(h)) ? 'this key is itself a mandate: only the key that holds the credit can cut another' : 'the sea does not know this key' } };
        if (!holder.seat || holder.seat.state === 'none') return { refuse: { status: 402, code: 'NO_CREDIT', message: 'this key holds nothing that was bought: a mandate spends credit, never free calls' } };
        const t = now(), caps = { call: micro(asked.cap_call_usd), day: micro(asked.cap_day_usd), month: micro(asked.cap_month_usd), total: micro(asked.cap_total_usd) }, bad = Object.entries(caps).find(([, v]) => v === undefined); if (bad) return { refuse: { status: 422, code: 'INVALID_ARGUMENT', message: `cap_${bad[0]}_usd is a sum in dollars with at most six places, like 0.50` } };
        // no limit named: a dollar a day. A key without any limit would be the first key again
        if (Object.values(caps).every((v) => v === null)) caps.day = OMEGA.microPerUsd;
        const doors = asked.doors === undefined ? [...DOORS] : [...new Set([].concat(asked.doors).map((d) => String(d).toLowerCase()))], odd = doors.find((d) => !DOORS.includes(d)); if (odd || !doors.length) return { refuse: { status: 422, code: 'INVALID_ARGUMENT', message: `doors are some of ${DOORS.join(', ')}${odd ? `; "${odd.slice(0, 20)}" is none` : ''}` } };
        const days = asked.days === undefined ? KONTOR.days : Number(asked.days); if (!Number.isInteger(days) || days < 1 || days > KONTOR.maxDays) return { refuse: { status: 422, code: 'INVALID_ARGUMENT', message: `days is a whole number from 1 to ${KONTOR.maxDays}` } };
        return serial(short(h), async () => {
          const list = (await kv.get(H(short(h)))) || []; if (list.length >= KONTOR.perHolder) return { refuse: { status: 429, code: 'RESOURCE_EXHAUSTED', message: `a key carries at most ${KONTOR.perHolder} mandates: end one first (DELETE ${KONTOR.door}/<id>)` } };
          const key = `mls_${randomBytes(24).toString('base64url')}`, ch = sha(key), m = { v: 1, id: idOf('m', 14), idh: short(ch), h: ch, holder: h, label: String(asked.label ?? '').replace(/[^\p{L}\p{N} ._:/-]/gu, '').trim().slice(0, 60) || null, doors, caps, at: new Date(t).toISOString(), until: new Date(t + days * DAY * 1000).toISOString(), used: { d: '', day: 0, m: '', month: 0, total: 0 } };
          const p = problems('mandate', docOf(m)); if (p.length) throw new Error(p[0]);
          await firm(M(m.idh), m, ttlOf(m)); await firm(H(short(h)), [...list, m.idh], KONTOR.maxDays * DAY); return { key, mandate: docOf(m) };
        });
      },
      async list(h) { const out = []; for (const id of (await kv.get(H(short(h)))) || []) { const m = await kv.get(M(id)); if (m && m.holder === h) out.push(docOf(m)); } return out; },
      // ended at once: a call under way is finished, the next one is refused
      end(h, id) { return serial(short(h), async () => { const list = (await kv.get(H(short(h)))) || []; for (const x of list) { const m = await kv.get(M(x)); if (m && m.holder === h && m.id === id) { if (!m.revoked) { m.revoked = new Date(now()).toISOString(); await firm(M(x), m, ttlOf(m)); await firm(H(short(h)), list.filter((y) => y !== x), KONTOR.maxDays * DAY); } return { ok: true, mandate: docOf(m) }; } } return { ok: false }; }); },
      async own(h) { const m = await of(h); return m ? { ...docOf(m), left_micro: leftOf(m) } : null; },
    },
    async statement(h, month = monthOf(now())) { if (!/^\d{4}-\d\d$/.test(month)) return null; const b = await kv.get(B(short(h), month)); if (b) { const { ids, outs, ...x } = b; return { ...x, lines: b.lines || (await kv.get(L(short(h), month))) || [] }; } return { v: 1, month, calls: 0, micro: 0, back: 0, doors: {}, mandates: {}, lines: [] }; },
    // does the account agree with the limits? What every mandate says it spent this month is what the account wrote for it. For the breaker
    async agrees(h) { const b = await this.statement(h), out = []; for (const d of await this.mandates.list(h)) { const w = b.mandates[d.mandate_id]?.micro || 0; if (w !== d.used.month) out.push({ mandate: d.mandate_id, limit: d.used.month, account: w }); } return { ok: !out.length, out }; },
  };
}

// ---------------------------------------------------------------- one call, taken once: Idempotency-Key at every paid door
export function createOnceBook({ kv, now = () => Date.now() } = {}) {
  const mem = new Map(); const trim = () => { const t = now(); for (const [k, v] of mem) { if (mem.size <= KONTOR.idemMany && (v.running || t - v.at < KONTOR.idemMs)) break; if (!v.running) mem.delete(k); else break; } };
  // who: the key's hash; mark: what the caller wrote; what: the request in one line. run(free, hold) does the work; free: it was begun or paid before
  // (since 3.262) hold.tag: the mark the unit of this call is taken with (node/session.mjs, take). A node killed between the unit and an answer that brought
  // nothing gave it back to nobody: asked again, the call was free and empty, and the unit stayed gone. And killed before the unit, the answer was given away.
  // hold.begun: it was begun and never answered; then the record of the key knows whether the unit went (resume), and whoever does the work says hold.free = false
  // when it did not. (since 3.263) what went back is on the disk before anybody is told that nothing was taken. hold.after: what is done when the answer stands on the disk as paid
  return async function once({ who, door, mark, what }, run) {
    const s = String(mark ?? '').trim(); if (!s) return run(false); if (s.length > 200) return { conflict: 'an Idempotency-Key has at most 200 characters' };
    const k = sha(`${who}|${door}|${s}`), fp = sha(what), J = `kontor:i:${k}`, other = { conflict: 'this Idempotency-Key was used for another request: take a new one' }; trim();
    // who waits for a call that brought nothing tries itself, one after the other
    for (let m = mem.get(k); m; m = mem.get(k)) { if (m.fp !== fp) return other; const r = await m.res; if (r) return { ...r, replay: true }; if (mem.get(k) === m) mem.delete(k); }
    // the line stands in memory before anything is waited for: of twenty calls at the same moment one works and nineteen wait for it
    let settle; const res = new Promise((ok) => { settle = ok; }), line = { fp, at: now(), running: true, res }; mem.set(k, line); const drop = (r = null) => { if (mem.get(k) === line) mem.delete(k); settle(r); };
    const firm = async (v) => { if (typeof kv.setNow === 'function' && kv.setNow(J, v, KONTOR.idemKeep) !== false) return; await kv.set(J, v, KONTOR.idemKeep); };
    try {
      const kept = await kv.get(J); if (kept && kept.fp !== fp) { drop(); return other; }
      // known and past its day, or answered often enough: no answer is left here, and it is no new purchase either
      if (kept && (now() - kept.at > KONTOR.idemS * 1000 || (kept.again || 0) >= KONTOR.reruns)) { drop(); return { spent: `this Idempotency-Key belongs to a call of ${new Date(kept.at).toISOString()} that was ${kept.open ? 'begun' : 'answered and paid'} then, and its answer is no longer kept here. Send a new key for a new call` }; }
      const free = !!kept, tag = kept?.tag || randomBytes(6).toString('hex'), hold = { tag, free, begun: !!(kept?.open && kept.tag), after: null }; await firm(kept ? { ...kept, again: (kept.again || 0) + 1 } : { fp, at: now(), open: true, tag });
      const r = await run(free, hold); if (!r?.paid) { if (!hold.free) { if (typeof kv.setNow === 'function' && kv.setNow(J, null, 60) !== false) { /* on the disk */ } else if (typeof kv.del === 'function') await kv.del(J); else await kv.set(J, null, 60); } drop(); return r; }
      if (!free || kept.open) await firm({ fp, at: kept?.at || now(), ...(kept ? { again: (kept.again || 0) + 1 } : {}) }); await hold.after?.();
      if ((r.body?.length || 0) <= KONTOR.idemBytes) { line.running = false; settle(r); } else drop(r); return hold.free ? { ...r, replay: true } : r;
    } catch (e) { drop(); throw e; }
  };
}

// ---------------------------------------------------------------- what it will cost: before the work, at most this, for a quarter of an hour
export function quoteOf({ door = null, sku = null, units = 1, micro: each, version, rails, task = null, now = Date.now() }) {
  const q = { schema: OMEGA.quote, quote_id: idOf('q', 14), task_id: task, sku: sku || `door:${door}`, units, amount_micro: each * units, currency: 'USD', price_version: String(version).slice(0, 40), expires_at: new Date(now + KONTOR.quoteMs).toISOString(), service_class: door ? 'one answer, nothing for an empty one' : 'credit, delivered at once', allowed_rails: rails, reservation_required: !!door, at_most: true };
  const p = problems('quote', q); if (p.length) throw new Error(p[0]); return q;
}

// ---------------------------------------------------------------- a payment nobody could check. Until 3.249 the till delivered it all the same, without an
// end: a facilitator that is down would have been an open door. Now it is a gift with a size: so many a day for the sea and for one caller
export const GRACE = Object.freeze({ day: 25, caller: 2 });
export function createGrace({ now = () => Date.now(), size = GRACE } = {}) { let d = '', n = 0, by = new Map(); return { may(caller) { const t = dayOf(now()); if (t !== d) { d = t; n = 0; by = new Map(); } const c = String(caller || '?'), k = by.get(c) || 0; if (n >= size.day || k >= size.caller) return false; n++; by.set(c, k + 1); return true; }, today: () => (dayOf(now()) === d ? n : 0) }; }

// ---------------------------------------------------------------- the words a small key gets when it may not
const SAY = { call: 'one call at this door costs more than this key may spend at once', day: 'the limit of this key for today is reached', month: 'the limit of this key for this month is reached', total: 'this key has spent everything it was given', door: 'this key is not meant for this door', revoked: 'this key was ended by its holder', expired: 'this key has run out', credit: 'the credit behind this key is used up' };
export function mandateRefusal(s, base) {
  const status = ['revoked', 'expired'].includes(s.reason) ? 410 : s.reason === 'door' ? 403 : 402;
  return { status, body: { error: { code: `MANDATE_${String(s.reason).toUpperCase()}`, message: `${SAY[s.reason] || 'this key may not do that'}. Nothing was taken.` }, ...(s.cap !== undefined ? { limit_usd: usd(s.cap), spent_usd: usd(s.reason === 'call' ? 0 : s.used), this_call_usd: usd(s.price ?? s.used) } : {}), ...(s.doors ? { doors: s.doors } : {}), see: { method: 'GET', url: `${base}${KONTOR.door}`, with: 'the same key', gives: 'its limits and what is left' }, who_can_change_it: 'the person or program that gave you this key; the free doors of the sea stay open to you without it' } };
}
