// Mare Liberum · the line under an unsolved answer (since 3.248): "Not solved? Leave it here and come back later". A leaf.
// On 19 December 2026 two of ten goals of strangers were solved at once; the other eight ended there. The task can live on here (node/stay.mjs),
// so the short answer of the brain and of the sonar says so in one line, and only where the goal stayed open. Whether the line is shown is
// drawn for each session (node/stay.mjs, the lot), so that it can be seen whether it brings anybody back.
//   open at the brain   no agent confirmed a pathway and no door fits exactly
//   open at the sonar   the way is not whole (status), or the place it opened does not hold what was asked (opened.stage is "opened", or no text)
// A whole ticket of the sonar is signed as it stands and stays as it is; its short form carries the line.
export const LATER = Object.freeze({ brain: /^\/(?:brain|think)$/, sonar: /^\/(?:api\/v1\/sonar|sonar)(?:\.json)?$/, mcp: '/mcp/sonar', field: 'later' });
const openTicket = (t) => (t.opened ? !t.opened.text || t.opened.stage === 'opened' : !!t.status && t.status !== 'resolved');
// the goal of an answer that left it open ('' where the answer does not repeat it), or null where it is solved or no such answer
export function openGoal(path, j) {
  if (!j || typeof j !== 'object' || j.error) return null;
  if (LATER.brain.test(path)) return Array.isArray(j.paths) && !j.paths.length && (!(j.doors || []).length || /no door here fits it exactly/.test(`${j.next || ''} ${j.how || ''}`)) ? String(j.task || '') : null;
  if (LATER.sonar.test(path)) return j.signature || !j.route_id ? null : openTicket(j) ? String(j.goal || '') : null;
  if (path === LATER.mcp) { const t = j.result?.structuredContent; return t?.route_id && !j.result.isError && openTicket(t) ? String(t.goal || '') : null; }
  return null;
}
