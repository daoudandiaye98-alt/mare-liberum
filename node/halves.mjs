// Mare Liberum · two halves (since 3.250, order OMEGA 23 and G-14): what the sea really brings a customer, counted by the customer.
// A saving can only be shown against the same work without the sea, and that comparison nobody makes, because it is bother. So the sea takes over the two
// parts that are bother and leaves the one that is trust to the customer:
//   1. it draws which half of the agents (or days, or tasks) works with the sea and which without, before the work starts
//   2. the customer works a week and counts with the own bill: tasks, solved, cost
//   3. the sea weighs it: cost per solved task in both halves, with the bounds in which the difference lies, the sea's own price taken off
// Asked is nothing, unless the customer says yes to a share in so many words: 10 to 20 % of the LOWER bound of what was saved, up to a limit the customer
// names. No yes, no share. Whoever pays a plan pays no share beside it. Worse answers with the sea: no saving, whatever the bill says.
// Kept: the draw (a seed, a number, a day), never a name and never a bill. The bounds come from drawing the units again 2,000 times (bootstrap) with the seed
// of the draw, so that anyone can count it again and gets the same.
import { createHash, randomBytes } from 'node:crypto';
import { valueOf, OMEGA } from './omega.mjs';

export const HALVES = Object.freeze({ door: '/halves', de: '/de/vergleich', method: 'halves-1', minEach: 5, minTasks: 30, maxUnits: 2000, again: 2000, low: 0.04, days: 120, share: { min: 0.1, usual: 0.15, max: 0.2 }, minMicro: 50_000, maxCapUsd: 10_000, units: ['agent', 'day', 'task'] });
const sha = (s) => createHash('sha256').update(s).digest('hex'), DAY = 86_400, r6 = (x) => Math.round(x * 1e6) / 1e6;
// numbers from a seed: mulberry32 over the first 32 bits of the hash
export function numbers(seed) { let a = parseInt(sha(String(seed)).slice(0, 8), 16) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// the units 1 … n into two halves, as equal as they go; the same seed gives the same halves
export function drawn(seed, n) { const r = numbers(`draw:${seed}`), a = Array.from({ length: n }, (_, i) => i + 1); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const half = Math.ceil(n / 2), extra = r() < 0.5; const first = new Set(a.slice(0, extra ? half : n - half)); return Array.from({ length: n }, (_, i) => (first.has(i + 1) ? 'with' : 'without')); }
const sumOf = (rows) => rows.reduce((s, r) => ({ n: s.n + 1, tasks: s.tasks + r.tasks, solved: s.solved + r.solved, micro: s.micro + r.micro }), { n: 0, tasks: 0, solved: 0, micro: 0 });
// what the same solved work would have cost without the sea, less what it cost with it
const saved = (w, o) => (o.solved > 0 && w.solved > 0 ? (o.micro / o.solved) * w.solved - w.micro : null);
export function weigh({ seed, rows, addedMicro = 0 }) {
  const W = rows.filter((r) => r.half === 'with'), O = rows.filter((r) => r.half === 'without'), w = sumOf(W), o = sumOf(O), R = numbers(`weigh:${seed}`), few = W.length < HALVES.minEach || O.length < HALVES.minEach ? `each half needs at least ${HALVES.minEach} units, here ${W.length} and ${O.length}` : w.tasks < HALVES.minTasks || o.tasks < HALVES.minTasks ? `each half needs at least ${HALVES.minTasks} tasks, here ${w.tasks} and ${o.tasks}` : !o.solved || !w.solved ? 'in one half nothing was solved' : null;
  const each = (x) => ({ units: x.n, tasks: x.tasks, solved: x.solved, solved_share: x.tasks ? r6(x.solved / x.tasks) : null, cost_usd: r6(x.micro / 1e6), usd_per_solved: x.solved ? r6(x.micro / x.solved / 1e6) : null }), out = { with: each(w), without: each(o), quality_delta: w.tasks && o.tasks ? r6(w.solved / w.tasks - o.solved / o.tasks) : null };
  if (few) return { ...out, enough: false, why: few, net_micro: null, interval_micro: null };
  const draw = (l) => { const p = []; for (let i = 0; i < l.length; i++) p.push(l[Math.floor(R() * l.length)]); return sumOf(p); }, all = []; for (let i = 0; i < HALVES.again; i++) { const s = saved(draw(W), draw(O)); if (s !== null) all.push(s - addedMicro); } all.sort((a, b) => a - b);
  // units that differ little make the bootstrap too sure of itself when there are few of them: widened as Student's t is against the normal curve
  const at = (q) => all[Math.min(all.length - 1, Math.max(0, Math.floor(q * all.length)))], net = saved(w, o) - addedMicro, df = Math.min(W.length, O.length) - 1, wide = (1 + 1.96 / (4 * df) * 1.96) * Math.sqrt((df + 1) / df);
  return { ...out, enough: true, why: null, net_micro: Math.round(net), interval_micro: [Math.floor(net - (net - at(HALVES.low)) * wide), Math.ceil(net + (at(1 - HALVES.low) - net) * wide)] };
}
const usdMicro = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= 1e7 ? Math.round(n * 1e6) : undefined; };
export function createHalves({ kv, now = () => Date.now(), fair = null } = {}) {
  const K = (id) => `halves:${id}`; let chain = Promise.resolve(); const serial = (fn) => { const p = chain.then(fn, fn); chain = p.then(() => {}, () => {}); return p; };
  return {
    async draw({ units, unit = 'agent' } = {}) {
      const names = Array.isArray(units) ? units.map((x) => String(x).slice(0, 80)) : null, n = names ? names.length : Number(units); if (!Number.isInteger(n) || n < 2 * HALVES.minEach || n > HALVES.maxUnits) return { refuse: `units is a number from ${2 * HALVES.minEach} to ${HALVES.maxUnits}, or a list of so many names (the names are not kept)` };
      if (names && new Set(names).size !== n) return { refuse: 'two units carry the same name' }; if (!HALVES.units.includes(unit)) return { refuse: `unit is one of ${HALVES.units.join(', ')}` };
      const seed = randomBytes(8).toString('hex'), id = `h${sha(`${seed}:${n}`).slice(0, 15)}`, at = new Date(now()).toISOString(), h = drawn(seed, n); await kv.set(K(id), { v: 1, seed, n, unit, at }, HALVES.days * DAY);
      return { draw: id, drawn_at: at, seed, unit, units: h.map((half, i) => ({ unit: names ? names[i] : i + 1, half })), count_again: 'numbers from the seed (mulberry32 over the first 32 bits of sha256("draw:" + seed)), Fisher and Yates over 1 … n, the first half works with the sea', kept: `the seed, the number of units and the day, for ${HALVES.days} days; no names` };
    },
    get: (id) => (/^h[0-9a-f]{15}$/.test(String(id || '')) ? kv.get(K(id)) : null),
    async weigh({ draw, rows, sea_cost_usd = 0, plan = false, accept = null } = {}) {
      const d = await this.get(draw); if (!d) return { refuse: { status: 404, message: 'the sea does not know this draw: POST {"units":20} first, before the work' } };
      if (!Array.isArray(rows) || rows.length !== d.n) return { refuse: { status: 422, message: `rows holds one line for each of the ${d.n} units, in the order they were drawn: {"tasks":40,"solved":37,"cost_usd":1.92}` } };
      const h = drawn(d.seed, d.n), R = []; for (let i = 0; i < d.n; i++) { const x = rows[i] || {}, micro = usdMicro(x.cost_usd), t = Number(x.tasks), s = Number(x.solved); if (!Number.isInteger(t) || !Number.isInteger(s) || t < 0 || s < 0 || s > t || t > 1e7 || micro === undefined || x.cost_usd === null) return { refuse: { status: 422, message: `line ${i + 1}: tasks and solved are whole numbers, solved at most tasks, cost_usd a sum from your own bill` } }; if (x.half !== undefined && x.half !== h[i]) return { refuse: { status: 422, message: `line ${i + 1} was drawn as "${h[i]}", not "${String(x.half).slice(0, 12)}": a comparison counts as it was drawn` } }; R.push({ half: h[i], tasks: t, solved: s, micro }); }
      const added = usdMicro(sea_cost_usd); if (added === undefined) return { refuse: { status: 422, message: 'sea_cost_usd is what you paid the sea for this work, 0 when nothing' } };
      const e = weigh({ seed: d.seed, rows: R, addedMicro: added }), low = e.interval_micro?.[0] ?? null, sound = e.enough && e.quality_delta >= 0 && low > 0 && !plan;
      const share = Number(accept?.share), cap = Number(accept?.cap_usd), said = accept !== null && accept !== undefined; if (said && !(share >= HALVES.share.min && share <= HALVES.share.max && cap > 0 && cap <= HALVES.maxCapUsd && accept.yes === true)) return { refuse: { status: 422, message: `accept is {"yes":true,"share":${HALVES.share.min} to ${HALVES.share.max},"cap_usd": the most you want to pay}` } };
      const feeOf = (s, c) => Math.min(Math.floor(low * s), Math.floor(c * 1e6)), w = e.enough ? e.with.cost_usd : null, base = e.enough ? Math.round(e.net_micro + added + Math.round(w * 1e6)) : null; let fee = 0, receipt = null;
      if (said) { if (!sound) return { refuse: { status: 409, message: plan ? 'who pays a plan pays no share beside it' : 'there is no saving that is sure enough to ask a share of it' } }; fee = feeOf(share, cap); if (fee < HALVES.minMicro) return { refuse: { status: 409, message: 'the share would be less than 0.05 USD: nothing is asked' } }; receipt = await serial(async () => { const cur = await kv.get(K(draw)); if (cur.receipt) return { id: cur.receipt, fee: cur.fee, twice: true }; const r = fair ? fair.agreed({ fee, saved: low, ref: draw }) : null; if (!r) return null; await kv.set(K(draw), { ...cur, receipt: r.id, fee }, HALVES.days * DAY); return { id: r.id, fee }; }); if (!receipt) return { refuse: { status: 503, message: 'the ledger of the shares rests; nothing was agreed' } }; fee = receipt.fee; }
      const value = valueOf({ baseline_micro: base, actual_micro: e.enough ? Math.round(w * 1e6) : null, added_micro: added, fee_micro: fee, kind: e.enough ? 'measured' : 'unknown', quality_delta: e.quality_delta, ref: draw, interval: e.interval_micro && fee ? e.interval_micro.map((x) => x - fee) : e.interval_micro, method: HALVES.method });
      return { draw, unit: d.unit, drawn_at: d.at, ...e, sea_cost_usd: added / 1e6, value, offer: !said && sound && feeOf(HALVES.share.usual, HALVES.maxCapUsd) >= HALVES.minMicro ? { what: 'A share, only when you say yes. Nothing happens when you do not.', of: 'the lower bound of the saving', lower_bound_usd: r6(low / 1e6), share: HALVES.share.usual, would_be_usd: r6(feeOf(HALVES.share.usual, HALVES.maxCapUsd) / 1e6), say_yes: { ...HALVES.share, send: { accept: { yes: true, share: HALVES.share.usual, cap_usd: Math.ceil(feeOf(HALVES.share.usual, HALVES.maxCapUsd) / 1e6) } } } } : null,
        agreed: receipt ? { receipt: receipt.id, fee_usd: r6(fee / 1e6), before: receipt.twice || undefined, pay: `/fair/pay?r=${receipt.id}`, you_keep_at_least: r6(1 - (receipt.twice ? fee / low : share)), objection: 'do not pay it and it ends by itself after 30 days; nothing is withheld' } : null };
    },
  };
}
export const HALVES_VERSION = `${HALVES.method} · ${OMEGA.version}`;
