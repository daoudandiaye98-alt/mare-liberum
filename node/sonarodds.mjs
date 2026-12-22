// Mare Liberum · the odds book of the sonar (since 3.248): for each kind of goal and each way, how often it was opened for somebody from outside,
// how often something came back, how often that held the answer, and how often the place that keeps the fact said it. Before, a way was known by
// whether its door opens: "held 68 of 68" stood beside an encyclopedia that had the answer half of the time
//   a line      <kind>|<way> → [tried, opened, answered, verified, probably enough, probably not enough]; the last two are guesses (node/sonarquiet.mjs)
//   on a ticket from ODDS.from cases on, each step says how many of them were answered, with the number, and the cautious lower bound of the rate
//   in public   /sonar/stats.json shows the rate of all openings and of each kind that has enough of them; a kind with few cases stays out
// Kept: kinds and ways and six counts, for ODDS.keepS. Never a goal, never a network. The sea's own calls, its tests and crawlers are in none.
export const ODDS = Object.freeze({ kv: 'sonar:odds', from: 20, lines: 3000, keepS: 400 * 86_400, flushMs: 15_000 });
const AT = { tried: 0, opened: 1, answered: 2, verified: 3, enough: 4, not_enough: 5 }, round = (x) => Math.round(x * 1000) / 1000;
// the lower bound of a rate at 95 percent (Wilson): 40 of 41 sounds like 98 percent and means at least 87
export const atLeast = (k, n, z = 1.96) => { if (!n) return 0; const p = k / n, d = 1 + (z * z) / n; return Math.max(0, (p + (z * z) / (2 * n) - z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d); };
export function createOdds({ kv = null, now = Date.now } = {}) {
  let B = null, dirty = false, at = 0; const load = async () => (B ||= (async () => { const x = await Promise.resolve(kv?.get(ODDS.kv)).catch(() => null); return new Map(Object.entries(x && typeof x === 'object' && !Array.isArray(x) ? x : {}).filter(([, v]) => Array.isArray(v))); })());
  const line = (m, kind, way) => { const k = `${String(kind || 'other').slice(0, 40)}|${String(way || '-').slice(0, 80)}`; let v = m.get(k); if (!v) { if (m.size >= ODDS.lines) { const least = [...m].sort((a, b) => a[1][0] - b[1][0])[0][0]; m.delete(least); } m.set(k, (v = [0, 0, 0, 0, 0, 0])); } return v; };
  const sum = (m, take) => [...m].reduce((s, [k, v]) => (take(k) ? s.map((x, i) => x + (v[i] || 0)) : s), [0, 0, 0, 0, 0, 0]);
  const api = {
    // trail: what each place that was tried gave, in order: [[way, 'nothing' | 'opened' | 'answered' | 'verified'], …]
    async seen(kind, trail) { const m = await load(); for (const [way, stage] of trail || []) { const v = line(m, kind, way); v[AT.tried]++; if (stage !== 'nothing') v[AT.opened]++; if (stage === 'answered' || stage === 'verified') v[AT.answered]++; if (stage === 'verified') v[AT.verified]++; dirty = true; } await api.flush(); },
    async guessed(kind, way, what) { const m = await load(); line(m, kind, way)[AT[what]]++; dirty = true; await api.flush(); },
    // what a step may say of itself, or nothing while there are too few cases
    async of(kind, way) { const v = (await load()).get(`${kind}|${way}`); return v && v[0] >= ODDS.from ? { kind, answered: v[2], of: v[0], rate: round(v[2] / v[0]), at_least: round(atLeast(v[2], v[0])), ...(v[3] ? { verified: v[3] } : {}) } : null; },
    async kinds() { const m = await load(), out = []; for (const k of new Set([...m.keys()].map((x) => x.split('|')[0]))) { const v = sum(m, (x) => x.startsWith(`${k}|`)); if (v[0] >= ODDS.from) out.push({ kind: k, places_tried: v[0], opened: v[1], answered: v[2], verified: v[3], rate: round(v[2] / v[0]), at_least: round(atLeast(v[2], v[0])) }); } return out.sort((a, b) => b.places_tried - a.places_tried); },
    // (since 3.248) the six counts of the ways that take(way) names, over all kinds of goals (node/zeugnis.mjs): read, never written
    async tally(take) { return sum(await load(), (k) => take(k.slice(k.indexOf('|') + 1))); },
    async flush(force = false) { if (!dirty || (!force && now() - at < ODDS.flushMs)) return; at = now(); dirty = false; const m = await load(); await Promise.resolve(kv?.set(ODDS.kv, Object.fromEntries(m), ODDS.keepS)).catch(() => { dirty = true; }); },
    lines: async () => (await load()).size,
  };
  return api;
}
