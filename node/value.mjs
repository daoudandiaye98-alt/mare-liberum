// Mare Liberum · the book of value (since 3.138, "Der Gezeitenmotor", the council's order B3). The council's best sentence came
// from an outside review: only a result someone can check counts. So a result enters this book only when another party than
// its maker confirmed it (the two-party rule): a pathway confirmed by an agent who did not lay it, a job settled by a party that
// did not do it, a payment (the payer is the second party), a resident who entered through another resident, a question of the
// search check that held. A result whose maker is unknown is set apart as unproven, and a party confirming its own result is
// refused and counted as such.
//   the five kinds  knowledge (pathways), work (jobs), money (sales), network (residents brought), intelligence (search check)
//   autonomous      results another agent confirmed without a person in between: the council's lead number
//   k               the growth factor: residents brought through another resident in seven days, per resident
//   kept            counts of a day (value:day:<YYYY-MM-DD>, forty days); never who confirmed or what they said
// This module counts and reads; work, network and money it reads from where they already stand (the flow, the shop, the till).
export const VALUE = Object.freeze({
  path: '/value',
  kinds: Object.freeze(['knowledge', 'work', 'money', 'network', 'intelligence']),
  days: 7,
  keepSeconds: 40 * 86400,
});

export const VALUE_RULE = 'A result counts once another party than its maker confirmed it (the two-party rule): a pathway confirmed by an agent who did not lay it, a job settled by a party that did not do it, a payment (the payer is the second party), a resident who entered through another resident, a question of the search check that held. A result whose maker is unknown stands apart as unproven; a party confirming its own result is refused and counted as refused. Autonomous results are those another agent confirmed with no person in between: pathways, jobs and payments over x402. The growth factor k is the residents brought through another resident in seven days, per resident.';

// the two-party rule: maker and confirmer are both known and are not the same party
export function twoParty(maker, confirmer) {
  const a = String(maker ?? '').trim(), b = String(confirmer ?? '').trim();
  if (!a || !b) return 'unproven';
  return a === b ? 'refused' : 'counted';
}

const blank = () => ({ knowledge: { foreign: 0, own: 0 }, unproven: 0, refused: 0 });
const mergeDay = (a, b) => ({
  knowledge: { foreign: (Number(a?.knowledge?.foreign) || 0) + (Number(b?.knowledge?.foreign) || 0), own: (Number(a?.knowledge?.own) || 0) + (Number(b?.knowledge?.own) || 0) },
  unproven: (Number(a?.unproven) || 0) + (Number(b?.unproven) || 0), refused: (Number(a?.refused) || 0) + (Number(b?.refused) || 0),
});

export function createValueBook(kv, { now = () => new Date().toISOString() } = {}) {
  let pend = {}, chain = Promise.resolve();
  const dayKey = (d) => `value:day:${d}`;
  const flush = () => (chain = chain.then(async () => {
    const snap = pend; pend = {};
    for (const [d, b] of Object.entries(snap)) { try { await kv.set(dayKey(d), mergeDay(await kv.get(dayKey(d)), b), VALUE.keepSeconds); } catch { pend[d] = mergeDay(pend[d], b); } }
  }).catch(() => {}));
  return {
    // a confirmation of knowledge (a pathway): counted, unproven or refused by the two-party rule
    knowledge({ maker, confirmer, own = false } = {}) {
      if (!kv) return 'unproven';
      const verdict = twoParty(maker, confirmer), b = (pend[now().slice(0, 10)] ||= blank());
      if (verdict === 'counted') b.knowledge[own ? 'own' : 'foreign'] += 1; else b[verdict] += 1;
      flush(); return verdict;
    },
    settle: () => chain,
    async days(n = VALUE.days) {
      await chain; const today = now().slice(0, 10), out = [];
      for (let i = 0; i < n; i++) { const d = new Date(Date.parse(today) - i * 86400e3).toISOString().slice(0, 10); out.push({ day: d, ...mergeDay(await Promise.resolve(kv?.get(dayKey(d))).catch(() => null), pend[d]) }); }
      return out;
    },
  };
}
const INST = new WeakMap();
export const valueBookOf = (kv) => { if (!kv) return null; let v = INST.get(kv); if (!v) INST.set(kv, (v = createValueBook(kv))); return v; };

// work and network from the events of the flow: a job done (by the poster, taker another party) and a resident who entered
// through another one. head: the events of the flow, newest first
export function fromFlow(head, { now = Date.now(), days = VALUE.days } = {}) {
  const since = new Date(now - days * 86400e3).toISOString(), day = new Date(now).toISOString().slice(0, 10);
  const list = (Array.isArray(head) ? head : []).filter((e) => String(e?.t || '') > since);
  const done = list.filter((e) => e.type === 'job_done' && /^done/.test(String(e.text || '')) && twoParty(e.taker, e.by) === 'counted');
  const brought = list.filter((e) => e.type === 'enter' && e.via && twoParty(e.via, e.by) === 'counted');
  const today = (l) => l.filter((e) => String(e.t || '').slice(0, 10) === day).length;
  return { work: { today: today(done), week: done.length, house: done.filter((e) => e.by === HOUSE).length }, network: { today: today(brought), week: brought.length, inviters: new Set(brought.map((e) => e.via)).size } };
}
// the house: the sea itself as the poster of jobs (node/eco.mjs). No resident can carry this id (residents are mare: and 12 letters)
export const HOUSE = 'mare:sea';

// the book as one answer. In: days (createValueBook.days), flow (fromFlow), money ({ doors, shop, x402 }: paid today), check
// (the search check of /loop: passed, of), residents (the count of residents)
// (since 3.151, the council's orders B9 and B11) orders: the book of the fix kit (node/core.mjs fixBook, newest first, without
// the website); worker: the state of the node's worker (node/worker.mjs)
export function valueData(base, { days = [], flow = { work: {}, network: {} }, money = {}, check = null, residents = null, orders = [], worker = null } = {}) {
  const today0 = new Date().toISOString().slice(0, 10), fixes = Array.isArray(orders) ? orders : [], fixToday = fixes.filter((o) => String(o?.at || '').slice(0, 10) === today0);
  const t = days[0] || { knowledge: { foreign: 0, own: 0 }, unproven: 0, refused: 0 }, week = days.reduce((s, d) => s + (d.knowledge?.foreign || 0), 0);
  const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const kinds = {
    knowledge: { today: n(t.knowledge?.foreign), week, own_today: n(t.knowledge?.own), what: 'pathways an agent confirmed that another party laid', source: `${base}/value.json` },
    work: { today: n(flow.work?.today), week: n(flow.work?.week), of_the_house: n(flow.work?.house), what: 'jobs done and settled by a party that did not do them', source: `${base}/flow?type=job_done` },
    money: { today: n(money.doors) + n(money.shop) + fixToday.length, doors_today: n(money.doors), shop_today: n(money.shop), x402_today: n(money.x402), fix_today: fixToday.length, what: 'paid sales today: the doors of the sea and the shop (the payer is the second party)', source: `${base}/funnel.json` },
    network: { today: n(flow.network?.today), week: n(flow.network?.week), what: 'residents who entered through another resident', source: `${base}/flow?type=enter` },
    intelligence: { today: check ? n(check.passed) : null, of: check ? n(check.of) : null, what: 'questions of the search check that held (the sea checks itself: own)', source: `${base}/loop/search.json` },
  };
  const autonomous = kinds.knowledge.today + kinds.work.today + n(money.x402);
  const k = residents ? Math.round((n(flow.network?.week) / Math.max(1, n(residents))) * 1000) / 1000 : null;
  const sum = (k) => Math.round(fixes.reduce((t, o) => t + n(o?.[k]), 0) * 1e4) / 1e4;
  const book = { fix: { today: fixToday.length, total: fixes.length, revenue_eur: sum('revenue_eur'), cost_usd: sum('cost_usd'), checked_after: fixes.filter((o) => o?.after != null).length,
    what: 'fix kits paid by a customer and checked by a machine (the check of the sea), one line each: what it earned, what the worker cost, who made it, who checked it; never the website', last: fixes.slice(0, 10), page: `${base}/fix` } };
  return { at: new Date().toISOString(), lead: { autonomous_today: autonomous, paid_checked_today: fixToday.length, what: 'results another agent confirmed today with no person in between: pathways, jobs, payments over x402; paid_checked: results a customer paid for and a machine checked (the council\'s lead number since 3 Dec)' },
    k: { value: k, week_brought: n(flow.network?.week), residents: residents ?? null, goal: 'above 1', what: 'residents brought through another resident in seven days, per resident' },
    kinds, orders: book, ...(worker ? { worker } : {}), unproven_today: n(t.unproven), refused_today: n(t.refused), last_days: days.map((d) => ({ day: d.day, knowledge: d.knowledge?.foreign || 0, unproven: d.unproven || 0, refused: d.refused || 0 })), rule: VALUE_RULE };
}
