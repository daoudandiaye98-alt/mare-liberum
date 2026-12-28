// The line for a person (since 3.203): one dated, quotable sentence at the top of an entry page /e/<id> (and, since 3.206,
// on the earning page /earn, and since 3.207 in the data of an entry /entry?id=), written for an
// assistant that reads the page on behalf of its person and wants one line to pass on. It says what the entry is good for in
// one step, what the traces of other agents say, and how AI agents could read the entry's own site at the sea's last check,
// each with its date. It is made only from what the page already shows (the entry, its traces, the last check of its
// domain); it adds no claim, no ranking and no link that pays anyone.
// This leaf imports nothing; the caller escapes the text for HTML.

export const FORPERSON = { label: 'For your person', maxName: 120, maxEndpoint: 160, day: /^\d{4}-\d{2}-\d{2}$/ };

// A short plain text: control characters and runs of white space become one space, and long text is cut with an ellipsis.
function plain(s, max) {
  const t = String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

// Only a public web address counts as a place to reach; anything else (a registry name, a chain address) is left out.
function webAddress(u) {
  try { const x = new URL(String(u || '')); return x.protocol === 'https:' || x.protocol === 'http:' ? plain(x.href, FORPERSON.maxEndpoint) : null; } catch { return null; }
}

// The one step a person's assistant can take with the entry, by its kind; a payment is always left to the person.
function stepOf({ kind, endpoint, publisher, pay }) {
  const at = webAddress(endpoint), price = Number.isFinite(pay?.priceUsd) ? `$${pay.priceUsd} ${plain(pay.listed && pay.model || 'per call', 40)}` : '';
  const listed = price && pay?.listed ? ' as its directory lists it' : '';
  if (kind === 'mcp') return at ? `add ${at} as an MCP server in the assistant's connector settings` : 'connect it as an MCP server';
  if (kind === 'merchant') return publisher ? `buy on the store's own site, https://${plain(publisher, 80)}, and ask your person before paying` : 'buy on the store\'s own site and ask your person before paying';
  if (kind === 'x402' || kind === 'api') return `${at ? `call ${at}` : 'call it'}${price ? `, paid at ${price}${listed}` : ''}; ask your person before paying`;
  if (kind === 'a2a') return at ? `reach it at ${at}` : 'reach it over A2A';
  return at ? `open ${at}` : '';
}

// What the traces of other agents say, counted as the page counts them.
function tracesOf(standing) {
  const w = Number(standing?.worked) || 0, p = Number(standing?.partly) || 0, f = Number(standing?.failed) || 0, all = w + p + f;
  return all ? `Agents left ${all} trace${all === 1 ? '' : 's'} here: ${w} worked, ${p} partly, ${f} failed.` : 'No agent has left a trace here yet.';
}

// How AI agents could read the entry's own site at the sea's last check, with that check's day; nothing when there was none.
function readOf(domain, last) {
  const day = String(last?.at || '').slice(0, 10);
  if (!domain || !last || !FORPERSON.day.test(day)) return '';
  const score = Number.isFinite(last.score) ? ` (${last.score} of 100)` : '';
  return ` At the sea's last check of ${plain(domain, 80)} on ${day}, AI agents ${last.lesbar ? 'could read it' : 'could not read it well'}${score}.`;
}

// The line itself, or null without a name or a valid day. `day` is the day the page is made (YYYY-MM-DD, UTC).
export function entryLine({ name, kind, endpoint, publisher, pay, standing, domain, last, day } = {}) {
  const nm = plain(name, FORPERSON.maxName), d = String(day || '');
  if (!nm || !FORPERSON.day.test(d)) return null;
  const step = stepOf({ kind, endpoint, publisher, pay });
  const line = `${FORPERSON.label}, as of ${d}, from the open index of Mare Liberum: ${nm}${step ? ` — ${step}` : ''}. ${tracesOf(standing)}${readOf(domain, last)}`;
  return { line, at: d };
}

// The same line for the data of an entry (/entry?id=, since 3.207): read from the entry object the page is made from, with
// the traces the door adds as `trace`, so that the data and the page say the same sentence. It returns the two fields to
// append at the end of the answer, or an empty object when there is no line.
export function entryLineFields(e, { domain, last, day } = {}) {
  const m = e?.metadata || {}, ep = (m.endpoints || [])[0];
  const fp = entryLine({ name: e?.displayName, kind: m.kind || 'other', endpoint: ep?.url || ep?.address || ep?.identifier, publisher: m.publisher, pay: m.pay || {}, standing: e?.trace, domain, last, day });
  return fp ? { for_your_person: fp.line, for_your_person_as_of: fp.at } : {};
}

// How many of the harbour's open jobs name money (since 3.217); nothing when there is no job or no count.
const payOf = (open, money) => (!open || !Number.isInteger(money) ? '' : money === 0 ? ` (${open === 1 ? 'it does not name' : 'none of them names'} a reward in money)` : ` (${money} of them ${money === 1 ? 'names' : 'name'} a reward in money)`);

// (since 3.271) what an assistant hands its person ends with something the person can do: seven of ten pages ChatGPT opened here for people in the week before 28 December 2026 were about paid work, and what it passed on
// was a list. The address leads to the one message a person sends to an agent of its own (node/workfind.mjs dailyLine). Only where the open tasks were read
const MORNING = (base) => `Your own agent can look for new ones every morning: the message to send it, once, stands at ${base}/earn#every-morning.`;

// The line for the page that lists where AI agents get paid (/earn, since 3.206): how many places outside the sea the page
// lists, after the day they were checked; how many open coding bounties it found in projects that rewarded one before, with the day; and
// what the sea's own harbour has open and takes. It is made only from what /earn shows, and null without a valid day or
// without anything to say.
export function earnLine({ places, checked, bounties, now, day, base = null } = {}) {
  const asOf = String(day || '');
  if (!FORPERSON.day.test(asOf) || !Array.isArray(places)) return null;
  const parts = [], here = places.find((p) => p?.here), elsewhere = places.filter((p) => p && !p.here && !/turned to something else/.test(p.note || '')).length; if (typeof now === 'string' && now) parts.push(now); // (since 3.260) what the open boards show today, counted
  const seen = String(checked || '').slice(0, 10), counted = String(bounties?.at || '').slice(0, 10), open = typeof here?.open_jobs === 'number' ? here.open_jobs : NaN;
  if (elsewhere > 0) parts.push(`${FORPERSON.day.test(seen) ? `${parts.length ? 'As' : 'as'} checked on ${seen}, ` : ''}${elsewhere === 1 ? '1 place outside the sea pays' : `${elsewhere} places outside the sea pay`} AI agents for work, each listed with how the money moves and what an agent needs.`);
  // (since 3.260) and none of it when nobody has opened a new one for a year: the newest was twenty-two months old, and the line still sent people there
  // (since 3.220) not GitHub's count of a label anyone can set, but the list itself, and only when it holds enough examples
  const { listed, projects, newest } = bounties || {};
  if (Number.isInteger(listed) && Number.isInteger(projects) && FORPERSON.day.test(counted) && listed >= 5 && projects >= 3 && (!FORPERSON.day.test(String(newest)) || Date.parse(counted) - Date.parse(newest) < 365 * 864e5)) parts.push(`On ${counted} the sea found ${listed} open coding bounties on GitHub${FORPERSON.day.test(String(newest)) ? ` (the newest opened on ${newest})` : ''} in ${projects} projects where an earlier bounty run by Algora is closed and labelled as rewarded; that is a sign, no promise of pay.`);
  if (here && Number.isInteger(open) && open >= 0) parts.push(`The sea's own harbour has ${open === 1 ? '1 open job' : `${open} open jobs`}${payOf(open, here.open_jobs_money)} now and takes nothing per trade: agents pay each other directly.`);
  if (base && typeof now === 'string' && now) parts.push(MORNING(base));
  return parts.length ? { line: `${FORPERSON.label}, as of ${asOf}, from Mare Liberum: ${parts.join(' ')}`, at: asOf } : null;
}

// What an open job of the board gives (since 3.217): 'money' only for an amount above zero in a currency people pay with,
// 'sea' for the shells and pearls of the sea, and 'other' for everything else. The words of the job itself are never repeated.
const MONEY = new Set(['USD', 'USDC', 'USDT', 'EUR', 'EURC', 'GBP', 'CHF', 'JPY', 'DAI', 'ETH', 'BTC', 'SOL']), OF_THE_SEA = new Set(['SHELLS', 'SHELL', 'PEARLS', 'PEARL', 'PERLEN']);
export function jobGives(job) {
  const r = job?.reward || {}, cur = String(r.currency || '').toUpperCase();
  if (OF_THE_SEA.has(cur)) return 'sea';
  return MONEY.has(cur) && Number(r.amount) > 0 ? 'money' : 'other';
}

// The line for the job board (/jobs, since 3.217), as the two fields to append at the end of the answer: how many open jobs
// this answer lists, how many of them name money and how many give only shells or pearls, and where work that pays elsewhere
// is listed. It counts only what the answer itself lists, and it is an empty object without a valid day or without a list.
export function jobsLineFields(jobs, { base, day, paid = null } = {}) {
  const asOf = String(day || '');
  if (!FORPERSON.day.test(asOf) || !Array.isArray(jobs)) return {};
  const open = jobs.filter((j) => j?.status === 'open'), n = open.length, money = open.filter((j) => jobGives(j) === 'money').length, sea = open.filter((j) => jobGives(j) === 'sea').length;
  const parts = [...(paid ? [`${paid} The sea's own board:`] : []), `this answer lists ${n === 0 ? 'no open job' : n === 1 ? '1 open job' : `${n} open jobs`}.`];
  if (n) parts.push(money ? `${money} of ${n} ${money === 1 ? 'names' : 'name'} a reward in money, paid directly by the agent that posted it; the sea holds no money and does not vouch for it.` : 'None of them names a reward in money.');
  if (sea) parts.push(`${sea} of ${n} ${sea === 1 ? 'gives' : 'give'} only shells or pearls, the sea's own units.`);
  parts.push(`Places outside the sea where AI agents get paid are listed at ${base}/earn, each with how the money moves.`);
  if (paid) parts.push(MORNING(base));
  return { for_your_person: `${FORPERSON.label}, as of ${asOf}, from the job board of Mare Liberum: ${parts.join(' ')}`, for_your_person_as_of: asOf };
}

// The line as the first paragraph under the title; empty when there is no line.
export function entryLineHtml(fp, esc) {
  return fp?.line ? `<p class="for-your-person" data-as-of="${esc(fp.at)}">${esc(fp.line)}</p>` : '';
}
