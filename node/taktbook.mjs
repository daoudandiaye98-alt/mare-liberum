// Mare Liberum · the account of the minutes (since 3.250, order OMEGA-22): what node/takt.mjs shows for a day, kept for a month and for whoever
// pays, and the states a tariff goes through before it takes money from anybody:
//   shadow   (MARE_TAKT=count) every minute is written down as what it would have cost; nothing is taken from anybody
//   canary   (MARE_TAKT=canary, the default) from the published day on, those who said yes themselves (POST /takt {"join": true} with a key that holds
//            bought credit) are really charged: at most CANARY.payers of them and CANARY.dayMicro a day for the whole sea
//   live     (MARE_TAKT=on) from the published day on, everybody who said yes
// (since 3.256, order OMEGA II P0-A) Both need the same three things, and without one of them they are a shadow and say which one is missing: a first day
// that is published (MARE_TAKT_FROM, on /takt), at least seven days after the first counted one, and the seven days before it each closed with books that
// agree. Until 3.255 a canary looked at no published day and at no closed day: on 27 December it would have begun by itself.
// Who never said yes is never charged, in no state: a contract that runs is not changed by a switch, and a yes is to the tariff of its day (LAW_MARK): another
// tariff needs another yes. Credit is prepaid (node/kontor.mjs), so a minute costs one unit of what was bought before, and when nothing is left the minutes
// are free and only counted.
// The month stands on the disk and hangs on whoever pays: fifty small keys of one credit (mandates) share one free ten, one 50 a day and one
// 1,000 a month; until 3.249 every key had its own, and a restart forgot the day. Whole numbers only: 1 Takt = 1,000 millionths of a dollar.
// If the sum of the days does not give the month, nothing is charged until somebody has looked (the breaker).
// (since 3.256, P0-B) A charge survives a crash at every line of it, and is never made twice. Each step is on the disk before the next one begins:
//   1 the minutes and what is meant to be charged for them (open)          2 a place under the day's cap of the sea (hold)
//   3 the unit, taken together with its number in the same record of the key (node/session.mjs, minute), so the same number is never taken again
//   4 the place becomes "taken", once                                       5 the month is closed for these minutes (open gone)
// A node that starts looks at what stands open and asks the record of the key how far it came. Nothing is charged afterwards for a minute that was not
// charged then: it was free. A leaf: it imports nothing.
export const TAKT_LAW = Object.freeze({ micro: 1_000, perMinute: 10, freeDay: 10, capDay: 50, capMonth: 1_000, noticeDays: 7, countedSince: '2026-12-20', keepDays: 420 });
export const CANARY = Object.freeze({ payers: 20, dayMicro: 1_000_000 });
const DAY = 86_400_000, dayOf = (t) => new Date(t).toISOString().slice(0, 10), of = (units) => Math.min(TAKT_LAW.capDay, Math.max(0, units - TAKT_LAW.freeDay));
export const monthOf = (days) => Math.min(TAKT_LAW.capMonth, Object.values(days).reduce((s, u) => s + of(u), 0));
export const SHADOW = Object.freeze({ days: 7, within: 2, payers: 20_000 });
// the tariff a yes was given to
export const LAW_MARK = `takt/1:${TAKT_LAW.micro}/${TAKT_LAW.perMinute}/${TAKT_LAW.freeDay}/${TAKT_LAW.capDay}/${TAKT_LAW.capMonth}`;
// the seven days before the first one, each with its verdict → { ok, missing: [days], broken: [days] }
export function shadowOf(verdicts, from) {
  const t = Date.parse(`${from || ''}T00:00:00Z`); if (!Number.isFinite(t)) return { ok: false, missing: [], broken: [] };
  const l = Array.from({ length: SHADOW.days }, (_, i) => dayOf(t - (SHADOW.days - i) * DAY)), missing = l.filter((d) => !verdicts?.[d]), broken = l.filter((d) => verdicts?.[d] && verdicts[d].ok !== true); return { ok: !missing.length && !broken.length, missing, broken };
}
// → { state, why }: what the switch really does on this day. verdicts: how the days were closed (settle)
export function lawOf(mode, from, now = Date.now(), verdicts = null) {
  if (mode === 'off') return { state: 'off', why: 'the count is switched off' }; if (mode !== 'on' && mode !== 'canary') return { state: 'shadow', why: 'counted and shown, nobody is charged' };
  const least = Date.parse(`${TAKT_LAW.countedSince}T00:00:00Z`) + TAKT_LAW.noticeDays * DAY, t = /^\d{4}-\d\d-\d\d$/.test(String(from || '')) ? Date.parse(`${from}T00:00:00Z`) : NaN, no = (why) => ({ state: 'shadow', why });
  if (!Number.isFinite(t) || dayOf(t) !== from) return no('no first day is published, so nobody is charged'); if (t < least) return no(`the first day has to be ${dayOf(least)} or later: seven days of counting were promised`);
  const said = mode === 'canary' ? 'for those who said yes themselves, few and little' : 'for those who said yes'; if (now < t) return no(`charging begins on ${from}, ${said}, if the seven days before it are closed with books that agree`);
  const p = shadowOf(verdicts, from); if (!p.ok) return no(`${from} came, but the seven days before it are not all closed with books that agree (${[...p.missing.map((d) => `${d} is missing`), ...p.broken.map((d) => `${d} did not agree`)].slice(0, 7).join(', ')}), so nobody is charged`);
  return { state: mode === 'canary' ? 'canary' : 'live', why: `since ${from}, ${said}` };
}

// minute(h, { m, n }): takes unit number n of month m from the credit of a key, once, and says { ok }; marked(h): { m, n } of the last one taken, or null
export function createTaktBook({ kv, now = () => Date.now(), mode = 'count', from = process.env.MARE_TAKT_FROM, minute = async () => ({ ok: false }), marked = async () => null, credit = async () => false, log = () => {}, cut = () => {} } = {}) {
  const K = (id, m) => `taktbook:${id}:${m}`, T = (d) => `taktbook:till:${d}`, W = (d) => `taktbook:who:${d}`, chains = new Map(), serial = (k, fn) => { const run = (chains.get(k) || Promise.resolve()).then(fn, fn), tail = run.then(() => {}, () => {}); chains.set(k, tail); tail.then(() => { if (chains.get(k) === tail) chains.delete(k); }); return run; };
  // what money hangs on is on the disk before the next step (node/disk.mjs, setNow); where a node has none, in its store
  const firm = async (k, v, ttl) => { if (typeof kv.setNow === 'function') { const r = kv.setNow(k, v, ttl); if (r !== false) return; } await kv.set(k, v, ttl); };
  const fresh = (m) => ({ v: 1, month: m, days: {}, takte: 0, taken: 0, free: 0, min: -1, n: 0 }), S = 'taktbook:sum', V = 'taktbook:shadow', P = 'taktbook:open', Y = 'taktbook:yes', LONG = 4000 * 86_400, sumOf = async (d) => { const b = (await kv.get(S)) || {}; return b[d] || { counted: 0, taken: 0, unpaid: 0 }; };
  const sum = (d, id, add) => serial(S, async () => {
    const b = { ...((await kv.get(S)) || {}) }, x = { counted: 0, taken: 0, unpaid: 0, ...b[d] }; for (const [k, v] of Object.entries(add)) x[k] = (x[k] || 0) + v; b[d] = x; await kv.set(S, Object.fromEntries(Object.entries(b).sort(([a], [c]) => (a < c ? 1 : -1)).slice(0, TAKT_LAW.keepDays)), TAKT_LAW.keepDays * 86_400);
    const w = { ...((await kv.get(W(d))) || {}) }; if (w[id] || Object.keys(w).length < SHADOW.payers) w[id] = (w[id] || 0) + (add.counted || 0); await kv.set(W(d), w, 40 * 86_400);
  });
  const yes = async () => (await kv.get(Y)) || {}, agreed = async (id) => { const y = (await yes())[id]; return y && y.law === LAW_MARK ? y : null; };
  // a day is closed within two days of its end: what every payer's own month says of it is what the sum of the sea says. A day nobody closed is missing
  const settle = () => serial(V, async () => {
    const v = { ...((await kv.get(V)) || {}) }; let news = false;
    for (let i = 1; i <= SHADOW.within; i++) {
      const d = dayOf(now() - i * DAY); if (d < TAKT_LAW.countedSince || v[d]) continue; const w = (await kv.get(W(d))) || {}, s = (await sumOf(d)).counted, l = Object.entries(w), wrong = [];
      for (const [id, n] of l) { const x = await kv.get(K(id, d.slice(0, 7))), of1 = of(x?.days?.[d] || 0); if (!x || x.takte !== monthOf(x.days) || (n !== of1 && !(n < of1 && x.takte === TAKT_LAW.capMonth))) wrong.push(id); }
      const all = l.reduce((a, [, n]) => a + n, 0); v[d] = { ok: all === s && !wrong.length && l.length < SHADOW.payers, payers: l.length, counted: s, at: new Date(now()).toISOString(), ...(all === s ? {} : { sum: all }), ...(wrong.length ? { wrong: wrong.length } : {}) }; news = true; if (!v[d].ok) log('mare_taktbook', `${d} did not agree: ${JSON.stringify(v[d])}`);
    }
    if (news) await firm(V, Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 60)), 90 * 86_400); return v;
  });
  const lawNow = async () => { let v = (await kv.get(V)) || {}; if (mode !== 'off' && !v[dayOf(now() - DAY)] && dayOf(now() - DAY) >= TAKT_LAW.countedSince) v = await settle(); return lawOf(mode, from, now(), v); };
  // a place under the cap of the day, for all payers one after the other: what is held counts as taken
  const hold = (d, id, from0, more, all) => serial(T(d), async () => { const x = (await kv.get(T(d))) || { taken: 0, hold: {} }, room = all ? Infinity : Math.floor(CANARY.dayMicro / TAKT_LAW.micro) - x.taken - Object.values(x.hold).reduce((s, h) => s + h.k, 0), k = Math.max(0, Math.min(more, room)); if (k) { x.hold[id] = { from: from0, k }; await firm(T(d), x, 420 * 86_400); } return k; });
  const book = (d, id, from0, took) => serial(T(d), async () => { const x = (await kv.get(T(d))) || { taken: 0, hold: {} }; if (x.hold[id]?.from !== from0) return; delete x.hold[id]; x.taken += took; await firm(T(d), x, 420 * 86_400); });
  const pending = (id, m) => serial(P, async () => { const x = { ...((await kv.get(P)) || {}) }; if (m) x[id] = m; else if (x[id]) delete x[id]; else return; await firm(P, x, LONG); });
  // what a crash left open: the record of the key knows the last number that was taken from it
  let mended = null; const mend = () => (mended ||= (async () => {
    let n = 0; for (const [id, m] of Object.entries((await kv.get(P)) || {})) await serial(id, async () => {
      const x = await kv.get(K(id, m)), o = x?.open; if (!o) return pending(id, null); const k = await marked(o.h).catch(() => null), took = k?.m === m ? Math.max(0, Math.min(o.more, k.n - o.from)) : 0;
      if (took) await minute(o.h, k).catch(() => null); // (it is taken already: this writes its line in the account of the key, if that is missing)
      await book(o.d, id, o.from, took); delete x.open; x.taken += took; x.free += o.more - took; await firm(K(id, m), x, 100 * 86_400); await pending(id, null); await sum(o.d, id, { counted: o.more, taken: took, unpaid: o.more - took }); n++;
    }); if (n) log('mare_taktbook', `${n} minute${n === 1 ? '' : 's'} that stood open at the start ${n === 1 ? 'is' : 'are'} closed`); return n;
  })().catch((e) => { mended = null; throw e; }));
  return {
    law: lawNow, settle, mend, async verdicts() { return (await kv.get(V)) || {}; },
    // n usable answers for whoever pays (id; h is the hash the credit hangs on) → { takte: of the day, month, charged }
    async note(id, h, n = 1) {
      const law = await lawNow(); if (law.state === 'off' || !(n > 0)) return null; await mend();
      return serial(id, async () => {
        const t = now(), d = dayOf(t), m = d.slice(0, 7), x = structuredClone((await kv.get(K(id, m))) || fresh(m)), mi = Math.floor(t / 60_000), was = monthOf(x.days);
        if (x.min !== mi) { x.min = mi; x.n = 0; } const b = Math.ceil(x.n / TAKT_LAW.perMinute); x.n += n; x.days[d] = (x.days[d] || 0) + Math.ceil(x.n / TAKT_LAW.perMinute) - b; const more = monthOf(x.days) - was; let took = 0;
        if (more > 0) {
          const sound = x.takte === was, said = law.state === 'shadow' ? null : await agreed(id); x.takte = was + more;
          if (said && sound) {
            x.open = { d, from: was, more, h }; await firm(K(id, m), x, 100 * 86_400); await pending(id, m); cut('open');
            const k = await hold(d, id, was, more, law.state === 'live'); cut('hold');
            // the yes is asked for again before every unit: who took it back a moment ago is not charged
            for (let i = 1; i <= k; i++) { if (!(await agreed(id))) break; const r = await minute(h, { m, n: was + i }).catch(() => ({ ok: false })); if (!r?.ok) break; took++; cut('taken'); }
            if (k) await book(d, id, was, took); cut('booked'); delete x.open;
          }
          x.taken += took; x.free += more - took; if (said && sound) { await firm(K(id, m), x, 100 * 86_400); cut('closed'); await pending(id, null); } await sum(d, id, { counted: more, taken: took, ...(said ? { unpaid: more - took } : {}) });
        }
        await kv.set(K(id, m), x, 100 * 86_400); return { takte: of(x.days[d]), cap: TAKT_LAW.capDay, month: x.takte, took };
      });
    },
    async mine(id) { const t = now(), m = dayOf(t).slice(0, 7), x = (await kv.get(K(id, m))) || fresh(m), said = await agreed(id); return { month: m, today: of(x.days[dayOf(t)] || 0), at_most_a_day: TAKT_LAW.capDay, this_month: x.takte, at_most_a_month: TAKT_LAW.capMonth, would_cost_usd: x.takte * TAKT_LAW.micro / 1e6, taken_usd: x.taken * TAKT_LAW.micro / 1e6, said_yes: said ? said.at : null, sound: x.takte === monthOf(x.days) }; },
    // saying yes and taking it back: by the key itself, never by somebody else, and only with bought credit behind it. credit(h): true, false or 'covered'
    // (a fleet has its light calls in its price)
    join: async (id, h) => { const law = await lawNow(); return serial(Y, async () => { const y = { ...(await yes()) }; if (y[id]?.law === LAW_MARK) return { ok: true, again: true, at: y[id].at }; const c = await credit(h); if (c !== true) return { ok: false, why: c || 'credit' }; if (law.state !== 'live' && Object.keys(y).filter((k) => k !== id).length >= CANARY.payers) return { ok: false, why: 'full' }; y[id] = { at: new Date(now()).toISOString(), law: LAW_MARK }; await firm(Y, y, LONG); return { ok: true, at: y[id].at }; }); },
    // it waits for a minute that is being charged right now: when it answers, nothing is taken any more
    leave: (id) => serial(id, () => serial(Y, async () => { const y = { ...(await yes()) }; delete y[id]; await firm(Y, y, LONG); return { ok: true }; })),
    // for everybody, words apart: counted, would have cost, taken from credit that was paid before. Taken credit is no new money: it was booked when it was bought
    // who said yes to the tariff of today
    said: async (id) => !!(await agreed(id)),
    async open() { const law = await lawNow(), d = dayOf(now()), a = await sumOf(d), b = await sumOf(dayOf(now() - DAY)), v = (await kv.get(V)) || {}, one = (x) => ({ counted: x.counted, would_have_cost_usd: x.counted * TAKT_LAW.micro / 1e6, taken_from_credit_usd: x.taken * TAKT_LAW.micro / 1e6, said_yes_but_no_credit_left: x.unpaid }); return { ...law, first_day: /^\d{4}-\d\d-\d\d$/.test(String(from || '')) ? from : null, said_yes: Object.keys(await yes()).length, today: one(a), yesterday: one(b), days_closed: Object.entries(v).sort(([p], [q]) => (p < q ? 1 : -1)).slice(0, SHADOW.days).map(([day, x]) => ({ day, agree: x.ok, payers: x.payers, counted: x.counted })), note: 'taken from credit that was paid before: no new income, it stands in the books once, on the day it was bought' }; },
  };
}
