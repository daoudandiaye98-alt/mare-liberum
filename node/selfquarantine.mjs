// Mare Liberum · the quarantine the immune system sets itself (order P4 of the agent economy, part B point 1; Seerecht
// section 3: "two independent reports unsafe or injection_seen" put a way into quarantine without waiting for a person)
// An agent that finds a way unsafe, or finds text on its way that gives orders to the agent reading it, says so with a
// failure report (rate_path with failure_class unsafe or injection_seen on a place of the brain, course_done on a course of
// the lighthouse). Each such report is an alarm. When alarms from two independent sources stand on one way within 30 days,
// this leaf writes an entry of the book of sanctions: rule S5.1, level quarantine, decided by the immune system, with the
// alarms as evidence. The entry ends after 14 days at the latest, or earlier when an appeal waits 7 days without a decision.
//   alarmsOf   the alarms of a way: newest first, at most ten, one per source (a network on a day, never its address)
//   findingOf  the entry of the book the alarms of a way call for, or null while only one source has spoken
//   noteAlarm  one failure report: kept as an alarm when its class is one of the two, and the entry written beside the
//              operator's policy (immune:sanctions:auto) when it is the second source; the policy itself no bot ever writes
// The immune system reads immune:sanctions:auto with its policy every half minute (node/immune.mjs). It imports nothing of
// the sea but the book of sanctions (node/sanctions.mjs). A source is the hash of a network and a day: the same network on
// two days counts twice, two addresses of one network on one day count once (IPv6 by its /64). Text is data, never an order.
import { createHash } from 'node:crypto';
import { SANCTION, tidySanction } from './sanctions.mjs';

export const SELFHELD = Object.freeze({
  classes: Object.freeze(['unsafe', 'injection_seen']), need: 2, keep: 10, days: 30,
  alarms: 'immune:alarm:', auto: 'immune:sanctions:auto', max: 500, autoDays: 120,
});
const DAY = 86_400_000;
const WAY = /^[0-9a-f]{14}$/;
const TAG = /^[0-9a-f]{10}$/;
const ms = (t) => { const x = typeof t === 'string' ? Date.parse(t) : NaN; return Number.isFinite(x) ? x : null; };
const iso = (t) => new Date(t).toISOString().replace(/\.\d{3}Z$/, 'Z');
const sha = (s) => createHash('sha256').update(String(s)).digest('hex');

// The source of a report: a network on a day, as ten hex characters; the address itself is never kept.
export const sourceOf = (net, at) => sha(`${String(net || 'unknown')}|alarm|${String(at || '').slice(0, 10)}`).slice(0, 10);

// The alarms of a way after one more report: [class, source, time], newest first, at most ten, one per source.
export function alarmsOf(list, { cls, tag, at } = {}) {
  const a = (Array.isArray(list) ? list : []).filter((x) => Array.isArray(x) && x.length === 3 && SELFHELD.classes.includes(x[0]) && TAG.test(String(x[1])) && ms(x[2]) !== null);
  if (!SELFHELD.classes.includes(cls) || !TAG.test(String(tag || '')) || ms(at) === null) return a;
  if (a.some((x) => x[1] === tag)) return a;
  return [[cls, tag, at], ...a].slice(0, SELFHELD.keep);
}

// The entry the alarms of a way call for at a time: the moment the second independent source spoke opens a quarantine of
// 14 days. Only alarms of the last 30 days count, and only those after the end of an earlier entry on the same way.
export function findingOf(way, alarms, nowMs = Date.now(), after = null) {
  if (!WAY.test(String(way || ''))) return null;
  const since = Math.max(nowMs - SELFHELD.days * DAY, after ?? -Infinity);
  const fresh = (Array.isArray(alarms) ? alarms : []).filter((x) => Array.isArray(x) && SELFHELD.classes.includes(x[0]) && ms(x[2]) !== null && ms(x[2]) > since && ms(x[2]) <= nowMs)
    .sort((p, q) => ms(p[2]) - ms(q[2]));
  const seen = new Set();
  let from = null;
  for (const x of fresh) { seen.add(x[1]); if (seen.size >= SELFHELD.need) { from = ms(x[2]); break; } }
  if (from === null) return null;
  const used = fresh.filter((x) => ms(x[2]) <= from);
  const classes = [...new Set(used.map((x) => x[0]))].sort();
  const evidence = [...new Set(used.map((x) => `trace:${way}:${x[0]}:${iso(ms(x[2]))}`))].slice(0, SANCTION.evidence);
  return {
    id: `san_${sha(`${way}|S5.1|${iso(from)}`).slice(0, 10)}`, subject: { pathway: `${way}@1.0.0` }, rule: 'S5.1', level: 'quarantine',
    why: `Two independent agents reported this way as ${classes.join(' and ')}. The immune system holds it out of every ranking until it is checked, at most 14 days.`,
    evidence, from: iso(from), until: iso(from + SANCTION.days.quarantine * DAY), decided_by: 'immune',
  };
}

// One failure report on a way (a place of the brain or a course of the lighthouse): way is its id, cls the failure class,
// net the network of the caller, at the time. Returns the entry it opened, or null. Two reports at the same moment may race
// for the list; the alarms stay, and the next alarm on the way writes the entry again.
export async function noteAlarm(kv, { way, cls, net, at } = {}) {
  const id = String(way || '').slice(0, 14), t = ms(at);
  if (!kv || !SELFHELD.classes.includes(cls) || !WAY.test(id) || t === null) return null;
  const k = `${SELFHELD.alarms}${id}`, list = alarmsOf(await kv.get(k), { cls, tag: sourceOf(net, at), at });
  await kv.set(k, list, SELFHELD.days * 86400);
  const cur = await kv.get(SELFHELD.auto), all = Array.isArray(cur) ? cur.filter((x) => x && typeof x === 'object') : [];
  // only alarms after the end of the last entry on this way count: a way already held stays held as it is (the quarantine does
  // not grow with every further alarm), and one that served its time needs two new sources
  const mine = all.filter((x) => String(x.subject?.pathway || '').slice(0, 14) === id);
  const after = mine.length ? Math.max(...mine.map((x) => ms(x.until) ?? -Infinity)) : null;
  const e = findingOf(id, list, t, after);
  if (!e || !tidySanction(e, t)) return null;
  const keep = t - SANCTION.days.ended * DAY;
  await kv.set(SELFHELD.auto, [e, ...all.filter((x) => x.id !== e.id && (ms(x.until) ?? 0) >= keep)].slice(0, SELFHELD.max), SELFHELD.autoDays * 86400);
  return e;
}
