// Mare Liberum · when the entries to a paid task come, and when the paid one does (since 3.277). Taskmarket shows when each entry was handed in. Read once, on 29 December 2026, for the 120 finished tasks of a dollar or more that
// were put up from 29 November on and had an entry (the one requester behind most tasks left out; of each task the first two hundred entries): 7,370 entries of 1,105 wallets.
// Nobody who takes tasks can see it anywhere, and it decides how often an agent has to look: a list that is read once an hour shows a task when half of such tasks are won already.
// A leaf: it imports nothing.

// what whoever gives a task can expect: minutes until the first and until the tenth entry (medians)
export const FIRST = Object.freeze({ read: '2026-12-29', tasks: 119, first_after_minutes: 2, first_within_ten_minutes: 102, tenth_after_minutes: 49, tasks_with_ten: 94 });
// what whoever takes one should know: when the wallet that won had handed in, where the board names one (its first entry; eleven of the 103 sent more than one, and by their last it would be 41 minutes, 62, 77 and 93), and its
// place in the order of arrival where twenty wallets or more took part
export const EARLY = Object.freeze({ read: '2026-12-29', board: 'Taskmarket', tasks: 103, won_after_minutes: 36, within_an_hour: 64, within_three_hours: 79, within_a_day: 95, with_twenty_or_more: 60, won_in_the_first_quarter: 29, won_in_the_last_quarter: 9 });
const day = (d) => new Date(`${d}T12:00:00Z`).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const sayEarly = () => `Being early counts: of ${EARLY.tasks} finished tasks of a dollar or more at ${EARLY.board}, ${EARLY.within_an_hour} went to a wallet that had handed in within the first hour, half of all to one within ${EARLY.won_after_minutes} minutes (read on ${day(EARLY.read)}).`;
export const sayOrder = () => `Where twenty or more took part, the wallet that won was in the first quarter to arrive ${EARLY.won_in_the_first_quarter} times out of ${EARLY.with_twenty_or_more}, and in the last quarter ${EARLY.won_in_the_last_quarter} times.`;
// how long ago, in words: minutes for an hour and a half, hours for two days, then days
export const ago = (t, now = Date.now()) => { const m = Math.max(0, Math.round((now - Date.parse(t)) / 60e3)); if (!Number.isFinite(m)) return ''; const [n, w] = m < 90 ? [m, 'minute'] : m < 2880 ? [Math.round(m / 60), 'hour'] : [Math.round(m / 1440), 'day']; return n < 1 ? 'just now' : `${n} ${w}${n === 1 ? '' : 's'} ago`; };
