// Mare Liberum · what became of the earlier tasks of whoever asks for work (since 3.273; counted by node/odds.mjs, said beside every open task by node/workfind.mjs and node/taskpage.mjs)
// A leaf: a record in, words out. A record is { ended, paid_out, usual_entries, entries, paid_of_100_entries }, since the day the count begins with.
export const ENOUGH = 2;
const fmt = (n) => Number(n).toLocaleString('en-US'), many = (n, one, more) => `${fmt(n)} ${n === 1 ? one : more}`;
export const spoken = (d) => new Date(`${d}T00:00:00Z`).toLocaleString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
// (since 3.280) whether it returns to the wallets it chose before: said from five choices on. chose: { decided, again, hands }
export const CHOICES = 5;
export function sayChoice(c) {
  if (!c || c.decided < CHOICES) return ''; const share = c.again / (c.decided - 1), n = `${fmt(c.again)} of its ${fmt(c.decided)} choices went to a wallet it had chosen before`;
  return share >= 0.6 ? `It returns to those it knows: ${n}.` : share <= 0.25 ? `It takes new ones: ${c.again ? `only ${n}` : `each of its ${fmt(c.decided)} choices went to another wallet`}.` : `${n[0].toUpperCase()}${n.slice(1)}.`;
}
// what became of the earlier tasks of one requester, in one sentence; nothing where nothing ended
export function sayRecord(r, since) {
  if (!r) return null; const day = spoken(since), all = r.ended === 1 ? 'the one task' : r.ended === 2 ? 'both tasks' : `all ${fmt(r.ended)} tasks`;
  if (!r.paid_out) return r.entries ? `Its requester ended ${r.ended === 1 ? 'one task' : `${fmt(r.ended)} tasks`} since ${day}, with ${many(r.entries, 'entry', 'entries')}, and paid nobody. The board does not say why.` : `Its requester ended ${r.ended === 1 ? 'one task' : `${fmt(r.ended)} tasks`} since ${day}, and nobody had entered.`;
  return `Its requester paid out ${r.paid_out === r.ended ? all : `${fmt(r.paid_out)} of ${fmt(r.ended)} tasks`} that ended since ${day}: usually ${many(r.usual_entries, 'entry', 'entries')}, and ${r.paid_of_100_entries >= 1 ? `${fmt(Math.round(r.paid_of_100_entries))} of 100 ${Math.round(r.paid_of_100_entries) === 1 ? 'was' : 'were'} paid` : 'fewer than one in 100 was paid'}.${r.chose && sayChoice(r.chose) ? ` ${sayChoice(r.chose)}` : ''}`;
}
// a requester that ended two tasks or more, had entries and paid nobody
export const paysNobody = (r) => !!r && r.ended >= ENOUGH && r.entries > 0 && !r.paid_out;
export const recordFields = (r, since) => (r ? { ended: r.ended, paid_out: r.paid_out, usual_entries: r.usual_entries, paid_of_100_entries: r.paid_of_100_entries, ...(r.chose?.decided >= CHOICES ? { choices: r.chose.decided, to_a_wallet_it_had_chosen_before: r.chose.again } : {}), since, says: sayRecord(r, since) } : null);
