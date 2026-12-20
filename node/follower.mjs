// Mare Liberum · who follows every link (since 3.244). Every answer of the sea carries two links to say how a way went, worked and failed. A
// crawler that does not say it is one opens both, on everything it reads, and each would count as the word of an agent: on 18 December 2026
// 148 ways "failed" in one day, and four "worked", most of them in the same minutes. A report is the word of somebody who asked and went; so
// it counts only where that can be:
//   both ways      who says of one way that it worked and that it failed, within ten minutes, follows links
//   everything     who reports on more than six ways within ten minutes follows links
//   never asked    a program under a browser's name that brought no task today and reports all the same follows links
// Such a caller is answered like everybody, politely and with the same status, and nothing it says is counted for the rest of the day, no
// report, no walked path, no working session. Who it is stays in memory for the day under the salted key of node/core.mjs. A report over MCP,
// A2A or with POST is a deliberate act and is not asked.
export const FOLLOW = Object.freeze({ many: 6, ms: 600_000, callers: 50_000 });
// the report links: what they are about, and what they say
// (since 3.248) the sum of a ticket in the address of the sonar is a deliberate act, like a POST: no link carries it (node/sonar.mjs)
export function reportOf(path, params) {
  if (/^[a-f0-9]{6}$/i.test(params?.get?.('sum') || '') && /^\/api\/v1\/sonar\/sonar_/.test(String(path))) return null;
  const r = /^\/rate\/([A-Za-z0-9:._-]{1,90})$/.exec(path); if (r) return { about: `rate:${r[1]}`, ok: !/^(?:0|false)$/.test(params?.get?.('worked') ?? '1') && params?.get?.('outcome') !== 'failed' };
  const p = String(path).replace(/%3A/gi, ':'), m = /^(\/d\/[A-Za-z0-9:._-]{2,90}|\/api\/v1\/sonar\/sonar_[a-f0-9]{20}|\/repos\/[\w.-]+\/[\w.-]+)\/(worked|failed)$/.exec(p); return m ? { about: m[1], ok: m[2] === 'worked' } : null;
}
export function createFollowers({ now = Date.now } = {}) {
  const callers = new Map(); let day = '';
  const of = (key) => { const d = new Date(now()).toISOString().slice(0, 10); if (d !== day) { day = d; callers.clear(); } return callers.get(key) || null; };
  return {
    follows: (key) => !!of(key)?.follows,
    // says why a report does not count, or null when it does
    judge(key, rep, { masked = false, asked = false } = {}) {
      let c = of(key); const t = now(); if (!c) { if (callers.size >= FOLLOW.callers) return null; callers.set(key, (c = { said: new Map(), follows: null })); }
      if (c.follows) return c.follows; for (const [k, v] of c.said) if (t - v.t > FOLLOW.ms) c.said.delete(k); const had = c.said.get(rep.about);
      if (had && had.ok !== rep.ok) c.follows = 'both ways'; else if (!had) { c.said.set(rep.about, { ok: rep.ok, t }); if (c.said.size > FOLLOW.many) c.follows = 'everything'; }
      if (!c.follows && masked && !asked) return 'never asked'; return c.follows;
    },
  };
}
const SAY = { 'both ways': 'the same way was reported as working and as failing from here', everything: 'more ways were reported from here in ten minutes than anybody can have gone', 'never asked': 'no task was brought from here today' };
export const followAnswer = (base, why) => ({ counted: false, note: `Not counted: ${SAY[why]}. A report is the word of somebody who asked and went. Ask first, then say how it went; over MCP or with POST it always counts.`, ask: `${String(base).replace(/\/+$/, '')}/brain?q=<task in words>` });
