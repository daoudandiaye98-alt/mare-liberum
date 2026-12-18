// Mare Liberum · a small book of one day (since 3.243): counts of a door, kept over a restart, without a question and without a caller. A
// network counts once a day under a salted short value that lives in working memory only, so nobody can be recognised from the book.
//   const b = createDaybook({ kv, key: 'web', blank: { asked: 0 } }); await b.add('asked'); await b.add('by_door', 'searxng'); await b.net(ip)
import { createHash, randomBytes } from 'node:crypto';
export function createDaybook({ kv = null, key, blank = {}, now = () => Date.now(), everyMs = 15_000, keepS = 400 * 86_400 }) {
  const day = (t = now()) => new Date(t).toISOString().slice(0, 10), fresh = () => JSON.parse(JSON.stringify({ ...blank, networks: 0 })), salt = randomBytes(12).toString('hex'), S = { day: null, v: fresh(), nets: new Set(), loaded: null, at: 0 };
  const open = async () => { const d = day(); if (S.day !== d) { const was = S.day, old = S.v; S.day = d; S.v = fresh(); S.nets = new Set(); if (was) await Promise.resolve(kv?.set(`${key}:day:${was}`, old, keepS)).catch(() => {}); S.loaded = Promise.resolve(kv?.get(`${key}:day:${d}`)).then((x) => { if (x && S.day === d) for (const [k, v] of Object.entries(x)) if (typeof v === 'number') S.v[k] = (S.v[k] || 0) + v; else if (v && typeof v === 'object') for (const [a, n] of Object.entries(v)) (S.v[k] ||= {})[a] = (S.v[k][a] || 0) + n; }).catch(() => {}); } await S.loaded; return S.v; };
  const flush = async (force = false) => { if (!S.day || (!force && now() - S.at < everyMs)) return; S.at = now(); await Promise.resolve(kv?.set(`${key}:day:${S.day}`, S.v, keepS)).catch(() => {}); };
  return {
    async add(k, sub) { const v = await open(); if (sub === undefined) v[k] = (v[k] || 0) + 1; else if (sub) { v[k] ||= {}; v[k][sub] = (v[k][sub] || 0) + 1; } },
    async net(net) { if (!net) return; const v = await open(), n = createHash('sha256').update(`${salt}|${S.day}|${net}`).digest('hex').slice(0, 12); if (!S.nets.has(n) && S.nets.size < 200_000) { S.nets.add(n); v.networks++; } },
    flush, today: async () => ({ day: day(), ...(await open()) }),
    async past(days = 14) { const out = []; for (let i = 1; i < days; i++) { const d = day(now() - i * 86_400_000), x = await Promise.resolve(kv?.get(`${key}:day:${d}`)).catch(() => null); if (x) out.push({ day: d, ...x }); } return out; },
  };
}
