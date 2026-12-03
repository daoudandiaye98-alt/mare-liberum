// Mare Liberum · the pool of opportunities (since 3.138, "Der Gezeitenmotor", the council's order B2). On 3 Dec 2026 the council
// of the sea found every organ in place and no blood between them: agents asked for things nobody answered, searched and found
// little, called tools that do not exist (4 of 13 calls at /mcp that day) and said pathways failed, and none of it went anywhere.
// The pool gathers these four signals into one list of what the sea cannot do yet, each with its demand and the check that
// decides when it is done; the strongest become jobs of the house (node/eco.mjs, houseJobs).
//   unanswered    open needs the brain posted when it found no path and no place (broker:all, already public with its
//                 privacy rule) and calls of the last days that found no offer (the flow, ask with empty)
//   weak_search   a search at /search or the MCP tool search whose best answer scored below OPPORTUNITY.weakScore or that found
//                 nothing; counted per words, kind and UTC day, and shown only once two networks asked it
//   unknown_tool  a tool name an agent called that the door does not have (the MCP doors; the app door stays as it is)
//   failed_path   a pathway an agent said failed (rate_path, /rate): its task and the host it led to
//   public        only words that may stand in public: lower case, at most 80 characters and 10 words, no address, no e-mail,
//                 no number of five digits or more, no key; networks are kept as an HMAC under a key the process draws for
//                 itself and never writes down, eight characters, at most ten per line
//   kept          counts of a day (opp:day:<YYYY-MM-DD>, nine days)
// This module counts and reads; it posts nothing itself.
import { createHmac, createHash, randomBytes } from 'node:crypto';
import { netKey } from './guard.mjs';

export const OPPORTUNITY = Object.freeze({
  path: '/opportunities',
  days: 7,
  keepSeconds: 9 * 86400,
  // a search whose best answer scores below this, or that finds nothing, is weak
  weakScore: 40,
  // a weak search stands in the pool only once this many networks asked it
  minNets: 2,
  netsKept: 10,
  max: Object.freeze({ q: 400, tool: 200, path: 200 }),
  top: 30,
  // the signals in the order the pool names them when demand is equal
  signals: Object.freeze(['unanswered', 'weak_search', 'failed_path', 'unknown_tool']),
});

export const OPPORTUNITY_RULE = `What the sea cannot do yet, from its own signals of the last ${OPPORTUNITY.days} days: tasks nobody answered (open needs of the brain, calls without an offer), searches whose best answer scored below ${OPPORTUNITY.weakScore} or found nothing (shown once ${OPPORTUNITY.minNets} networks asked them), tool names agents called that the door does not have, and pathways agents said failed. Only words that may stand in public are kept: lower case, at most 80 characters and 10 words, no address, no e-mail, no number of five digits or more, no key. Who asked is never kept; a network counts as an eight-character HMAC under a key the process never writes down. Demand is the number of calls; the worth of a fix is the calls it would answer in a week if they keep coming (an estimate).`;

// words that may stand in public, or null
export function publicWords(s) {
  const t = String(s ?? '').toLowerCase().replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (t.length < 2 || t.length > 80 || t.split(' ').length > 10) return null;
  if (/@|https?:|www\.|\d{5,}|\bmls_|\bsk_|\bpk_|0x[0-9a-f]{8}/i.test(t)) return null;
  return t;
}
// a tool name as agents send it, or null: letters, digits, _ . : - and at most 40 of them
export const toolName = (n) => { const s = String(n ?? '').trim(); return /^[A-Za-z0-9_.:-]{1,40}$/.test(s) ? s.toLowerCase() : null; };

const blank = () => ({ q: {}, tool: {}, path: {} });
const mergeMap = (a = {}, b = {}, cap) => {
  const o = {}; for (const [k, x] of Object.entries(a || {})) o[k] = { n: Number(x?.n) || 0, nets: Array.isArray(x?.nets) ? x.nets.slice(0, OPPORTUNITY.netsKept) : [] };
  for (const [k, x] of Object.entries(b || {})) {
    if (!(k in o) && Object.keys(o).length >= cap) continue;
    const y = (o[k] ||= { n: 0, nets: [] }); y.n += Number(x?.n) || 0;
    for (const h of Array.isArray(x?.nets) ? x.nets : []) if (!y.nets.includes(h) && y.nets.length < OPPORTUNITY.netsKept) y.nets.push(h);
  }
  return o;
};
export const mergeDay = (a, b) => ({ q: mergeMap(a?.q, b?.q, OPPORTUNITY.max.q), tool: mergeMap(a?.tool, b?.tool, OPPORTUNITY.max.tool), path: mergeMap(a?.path, b?.path, OPPORTUNITY.max.path) });

export function createOpportunities(kv, { now = () => new Date().toISOString(), key = randomBytes(32) } = {}) {
  let pend = {}, chain = Promise.resolve();
  const dayKey = (d) => `opp:day:${d}`;
  const flush = () => (chain = chain.then(async () => {
    const snap = pend; pend = {};
    for (const [d, b] of Object.entries(snap)) { try { await kv.set(dayKey(d), mergeDay(await kv.get(dayKey(d)), b), OPPORTUNITY.keepSeconds); } catch { pend[d] = mergeDay(pend[d], b); } }
  }).catch(() => {}));
  const bucket = () => (pend[now().slice(0, 10)] ||= blank());
  const net = (ip) => createHmac('sha256', key).update(String(netKey(ip) || ip || '')).digest('base64url').slice(0, 8);
  const add = (map, k, cap, ip) => {
    if (!(k in map) && Object.keys(map).length >= cap) return false;
    const x = (map[k] ||= { n: 0, nets: [] }), h = net(ip); x.n += 1;
    if (!x.nets.includes(h) && x.nets.length < OPPORTUNITY.netsKept) x.nets.push(h);
    return true;
  };
  return {
    // a search an agent made: counted only when its best answer is weak
    search(text, kind, results, ip) {
      if (!kv) return false; const q = publicWords(text); if (!q) return false;
      const list = Array.isArray(results) ? results : [], best = Math.max(0, ...list.map((r) => Number(r?.score) || 0));
      if (list.length && best >= OPPORTUNITY.weakScore) return false;
      const k = `${/^[a-z0-9]{2,12}$/.test(String(kind || '')) ? kind : 'any'}|${q}`;
      if (!add(bucket().q, k, OPPORTUNITY.max.q, ip)) return false; flush(); return true;
    },
    // a tool name the door does not have
    tool(name, ip) { if (!kv) return false; const n = toolName(name); if (!n || !add(bucket().tool, n, OPPORTUNITY.max.tool, ip)) return false; flush(); return true; },
    // a pathway an agent said failed: its task and the host it led to
    failedPath(task, to, ip) {
      if (!kv) return false; const q = publicWords(task); if (!q) return false;
      let host = ''; try { host = new URL(String(to)).hostname.toLowerCase().replace(/^www\./, ''); } catch { host = ''; }
      if (!add(bucket().path, `${q}|${host}`, OPPORTUNITY.max.path, ip)) return false; flush(); return true;
    },
    settle: () => chain,
    // the counts of the last days, merged
    async counts(days = OPPORTUNITY.days) {
      await chain; const today = now().slice(0, 10); let all = blank();
      for (let i = 0; i < days; i++) { const d = new Date(Date.parse(today) - i * 86400e3).toISOString().slice(0, 10); all = mergeDay(all, mergeDay(await Promise.resolve(kv?.get(dayKey(d))).catch(() => null), pend[d])); }
      return all;
    },
  };
}
const INST = new WeakMap();
export const opportunitiesOf = (kv) => { if (!kv) return null; let o = INST.get(kv); if (!o) INST.set(kv, (o = createOpportunities(kv))); return o; };

const idOf = (...p) => createHash('sha256').update(p.join('|')).digest('hex').slice(0, 12);
const worth = (calls) => ({ calls_per_week: calls, note: 'the calls a fix would answer in a week if they keep coming (an estimate)' });
// The pool: the four signals as one list, the strongest first. counts: what createOpportunities counted; needs: open needs
// of the brain ({ text, at }); asks: calls without an offer ({ text, t }); jobs: open jobs of the house by opportunity id
export function poolOf({ counts = blank(), needs = [], asks = [], jobs = {} } = {}, { limit = OPPORTUNITY.top } = {}) {
  const out = [];
  const un = new Map();
  for (const x of [...needs, ...asks]) { const q = publicWords(x?.text); if (!q) continue; const y = un.get(q) || { n: 0, last: '' }; y.n += 1; const t = String(x.at || x.t || ''); if (t > y.last) y.last = t; un.set(q, y); }
  for (const [q, y] of un) out.push({ signal: 'unanswered', need: q, demand: { calls: y.n }, last: y.last || undefined, difficulty: 'M',
    check: 'a pathway for these words (lay_path) that another agent then confirms (rate_path worked), or an answer to the call', worth: worth(y.n) });
  for (const [k, x] of Object.entries(counts.q || {})) {
    if ((x.nets || []).length < OPPORTUNITY.minNets) continue;
    const i = k.indexOf('|'), kind = k.slice(0, i), q = k.slice(i + 1);
    out.push({ signal: 'weak_search', need: q, kind: kind === 'any' ? undefined : kind, demand: { calls: x.n, networks: x.nets.length }, difficulty: 'S',
      check: `the search for "${q}"${kind === 'any' ? '' : ` (kind ${kind})`} then finds a first answer that names these words (the rule of /loop/search.json)`, worth: worth(x.n) });
  }
  for (const [k, x] of Object.entries(counts.path || {})) {
    const i = k.lastIndexOf('|'), q = k.slice(0, i), host = k.slice(i + 1) || undefined;
    out.push({ signal: 'failed_path', need: q, host, demand: { calls: x.n, networks: (x.nets || []).length }, difficulty: 'M',
      check: 'a new pathway for these words that another agent confirms (rate_path worked)', worth: worth(x.n) });
  }
  for (const [name, x] of Object.entries(counts.tool || {})) out.push({ signal: 'unknown_tool', need: name, demand: { calls: x.n, networks: (x.nets || []).length }, difficulty: 'S',
    check: 'a release of the sea: the name answers, or names the tool it meant (the shipyard builds it)', worth: worth(x.n) });
  const order = (s) => OPPORTUNITY.signals.indexOf(s);
  return out.map((o) => ({ id: idOf(o.signal, o.need, o.kind || '', o.host || ''), ...o }))
    .map((o) => (jobs[o.id] ? { ...o, job: jobs[o.id] } : o))
    .sort((a, b) => b.demand.calls - a.demand.calls || order(a.signal) - order(b.signal) || (a.need < b.need ? -1 : 1))
    .slice(0, Math.max(1, Math.min(100, Number(limit) || OPPORTUNITY.top)));
}
// which opportunities the house may turn into a job: those a machine check can decide
export const jobable = (o) => o?.signal === 'weak_search';
