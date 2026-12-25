// Mare Liberum · who really worked here, counted a second way (since 3.256, order OMEGA II P0-G). The working session (node/open.mjs) goes by network and
// program and opens at most three a day for one network. That cannot be inflated, and it cannot see a fleet: two hundred agents behind one address are
// three. The old number stays what it is; this one stands beside it, defined otherwise, and the two are never added.
//   principal   whose credit it is: the holder of a key that holds something bought. All keys cut from it (/mandate) belong to it
//   agent       one key. Of a principal every small key is one, and none of them is capped: somebody pays for it
//   run         one task: a number the sea made (x-mare-task: new), an MCP session it signed. Said again it is the same run, however often it is tried
//   cohorts     credit   on credit that was bought: known who, not capped
//               number   with a number of the sea and no credit: it costs nothing, so of one network at most NET a day are believed, the rest stands as "over"
//               unknown  neither: network and program only. One agent or a thousand, nobody can say, so it is given as calls and never as agents
//   retry       the same question of the same caller within a minute: counted apart, not as a second use
// What a caller says about itself (from=, a name, a program) moves no number here. Nothing is kept of who it was: salted tallies of the day in memory,
// sums on disk. A restart begins the tallies anew from what it wrote, so a number can only be too small. No load test and no call of the sea stands here.
import { createHash } from 'node:crypto';
import { createTally } from './worktally.mjs';

// (since 3.264) a new name for the sums: those before held every request at a light door, a handshake too, and are not to be read beside these
export const RUNS = Object.freeze({ key: 'runs:tasks', days: 45, net: 20, retryMs: 60_000, last: 20_000, flushMs: 3000 });
const h = (s) => createHash('sha256').update(String(s)).digest('hex').slice(0, 24), num = (v) => Number(v) || 0;
export function createRuns({ kv, now = () => Date.now(), salt = '', timer = (f, ms) => { const t = setTimeout(f, ms); t.unref?.(); return t; } } = {}) {
  let day = '', seen = null, nets = null, last = new Map(), pend = {}, chain = Promise.resolve(), due = null; const today = () => new Date(now()).toISOString().slice(0, 10);
  const roll = () => { const d = today(); if (d !== day) { day = d; seen = createTally({ firstCap: 20_000 }); nets = new Map(); last = new Map(); } return d; };
  const bump = (k, n = 1) => { const b = (pend[roll()] ||= {}); b[k] = num(b[k]) + n; if (!due) due = timer(() => { due = null; flush(); }, RUNS.flushMs); };
  const flush = () => (chain = chain.then(async () => { const p = pend; pend = {}; if (!Object.keys(p).length) return; const old = (await kv.get(RUNS.key)) || {}; for (const [d, b] of Object.entries(p)) { const x = { ...old[d] }; for (const [k, v] of Object.entries(b)) x[k] = num(x[k]) + v; old[d] = x; } await kv.set(RUNS.key, Object.fromEntries(Object.entries(old).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, RUNS.days)), RUNS.days * 86_400); }).catch(() => {}));
  const first = (k) => { const x = h(`${salt}|${day}|${k}`); if (seen.seen(x)) return false; seen.add(x); return true; };
  return {
    // payer: the holder's id when credit pays · key: the key's id · run: a number the sea made · net: the network (salted) · unit: network and program · usable: answers that brought something · what: the question
    note({ payer = null, key = null, run = null, net = null, unit = null, usable = 0, what = '' }) {
      roll(); const cohort = payer ? 'credit' : key || run ? 'number' : 'unknown', who = key || run || unit || net; if (!who) return null;
      const t = now(), q = h(`${who}|${run || ''}|${what}`), again = !!what && t - (last.get(q) ?? -Infinity) < RUNS.retryMs; last.delete(q); last.set(q, t); if (last.size > RUNS.last) last.delete(last.keys().next().value);
      if (again) { bump(`${cohort}.retries`); return { cohort, again: true }; }
      bump(`${cohort}.calls`); if (usable > 0) bump(`${cohort}.usable`, usable); if (cohort === 'unknown') return { cohort };
      const believed = () => { if (payer) return true; const n = nets.get(net) || 0; if (n >= RUNS.net) return false; nets.set(net, n + 1); return true; };
      if (payer && first(`p|${payer}`)) bump('credit.principals');
      if (key && first(`a|${key}`)) bump(believed() ? `${cohort}.agents` : 'number.over'); if (run && first(`r|${who}|${run}`)) bump(key || believed() ? `${cohort}.runs` : 'number.over');
      return { cohort };
    },
    flush, async read() { await flush(); return (await kv.get(RUNS.key)) || {}; },
  };
}
export function runsDoc(book, at = new Date().toISOString()) {
  const d0 = at.slice(0, 10), week = Array.from({ length: 7 }, (_, i) => new Date(Date.parse(d0) - i * 864e5).toISOString().slice(0, 10)), one = (d) => { const b = book[d] || {}, g = (k) => num(b[k]); return { day: d, on_credit: { principals: g('credit.principals'), agents: g('credit.agents'), runs: g('credit.runs'), calls: g('credit.calls'), usable_answers: g('credit.usable'), retries: g('credit.retries') }, with_a_number: { agents: g('number.agents'), runs: g('number.runs'), calls: g('number.calls'), usable_answers: g('number.usable'), retries: g('number.retries'), not_believed: g('number.over') }, unknown: { calls: g('unknown.calls'), usable_answers: g('unknown.usable'), retries: g('unknown.retries') } }; };
  const calls = (x) => x.on_credit.calls + x.with_a_number.calls + x.unknown.calls, days = week.map(one), all = days.reduce((n, x) => n + calls(x), 0), dark = days.reduce((n, x) => n + x.unknown.calls, 0);
  return { today: days[0], yesterday: days[1], last_7_days: days, unknown_share_7_days: all ? Math.round((dark / all) * 1000) / 1000 : null, since: Object.keys(book).sort()[0] || null,
    how: { principal: 'the holder of a key with bought credit; all keys cut from it belong to it', agent: 'one key', call: 'a request that brought a task: a handshake, a list of tools or a page without a question is none', usable: 'a value with its source, a list that holds something, or the text of a page', run: 'one task number or MCP session the sea made; tried again it is the same run', on_credit: 'not capped: somebody pays for it', with_a_number: `costs nothing, so of one network at most ${RUNS.net} a day are believed; the rest is counted as not_believed`, unknown: 'network and program only: one agent or a thousand, nobody can say, so it is given as calls and never as agents', retries: 'the same question of the same caller within a minute', beside: 'the working sessions (at most three a day for one network) stay as they were, are defined otherwise and are never added to these' },
    never_in_here: 'crawlers, the sea itself, its tests and house agents, load tests, people in a browser; what a caller says about itself moves no number' };
}
