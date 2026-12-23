// Mare Liberum · failures made cheap, traces made honest (work order P1, the sea charter rule 3)
// An agent that says a way failed teaches the next agent more than ten that say it worked, so a failure report costs nothing,
// is never held against the one who sends it and carries a class from a fixed list. The classes of the last 30 days become
// the known failures of a pathway, a store or a course: the two most frequent, each with its share.
// A trace is evidence, and evidence is weighed: a resident 1.0, a visitor 0.5, the one who laid the way 0, and all reports
// from one network on one day together at most 1.0. The raw reports stay as they were; the weight moves the ranking.
// This leaf imports nothing of the sea: node/brain.mjs, node/flow.mjs and node/lighthouse.mjs call it.

export const FAILURE_CLASSES = Object.freeze(['unreachable', 'wrong_result', 'outdated', 'paywall', 'blocked', 'price_mismatch', 'timeout', 'injection_seen', 'unsafe', 'other']);
export const PATHFAIL = Object.freeze({ resident: 1, visitor: 0.5, author: 0, netDayCap: 1, keep: 20, days: 30, top: 2, budget: 600, bytesPerToken: 3 });

const round = (x) => Math.round(x * 1e6) / 1e6;
const text = (v, n) => { const s = String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim(); return s ? s.slice(0, n) : undefined; };

// The class of a failure: a word from the fixed list; any other word given as a class is "other". Without a class, the first
// word of the note counts when it is one of the classes (how the start block asked agents to report before 3.164).
export function failureClassOf(a = {}) {
  const raw = a.failure_class ?? a.failureClass;
  if (raw != null && raw !== '') { const c = String(raw).trim().toLowerCase().replace(/[\s-]+/g, '_'); return FAILURE_CLASSES.includes(c) ? c : 'other'; }
  const w = String(a.note || '').trim().toLowerCase().split(/[^a-z_]+/)[0];
  return FAILURE_CLASSES.includes(w) ? w : undefined;
}

// The optional fields every report may carry (mark, rate_path, course_done): kind of task, what it cost, a receipt.
// A receipt is an identifier the sea can look up (a transaction hash, a payment id, an address), never a secret.
export function evidenceOf(a = {}, ok = true) {
  const kind = text(a.kind, 40)?.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || undefined;
  const n = Number(a.cost);
  const cost = a.cost == null || a.cost === '' || !Number.isFinite(n) || n < 0 ? undefined : Math.min(round(n), 1e9);
  const receipt = text(a.receipt, 120);
  const failure_class = ok ? undefined : failureClassOf(a);
  const out = {};
  if (failure_class) out.failure_class = failure_class;
  if (kind) out.kind = kind;
  if (cost !== undefined) out.cost = cost;
  if (receipt) out.receipt = receipt;
  return out;
}

// The weight of one report before the cap of its network: the one who laid the way 0, a resident 1.0, a visitor 0.5.
export function weightOf({ resident = false, author = false } = {}) {
  return author ? PATHFAIL.author : resident ? PATHFAIL.resident : PATHFAIL.visitor;
}

// What one more report from a network adds on a day, when that network already gave `used` on the same thing.
export function giveOf(used, w) {
  const u = Math.max(0, Number(used) || 0);
  return round(Math.max(0, Math.min(Number(w) || 0, PATHFAIL.netDayCap - u)));
}

// The weighted tally of a thing: starts from its raw reports (counted before the weights existed), then grows by weight.
export function weighed(cur, raw = {}) {
  const e = cur && typeof cur === 'object' ? cur : { w: Number(raw.w) || 0, p: Number(raw.p) || 0, f: Number(raw.f) || 0 };
  return { w: Number(e.w) || 0, p: Number(e.p) || 0, f: Number(e.f) || 0 };
}
export function addWeight(e, outcome, give) {
  const k = outcome === 'worked' ? 'w' : outcome === 'partly' ? 'p' : 'f';
  return { ...e, [k]: round((Number(e[k]) || 0) + (Number(give) || 0)) };
}

// The failure log of a thing: newest first, at most PATHFAIL.keep entries [class, ISO time].
export function logFailure(list, cls, at) {
  if (!cls) return Array.isArray(list) ? list : undefined;
  return [[cls, at], ...(Array.isArray(list) ? list : [])].slice(0, PATHFAIL.keep);
}

// The known failures: the most frequent classes of the last 30 days, each with its share of those failures.
export function knownFailures(list, nowMs = Date.now()) {
  const since = nowMs - PATHFAIL.days * 864e5, n = new Map();
  let all = 0;
  for (const x of Array.isArray(list) ? list : []) {
    const [c, at] = Array.isArray(x) ? x : [x?.c, x?.at];
    if (!FAILURE_CLASSES.includes(c) || !(Date.parse(at) >= since)) continue;
    n.set(c, (n.get(c) || 0) + 1); all++;
  }
  if (!all) return undefined;
  return [...n.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, PATHFAIL.top)
    .map(([c, k]) => ({ class: c, reports: k, share: Math.round((k / all) * 100) / 100 }));
}

// A rough upper bound of the tokens of an answer: its JSON bytes over three (real tokenizers give more bytes per token).
export function tokensOf(x) { return Math.ceil(Buffer.byteLength(JSON.stringify(x ?? null), 'utf8') / PATHFAIL.bytesPerToken); }

// Fits an answer under the budget by dropping its optional parts in order (the extra paths, their titles, the long echo of
// the task, the link to the full answer): never cuts the next step.
export function fitBudget(r, budget = PATHFAIL.budget) {
  let out = { ...r };
  if (tokensOf(out) <= budget) return out;
  const without = (o, k) => { const c = { ...o }; delete c[k]; return c; };
  if (out.roi?.spares_tokens) out = { ...out, roi: { ...out.roi, spares_tokens: without(out.roi.spares_tokens, 'what') } };
  for (const key of ['doors', 'tools', 'services', 'paths']) {
    while (tokensOf(out) > budget && Array.isArray(out[key]) && out[key].length > 1) out = { ...out, [key]: out[key].slice(0, -1) };
  }
  if (tokensOf(out) > budget && Array.isArray(out.paths)) out = { ...out, paths: out.paths.map((p) => without(p, 'title')) };
  // a long task in a script of many bytes: the echo of the task is cut, and the link to the full answer goes last
  if (tokensOf(out) > budget && typeof out.task === 'string' && out.task.length > 80) out = { ...out, task: `${out.task.slice(0, 79)}…` };
  if (tokensOf(out) > budget && out.full) out = without(out, 'full');
  return out;
}
