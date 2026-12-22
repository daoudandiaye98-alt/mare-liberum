// Mare Liberum · the account of the minutes (since 3.250, order OMEGA-22): what node/takt.mjs shows for a day, kept for a month and for whoever
// pays, and the three states a tariff goes through before it takes money from anybody:
//   shadow   (MARE_TAKT=count, as until 3.249) every minute is written down as what it would have cost; nothing is taken from anybody
//   canary   (MARE_TAKT=canary, the default since 3.250; a shadow until seven days are counted) the same, and those who said yes themselves (POST /takt {"join": true} with a key that holds bought credit) are really charged:
//            at most CANARY.payers of them and CANARY.dayMicro a day for the whole sea
//   live     (MARE_TAKT=on) everybody who said yes. Only from the day in MARE_TAKT_FROM on, and that day has to be at least seven days after the
//            first counted one (promised on /takt since 3.248); before it, or without it, "on" is a shadow and says so
// Who never said yes is never charged, in no state: a contract that runs is not changed by a switch. Credit is prepaid (node/kontor.mjs), so a
// minute costs one unit of what was bought before, and when nothing is left the minutes are free and only counted.
// The month stands on the disk and hangs on whoever pays: fifty small keys of one credit (mandates) share one free ten, one 50 a day and one
// 1,000 a month; until 3.249 every key had its own, and a restart forgot the day. Whole numbers only: 1 Takt = 1,000 millionths of a dollar.
// If the sum of the days does not give the month, nothing is charged until somebody has looked (the breaker). A leaf: it imports nothing.
export const TAKT_LAW = Object.freeze({ micro: 1_000, perMinute: 10, freeDay: 10, capDay: 50, capMonth: 1_000, noticeDays: 7, countedSince: '2026-12-20', keepDays: 420 });
export const CANARY = Object.freeze({ payers: 20, dayMicro: 1_000_000 });
const DAY = 86_400_000, dayOf = (t) => new Date(t).toISOString().slice(0, 10), of = (units) => Math.min(TAKT_LAW.capDay, Math.max(0, units - TAKT_LAW.freeDay));
export const monthOf = (days) => Math.min(TAKT_LAW.capMonth, Object.values(days).reduce((s, u) => s + of(u), 0));
// → { state, why }: what the switch really does on this day
export function lawOf(mode, from, now = Date.now()) {
  if (mode === 'off') return { state: 'off', why: 'the count is switched off' }; if (mode !== 'on' && mode !== 'canary') return { state: 'shadow', why: 'counted and shown, nobody is charged' };
  const least = Date.parse(`${TAKT_LAW.countedSince}T00:00:00Z`) + TAKT_LAW.noticeDays * DAY, t = Date.parse(`${from || ''}T00:00:00Z`);
  if (mode === 'canary') return now < least ? { state: 'shadow', why: `from ${dayOf(least)} on, minutes past the free ten are taken from the credit of those who said yes themselves, and of nobody else` } : { state: 'canary', why: 'only those who said yes themselves are charged, few and little' };
  if (!Number.isFinite(t)) return { state: 'shadow', why: 'no first day is published (MARE_TAKT_FROM), so nobody is charged' }; if (t < least) return { state: 'shadow', why: `the first day has to be ${dayOf(least)} or later: seven days of counting were promised` }; if (now < t) return { state: 'shadow', why: `charging begins on ${from}` };
  return { state: 'live', why: `since ${from}, for those who said yes` };
}

export function createTaktBook({ kv, now = () => Date.now(), mode = 'count', from = process.env.MARE_TAKT_FROM, charge = async () => ({ ok: false }), credit = async () => false } = {}) {
  const K = (id, m) => `taktbook:${id}:${m}`, chains = new Map(), serial = (k, fn) => { const run = (chains.get(k) || Promise.resolve()).then(fn, fn), tail = run.then(() => {}, () => {}); chains.set(k, tail); tail.then(() => { if (chains.get(k) === tail) chains.delete(k); }); return run; };
  const fresh = (m) => ({ v: 1, month: m, days: {}, takte: 0, taken: 0, free: 0, min: -1, n: 0 }), S = 'taktbook:sum', sumOf = async (d) => { const b = (await kv.get(S)) || {}; return b[d] || { counted: 0, taken: 0, unpaid: 0 }; };
  const sum = (d, add) => serial(S, async () => { const b = { ...((await kv.get(S)) || {}) }, x = { counted: 0, taken: 0, unpaid: 0, ...b[d] }; for (const [k, v] of Object.entries(add)) x[k] = (x[k] || 0) + v; b[d] = x; await kv.set(S, Object.fromEntries(Object.entries(b).sort(([a], [c]) => (a < c ? 1 : -1)).slice(0, TAKT_LAW.keepDays)), TAKT_LAW.keepDays * 86_400); });
  const yes = async () => (await kv.get('taktbook:yes')) || {};
  return {
    law: () => lawOf(mode, from, now()),
    // n usable answers for whoever pays (id; h is the hash the credit hangs on) → { takte: of the day, month, charged }
    async note(id, h, n = 1) {
      const law = lawOf(mode, from, now()); if (law.state === 'off' || !(n > 0)) return null;
      return serial(id, async () => {
        const t = now(), d = dayOf(t), m = d.slice(0, 7), x = (await kv.get(K(id, m))) || fresh(m), mi = Math.floor(t / 60_000), was = monthOf(x.days);
        if (x.min !== mi) { x.min = mi; x.n = 0; } const b = Math.ceil(x.n / TAKT_LAW.perMinute); x.n += n; x.days[d] = (x.days[d] || 0) + Math.ceil(x.n / TAKT_LAW.perMinute) - b; const more = monthOf(x.days) - was; let took = 0;
        if (more > 0) {
          const sound = x.takte === was, said = law.state === 'shadow' ? null : (await yes())[id]; x.takte = was + more;
          if (said && sound) { const room = law.state === 'live' ? Infinity : Math.floor((CANARY.dayMicro - (await sumOf(d)).taken * TAKT_LAW.micro) / TAKT_LAW.micro); for (let i = 0; i < Math.min(more, room); i++) { const r = await charge(h).catch(() => ({ ok: false })); if (!r?.ok) break; took++; } }
          x.taken += took; x.free += more - took; await sum(d, { counted: more, taken: took, ...(said ? { unpaid: more - took } : {}) });
        }
        await kv.set(K(id, m), x, 100 * 86_400); return { takte: of(x.days[d]), cap: TAKT_LAW.capDay, month: x.takte, took };
      });
    },
    async mine(id) { const t = now(), m = dayOf(t).slice(0, 7), x = (await kv.get(K(id, m))) || fresh(m), said = (await yes())[id]; return { month: m, today: of(x.days[dayOf(t)] || 0), at_most_a_day: TAKT_LAW.capDay, this_month: x.takte, at_most_a_month: TAKT_LAW.capMonth, would_cost_usd: x.takte * TAKT_LAW.micro / 1e6, taken_usd: x.taken * TAKT_LAW.micro / 1e6, said_yes: said ? said.at : null, sound: x.takte === monthOf(x.days) }; },
    // saying yes and taking it back: by the key itself, never by somebody else, and only with bought credit behind it
    join: (id, h) => serial('yes', async () => { const y = { ...(await yes()) }, law = lawOf(mode, from, now()); if (y[id]) return { ok: true, again: true, at: y[id].at }; if (!(await credit(h))) return { ok: false, why: 'credit' }; if (law.state !== 'live' && Object.keys(y).length >= CANARY.payers) return { ok: false, why: 'full' }; y[id] = { at: new Date(now()).toISOString() }; await kv.set('taktbook:yes', y, 4000 * 86_400); return { ok: true, at: y[id].at }; }),
    leave: (id) => serial('yes', async () => { const y = { ...(await yes()) }; delete y[id]; await kv.set('taktbook:yes', y, 4000 * 86_400); return { ok: true }; }),
    // for everybody, words apart: counted, would have cost, taken from credit that was paid before. Taken credit is no new money: it was booked when it was bought
    async open() { const d = dayOf(now()), a = await sumOf(d), b = await sumOf(dayOf(now() - DAY)), one = (x) => ({ counted: x.counted, would_have_cost_usd: x.counted * TAKT_LAW.micro / 1e6, taken_from_credit_usd: x.taken * TAKT_LAW.micro / 1e6, said_yes_but_no_credit_left: x.unpaid }); return { ...lawOf(mode, from, now()), said_yes: Object.keys(await yes()).length, today: one(a), yesterday: one(b), note: 'taken from credit that was paid before: no new income, it stands in the books once, on the day it was bought' }; },
  };
}
