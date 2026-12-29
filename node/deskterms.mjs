// Mare Liberum · the terms of the front desk (node/frontdesk.mjs) in one place that needs nothing else: what a case costs, how many are free, how long things are kept (since 29 December 2026)
const MIN = 60_000, DAY = 86_400_000;
export const FRONTDESK = Object.freeze({ path: '/frontdesk', data: '/frontdesk.json', usd: 0.49, units: 490, free: 10, pages: 40, lanes: 4, gatherMs: 60_000, passages: 700, freshMs: 7 * DAY, days: 400, q: 500, shown: 8, tokens: 2600, sayMs: 9000, waitMs: 12_000,
  perNetDay: 40, helpedPerNetDay: 3, tryPerDay: 60, freePerDay: 300, cap: 40, capMost: 5000, cases: 300, caseDays: 30, settleMs: 10 * MIN, backs: 3, backShare: 0.2, madePerNetDay: 10, sitesPerDay: 400, kept: 60, tickMs: MIN, words: 2000 });
export const DESK_ID = /^fd_[a-z2-9]{14}$/;
