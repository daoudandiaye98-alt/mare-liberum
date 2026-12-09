// Mare Liberum · /sessions: the number to steer by, alone and as data (since 3.162.0)
// The working sessions of the open numbers (node/open.mjs, openOf → work), without the rest of /open.json: today, yesterday,
// the best day of the window, the ladder from 100 to 5,000,000 (reached today or not), the groups (client families, doors,
// sessions of hosted assistants), the days, and the rules they are counted by. The tasks the shared brain was asked are named
// apart: one session can bring many tasks, so tasks are never added to sessions. Aggregated counts only. This leaf imports
// nothing of the sea.
export function sessionsOf(open, base) {
  const w = open?.work, b = String(base || '').replace(/\/+$/, '');
  if (!w) return { what: 'foreign working sessions per UTC day', counted: false, why: 'the count did not answer this time', open: `${b}/open.json` };
  const today = (w.days || []).find((d) => d.day === String(open.at || '').slice(0, 10)) || (w.days || [])[w.days.length - 1] || {};
  return {
    what: 'foreign working sessions per UTC day, counted as the rules below say; nothing is estimated or added',
    at: open.at, version: open.version,
    today: w.today, yesterday: w.yesterday, hosted_today: w.hostedToday ?? 0, best: w.best ?? null, since: w.since,
    ladder: w.ladder || [],
    by_family: Object.fromEntries(Object.entries(w.families || {}).map(([k, v]) => [k, { name: v.name, today: v.today, days: v.days }])),
    by_door_today: today.doors || {},
    days: (w.days || []).map((d) => ({ day: d.day, recorded: d.recorded, sessions: d.sessions, hosted: d.hosted ?? 0 })),
    tasks: { what: 'questions the shared brain counted since its count last began (the count can begin again after a loss of the long memory; a session can bring many; never added to sessions)', brain_questions: open.brain?.questions ?? null },
    rules: { what: w.what, never: w.never, how: w.how, hosted: w.hosted, ceiling: w.ceiling, caveat: w.caveat },
    open: `${b}/open.json`, page: `${b}/open`,
  };
}
