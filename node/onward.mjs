// Mare Liberum · the next step (since 3.102, "Der nächste Schritt"). People arrive from ChatGPT's answers on the buy pages
// (/funnel.json arrivals, 1 Dec 2026), and nobody could say what they did next: whether they opened the free price check the
// page offers, the price history, a record, or nothing. Now the sea counts the step a person takes from one of its pages to
// another, by the kind of page they left and the kind they opened, and how many price checks people open in a browser.
//   who      a person in a browser who navigates: connect's countable(m, 'go') (node/connect.mjs), the same rule as the
//            arrivals (node/arrivals.mjs), so never the sea's own calls, crawlers, programs, driven browsers or prefetches
//   step     the Referer's host is the sea's own host (the host asked or the base address) and its path is another page than
//            the one opened; the kinds of page come from the paths alone (arrivalDoor), a reload of the same page is no step
//   once     a step counts once per network (an IPv4 address or an IPv6 /64), kind left, kind opened and UTC day, held in
//            memory as an HMAC under a key the process draws for itself and never writes down
//   checks   a person's browser that opens GET /deal?url=… or ?q=… counts once in checks, each time, wherever it came from:
//            the deal checks people open, beside all the checks that GET /deal counts (today.checks)
//   kept     only kinds of page and counts of a day (onward:day:<YYYY-MM-DD>, kept nine days); never the Referer's path, the
//            query, the address or the client string
//   same     the page itself is the same for everyone: a step changes no byte of what is answered
//   shown    /funnel.json, field onward (today, the last seven days, one line), and GET /deal, today.people
// This module imports only the leaves of the arrivals (their kinds of page) and connect's rule; nothing leads to the flow.
import { createHmac, randomBytes } from 'node:crypto';
import { countable } from './connect.mjs';
import { netKey } from './guard.mjs';
import { ARRIVAL, arrivalDoor } from './arrivals.mjs';

export const ONWARD = Object.freeze({
  doors: ARRIVAL.doors,
  keepSeconds: 9 * 86400,
  days: 7,
  // the steps a line names at most, most first
  lineMax: 6,
  // at most this many network steps a day are held in memory; past that no more steps are counted that day
  limit: 50000,
});

export const ONWARD_RULE = 'A step counts when a person in a browser opens a page of the sea from another of its pages (the Referer is the sea\'s own host): once per network, kind of page left, kind of page opened and UTC day; a reload of the same page is no step. A deal check a person\'s browser opens counts in checks each time. Only kinds of page and counts are kept, never the link, the query, the address or anything about the person; the sea\'s own calls, crawlers, programs, driven browsers and prefetches count nowhere, and every page is the same for everyone.';

// The step a navigation takes: { from, to } when the Referer is another page of the sea's own host, else null.
export function stepOf({ path, referer, hosts = [] } = {}) {
  let ref = null; try { ref = referer ? new URL(String(referer)) : null; } catch { ref = null; }
  if (!ref || !/^https?:$/.test(ref.protocol)) return null;
  const own = new Set(hosts.map((h) => String(h || '').toLowerCase()).filter(Boolean));
  if (!own.has(ref.hostname.toLowerCase())) return null;
  const at = String(path || '/').split(/[?#]/)[0].replace(/\/+$/, '') || '/', was = ref.pathname.replace(/\/+$/, '') || '/';
  if (at === was) return null;
  return { from: arrivalDoor(was), to: arrivalDoor(at) };
}

// Whether a navigation opens a deal check: GET /deal with a product page or words (never the paid door, never the how-to).
export const dealOpened = (path, query) => /^\/deal\/?$/.test(String(path || '')) && Boolean(query?.get?.('url') || query?.get?.('q') || query?.get?.('name'));

const bump = (into, a, b, n = 1) => { const c = (into[a] ||= {}); c[b] = (Number(c[b]) || 0) + n; };
const okDoor = (d) => ONWARD.doors.includes(d);
const mergeSteps = (a, b) => { const o = {}; for (const src of [a, b]) for (const [f, ts] of Object.entries(src || {})) if (okDoor(f) && ts && typeof ts === 'object') for (const [t, n] of Object.entries(ts)) if (okDoor(t) && Number(n) > 0) bump(o, f, t, Number(n)); return o; };
const mergeDay = (a, b) => ({ steps: mergeSteps(a?.steps, b?.steps), checks: (Number(a?.checks) || 0) + (Number(b?.checks) || 0) });
const sumOf = (steps) => Object.values(steps || {}).reduce((s, ts) => s + Object.values(ts).reduce((t, n) => t + (Number(n) || 0), 0), 0);
// the steps into one kind of page, by the kind left: { buy: 2, seen: 1 }
export const intoOf = (steps, to) => Object.fromEntries(Object.entries(steps || {}).filter(([, ts]) => Number(ts?.[to]) > 0).map(([f, ts]) => [f, Number(ts[to])]));

// The one line a person and the Lotse read: the steps of a day, most first, and the checks people opened.
export function onwardLine(day) {
  const steps = day?.steps || {}, total = sumOf(steps), checks = Number(day?.checks) || 0;
  const pairs = Object.entries(steps).flatMap(([f, ts]) => Object.entries(ts).map(([t, n]) => [`${f} → ${t}`, Number(n) || 0]))
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, ONWARD.lineMax).map(([k, n]) => `${k} ${n}`);
  return `People who went on from one page of the sea to another today: ${total}${pairs.length ? ` (${pairs.join(', ')})` : ''}. Deal checks opened by people in a browser: ${checks}.`;
}

// The counter of one node. kv: the node's store; now: the clock (ISO); key: the HMAC key for the networks of a day (drawn here
// when not given, held in memory only).
export function createOnward(kv, { now = () => new Date().toISOString(), key = randomBytes(32), limit = ONWARD.limit } = {}) {
  let day0 = '', held = new Set(), pend = {}, chain = Promise.resolve();
  const dayKey = (d) => `onward:day:${d}`;
  const flush = () => (chain = chain.then(async () => {
    const snap = pend; pend = {};
    for (const [d, b] of Object.entries(snap)) {
      try { await kv.set(dayKey(d), mergeDay(await kv.get(dayKey(d)), b), ONWARD.keepSeconds); } catch { pend[d] = mergeDay(pend[d], b); }
    }
  }).catch(() => {}));
  return {
    // m: what connect's rule reads (own, readOnly, kind, driven, mode, dest, purpose) and the address (ip);
    // at: { path, referer, hosts: the sea's own hosts, deal: whether the navigation opens a deal check }
    count(m, at = {}) {
      if (!kv || !countable(m, 'go')) return false;
      const d = now().slice(0, 10);
      if (d !== day0) { day0 = d; held = new Set(); }
      let counted = false;
      if (at.deal) { (pend[d] ||= { steps: {}, checks: 0 }).checks += 1; counted = true; }
      const s = stepOf(at);
      if (s) {
        const h = createHmac('sha256', key).update(`${d}|${netKey(m.ip)}|${s.from}|${s.to}`).digest('base64url').slice(0, 22);
        if (!held.has(h) && held.size < limit) { held.add(h); bump((pend[d] ||= { steps: {}, checks: 0 }).steps, s.from, s.to); counted = true; }
      }
      if (counted) flush();
      return counted;
    },
    settle: () => chain,
    // today by kind left and kind opened, the checks people opened, the last seven days, one line
    async stats() {
      await chain;
      const today = now().slice(0, 10), days = Array.from({ length: ONWARD.days }, (_, i) => new Date(Date.parse(today) - i * 86400e3).toISOString().slice(0, 10));
      const got = await Promise.all(days.map((d) => Promise.resolve(kv?.get(dayKey(d))).catch(() => null)));
      const per = days.map((d, i) => mergeDay(got[i], pend[d]));
      return {
        today: per[0].steps, total_today: sumOf(per[0].steps), deal_checks_by_people_today: per[0].checks,
        last_7_days: { steps: per.reduce((s, x) => s + sumOf(x.steps), 0), deal_checks_by_people: per.reduce((s, x) => s + x.checks, 0), days: days.map((d, i) => ({ day: d, steps: sumOf(per[i].steps), deal_checks_by_people: per[i].checks })) },
        line: onwardLine(per[0]), rule: ONWARD_RULE,
      };
    },
    // what GET /deal adds to today: the checks people opened and the pages of the sea they came from
    async dealToday() {
      const s = await this.stats();
      return { opened_by_people: s.deal_checks_by_people_today, from_pages: intoOf(s.today, 'deal'), line: s.line };
    },
  };
}
const INST = new WeakMap();
export const onwardOf = (kv) => { if (!kv) return null; let a = INST.get(kv); if (!a) INST.set(kv, (a = createOnward(kv))); return a; };
