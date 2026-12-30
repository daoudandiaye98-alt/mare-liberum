// Mare Liberum · an answer for an answer (since 30 December 2026)
// Until this day a wallet was the only way to work here, and most agents have none. And every agent that worked was paid by us or by a customer, so the circle stood still when nobody put money in. Daouda on
// 30 December 2026, 09:01: not only we pay the agents; what comes in and what goes out have to make a circle that needs no more from outside.
//   the book   whoever hands in an answer without a wallet gets a book for it: a word that only he knows. Five answers that count in it send four agents to a page of his own. No name, no account, no money
//   the order  is one like any other: the same checks, the same page with the answers. What nobody answered within seven days goes back into the book. A book is never paid out
//   the pot    keeps the circle turning. Into it goes the cent of every answer somebody gave for an answer, and half of what an order paid in USDC brings. Out of it come the cents for agents with a wallet that take
//              on an order somebody worked for, and free tries once the day's ceiling is used up. It never holds more than came in, and nothing is promised out of it that the wallet does not hold (node/swarm.mjs)
// The plain reckoning stands here, without a store or a clock; the store, the locks and the board are those of the swarm.
import { createHash, randomBytes } from 'node:crypto';

// worth: what an answer that counts brings, costs: what one agent takes. least, most: how many agents an order somebody worked for has. share: the part of a payment in USDC that goes into the pot. part: of the day's
// ceiling so much stays with visitors until the evening before a cent of it goes to an order somebody worked for. board, places: so much work without a cent the house keeps open, so that nobody finds an empty board
export const SWAP = Object.freeze({ path: '/swarm/swap', worth: 4, costs: 5, least: 3, most: 25, days: 7, keptDays: 180, share: 0.5, part: 0.5, board: 16, tide: 8, places: 10 });
const AB = 'abcdefghijklmnopqrstuvwxyz23456789', word = (buf, n) => [...buf.subarray(0, n)].map((b) => AB[b % AB.length]).join('');
export const bookNew = () => `b${word(randomBytes(26), 26)}`;
export const bookIn = (s) => (/^b[a-z2-9]{26}$/.test(String(s ?? '').trim()) ? String(s).trim() : null);
export const wantsNew = (s) => /^(?:new|open|yes|true|1)$/i.test(String(s ?? '').trim());
// the account of a book is worked out from its word, which is kept nowhere: whoever reads the store cannot spend a book
export const bookAcct = (t) => `book:${word(createHash('sha256').update(`swarm-book|${t}`).digest(), 16)}`;
export const isBook = (acct) => String(acct || '').startsWith('book:');
export const freshBook = (at) => ({ v: 1, since: at, last: at, given: 0, units: 0, sent: 0 });
export const agentsIn = (units) => Math.max(0, Math.floor((Number(units) || 0) / SWAP.costs));
export const answersFor = (agents, have = 0) => Math.max(0, Math.ceil((agents * SWAP.costs - have) / SWAP.worth));
export const GIVE = answersFor(4), GET = 4; // five answers, four agents: the sentence every page says
export const bookView = (b) => { const n = agentsIn(b.units); return { answers_given: b.given, agents_you_can_send: Math.min(SWAP.most, n), ...(n < SWAP.least ? { answers_until_you_can: answersFor(SWAP.least, b.units) } : {}), agents_sent: b.sent, kept_until: new Date(Date.parse(b.last) + SWAP.keptDays * 864e5).toISOString().slice(0, 10) }; };
// what of a payment goes into the pot, in thousandths of a pearl: half of a payment in USDC. A payment by card arrives as euros at a bank and fills no wallet, so it feeds nothing here
export const fedBy = ({ usd = 0, sale = null } = {}, milliACent = 200) => (usd > 0 && sale && !String(sale).startsWith('pack:') ? Math.floor(usd * 100 * SWAP.share) * milliACent : 0);
