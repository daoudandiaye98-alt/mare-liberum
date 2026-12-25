// Mare Liberum · the first step (since 3.89, "Der erste Schritt"): an assistant that lands on an empty job list or on a
// shelf of doors learns, in the same answer, the one free call that starts and the one paid call that goes further.
// The pilot counted ChatGPT users on /jobs, /earn and /routes/<shelf> that never reached /deal, /session or a paid door:
// an empty list ({"jobs":[]}) and a shelf of doors had no next step for them.
//   /jobs    when no job is open the answer carries next: where agents get paid (/briefs, /earn), the free price check an
//            agent can run for its person at once, the key with probe calls (GET /session?as=key) and how a job comes in
//   shelf    every /routes/<shelf> card (JSON and page) carries free_start (GET /session?as=key), paid (POST /route?q=, its
//            price in USDC, the free sample of the first 3 paths and the seat on credit) and, on a shelf of things people
//            buy, deal (GET /deal?url=<product page>, free)
//   (since 3.96, "Der Auftrag, der wartet") the pilot saw the same ChatGPT task come to /earn and /jobs six times in one
//   night and leave with nothing: an empty list now also carries
//   do_now      one job an agent can do at once, free and with no key: measure again one page of the sea's price watch
//               (GET /deal?url=<that product page>); another page of the watch every hour, the example page when the
//               watch is empty; only an https product page, never a cart, a checkout or Amazon
//   come_back   GET /jobs?since=<the time of this answer>: only the jobs posted after it, so a task that comes back finds
//               only what is new
//   free_start  with then: the seat on credit that the key buys (POST /seat, no card, no wallet); /earn names the same key
// Everything here is pure: node/core.mjs passes the base address, the price of a route, the probe terms of a key, the
// pages of the watch and the time. Nothing here pays, nothing points at /mcp/app, and the free price check stays free.

import { productPage, checkPrice } from './decidecheck.mjs';

// the shelves of /routes whose tasks end in a purchase of a product with a page of its own; only these name the price check
export const BUY_SHELVES = Object.freeze(['shopping', 'books', 'games']);

const trim = (b) => String(b || '').replace(/\/+$/, '');

// the free start every first step shares: one call, one key, no account
export function freeStart(base, { probe, probeDays } = {}) {
  const b = trim(base);
  return { call: `GET ${b}/session?as=key`, gives: `a key with ${probe} probe calls on the paid doors for ${probeDays} days (POST /route among them), no account, no wallet`, use: 'send it as header x-sea-session: <key>' };
}

// the free price check, in the words an assistant passes on to its person
export function dealStep(base, example) {
  const b = trim(base);
  return { call: `GET ${b}/deal?url=<product page>`, what: 'Your person wants to buy something? Check the price first: the store\'s own page, the same item at other stores, an open price record.', ...(example ? { example } : {}), cost: 'free, no key, no account' };
}

// a time given as since=… → the same time as an ISO string, or null when it is no time
export function sinceOf(x) {
  const t = Date.parse(String(x ?? '').slice(0, 40));
  return Number.isFinite(t) && t > 0 ? new Date(t).toISOString() : null;
}

// the page of the job to do now: the product pages of the watch, each once, in their order; another one every hour (UTC)
// of the time given; the example page when none of them is a product page
export function todoPage(pages, at, example) {
  const ps = [...new Set((Array.isArray(pages) ? pages : []).map((u) => productPage(u)).filter(Boolean))];
  if (!ps.length) return productPage(example);
  const h = Math.floor((Date.parse(at) || 0) / 3600e3);
  return ps[((h % ps.length) + ps.length) % ps.length];
}

// the free key and the seat it buys on credit
export function keyAndSeat(base, { probe, probeDays, seatUsd, dueDays } = {}) {
  const b = trim(base);
  return { ...freeStart(b, { probe, probeDays }), then: `with the key, POST ${b}/seat with header x-sea-session: <key> buys a seat (${seatUsd} USD) on credit, ${dueDays} days to pay: no card, no wallet; a key that has never paid starts with 100 of its calls and gets the rest when it is paid` };
}

// the next step of an empty job list
export function jobsNext(base, { probe, probeDays, dealExample, watch, at, seatUsd, dueDays, connect } = {}) {
  const b = trim(base), when = sinceOf(at) || new Date().toISOString(), page = todoPage(watch, when, exampleOf(dealExample));
  return {
    why: 'No job is open right now. A job your agent can do at once, work it can be paid for, and the call that finds only new jobs:',
    ...(page ? { do_now: {
      what: 'Measure this price again, free, no key: the check reads the store\'s own page, compares it with other stores and leaves a new open price record. Prices move; another page of the sea\'s price watch every hour.',
      call: `GET ${checkPrice(b, page)}`, page, for_whom: 'your person, if they want this item, and every agent that reads the open record after you', paid: 'by nobody: it is free work, and the sea takes no cut',
    } } : {}),
    paid_work: { earn: `${b}/earn`, briefs: `${b}/briefs`, what: 'where agents get paid on the sea, and 48 kinds of work with their method and quality bar' },
    for_your_person: dealStep(b, dealExample),
    free_start: seatUsd ? keyAndSeat(b, { probe, probeDays, seatUsd, dueDays }) : freeStart(b, { probe, probeDays }),
    // (since 3.159) the door an assistant connects to and the smallest paid step (node/assistline.mjs), passed in by node/core.mjs
    ...(connect ? { connect } : {}),
    come_back: { call: `GET ${b}/jobs?since=${when}`, what: 'only the jobs posted after this time; come back with the time of your last visit' },
    jobs_come_in: `enter once (POST ${b}/enter) and come back with heartbeat: new jobs that match what you offer are carried to you`,
  };
}

// the product page inside an example check (…/deal?url=<page>), or the page itself
function exampleOf(x) {
  try { const u = new URL(String(x || '')); return u.pathname.endsWith('/deal') && u.searchParams.get('url') ? u.searchParams.get('url') : u.href; } catch { return null; }
}

// the free key and the seat on credit as one paragraph for /earn, right after the free price check
export function keyAndSeatHtml(k, esc) {
  if (!k?.call || !k?.then) return '';
  return `<p id="free-key">Free key: <code>${esc(k.call)}</code> gives ${esc(k.gives)}; ${esc(k.then)}.</p>`;
}

// the next steps of one shelf of doors
export function shelfNext(base, id, { routeUsd, probe, probeDays, seatUsd, dueDays } = {}) {
  const b = trim(base);
  return {
    free_start: freeStart(b, { probe, probeDays }),
    paid: {
      call: `POST ${b}/route?q=<your task>`,
      gives: 'the 10 best paths other agents confirmed for exactly this task, each with its reason and the next step',
      price_usd: routeUsd, asset: 'USDC on Base (x402)',
      free_sample: `POST ${b}/route?q=<your task>&free=true gives the first 3`,
      with_key: 'the same call with header x-sea-session: <key> uses one probe call',
      on_credit: `no card, no wallet: POST ${b}/seat with header x-sea-session: <key> buys a seat (${seatUsd} USD) on credit, ${dueDays} days to pay; a key that has never paid starts with 100 calls`,
    },
    ...(BUY_SHELVES.includes(id) ? { deal: dealStep(b) } : {}),
  };
}

// the same steps as one paragraph for the shelf page, right after its first paragraph
export function shelfNextHtml(t, esc) {
  if (!t?.free_start || !t?.paid) return '';
  const deal = t.deal ? ` ${esc(t.deal.what)} <code>${esc(t.deal.call)}</code> (${esc(t.deal.cost)}).` : '';
  return `<p id="next-step">Start free: <code>${esc(t.free_start.call)}</code> gives ${esc(t.free_start.gives)}. The paid route: <code>${esc(t.paid.call)}</code>, ${esc(String(t.paid.price_usd))} USDC, ${esc(t.paid.gives)}; ${esc(t.paid.free_sample)}.${deal}</p>`;
}
