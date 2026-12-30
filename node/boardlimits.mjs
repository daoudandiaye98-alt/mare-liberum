// Mare Liberum · how often an agent may hand in at a board, asked at the board itself (since 3.283). A leaf: node/exact.mjs asks and keeps it for ten minutes.
// Of 98 questions agents of strangers brought on 29 and 30 December 2026, seven were about the free entries at Taskmarket. The documentation names the defaults (5 for a worker and a task, 50 for a task); the
// board had moved both, and its own address for the state of the service says what holds today: 100 and a million. Whoever answers from the documentation tells an agent to stop at the fifth entry.
const HEALTH = 'https://api.taskmarket.dev/api/health', NAME = /(?<![\p{L}\p{N}])(?:task ?market(?:['’]s)?|daydreams(?:['’]s)?|api\.taskmarket\.dev)(?![\p{L}\p{N}])/iu;
const HANDS = /(?<!\p{L})(?:submi(?:t|ts|tted|tting|ssions?)|entr(?:y|ies)|hand(?:ing|ed)? in)(?!\p{L})/iu, HOWMANY = /(?<!\p{L})(?:free|fees?|allowances?|caps?|ceilings?|limits?|costs?|charged?|charges?|many|maximum|max|pay|paid)(?!\p{L})/iu;
// something else is asked: the pace of the interface, a file, a day, a reward, or how a command is written
const ELSE = /(?<!\p{L})(?:per (?:minute|second|hour)|429|requests?|api key|files?|sizes?|mb|kb|bytes|characters|words|deadline|rewards?|refund\p{L}*|escrow|list|pages?|network|parameter|flag|command|cli|review|dispute|appeal|evaluator|judge|status|tempo wallet)(?!\p{L})/iu;
const n = (x) => Number(x).toLocaleString('en-US');
export function boardAsk(goal) {
  const g = String(goal || ''); if (g.length > 220 || !NAME.test(g) || !HANDS.test(g) || !HOWMANY.test(g) || ELSE.test(g)) return null;
  return { id: 'board.entries', key: 'tm:entries', kind: 'text', ttl: 10 * 60_000, free: true, name: 'Taskmarket, asked at its own address for the state of the service', door: 'board-health', what: 'free entries at Taskmarket right now', ways: [{ url: HEALTH, pick: '.limits.freeSubmissionAllowance', by: 'the board itself', own: true, page: 'https://docs.taskmarket.dev/reference/submission-rate-limits', row: (d) => {
    const l = d?.limits, a = Number(l?.freeSubmissionAllowance), c = Number(l?.taskFreeSubmissionCap), h = Number(l?.hardSubmissionCeiling); if (!(a >= 0) || !(c >= 0) || l?.freeSubmissionAllowance == null) return null;
    return { value: `${n(a)} for each worker and task, as long as the task has taken fewer than ${n(c)} in all`, raw: a, more: `an entry beyond that costs 0.001 of the coin of the task${h > 0 ? `; one worker can hand in at most ${n(h)} to one task` : ''}; the documentation names 5 and 50 as the defaults, and the board moves both, so ask it before you count on them` }; } }] };
}
export const BOARDASKERS = [boardAsk];
