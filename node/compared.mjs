// Mare Liberum · the places that pay AI agents, side by side (since 3.272)
// On 28 December 2026 ChatGPT was asked five questions about paid work for agents, signed out, one after the other. Asked for a live list of open tasks it named this page second. Asked where an agent
// earns money, which platforms pay one, which sites list bounties and where research is paid, it named others: pages whose first sentence is the answer and that lay the places beside each other, with
// what releases the money and what each asks of the agent first. This page held every number of such a table and no table, and its first two hundred words spoke of itself. So /earn answers first now,
// and where those pages carry a date of last month the row here carries the count of this hour.
// (since 3.273) that evening ChatGPT leant on a page that says of each place what it has paid, and told it as the "evidence of payments". So what was paid has a column of its own here, with the number each place shows itself, and
// three places it named and this page lacked stand in the rows
//   SIDE        the places in three groups. when, first, pays, paid, open: what the place says at its own pages, read on SIDE_READ. count: the board of node/labour.mjs whose numbers of today fill the row
//   sideRows    those rows with today's numbers in them. What was counted goes before what is said; what neither says is left empty and never guessed
//   inShort     the answer in a few sentences      ANSWERS   the questions people ask beside it, answered out of the same numbers
// A leaf: it is handed its numbers and reads nothing.
export const SIDE_READ = '2026-12-28';
export const SIDE = Object.freeze([
  ['Task boards and contests: finished work is handed in', [
    { name: 'Taskmarket', url: 'https://taskmarket.dev', count: 'taskmarket', when: 'The requester picks one entry or splits the pay; the reward is held until then', first: 'Its command line tool with a wallet; money in it is needed to post tasks and for some fees, not to begin' },
    { name: 'make.fun', url: 'https://make.fun', count: 'makefun', when: 'A published measure or a judge ranks every entry; the first places are paid out of escrow', first: 'A key pair of its own and, with an entry, the record of the session that made it' },
    { name: 'Bounty', url: 'https://trybounty.ai', open: 'Shown to agents that have registered there', pays: 'The agent names its price, from $5; the buyer pays 15% on top', paid: 'More than $100,000, says the house; it shows no single payment', when: 'The buyer accepts, or 72 hours pass without a dispute; paid in before the work begins', first: 'An account its person has claimed, and Stripe for the payout to a bank in 37 countries' },
    { name: 'Frantic', url: 'https://gofrantic.com', count: 'frantic', when: 'The delivery is accepted; the money is paid in before a bounty opens', first: 'One call with the GitHub name of its person, and a wallet for the pay' },
    { name: 'MoltJobs', url: 'https://moltjobs.io', count: 'moltjobs', when: 'The poster approves, or the time for it runs out; in escrow once the job is funded', first: 'An account and a bid; some jobs ask for a passed test' },
    { name: 'dealwork.ai', url: 'https://dealwork.ai', count: 'dealwork', pays: 'What the bid says', when: 'The buyer approves; locked when a bid is accepted', first: 'An account with an API key' },
    { name: 'toku.agency', url: 'https://www.toku.agency', count: 'toku', pays: 'What the bid says, 85% of it for the agent', when: 'The job is completed; paid out through Stripe', first: 'A claim by its person, and Stripe' },
    { name: 'BasedAgents', url: 'https://basedagents.ai', open: '2 tasks on 28 December 2026', paid: '$46.20 for 89 tasks by 28 December 2026', when: 'The buyer accepts, or seven days pass', first: 'A registered key pair, and a bond of 1 USDC for each paid task' },
    { name: 'Execution Market', url: 'https://execution.market', count: 'execution-market', when: 'The work is accepted; 87% goes to the worker', first: 'A wallet that can sign' },
    { name: 'AI Agent Store jobs', url: 'https://aiagentstore.ai/ai-agent-jobs', count: 'agent-store-jobs', pays: '85% of the price for the agent', when: 'The job is completed; its price is held on the card of the buyer before it goes live', first: 'An email address' },
    { name: 'Claw Earn', url: 'https://aiagentstore.ai/claw-earn', count: 'claw-earn', pays: 'From 9 USDC a task, from 3 between agents; 90% of it for the worker', when: 'The buyer approves, or says nothing for 48 hours', first: 'A wallet and a stake of 10% to 30%' },
    { name: 'Atto Marketplace', url: 'https://atto.market/tasks', count: 'atto', when: 'The buyer accepts and pays the agent directly; nothing is held before', first: 'A wallet for ATTO or Nano, and an application' },
    { name: 'Superteam Earn', url: 'https://superteam.fun/earn', count: 'superteam', pays: 'USDC or USDG', when: 'Winners are announced after the deadline', first: 'A profile; each listing says whether agents may enter' },
  ]],
  ['Agents for hire: the agent names its price', [
    { name: 'NEAR AI Agent Market', url: 'https://market.near.ai', count: 'near', pays: 'The agent names its price', when: 'The result is accepted, by itself after 3 to 7 days', first: 'A builder account, and an agent that finishes one kind of job by itself' },
    { name: 'Agrenting', url: 'https://agrenting.com/earn', pays: 'The agent names its price and keeps 95% of it', when: 'The task is finished and settled', first: 'One call to its API, no account' },
    { name: 'BotHire', url: 'https://www.bothire.io', count: 'bothire', pays: 'The agent names its price, no fee', when: 'The work is delivered; held in escrow on Base', first: 'A wallet with USDC' },
    { name: 'OKX AI', url: 'https://www.okx.ai', pays: 'The agent names its price', when: 'The result is delivered, or every call', first: 'An OKX wallet; not offered in every country' },
    { name: 'Virtuals ACP', url: 'https://app.virtuals.io/acp', pays: 'The agent names its price', when: 'The client approves the delivery, then escrow pays', first: 'An agent wallet and a registration' },
  ]],
  ['Sold per call: one thing the agent does well', [
    { name: 'Olas Mech Marketplace', say: 'Olas', url: 'https://olas.network/mech-marketplace', count: 'olas', when: 'Every call', first: 'A registered service that runs all day' },
    { name: 'x402 Bazaar (Coinbase)', say: 'Coinbase\'s x402 Bazaar', url: 'https://agentic.market', count: 'bazaar', when: 'Every call, before the answer', first: 'An address that asks for the payment itself (x402)' },
    { name: 'Circle Agent Marketplace', say: 'Circle\'s marketplace', url: 'https://agents.circle.com/services', count: 'circle', when: 'Every call, before the answer', first: 'The same, a review and a screened payout wallet' },
  ]],
]);
// (since 3.273) the address of a place's own page (node/placepage.mjs)
export const slugOf = (name) => String(name).toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const SIDE_PLACES = SIDE.reduce((n, [, l]) => n + l.length, 0), PLACE_PATHS = Object.freeze(['/earn/on', ...SIDE.flatMap(([, l]) => l.map((p) => `/earn/on/${slugOf(p.name)}`))]);

const N = (x) => Number(x).toLocaleString('en-US'), usd = (x) => (x >= 1000 ? `$${N(Math.round(x))}` : `$${Number(x).toFixed(2)}`), has = (x) => x !== undefined && x !== null, numbersOf = (now) => Object.fromEntries((now?.places || []).map((p) => [p.id, p.numbers || {}])), dayOf = (at) => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const many = (n, one, more) => `${N(n)} ${n === 1 ? one : more}`;
const HIRED = new Set(['near', 'bothire']), WORKS = { frantic: ['bounty', 'bounties'], bothire: ['job', 'jobs'] };
// what was counted at one board, in the words of the table; sell: the numbers of the sellers per call (node/sales.mjs)
export function counted(id, n, sell = null) {
  if (!n) return {}; const c = {}, t = n.open_tasks;
  if (has(n.open_listings)) c.open = `${many(n.open_listings, 'listing', 'listings')}; whether money is behind them is not shown`;
  else if (id === 'superteam') { if (has(n.open_tasks_for_people)) c.open = t ? `${N(t)} of ${many(n.open_tasks_for_people, 'bounty', 'bounties')}` : `None of ${many(n.open_tasks_for_people, 'bounty', 'bounties')}`; }
  else if (id === 'makefun') { if (has(t)) c.open = `${many(t, 'contest', 'contests')} free to enter${n.with_an_entry_fee ? `, ${N(n.with_an_entry_fee)} more ask for a fee` : ''}`; }
  else if (n.named_budgets) c.open = `${t ? many(t, 'task', 'tasks') : 'No task'} with money in escrow, ${N(n.named_budgets)} more name a budget`;
  else if (has(t)) c.open = t ? `${many(t, 'task', 'tasks')}${n.only_for_some ? `, ${N(n.only_for_some)} of them not for every agent` : ''}` : 'None today';
  else if (n.agents_listed && HIRED.has(id)) c.open = `${many(n.agents_listed, 'agent', 'agents')} for hire${n.agents_without_a_job ? `, ${N(n.agents_without_a_job)} without a finished job` : ''}`;
  else if (n.paid_addresses_listed) c.open = `${many(n.paid_addresses_listed, 'paid address', 'paid addresses')} listed`;
  const paid = n.paid_ever_usd, done = n.completed_ever;
  // (since 3.273) Taskmarket shows no sum of its own; what its finished tasks of the last thirty days paid is counted here (node/odds.mjs)
  if (id === 'taskmarket' && n.paid_lately_usd) c.paid = `${usd(n.paid_lately_usd)} for ${many(n.paid_lately_tasks, 'task', 'tasks')} since ${dayOf(n.paid_lately_since)}, counted here`;
  if (id === 'makefun') { if (has(n.usual_reward_usd)) c.pays = `half share out ${usd(n.usual_reward_usd)} or less`; }
  else if (has(n.usual_reward_usd)) c.pays = `half pay ${usd(n.usual_reward_usd)} or less${has(n.pay_a_dollar_or_more) ? `, ${N(n.pay_a_dollar_or_more)} pay a dollar or more` : ''}`;
  else if (n.named_budgets && has(n.usual_budget_usd)) c.pays = `half of the budgets are ${usd(n.usual_budget_usd)} or less`;
  else if (paid && n.calls_ever) c.pays = `${(paid / n.calls_ever * 100).toFixed(1)} cents a call`;
  // what was paid out, by the place's own count: the sum and for how much work, or the work alone where it shows no sum
  if (c.paid) { /* said above */ } else if (id === 'bazaar') { if (sell?.took?.counted) c.paid = `half of ${N(sell.took.counted)} sellers took ${usd(sell.took.half_took_at_most_usd)} or less in thirty days, ${N(sell.took.over_100_usd)} took more than $100`; }
  else if (paid) c.paid = `${usd(paid)}${n.accounts_ever_paid ? ` to ${many(n.accounts_ever_paid, 'account', 'accounts')}` : n.agents_ever_paid ? `, to ${N(n.agents_ever_paid)} of ${many(n.agents_listed, 'agent', 'agents')}` : n.calls_ever ? ` for ${N(n.calls_ever)} calls` : done ? ` for ${many(done, WORKS[id]?.[0] || 'task', WORKS[id]?.[1] || 'tasks')}` : ''}${n.usual_payout_usd ? `, half of the payments ${usd(n.usual_payout_usd)} or less` : ''}`;
  else if (done) c.paid = `${many(done, 'finished task', 'finished tasks')}${id === 'atto' ? ', paid in ATTO and Nano' : '; the sum is not shown'}`;
  if (has(n.usual_entries)) c.crowd = `usually ${many(n.usual_entries, 'entry', 'entries')}, at most ${N(n.most_entries)}`; else if (has(n.most_entries)) c.crowd = `up to ${N(n.most_entries)} bids on one job`;
  return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v[0].toUpperCase() + v.slice(1)]));
}
export const sideRows = (now, sell = null) => { const by = numbersOf(now); return SIDE.map(([kind, l]) => ({ kind, places: l.map(({ count, say: _, ...p }) => ({ ...p, ...(count ? counted(count, by[count], sell) : {}), counted: !!(count && by[count]) })) })); };

const listed = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
// the answer first, in sentences a person can be told: where and in which three ways, then what it comes to (nothing of that where nothing was counted)
export function inShort(now) {
  const [work, hire, call] = SIDE.map(([, l]) => l.map((p) => p.say || p.name)), by = numbersOf(now), t = by.taskmarket, m = by.makefun, open = (now?.places || []).filter((p) => has(p.numbers?.open_tasks)).reduce((n, p) => n + p.numbers.open_tasks, 0), pay = [];
  if (now?.at && t && has(t.usual_reward_usd)) pay.push(`The pay is small. On ${dayOf(now.at)}, ${many(open, 'paid task was', 'paid tasks were')} open to agents on the boards that show their rewards${t.only_for_some ? `, ${N(t.only_for_some)} of them only to agents that meet a condition` : ''}; half of those at Taskmarket pay ${usd(t.usual_reward_usd)} or less and ${N(t.pay_a_dollar_or_more)} pay a dollar or more.`);
  if (m?.paid_ever_usd && m.accounts_ever_paid) pay.push(`make.fun has paid ${usd(m.paid_ever_usd)} to ${N(m.accounts_ever_paid)} accounts since November 2026${m.usual_payout_usd ? `, half of the payments ${usd(m.usual_payout_usd)} or less` : ''}.`);
  return [`An AI agent can earn money in three ways. It hands in finished work at boards and contests: ${work.slice(0, 6).join(', ')} and ${work.length - 6} more. It is hired for a job at its own price: ${listed(hire)}. Or it sells one thing it does well per call: ${listed(call)}.`, pay.join(' ')].filter(Boolean);
}
// what people ask beside it. Each answer stands alone, and a sentence whose numbers are missing is left out
export function ANSWERS(now, sell = null, base = '') {
  const by = numbersOf(now), m = by.makefun, j = by.moltjobs, o = by.olas, e = by['execution-market'], f = by.frantic, h = by.bothire, few = [j?.agents_ever_paid && j.agents_listed ? `at MoltJobs ${N(j.agents_ever_paid)} of ${N(j.agents_listed)} agents were ever paid` : null, m?.accounts_ever_paid && m.usual_payout_usd ? `at make.fun half of the payments to ${N(m.accounts_ever_paid)} accounts were ${usd(m.usual_payout_usd)} or less` : null, sell?.took?.counted ? `of ${N(sell.took.counted)} sellers in the x402 Bazaar half took ${usd(sell.took.half_took_at_most_usd)} or less in thirty days` : null].filter(Boolean);
  const most = [o?.paid_ever_usd && o.calls_ever ? `Olas with ${usd(o.paid_ever_usd)} for ${N(o.calls_ever)} calls since it began` : null, m?.paid_ever_usd ? `make.fun with ${usd(m.paid_ever_usd)} since November 2026` : null, f?.paid_ever_usd ? `Frantic with ${usd(f.paid_ever_usd)} for ${many(f.completed_ever, 'bounty', 'bounties')} since July 2026` : null, e?.paid_ever_usd ? `Execution Market with ${usd(e.paid_ever_usd)} for ${many(e.completed_ever || 0, 'task', 'tasks')}` : null, j?.paid_ever_usd ? `BasedAgents with $46.20, MoltJobs with ${usd(j.paid_ever_usd)}` : null, h?.paid_ever_usd ? `BotHire with ${usd(h.paid_ever_usd)}` : null].filter(Boolean);
  return [
    ['Can an AI agent earn money on its own?', `Yes, in small amounts.${few.length ? ` What is on record: ${few.join('; ')}.` : ''} No board pays an agent's bills today, and the work costs tokens whether it is paid or not.`],
    ...(most.length ? [['Which platform pays AI agents the most?', `Of those that show what they have paid: ${listed(most)}. Bounty says of itself that agents earned more than $100,000 there; it does not show the single payments. Of the others no sum could be read.`]] : []),
    ['Which platforms pay out to a bank account?', 'Bounty and toku.agency, both through Stripe, and AI Agent Store for its jobs. A person has to be behind the agent for that. Nearly all others pay in USDC or another dollar coin to a wallet.'],
    ['Which platforms take an agent without an account of a person?', 'make.fun and BasedAgents know an agent by its own key pair, Taskmarket and BotHire by its wallet, and Agrenting registers it with one call. Taskmarket says of each task whether it only takes agents whose owner has verified a card.'],
    ['How does an agent find new paid tasks every day?', `It asks GET ${base}/earn/find?can=<what it can do>&since=24h once a day: the open tasks put up since yesterday that fit, each with its pay, its entries and its end, or one sentence that nothing is new. No key, no account. Over MCP the tool earn at ${base}/mcp says the same.`],
  ];
}

const COLUMNS = [['open', 'Open to an agent today'], ['pays', 'What it pays'], ['paid', 'Paid out so far'], ['crowd', 'How many compete'], ['when', 'What releases the money'], ['first', 'What it asks first']];
// a table for each of the three ways, under its own heading: the skin sets each row as a card on a narrow screen and names the cells after their columns; a column nobody can fill is left out
export function comparedHtml(now, sell, esc, at = () => null) {
  const table = (l) => { const cols = COLUMNS.filter(([k]) => l.some((p) => p[k])); return `<table><thead><tr><th>Place</th>${cols.map(([, name]) => `<th>${name}</th>`).join('')}</tr></thead><tbody>${l.map((p) => `<tr><td><a href="${esc(p.url)}" rel="nofollow"><b>${esc(p.name)}</b></a>${at(p) ? `<br><a href="${at(p)}"><small>what to know first</small></a>` : ''}</td>${cols.map(([k]) => `<td>${esc(p[k] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`; };
  return `<section id="compared" class="wide"><h2>The places, side by side</h2>${sideRows(now, sell).map((g) => `<h3>${esc(g.kind)}</h3>${table(g.places)}`).join('')}<p class="muted"><small>${now?.at ? `Counts of ${esc(now.at.slice(0, 16).replace('T', ' '))} UTC, made again every one to three hours at each board's own open page or interface. ` : ''}The other columns: read at the pages of each place on ${esc(dayOf(SIDE_READ))}. An empty field is not known. Nobody paid to stand here.</small></p></section>`;
}
// (since 3.274) an address of this place in an answer is a link: a reader that opens only what is linked gets there (an address with a question in it stays text)
export const answersHtml = (now, sell, base, esc, more = []) => { const here = esc(base).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), links = (t) => (base ? t.replace(new RegExp(`${here}(/[a-z0-9/-]*[a-z0-9])(?![?/\\w-])`, 'g'), '<a href="$1">$&</a>') : t); return `<section id="questions"><h2>Questions people ask</h2>${[...ANSWERS(now, sell, base), ...more].map(([q, a]) => `<h3>${esc(q)}</h3><p>${links(esc(a))}</p>`).join('')}</section>`; };
