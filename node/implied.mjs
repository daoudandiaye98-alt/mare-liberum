// Mare Liberum · the quiet receipt (since 3.250, order G-05). In the week before 22 December 2026 one working session said that an answer had helped.
// Nobody reports; but what an agent does next says something, and the sea sees it anyway. node/sonarquiet.mjs reads it for the sonar; here it is read
// for the brain (/brain, /think, the tool think, over every door, because node/brain.mjs asks it itself):
//   weak    the same network asks the same thing again within fifteen minutes, in the same words or in others: what it got was probably not enough.
//           "Others" is no guess: two wordings are the same question when they lead to the same exact address, or share seven of ten words and all numbers
//   good    it opened the very way it was given, or went on with another task, and did not come back with the first one
//   nothing it was never heard of again; or asked twice within five seconds (a client trying again); or asked again for what moves by the minute
// These are guesses and are called implied everywhere. They are never verified, never reported, and enter no count of either: not /done, not the
// ratings, not the pearls, not the value book. In the order of the pathways they weigh little and late: nothing below three signs, never more than half
// a point, where one agent that says "it worked" weighs two. One network gives a way one sign a day, a way takes five signs a day at most, and the
// shared addresses of hosted assistants give none, since many people stand behind each. So a swarm can move a way by half a point, and no further.
// Kept in memory for fifteen minutes: the network and each word under the salt of the day, as short checksums. Kept for good: way, two counts, the day.
import { createHash, randomBytes } from 'node:crypto';
import { wordsOf } from './quietkey.mjs';

export const IMPLIED = Object.freeze({ path: '/brain/implied.json', kv: 'implied:book', ms: 900_000, twiceMs: 5000, like: 0.7, nets: 20_000, each: 8, from: 3, most: 0.5, perWayDay: 5, ways: 5000, keepDays: 30, halfDays: 30, flushMs: 15_000 });
const MOVES = /(?<![\p{L}])(?:weather|forecast|temperature|price|rate|status|down|outage|time|news|score|stock|now|today|wetter|preis|kurs|uhr\p{L}*|nachrichten|heute|jetzt|météo|heure|tiempo|precio|hora)(?![\p{L}])/iu;

// h: { kv, now, hosted(ip) → is this a shared address of a hosted assistant }. Only a call counts that would count as work: with the key of the working
// session (node/core.mjs ctx.work), or through an MCP door, which marks crawlers and the sea's own calls itself
export function createImplied({ kv = null, now = Date.now, hosted = () => false } = {}) {
  let salt = randomBytes(16).toString('hex'), day = null, B = null, dirty = false, saved = 0, swept = 0; const nets = new Map(), given = new Set(), perWay = new Map();
  const today = () => new Date(now()).toISOString().slice(0, 10), short = (x) => createHash('sha256').update(`${salt}|${x}`).digest('base64url').slice(0, 10);
  const load = () => (B ||= Promise.resolve(kv?.get(IMPLIED.kv)).catch(() => null).then((x) => { B = Promise.resolve(book); book.ways = new Map(Object.entries(x?.ways || {}).filter(([, v]) => Array.isArray(v))); book.days = x?.days || {}; return book; })), book = { ways: new Map(), days: {} };
  const count = (n, way, what) => {
    const d = today(), once = `${n}|${way}`; if (!way || given.has(once) || (perWay.get(way) || 0) >= IMPLIED.perWayDay) return false; given.add(once); perWay.set(way, (perWay.get(way) || 0) + 1);
    load().then((b) => { const v = b.ways.get(way) || [0, 0, d]; v[what === 'good' ? 0 : 1]++; v[2] = d; b.ways.delete(way); b.ways.set(way, v); while (b.ways.size > IMPLIED.ways) b.ways.delete(b.ways.keys().next().value); const t = (b.days[d] ||= { good: 0, weak: 0 }); t[what]++; for (const k of Object.keys(b.days).sort().slice(0, -IMPLIED.keepDays)) delete b.days[k]; dirty = true; return api.flush(); }).catch(() => {}); return true;
  };
  // an asking whose time is over: opened or left behind for another task, and not asked again
  const close = (n, e) => { if (e.way && (e.opened || e.wentOn)) count(n, e.way, 'good'); };
  // at midnight UTC the salt goes, and with it everything that could be compared
  const turn = () => { const d = today(); if (d === day) return; if (day !== null) for (const [n, l] of nets) for (const e of l) close(n, e); nets.clear(); given.clear(); perWay.clear(); salt = randomBytes(16).toString('hex'); day = d; };
  const sweep = (all = false) => { const t = now(); if (!all && t - swept < 20_000) return; swept = t; for (const [n, l] of nets) { const left = l.filter((e) => t - e.t < IMPLIED.ms || (close(n, e), false)); if (left.length) nets.set(n, left); else nets.delete(n); } };
  const who = (c) => { if (!c || c.own || c.house || c.readOnly || c.uncounted || c.app || !(c.work || (c.ip && /^\/mcp/.test(c.door || ''))) || hosted(c.ip)) return null; turn(); return short(`net|${c.work || c.ip}`); };
  const like = (a, b) => { if (a.at && a.at === b.at) return 1; if (a.figures !== b.figures) return 0; const both = a.words.filter((w) => b.words.includes(w)).length, any = new Set([...a.words, ...b.words]).size; return any ? both / any : 0; };
  const api = {
    // c: the context of the call · ways: the ids it was given, the first one first · at: the exact address the first one is, where it is one
    asked(c, task, ways = [], at = null) {
      const n = who(c); if (!n) return; sweep(); const all = wordsOf(task); if (!all.length) return; const figures = all.filter((w) => /^\d/.test(w)), me = { t: now(), words: all.filter((w) => !/^\d/.test(w)).map(short), figures: figures.length ? short(figures.join(' ')) : '', at: at ? short(`at|${at}`) : null, way: ways[0] || null, ways: ways.slice(0, 6) }, l = nets.get(n) || [], i = l.findLastIndex((e) => like(e, me) >= IMPLIED.like);
      if (i >= 0) { const was = l[i], same = was.words.length === me.words.length && was.words.every((w) => me.words.includes(w)); if (same && me.t - was.t < IMPLIED.twiceMs) { was.t = me.t; return; } l.splice(i, 1); if (!(same && MOVES.test(String(task)))) count(n, was.way, 'weak'); }
      else if (l.length) l[l.length - 1].wentOn = true;
      l.push(me); while (l.length > IMPLIED.each) close(n, l.shift()); nets.set(n, l); if (nets.size > IMPLIED.nets) nets.delete(nets.keys().next().value);
    },
    opened(c, way) { const n = who(c); if (!n) return; const e = (nets.get(n) || []).findLast((x) => x.ways.includes(way)); if (e) { e.opened = true; e.way = way; } },
    // who says how it went has said it: no guess beside a word
    said(c, way) { const n = who(c); if (!n) return; given.add(`${n}|${way}`); const l = (nets.get(n) || []).filter((e) => e.way !== way); if (l.length) nets.set(n, l); else nets.delete(n); },
    // what the signs of a way add to its strength: between -0.5 and 0.5, nothing below three of them, half after a month
    lift(way) { const v = book.ways.get(way); if (!v || v[0] + v[1] < IMPLIED.from) return 0; const age = Math.max(0, (now() - Date.parse(v[2])) / 864e5); return Math.round(Math.max(-IMPLIED.most, Math.min(IMPLIED.most, ((v[0] - v[1]) / (v[0] + v[1] + 2)) * 0.7)) * Math.pow(0.5, age / IMPLIED.halfDays) * 100) / 100; },
    load, sweep: () => { turn(); sweep(true); }, kept: () => JSON.stringify([...nets]),
    async flush(force = false) { if (!dirty || (!force && now() - saved < IMPLIED.flushMs)) return; saved = now(); dirty = false; await Promise.resolve(kv?.set(IMPLIED.kv, { ways: Object.fromEntries(book.ways), days: book.days }, 400 * 86400)).catch(() => { dirty = true; }); },
    async stats() { turn(); sweep(true); const b = await load(), d = b.days[today()] || { good: 0, weak: 0 }, sum = Object.values(b.days).reduce((s, x) => ({ good: s.good + x.good, weak: s.weak + x.weak }), { good: 0, weak: 0 }); return { today: d, days_30: sum, by_day: b.days, ways_with_signs: b.ways.size, ways_that_weigh: [...b.ways.values()].filter((v) => v[0] + v[1] >= IMPLIED.from).length }; },
  };
  return api;
}
export const impliedDoc = (base, s) => ({ kind: 'outcome.implied', what: 'What agents did after an answer of the brain, read without asking them. Guesses: counted apart, never as verified, never as reported.', ...s,
  good: 'opened the very way it was given, or went on with another task, and did not come back with the first one within 15 minutes', weak: 'asked the same thing again within 15 minutes, in the same words or in others', no_sign: ['never heard of again', 'asked twice within 5 seconds', 'asked again for what moves by the minute', 'the shared address of a hosted assistant', "the sea's own calls, tests and crawlers"],
  weight: { from_signs: IMPLIED.from, at_most: IMPLIED.most, a_report_weighs: 2, one_network: 'one sign a way and day', one_way: `${IMPLIED.perWayDay} signs a day` }, reports: `${base}/done`, kept: 'way, two counts, the day; never a task, never a network' });
