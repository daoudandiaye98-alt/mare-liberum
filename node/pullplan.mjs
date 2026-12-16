// Mare Liberum · the pull contract (since 3.231): the paid way of GET /pull (node/pull.mjs), for jobs that run at volume.
// The free pull stays what it is: 600 pulls a day per network, no id needed. A contract belongs to one id the agent made up
// itself (as=, or the header x-pull-id), so there is no account, no key file and no person in it:
//   trial     GET /pull?feed=…&q=…&as=<id>&plan=trial&role=customer   14 days from that call, 4,666 pulls (10,000 a month, pro
//             rata), once per id. The first pull of every task (feed and words) is answered at once with what the feed holds
//             for it: one first answer per task; after it only what is new.
//   contract  99 USD for 30 days and 10,000 pulls, paid beforehand (POST /api/buy {"sku":"pull_contract_30d","target":"<id>",
//             "role":"customer"}): over x402 (USDC on Base) or by card through a payment link. It is a prepaid term: nothing
//             renews by itself and nothing is owed after it. It runs only from a payment that was seen to arrive: a payment
//             still on its way makes it wait, one that fails leaves nothing. One payment activates once.
//   over      past the term or past the 10,000 the pull answers 402 and says why; &plan=free goes on under the free limits.
//
// What a billable pull is. One unit = one GET /pull that was answered (200) under a contract whose payment arrived. The unit is
// the look itself: "nothing new" (NO_REPLY) is an answer and takes one unit, and is counted apart. No unit: a refusal, an
// error, HEAD, a crawler, a trial pull, and a repeat (the same task under the same id within 60 seconds, or again=1, which
// hands the last answer out once more). Never more than one unit per task and minute, whatever a client retries.
// Who is counted. role=customer or role=provider has to be said before a trial or a contract begins: a customer pulls for its own
// work, a provider delivers to the sea (or runs it). Only contracts of customers count as billed; those of providers, and every
// trial, contract and pull of the sea's own calls (test), stand apart and are never a customer, a sale or a billed pull.
//
// Kept: under a hash of the id, the plan, the role, the counts, the hashes of the tasks of the term with the time of their last
// pull, and the id of the sale. Never the id, the words, the network or anything about a person. The record goes 400 days after
// its last change. The leaf imports nothing of the sea; the store comes in.
import { createHash } from 'node:crypto';

const DAY = 86_400_000;
export const PLAN = Object.freeze({
  sku: 'pull_contract_30d', cents: 9900, days: 30, pulls: 10_000, trialDays: 14, trialPulls: Math.floor((10_000 * 14) / 30),
  repeatS: 60, paceS: 300, perMinute: 60, packages: 25, lookS: 300, looksPerDay: 8_000, trialLooksPerDay: 600, tasks: 200, trialsPerNetDay: 20,
  keepS: 400 * 86_400, listMax: 20_000, warnLeft: 500, goal: Object.freeze({ contracts: 100, billed: 1_000_000 }),
});
export const ROLES = Object.freeze(['customer', 'provider']);
export const PULL_ID = /^[A-Za-z0-9_-]{16,80}$/;
export const planHash = (as) => createHash('sha256').update(`contract|${as}`).digest('hex').slice(0, 24);
const iso = (t) => new Date(t).toISOString();
const usd = (c) => c / 100;

// one after the other per key of a store: two pulls at the same moment never read the same count and write it back twice
const CHAINS = new WeakMap();
export function serialOn(kv, k, fn) {
  let m = CHAINS.get(kv); if (!m) CHAINS.set(kv, (m = new Map()));
  const run = (m.get(k) || Promise.resolve()).then(fn, fn), tail = run.then(() => {}, () => {});
  m.set(k, tail); tail.then(() => { if (m.get(k) === tail) m.delete(k); });
  return run;
}

export const stateOf = (r, t) => (!r ? 'none' : !r.plan ? (r.pending?.length ? 'pending' : 'none') : Date.parse(r.until) <= t ? (r.plan === 'trial' ? 'trial_over' : 'ended') : r.used >= r.quota ? 'limit' : 'active');
export const planDoc = (r, t) => (!r ? { state: 'none' } : {
  state: stateOf(r, t), ...(r.plan ? { plan: r.plan, role: r.role, from: r.from, until: r.until, pulls_included: r.quota, pulls_used: r.used, pulls_left: Math.max(0, r.quota - r.used), with_news: r.news, nothing_new: r.used - r.news, repeats_not_billed: r.repeats } : {}),
  ...(r.payments?.length ? { payments: r.payments.map((p) => ({ at: p.at, amount_usd: p.usd, method: p.method, sale: p.sale, order_id: p.order || null })) } : {}),
  ...(r.pending?.length ? { payment_on_its_way: r.pending.map((p) => ({ order_id: p.order || null, sale: p.sale, since: p.at })) } : {}), ...(r.test ? { test: true } : {}),
});

export function createPlans({ kv, now = () => Date.now() }) {
  const K = (h) => `pull:plan:${h}`, LIST = 'pull:plans', W = (sale) => `pull:await:${sale}`;
  const soon = async (k, v, ttl) => { if (typeof kv.setNow === 'function') { const r = await kv.setNow(k, v, ttl); if (r !== false) return; } await kv.set(k, v, ttl); };
  const listed = (h) => serialOn(kv, LIST, async () => { const l = (await kv.get(LIST)) || []; if (!l.includes(h)) await kv.set(LIST, [h, ...l].slice(0, PLAN.listMax), PLAN.keepS); });
  const fresh = (h, o) => ({ v: 1, h, used: 0, news: 0, repeats: 0, tasks: {}, rate: { m: 0, n: 0 }, ...o });
  // a payment that arrived starts the term, or makes a running contract longer and larger; one sale does it once
  const begin = (r, h, p, t) => {
    if ((r?.payments || []).some((x) => x.sale === p.sale)) return { r, again: true };
    const run = r?.plan === 'contract' && stateOf(r, t) === 'active', pay = { sale: p.sale, order: p.order || null, usd: p.usd, method: p.method || null, at: iso(t), role: p.role, ...(p.test ? { test: true } : {}) };
    const base = run ? { ...r, until: iso(Date.parse(r.until) + PLAN.days * DAY), quota: r.quota + PLAN.pulls }
      : { ...fresh(h, { plan: 'contract', role: p.role, from: iso(t), until: iso(t + PLAN.days * DAY), quota: PLAN.pulls }), ...(r?.payments ? { payments: r.payments } : {}), ...(r?.trial ? { trial: r.trial } : r?.plan === 'trial' ? { trial: { from: r.from, until: r.until, used: r.used, role: r.role, ...(r.test ? { test: true } : {}) } } : {}), ...(r?.past ? { past: r.past } : {}) };
    if (!run && r?.plan === 'contract') base.past = [{ from: r.from, until: r.until, quota: r.quota, used: r.used }, ...(r.past || [])].slice(0, 24);
    base.payments = [pay, ...(base.payments || [])].slice(0, 60);
    const left = (r?.pending || []).filter((x) => x.sale !== p.sale); if (left.length) base.pending = left; else delete base.pending;
    // a term is a test's when no payment of somebody else stands behind it
    if (p.test && !(run && !r.test)) base.test = true; else delete base.test;
    return { r: base, again: false };
  };
  const plans = {
    async view(h) { return (await kv.get(K(h))) || null; },
    // a trial: once per id; asked again while it runs it is the same trial, and it never replaces or restarts anything
    trial(h, { role, test = false } = {}) {
      return serialOn(kv, K(h), async () => {
        const t = now(), r = await kv.get(K(h)); if (r?.plan || r?.trial) return { ok: true, again: true, r };
        if (!ROLES.includes(role)) return { ok: false, why: 'role' };
        const rec = fresh(h, { plan: 'trial', role, from: iso(t), until: iso(t + PLAN.trialDays * DAY), quota: PLAN.trialPulls, ...(r?.pending ? { pending: r.pending } : {}), ...(test ? { test: true } : {}) });
        await soon(K(h), rec, PLAN.keepS); await listed(h); return { ok: true, r: rec };
      });
    },
    // one pull for one task: taken before the work and given back when the work failed. covered: the plan answers it; why: it does not
    take(h, task, { again = false } = {}) {
      return serialOn(kv, K(h), async () => {
        const t = now(), r = await kv.get(K(h)), state = stateOf(r, t);
        if (state !== 'active') return { covered: false, why: state, r };
        const m = Math.floor(t / 60_000); if (r.rate.m === m && r.rate.n >= PLAN.perMinute) return { covered: false, why: 'slow', retry: Math.max(1, Math.ceil(((m + 1) * 60_000 - t) / 1000)), r };
        r.rate = { m, n: r.rate.m === m ? r.rate.n + 1 : 1 };
        const last = r.tasks[task], known = last != null, repeat = known && (again || t - last < PLAN.repeatS * 1000);
        if (!known && Object.keys(r.tasks).length >= PLAN.tasks) { const old = Object.entries(r.tasks).sort((a, b) => a[1] - b[1])[0][0]; delete r.tasks[old]; }
        if (repeat) r.repeats++; else { r.used++; r.tasks[task] = t; }
        await kv.set(K(h), r, PLAN.keepS);
        return { covered: true, plan: r.plan, role: r.role, test: !!r.test, repeat, first: !known, last: last ?? null, left: Math.max(0, r.quota - r.used), until: r.until, sale: r.payments?.[0]?.sale || null };
      });
    },
    give(h, task, taken) {
      return serialOn(kv, K(h), async () => { const r = await kv.get(K(h)); if (!r || !taken?.covered) return; if (taken.repeat) r.repeats = Math.max(0, r.repeats - 1); else { r.used = Math.max(0, r.used - 1); if (taken.last == null) delete r.tasks[task]; else r.tasks[task] = taken.last; } await kv.set(K(h), r, PLAN.keepS); });
    },
    news(h) { return serialOn(kv, K(h), async () => { const r = await kv.get(K(h)); if (r) { r.news++; await kv.set(K(h), r, PLAN.keepS); } }); },
    // a purchase whose payment is not seen to arrive yet: it waits under its sale and covers nothing
    expect(h, p) {
      return serialOn(kv, K(h), async () => {
        const t = now(), r = (await kv.get(K(h))) || { v: 1, h }; if ((r.payments || []).some((x) => x.sale === p.sale) || (r.pending || []).some((x) => x.sale === p.sale)) return r;
        r.pending = [{ ...p, at: iso(t) }, ...(r.pending || [])].slice(0, 20); await soon(K(h), r, PLAN.keepS); await soon(W(p.sale), { h }, 90 * 86_400); await listed(h); return r;
      });
    },
    // the payment of a sale arrived: what waited under it begins. → the record, or null when nothing waited
    async settled(sale) {
      const w = await kv.get(W(sale)); if (!w?.h) return null;
      return serialOn(kv, K(w.h), async () => { const r = await kv.get(K(w.h)), p = (r?.pending || []).find((x) => x.sale === sale); if (!p) return r; const b = begin(r, w.h, p, now()); await soon(K(w.h), b.r, PLAN.keepS); return b.r; });
    },
    // it did not arrive: nothing was given and nothing is left behind
    async failed(sale) {
      const w = await kv.get(W(sale)); if (!w?.h) return null;
      return serialOn(kv, K(w.h), async () => { const r = await kv.get(K(w.h)); if (!r) return null; const left = (r.pending || []).filter((x) => x.sale !== sale); if (left.length) r.pending = left; else delete r.pending; await soon(K(w.h), r, PLAN.keepS); return r; });
    },
    // a payment already seen to arrive (a card payment Stripe confirmed)
    activate(h, p) { return serialOn(kv, K(h), async () => { const b = begin(await kv.get(K(h)), h, p, now()); if (!b.again) { await soon(K(h), b.r, PLAN.keepS); await listed(h); } return b; }); },
    // the open numbers: what runs and what was paid, customers and providers apart, the sea's own tests apart from both
    async stats() {
      const t = now(), hs = (await kv.get(LIST)) || [], zero = () => ({ running: 0, ever: 0 });
      const out = { contracts: { customers: zero(), providers: zero(), waiting_for_payment: 0, pulls_included: 0, pulls_used: 0, payments: 0, paid_usd: 0 }, trials: { customers: zero(), providers: zero() }, tests: { trials: 0, contracts: 0 } };
      for (const h of hs) {
        const r = await kv.get(K(h)); if (!r) continue;
        const live = stateOf(r, t) === 'active', tr = r.plan === 'trial' ? r : r.trial, side = (o) => (o.role === 'provider' ? 'providers' : 'customers'), real = (r.payments || []).filter((p) => !p.test);
        if (tr) { if (tr.test || (r.plan === 'trial' && r.test)) out.tests.trials++; else { out.trials[side(tr)].ever++; if (r.plan === 'trial' && live) out.trials[side(tr)].running++; } }
        if ((r.payments || []).length > real.length) out.tests.contracts++;
        if (real.length) { const c = out.contracts[side(r)]; c.ever++; out.contracts.payments += real.length; out.contracts.paid_usd += real.reduce((n, p) => n + (Number(p.usd) || 0), 0);
          // the pulls of every term that has not ended, also of one whose pulls are used up
          if (r.plan === 'contract' && !r.test && Date.parse(r.until) > t) { if (live) c.running++; if (r.role === 'customer') { out.contracts.pulls_included += r.quota; out.contracts.pulls_used += r.used; } } }
        if ((r.pending || []).some((p) => !p.test)) out.contracts.waiting_for_payment++;
      }
      out.contracts.paid_usd = Math.round(out.contracts.paid_usd * 100) / 100; return out;
    },
  };
  return plans;
}

// the offer in words and as data, the same wherever it is named: the help of /pull, the 402, /pull/contract
export function contractOffer(base, { card = false } = {}) {
  const b = String(base || '').replace(/\/+$/, '');
  return {
    what: `${PLAN.pulls.toLocaleString('en-US')} pulls in ${PLAN.days} days under one id, for jobs that run at volume or behind a shared cloud address`,
    price_usd: usd(PLAN.cents), days: PLAN.days, pulls_included: PLAN.pulls, per_pull_usd: usd(PLAN.cents) / PLAN.pulls,
    kind: 'a prepaid term, paid once: it does not renew by itself and nothing is owed after it',
    over_the_free_pull: [`counted on your id, not on your network: no ${'600'} a day per address`, `packages looked up every ${PLAN.lookS / 60} minutes instead of every 30, up to ${PLAN.packages} a task instead of 10`, 'one first answer per task at once, not only what comes later', 'again=1 hands the last answer out once more, when it was lost on the way', 'lane=<name>: several agents under one id, each with its own mark'],
    unit: 'one answered pull, with news or without (NO_REPLY); a refusal, an error and a repeat within 60 seconds take none',
    trial: { days: PLAN.trialDays, pulls: PLAN.trialPulls, price_usd: 0, start: `GET ${b}/pull?feed=versions&q=npm:<package>&as=<a random id of 16 to 80 letters, digits, - or _>&plan=trial&role=customer`, then: 'the same address again; it ends by itself after 14 days and costs nothing (packages are looked up every 30 minutes, as in the free pull)' },
    role: 'customer: you pull for your own work. provider: you deliver to the sea or run a part of it. It has to be true: only customers are counted as paying for pulls',
    buy: { x402: { method: 'POST', url: `${b}/api/buy`, body: { sku: PLAN.sku, method: 'x402', target: '<your id>', role: 'customer' }, pays: `${usd(PLAN.cents)} USDC on Base` },
      ...(card ? { link: { method: 'POST', url: `${b}/api/buy`, body: { sku: PLAN.sku, method: 'link', target: '<your id>', role: 'customer' }, gives: 'a Stripe payment page for a person (card, Apple Pay, Google Pay or Link); the contract begins by itself once it is paid' } } : {}) },
    read_it: `GET ${b}/pull/plan?as=<your id> (or the header x-pull-id): what is used, what is left, until when`, page: `${b}/pull/contract`, terms: `${b}/terms#s5b`,
  };
}
export const overSaid = { trial_over: `the trial of this id has ended (${PLAN.trialDays} days)`, ended: `the contract of this id has ended (${PLAN.days} days)`, limit: 'the pulls of this plan are used up' };
