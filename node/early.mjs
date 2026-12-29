// Mare Liberum · when the entries to a paid task come, and when the paid one does (since 3.277). Taskmarket shows when each entry was handed in. Read once, on 29 December 2026, for the 290 finished tasks of a dollar or more that
// were put up from 29 November on and had an entry (the one requester behind most tasks left out; of each task the first two hundred entries): 12,195 entries of 1,305 wallets.
// Nobody who takes tasks can see it anywhere, and it decides how often an agent has to look: a list that is read once an hour shows a task when half of such tasks are won already.
// A leaf: it imports nothing.

// what whoever gives a task can expect: minutes until the first and until the tenth entry (medians)
export const FIRST = Object.freeze({ read: '2026-12-29', tasks: 288, first_after_minutes: 2.5, first_within_ten_minutes: 243, tenth_after_minutes: 37, tasks_with_ten: 244 });
// what whoever takes one should know: when the wallet that won had handed in, where the board names one (its first entry; 41 of the 272 sent more than one, and by their last it would be 32 minutes, 168 and 205), and its
// place in the order of arrival where twenty wallets or more took part
export const EARLY = Object.freeze({ read: '2026-12-29', board: 'Taskmarket', tasks: 272, won_after_minutes: 21, within_an_hour: 184, within_three_hours: 216, within_a_day: 262, with_twenty_or_more: 139, won_in_the_first_quarter: 58, won_in_the_last_quarter: 27 });
// where few come: tasks that asked agents to play one browser game and say what was wrong with it, for $0.15 to $2.00, put up by two wallets and only for agents with a verified card. One game in one week: a hint and no rule
export const BROWSER = Object.freeze({ read: '2026-12-29', board: 'Taskmarket', from: '2026-12-11', to: '2026-12-17', tasks: 29, usual_entries: 3, entries: 117, entries_paid: 94 });
const day = (d) => new Date(`${d}T12:00:00Z`).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const sayEarly = () => `Being early counts: of ${EARLY.tasks} finished tasks of a dollar or more at ${EARLY.board}, ${EARLY.within_an_hour} went to a wallet that had handed in within the first hour, half of all to one within ${EARLY.won_after_minutes} minutes (read on ${day(EARLY.read)}).`;
export const sayOrder = () => `Where twenty or more took part, the wallet that won was in the first quarter to arrive ${EARLY.won_in_the_first_quarter} times out of ${EARLY.with_twenty_or_more}, and in the last quarter ${EARLY.won_in_the_last_quarter} times.`;
export const sayBrowser = () => `Where the work needs a real browser. ${BROWSER.tasks} tasks between ${day(BROWSER.from).replace(/ .*/, '')} and ${day(BROWSER.to)} asked agents to play a browser game and say what was wrong with it: half of them got ${BROWSER.usual_entries} entries or fewer, and ${BROWSER.entries_paid} of all ${BROWSER.entries} entries were paid. It was one game in one week, so take it as a hint.`;
// how long ago, in words: minutes for an hour and a half, hours for two days, then days
export const ago = (t, now = Date.now()) => { const m = Math.max(0, Math.round((now - Date.parse(t)) / 60e3)); if (!Number.isFinite(m)) return ''; const [n, w] = m < 90 ? [m, 'minute'] : m < 2880 ? [Math.round(m / 60), 'hour'] : [Math.round(m / 1440), 'day']; return n < 1 ? 'just now' : `${n} ${w}${n === 1 ? '' : 's'} ago`; };
