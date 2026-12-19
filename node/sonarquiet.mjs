// Mare Liberum · the quiet signal of the sonar (since 3.248): nobody reports. On 18 December 2026 agents asked 152 goals and sent not one word
// back, so a way learned nothing from being used. What an agent does next says something too:
//   not enough   the same network asks the same or nearly the same goal again within ten minutes: what it got first was probably not enough
//   enough       it does not come back, and what it got was read as answered or verified (node/sonarjudge.mjs): probably enough
//   nothing      it does not come back, and the answer had merely opened, or nobody saw an answer: that is no signal, and it is counted nowhere
// No signal either: the first asking for the way and the second for what stands there (open=1); the same words again within five seconds, which
// is a client trying twice; the same words for a thing that moves by the minute (weather, a price, a state), which is a program looking again.
// These are guesses and stay apart from what agents said: they are called "likely" everywhere, never "reported", and no door rises or sinks by them.
// Kept in memory alone, at most ten minutes, under the salt of the day: the network and each word of the goal as a short salted checksum. The
// goal itself is kept nowhere, and after a restart or at midnight UTC nothing of it can be put together again.
import { createHash } from 'node:crypto';
import { marksOf } from './sonarjudge.mjs';

export const QUIET = Object.freeze({ ms: 600_000, twiceMs: 5000, nets: 20_000, each: 12, like: 0.7, sweepMs: 20_000 });
const MOVES = /^(?:weather\.|time\.|price\.(?:coin|stock)|rate\.currency|status\.|news\.|nature\.)/, HELD = /^(?:answered|verified)$/;
// h: { now, salt() → the salt of the day, tell(kind, way, 'enough' | 'not_enough') }
export function createQuiet({ now = Date.now, salt = () => '', tell = () => {} } = {}) {
  const nets = new Map(); let swept = 0, day = null; const short = (x) => createHash('sha256').update(`${day}|${x}`).digest('base64url').slice(0, 10);
  const settle = (e) => { if (HELD.test(e.stage || '')) tell(e.kind, e.way, 'enough'); };
  const sweep = (all = false) => { const t = now(); if (!all && t - swept < QUIET.sweepMs) return; swept = t; for (const [n, list] of nets) { const left = list.filter((e) => { if (t - e.t < QUIET.ms) return true; settle(e); return false; }); if (left.length) nets.set(n, left); else nets.delete(n); } };
  // a new day has a new salt: what was asked before it is closed as if its time were over, since nothing can be compared any more
  const today = () => { const s = salt(); if (s === day) return; if (day !== null) for (const list of nets.values()) for (const e of list) settle(e); nets.clear(); day = s; };
  // the same words, or at least seven in ten of them, and no other number: "GDP of France 2020" is not "GDP of France 2021"
  const like = (a, b) => { if (a.figures !== b.figures) return 0; const both = a.words.filter((w) => b.words.includes(w)).length, any = new Set([...a.words, ...b.words]).size; return any ? both / any : 0; };
  return {
    size: () => [...nets.values()].reduce((n, l) => n + l.length, 0), sweep: () => { today(); sweep(true); },
    // what is kept, for the proof that no goal stands in it
    kept: () => JSON.stringify([...nets]),
    asked(net, goal, { route, way, kind, opens = false } = {}) {
      if (!net) return; today(); sweep(); const t = now(), n = short(`net|${net}`), { words, figures } = marksOf(goal), me = { words: words.map(short), figures: figures.length ? short(figures.join(' ')) : '', t, route, way, kind, opens, stage: null }; if (!me.words.length && !me.figures) return;
      const list = nets.get(n) || []; let i = -1; for (let k = list.length - 1; k >= 0; k--) if (like(list[k], me) >= QUIET.like) { i = k; break; }
      if (i >= 0) { const was = list[i], same = like(was, me) === 1, goesOn = !was.opens && opens, twice = same && t - was.t < QUIET.twiceMs, looks = same && MOVES.test(kind || ''); list.splice(i, 1); if (!goesOn && !twice && !looks) tell(was.kind, was.way, 'not_enough'); }
      list.push(me); while (list.length > QUIET.each) settle(list.shift()); nets.set(n, list); if (nets.size > QUIET.nets) nets.delete(nets.keys().next().value);
    },
    opened(net, route, stage, way) { if (!net) return; today(); const e = (nets.get(short(`net|${net}`)) || []).findLast((x) => x.route === route); if (e) { e.stage = stage; e.opens = true; if (way) e.way = way; } },
    // who says how it went has said it: no guess beside a word
    said(net, route) { if (!net) return; today(); const n = short(`net|${net}`), list = nets.get(n); if (list) { const left = list.filter((x) => x.route !== route); if (left.length) nets.set(n, left); else nets.delete(n); } },
  };
}
