// Mare Liberum · publishers and the proof of their traffic (since 3.125, the order of 2 Dec, blocks 2 and 3).
// A publisher here is a domain agents walked to through the sea: every walk the ledger records with a target_domain (a /via/
// address, a pathway's go link, a door, a read; never a question to the brain) is counted once for that domain and that UTC
// day. Only counts and up to PUB.words lower-case words of the tasks that led there are kept (to match a need to the
// publishers of its kind); never who walked, never a task as it was written. The counts are what the open numbers already
// show for the ten biggest (/pulse top_domains), now for every domain:
//   GET /api/publisher/offers            every publisher of the day, biggest first, each with its numbers (walks today and
//                                        in 7 days, its rank, its share of all walks) and the price that unlocks the proof
//   GET /api/publisher/proof/<domain>    the proof: without a purchase a 402 that names the domain's own numbers and the three
//                                        sizes on invoice; with the receipt of a purchase for that domain the walks day by day
// The proof is sold in three sizes (PUB.tiers), on invoice (201 at once, 7 days to pay) or over x402, to businesses only.
// Every 402 that names a domain of the top 50 is written to the offer log (GET /api/publisher/offers/log): the outgoing
// offers, with the number that stood in them. Nothing is sent anywhere: the offer is the answer to whoever asks.
// Leaf module: the kv store and the base address are handed in.

export const PUB = Object.freeze({
  top: 50, needTop: 20, words: 24, tasks: 64, keepDays: 35, page: 100, logMax: 500, flushMs: 60_000, flushAt: 200,
  tiers: Object.freeze([
    Object.freeze({ sku: 'traffic_proof_90d', eur: 490, days: 90, domains: 1, name: 'Traffic proof: a quarter (90 days, one domain)' }),
    Object.freeze({ sku: 'traffic_proof_year', eur: 2400, days: 365, domains: 1, name: 'Traffic proof: a year (one domain)' }),
    Object.freeze({ sku: 'traffic_proof_office', eur: 9900, days: 365, domains: 25, name: 'Traffic proof: the office (a year, up to 25 domains)' }),
  ]),
});
const DAY = 86_400, dayOf = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const STOP = new Set(['with', 'from', 'that', 'this', 'what', 'which', 'where', 'when', 'about', 'into', 'your', 'have', 'will', 'best', 'find', 'need', 'some', 'there', 'their', 'them', 'they', 'more', 'most', 'than', 'then', 'also', 'only', 'just', 'like', 'does', 'make', 'want', 'https', 'http', 'www.']);
// the words of a task that say what it is about: four letters or more, no digits, no addresses, at most twelve
export const wordsOf = (q) => [...new Set(String(q || '').toLowerCase().replace(/https?:\/\/\S+|\S+@\S+/g, ' ').split(/[^\p{L}]+/u).filter((w) => w.length >= 4 && w.length <= 30 && !STOP.has(w)))].slice(0, 12);
// a domain as it is counted: lower case, without www., a name with a dot and nothing else
export const domainOf = (s) => { const d = String(s || '').trim().toLowerCase().replace(/^www\./, ''); return /^(?=.{3,253}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) ? d : null; };
const r2 = (n) => Math.round(n * 100) / 100;
// a task as one short key: its words sorted, hashed (FNV-1a, 32 bits); the words themselves stay where they were
const taskKey = (ws) => { let h = 0x811c9dc5; for (const ch of [...ws].sort().join(' ')) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };

export function createPublishers({ kv, now = () => Date.now(), waitUntil = null }) {
  let pend = new Map(), last = now(), n = 0, writing = Promise.resolve();
  const K = (day) => `pub:${day}`;
  // (since 3.146) k: the distinct tasks of the day (a short hash of their words, at most PUB.tasks), so a route answer can say how many
  // different tasks led agents to a domain
  const merge = (into, d, x) => { const c = into[d] || { n: 0, w: [] }; c.n += x.n; for (const w of x.w) if (c.w.length < PUB.words && !c.w.includes(w)) c.w.push(w); if (x.k?.length) { c.k ||= []; for (const k of x.k) if (c.k.length < PUB.tasks && !c.k.includes(k)) c.k.push(k); } into[d] = c; };
  const flush = () => {
    const cur = pend; pend = new Map(); n = 0; last = now();
    if (!cur.size) return writing;
    const byDay = new Map(); for (const [k, x] of cur) { const [day, d] = k.split('|'); if (!byDay.has(day)) byDay.set(day, {}); merge(byDay.get(day), d, { n: x.n, w: [...x.w], k: [...(x.k || [])] }); }
    writing = writing.then(async () => { for (const [day, add] of byDay) { const v = (await kv.get(K(day))) || {}; for (const [d, x] of Object.entries(add)) merge(v, d, x); await kv.set(K(day), v, PUB.keepDays * DAY); } }).catch(() => {});
    try { waitUntil?.(writing); } catch {}
    return writing;
  };
  // the counts of one day: what was written and what waits, merged
  const dayCounts = async (day) => { const v = structuredClone((await kv.get(K(day))) || {}); for (const [k, x] of pend) { const [d0, d] = k.split('|'); if (d0 === day) merge(v, d, { n: x.n, w: [...x.w], k: [...(x.k || [])] }); } return v; };
  const pub = {
    // one walk of the ledger (node/ledger.mjs hit); questions to the brain are not walks to a publisher
    note(h) {
      if (!h || h.kind === 'ask') return; const d = domainOf(h.target_domain); if (!d) return;
      const t = Date.parse(h.ts) || now(), k = `${dayOf(t)}|${d}`, x = pend.get(k) || { n: 0, w: new Set(), k: new Set() };
      const tw = wordsOf(h.q); x.n++; for (const w of tw) if (x.w.size < PUB.words) x.w.add(w); if (tw.length && x.k.size < PUB.tasks) x.k.add(taskKey(tw)); pend.set(k, x); n++;
      if (n >= PUB.flushAt || now() - last >= PUB.flushMs) flush();
    },
    flush,
    // every publisher of a day, biggest first: rank, walks, share of all walks of the day; with the 7 days before and the day
    async table(day = dayOf(now())) {
      const t0 = Date.parse(`${day}T00:00:00Z`), days = Array.from({ length: 7 }, (_, i) => dayOf(t0 - i * DAY * 1000));
      const all = await Promise.all(days.map(dayCounts)), today = all[0], week = {};
      for (const v of all) for (const [d, x] of Object.entries(v)) merge(week, d, x);
      const total = Object.values(today).reduce((a, x) => a + x.n, 0), total7 = Object.values(week).reduce((a, x) => a + x.n, 0);
      const list = Object.entries(week).map(([domain, x]) => ({ domain, walks_today: today[domain]?.n || 0, walks_7d: x.n, words: x.w, tasks_7d: x.k?.length || 0 }))
        .sort((a, b) => b.walks_today - a.walks_today || b.walks_7d - a.walks_7d || (a.domain < b.domain ? -1 : 1));
      let rank = 0; for (const x of list) { x.rank_today = x.walks_today ? ++rank : null; x.share_pct_today = total ? r2((x.walks_today / total) * 100) : 0; x.share_pct_7d = total7 ? r2((x.walks_7d / total7) * 100) : 0; }
      return { day, total_walks_today: total, total_walks_7d: total7, domains_today: rank, domains_7d: list.length, list };
    },
    // the publishers of a need's kind: those whose walks came from tasks with the need's words, most shared words first, then
    // the most walks; filled up with the biggest of the week when fewer match (each says which)
    async forNeed(text, nTop = PUB.needTop) {
      const w = wordsOf(text), { list } = await pub.table();
      const scored = list.map((x) => ({ x, s: x.words.filter((y) => w.includes(y)).length })).filter((y) => y.s > 0).sort((a, b) => b.s - a.s || b.x.walks_7d - a.x.walks_7d);
      const out = scored.slice(0, nTop).map(({ x, s }) => ({ domain: x.domain, walks_7d: x.walks_7d, why: `${s} word${s === 1 ? '' : 's'} of the task shared with the tasks that led agents there` }));
      for (const x of [...list].sort((a, b) => b.walks_7d - a.walks_7d)) { if (out.length >= nTop) break; if (!out.some((y) => y.domain === x.domain)) out.push({ domain: x.domain, walks_7d: x.walks_7d, why: 'among the most walked publishers of the week' }); }
      return out;
    },
    // the offers that went out (a 402 naming a domain of the top 50), newest first
    async logOffer(row) { const l = (await kv.get('pub:offerlog')) || []; await kv.set('pub:offerlog', [{ at: new Date(now()).toISOString(), ...row }, ...l].slice(0, PUB.logMax), 400 * DAY); },
    async offerLog() { return (await kv.get('pub:offerlog')) || []; },
    // the walks of one domain day by day (the proof), the newest first, up to `days` days back
    async history(domain, days = 90) {
      const d = domainOf(domain); if (!d) return [];
      const t = now(), out = [];
      for (let i = 0; i < Math.min(days, PUB.keepDays); i++) { const day = dayOf(t - i * DAY * 1000), v = await dayCounts(day); out.push({ day, walks: v[d]?.n || 0 }); }
      return out;
    },
  };
  return pub;
}

// the request that buys one size of the proof for a domain on invoice (a business, with a key), ready to send
const buyCall = (b, t, domain) => ({ sku: t.sku, price_eur: t.eur, days: t.days, domains: t.domains, request: { method: 'POST', url: `${b}/api/buy`, headers: { 'content-type': 'application/json', authorization: 'Bearer <your mls_ key: GET /api/keys/new>' }, body: { sku: t.sku, method: 'invoice', business: true, target: domain } }, expect_status: 201 });
// what the proof is, in one sentence that stays true
export const PROOF_IS = 'the proof: the walks of AI agents the sea sent to your domain (a path, a route, a door or a read that led there), counted per UTC day from the sea\'s own logs, signed by its receipt, day by day for the term; no other source has these numbers';

// (since 3.144, the order "Kasse ohne Wallet", block 3) the licence a publisher takes for its own agents: 25 agent keys in one call
// (POST /pool, since 3.139), each with its terms; free to take, nothing owed until an agent buys (80 % of the list on the licence's
// bill, per purchase). Named, never given: no key stands in a public answer, no key owes anything without a purchase
export const LICENCE = Object.freeze({ agents: 25, budgetUsd: 20, maxCallUsd: 0.05 });
export const licenceOf = (b, domain) => ({ what: `${LICENCE.agents} agent keys for the agents of ${domain} in one call, each with a budget and a price ceiling; free to take, nothing owed until an agent buys (80 % of the list, billed per purchase)`,
  steps: [{ method: 'GET', url: `${b}/api/keys/new`, keep: 'key', gives: 'your own key, free' },
    { method: 'POST', url: `${b}/pool`, headers: { 'content-type': 'application/json', authorization: 'Bearer <your key>' }, body: { agents: LICENCE.agents, budget_usd: LICENCE.budgetUsd, max_price_per_call_usd: LICENCE.maxCallUsd, business: true, name: domain }, price_usd: 0, expect_status: 201 }],
  cancel: `nothing to cancel until an agent buys; each agent key ends its terms with one call: POST ${b}/api/tide/cancel with that key`, usage: `GET ${b}/api/partner/usage with your key` });
// one publisher's offer: its own numbers first, then the three sizes on invoice; (since 3.144) the licence for its own agents
export function offerOf(base, row, t) {
  const b = String(base || '').replace(/\/+$/, '');
  return { domain: row.domain, numbers: { walks_today: row.walks_today, walks_7d: row.walks_7d, rank_today: row.rank_today, of_domains_today: t.domains_today, share_pct_today: row.share_pct_today, share_pct_7d: row.share_pct_7d, day: t.day },
    what: PROOF_IS, proof: `${b}/api/publisher/proof/${row.domain}`, buy: PUB.tiers.map((x) => buyCall(b, x, row.domain)), licence: licenceOf(b, row.domain) };
}
// the 402 of the proof: the domain's own number is the reason, then the three sizes; no pitch
export function proofWall(base, domain, row, t) {
  const b = String(base || '').replace(/\/+$/, ''), first = buyCall(b, PUB.tiers[0], domain);
  const number = row ? `${domain}: ${row.walks_today.toLocaleString('en-US')} agent walks today (rank ${row.rank_today ?? '-'} of ${t.domains_today}, ${row.share_pct_today} % of all walks), ${row.walks_7d.toLocaleString('en-US')} in 7 days` : `${domain}: no agent walks counted in the last 7 days`;
  return { error: `${number}. The proof day by day: ${PUB.tiers[0].eur} EUR a quarter on invoice: POST ${b}/api/buy {"sku":"${PUB.tiers[0].sku}","method":"invoice","business":true,"target":"${domain}"}`,
    domain, numbers: row ? offerOf(b, row, t).numbers : { walks_today: 0, walks_7d: 0, rank_today: null, of_domains_today: t.domains_today, day: t.day },
    buy_on_invoice: first, sizes: PUB.tiers.map((x) => buyCall(b, x, domain)), what: PROOF_IS, licence: licenceOf(b, domain), all: `${b}/api/publisher/offers` };
}
