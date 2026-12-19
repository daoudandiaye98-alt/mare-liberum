// Mare Liberum · the line under an unsolved answer (since 3.248): "Not solved? Leave it here and come back later". A leaf.
// On 19 December 2026 two of ten goals of strangers were solved at once; the other eight ended there. The task can live on here (node/stay.mjs),
// so the short answer of the brain and of the sonar says so in one line, and only where the goal stayed open. Whether the line is shown is
// drawn for each session (node/stay.mjs, the lot), so that it can be seen whether it brings anybody back.
//   open at the brain   no agent confirmed a pathway and no door fits exactly
//   open at the sonar   the way is not whole (status), or the place it opened does not hold what was asked (opened.stage is "opened", or no text)
// A whole ticket of the sonar is signed as it stands and stays as it is; its short form carries the line.
export const LATER = Object.freeze({ brain: /^\/(?:brain|think)$/, sonar: /^\/(?:api\/v1\/sonar|sonar)(?:\.json)?$/, mcp: '/mcp/sonar', open: '/mcp', field: 'later' });
const openTicket = (t) => (t.opened ? !t.opened.text || t.opened.stage === 'opened' : !!t.status && t.status !== 'resolved');
// the goal of an answer that left it open ('' where the answer does not repeat it), or null where it is solved or no such answer
export function openGoal(path, j) {
  if (!j || typeof j !== 'object' || j.error) return null;
  if (LATER.brain.test(path)) return Array.isArray(j.paths) && !j.paths.length && (!(j.doors || []).length || /no door here fits it exactly/.test(`${j.next || ''} ${j.how || ''}`)) ? String(j.task || '') : null;
  if (LATER.sonar.test(path)) return j.signature || !j.route_id ? null : openTicket(j) ? String(j.goal || '') : null;
  if (path === LATER.mcp) { const t = j.result?.structuredContent; return t?.route_id && !j.result.isError && openTicket(t) ? String(t.goal || '') : null; }
  // (since 3.249) the open MCP door: think answers as /think does, the answer stands in structuredContent
  if (path === LATER.open) { const t = j.result?.structuredContent; return t && !j.result.isError && Array.isArray(t.paths) && !t.paths.length && 'doors' in t && !(t.doors || []).some((d) => d.for === 'exact') && !/^(?:weather|finance)$/.test(t.topics?.[0]?.id || t.doors?.[0]?.for || '') ? String(t.task || '') : null; }
  return null;
}
// (since 3.249) an agent that has the tools and no way to open an address leaves its task with the tool it already called: think with keep true
// lays it down, think with the card says only what is new. The answer is short, because the model reads it
export const toolLine = (goal) => `Not solved? think ${JSON.stringify({ q: String(goal).slice(0, 80), keep: true })} leaves it here and gives you a card; later think {"card": "…"} says only what is new.`;
export const keepTool = (m) => { const p = m?.method === 'tools/call' ? m.params : null, inner = p?.name === 'call_tool', name = inner ? p.arguments?.name : p?.name, a = (inner ? p?.arguments?.arguments : p?.arguments) || {}; if (name !== 'think' || typeof a !== 'object') return null;
  const card = String(a.card || '').trim(), goal = String(a.q ?? a.task ?? a.query ?? '').trim(), keep = a.keep === true || a.keep === 'true'; return keep && goal ? { goal, ...(card ? { card } : {}) } : card ? { card, hear: true } : null; };
export const keptSay = (j, base) => (j?.card ? { card: j.card, kept: `think {"card": "${j.card}"} says only what is new, or NO_REPLY; over HTTP: GET ${j.come_back}. Keep the card where your next session finds it.`, ...(j.now && typeof j.now === 'object' ? { now: { status: j.now.status, ...(j.now.way ? { way: j.now.way } : {}), ...(j.now.answer ? { answer: String(j.now.answer).slice(0, 300) } : {}) } } : {}), looks_again: j.looks_again, looks_every: j.looks_every, ends: j.ends, notice: j.notice } : j);
