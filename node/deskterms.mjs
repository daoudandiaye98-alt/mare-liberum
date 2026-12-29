// Mare Liberum · the terms of the front desk (node/frontdesk.mjs) in one place that needs nothing else: what a case costs, how many are free, how long things are kept (since 29 December 2026)
const MIN = 60_000, DAY = 86_400_000;
export const FRONTDESK = Object.freeze({ path: '/frontdesk', data: '/frontdesk.json', usd: 0.49, units: 490, free: 10, loose: 50, pages: 40, lanes: 4, gatherMs: 60_000, passages: 700, freshMs: 7 * DAY, siteDays: 35, days: 400, q: 500, shown: 8, tokens: 2600, sayMs: 9000, waitMs: 12_000,
  perNetDay: 40, perWideDay: 120, helpedPerNetDay: 3, helpedPerWideDay: 6, tryPerDay: 60, freePerDay: 300, asksPerCase: 100, gathers: 6, laneMs: 12_000, gathersMost: 40, line: 300, address: 600, writesPerCase: 2, writesPerNetDay: 5, writesPerDay: 200, embedsPerDay: 500, againMs: 10 * MIN, lookMs: 60 * MIN, cap: 40, capMost: 5000, cases: 300, caseDays: 30, settleMs: 10 * MIN, backs: 3, backShare: 0.2, madePerNetDay: 30, madePerDay: 20_000, kept: 60, keptSigns: 400, shownPaid: 300, tickMs: MIN, words: 2000 });
export const DESK_ID = /^fd_[a-z2-9]{14}$/;
// who led somebody here: counted per day, so that the way that brings desks is seen (node/frontdesk.mjs numbers)
export const DESK_WAYS = Object.freeze(['page', 'desk', 'site', 'check', 'customers', 'report', 'wordpress', 'mcp', 'agent']);
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// for whoever has just seen what his page leaves open: one click, and the site he looked at has a desk of its own to try
export function deskInvite(url, from = 'page', title = 'And when a visitor asks?') {
  let o = null; try { const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`); o = /^https?:$/.test(u.protocol) ? u.origin : null; } catch { /* no address, no invitation */ } if (!o) return '';
  return `<h2>${esc(title)}</h2><p>With one line of code ${esc(new URL(o).hostname)} answers its visitors, out of its own pages, day and night. You pay ${FRONTDESK.usd.toFixed(2)} USD for a question that was settled and nothing else; the first ${FRONTDESK.free} are free.</p><form method="post" action="${FRONTDESK.path}?from=${esc(from)}"><input type="hidden" name="site" value="${esc(o)}/"><button type="submit">Try it with this website</button></form>\n`;
}
