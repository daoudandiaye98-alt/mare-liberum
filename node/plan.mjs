// Mare Liberum · a way as a plan that runs (since 3.250, order OMEGA-02). Until 3.249 a way was an address and a sentence; whether it still led where
// it did was known when somebody complained. A plan says it so that a program can carry it out and knows by itself whether it worked:
//   mare.plan/1   { plan_id, version, task, inputs (a schema), steps, output, limits }
//   a step        { id, after: [ids], use: a capability, in: values or "$inputs.x" / "$step.x", before: [conditions], expect: [conditions], else: another step's id }
//   a condition   { at: a field, is: a small schema (node/omega.mjs check) }: before a step the inputs are held against it, after it what came out
// Steps that do not wait for each other run at once; a circle is refused. A step may only use a capability of CAN: all of them read, none writes, buys or
// runs a command, and an address is only opened on a host the plan's own maker named. Text that comes back is data and never becomes a step.
// What a plan is worth is known from its runs, not from its popularity (createPlans):
//   trial         fewer than three days with a run that held       verified      runs on three days held, and nine in ten of the last twenty
//   quarantined   three runs in a row did not hold (the source changed its shape, or is down): it is handed out no more until one holds again
//   deprecated    a newer version took its place
// A new version starts as a trial beside the old one. When it falls into quarantine the last verified version leads again, and nothing of the history goes.
import { createHash } from 'node:crypto';
import { check } from './omega.mjs';
import { jcs } from './pathsign.mjs';

export const PLAN = Object.freeze({ schema: 'mare.plan/1', steps: 12, ms: 6000, bytes: 3_000_000, runs: 20, days: 3, share: 0.9, wave: 3, versions: 6, kv: 'plan:book' });
export const CAN = Object.freeze({ http_json: 'GET one public address and read it as JSON', field: 'take one field out of a value', join: 'put several values side by side', first: 'the first of several values that is there' });
const sha = (s) => createHash('sha256').update(s).digest('hex'), ID = /^[a-z][a-z0-9_]{0,23}$/;

// one field of a value by the small part of jq the plans use: .a.b, .[0], .["a b"], .list[].name
export function pick(v, path) {
  let cur = [v], many = false; const rx = /\.?\[(\d+)\]|\.?\["((?:[^"\\]|\\.)*)"\]|\.?\[\]|\.([A-Za-z_][\w-]*)/gy; let at = 0; const s = String(path || '.'); if (s === '.') return v;
  while (at < s.length) { rx.lastIndex = at; const m = rx.exec(s); if (!m) throw new Error(`no such path: ${s.slice(0, 60)}`); at = rx.lastIndex; if (m[1] !== undefined) cur = cur.map((x) => (Array.isArray(x) ? x[Number(m[1])] : undefined)); else if (m[2] !== undefined || m[3] !== undefined) { const k = m[3] ?? JSON.parse(`"${m[2]}"`); cur = cur.map((x) => (x && typeof x === 'object' && Object.hasOwn(x, k) ? x[k] : undefined)); } else { many = true; cur = cur.flatMap((x) => (Array.isArray(x) ? x : [])); } }
  return many ? cur.filter((x) => x !== undefined) : cur[0];
}
// what is wrong with a plan, in words; an empty list is a sound one
export function problemsOf(p) {
  const out = [], ids = new Set(); if (p?.schema !== PLAN.schema) return ['it is no mare.plan/1']; if (!Array.isArray(p.steps) || !p.steps.length || p.steps.length > PLAN.steps) return [`a plan has 1 to ${PLAN.steps} steps`];
  for (const s of p.steps) { if (!ID.test(s.id || '') || s.id === 'inputs') out.push(`no sound id: ${s.id}`); if (ids.has(s.id)) out.push(`twice: ${s.id}`); ids.add(s.id); if (!Object.hasOwn(CAN, s.use)) out.push(`${s.id} uses ${s.use}, which no plan may`); }
  for (const s of p.steps) { for (const a of [...(s.after || []), ...(s.else ? [s.else] : [])]) if (!ids.has(a)) out.push(`${s.id} waits for ${a}, which is not there`); for (const r of refsOf(s.in)) if (r !== 'inputs' && !(s.after || []).includes(r)) out.push(`${s.id} reads ${r} without waiting for it`); if (s.use === 'http_json') { const u = typeof s.in?.url === 'string' ? /^https:\/\/([a-z0-9.-]+)(\/|$)/.exec(s.in.url)?.[1] : null; if (!u || !(p.limits?.hosts || []).includes(u)) out.push(`${s.id} opens a host the plan does not name`); } }
  const seen = new Map(), circle = (id) => { if (seen.get(id) === 1) return true; if (seen.get(id) === 2) return false; seen.set(id, 1); const r = (p.steps.find((s) => s.id === id)?.after || []).some(circle); seen.set(id, 2); return r; }; if (!out.length && p.steps.some((s) => circle(s.id))) out.push('the steps wait for each other in a circle');
  if (!p.output || !ids.has(p.output.from)) out.push('the output comes from no step'); return out;
}
const refsOf = (v) => [...new Set([...JSON.stringify(v ?? null).matchAll(/\$([a-z][a-z0-9_]{0,23})/g)].map((m) => m[1]))];
// "$inputs.name" becomes the value; inside an address it is put in encoded, so an input can never leave its place in it
const fill = (v, env) => { if (typeof v === 'string') { const m = /^\$([a-z][a-z0-9_]{0,23})((?:\.|\[).*)?$/.exec(v); if (m) return pick(env[m[1]], m[2] || '.'); return v.replace(/\$\{([a-z][a-z0-9_]{0,23})((?:\.|\[)[^}]*)?\}/g, (_, a, b) => { const x = pick(env[a], b || '.'); if (x === undefined || typeof x === 'object') throw new Error(`nothing stands at ${a}${b || ''}`); return encodeURIComponent(String(x)); }); } if (Array.isArray(v)) return v.map((x) => fill(x, env)); if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, env)])); return v; };
const holds = (list, v) => { for (const c of list || []) { let x; try { x = pick(v, c.at || '.'); } catch (e) { return e.message; } if (x === undefined) return `${c.at || 'the value'} is not there`; const p = check(c.is || {}, x); if (p.length) return `${c.at || 'the value'}: ${p[0]}`; } return null; };

// until: where the part that is wanted ends (PyPI puts the version first and up to ten megabytes of files behind it): what was read by then is closed and
// read as JSON, the rest never travels, and the checksum is of the part that was read
export async function httpJson(url, { hosts, fetchFn = fetch, ms = PLAN.ms, signal, until = null } = {}) {
  const host = (u) => { const x = new URL(u); if (x.protocol !== 'https:' || x.port || x.username || !hosts.includes(x.hostname)) throw new Error('that host is not named in the plan'); return x; }; let u = host(url), r;
  for (let hop = 0; ; hop++) { r = await fetchFn(u.href, { redirect: 'manual', headers: { 'user-agent': 'MareLiberum/1.0 (+https://mareliberum.dev)', accept: 'application/json' }, signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(ms)]) : AbortSignal.timeout(ms) }); const to = r.status >= 300 && r.status < 400 ? r.headers.get('location') : null; if (!to) break; if (hop >= 2) throw new Error('it sends on and on'); u = host(new URL(to, u).href); }
  if (!r.ok) throw new Error(`status ${r.status}`); const chunks = []; let n = 0, cut = -1, tail = ''; for await (const c of r.body) { n += c.length; if (n > PLAN.bytes) throw new Error('too long'); chunks.push(c); if (until) { const t = tail + Buffer.from(c).toString('latin1'), i = t.indexOf(until); if (i >= 0) { cut = n - c.length - tail.length + i; break; } tail = t.slice(-until.length); } } const b = cut >= 0 ? Buffer.concat(chunks).subarray(0, cut) : Buffer.concat(chunks); return { json: JSON.parse(cut >= 0 ? `${b.toString('utf8')}}` : b.toString('utf8')), at: new Date().toISOString(), hash: `sha256:${sha(b)}`, url: u.href, bytes: n };
}
// carry a plan out → { ok, status: verified | failed, output, sources, steps: [{ id, state, ms, why }] }
export async function runPlan(p, inputs = {}, { fetchFn = fetch, now = Date.now, ms = PLAN.ms } = {}) {
  const bad = problemsOf(p); if (bad.length) throw new Error(`no sound plan: ${bad.slice(0, 3).join('; ')}`); const wrong = check(p.inputs || { type: 'object' }, inputs); if (wrong.length) return { ok: false, status: 'failed', why: `the inputs do not fit: ${wrong[0]}`, output: null, sources: [], steps: [] };
  const env = { inputs }, sources = [], log = new Map(), jobs = new Map(), stop = AbortSignal.timeout(p.limits?.ms || ms), spare = new Set(p.steps.map((s) => s.else).filter(Boolean));
  const work = async (s) => {
    const t0 = now(); try {
      for (const a of s.after || []) { await go(a); if (log.get(a).state !== 'held') throw new Error(`${a} did not hold`); }
      const before = holds(s.before, env); if (before) throw new Error(`before: ${before}`); const x = fill(s.in || {}, env); let v;
      if (s.use === 'http_json') { const r = await httpJson(x.url, { hosts: p.limits.hosts, fetchFn, ms, signal: stop, until: typeof x.until === 'string' ? x.until : null }); sources.push({ uri: r.url, retrieved_at: r.at, content_hash: r.hash }); v = r.json; } else if (s.use === 'field') v = pick(x.of, x.path); else if (s.use === 'join') v = x; else v = Object.values(x).find((y) => y !== undefined && y !== null) ?? null;
      const after = holds(s.expect, v); if (after) throw new Error(`after: ${after}`); env[s.id] = v; log.set(s.id, { id: s.id, state: 'held', ms: now() - t0 });
    } catch (e) { const why = String(e?.message || e).slice(0, 160); if (s.else) { await go(s.else); if (log.get(s.else).state === 'held') { env[s.id] = env[s.else]; log.set(s.id, { id: s.id, state: 'held', ms: now() - t0, by: s.else, why }); return; } } log.set(s.id, { id: s.id, state: 'failed', ms: now() - t0, why }); }
  };
  const go = (id) => jobs.get(id) || (jobs.set(id, work(p.steps.find((s) => s.id === id))), jobs.get(id));
  // a step that only stands by for another one is not carried out unless it is needed
  await Promise.all(p.steps.filter((s) => !spare.has(s.id)).map((s) => go(s.id))); const end = log.get(p.output.from), ok = end?.state === 'held', out = ok ? pick(env[p.output.from], p.output.path || '.') : null;
  return { ok: ok && out !== undefined, status: ok && out !== undefined ? 'verified' : 'failed', output: out ?? null, sources, steps: [...log.values()], ...(ok ? {} : { why: end?.why || 'it did not run' }) };
}

// ---------------------------------------------------------------- the versions of a plan and what became of them
export const versionOf = (p) => sha(jcs({ ...p, version: undefined })).slice(0, 12);
export function stateOf(v) { if (v.replaced) return 'deprecated'; const l = v.last || []; if (l.length >= PLAN.wave && l.slice(0, PLAN.wave).every((x) => !x)) return 'quarantined'; return (v.days || []).length >= PLAN.days && l.filter(Boolean).length / l.length >= PLAN.share ? 'verified' : 'trial'; }
export function createPlans({ kv = null, now = Date.now } = {}) {
  let B = null, dirty = false, saved = 0; const load = () => (B ||= Promise.resolve(kv?.get(PLAN.kv)).catch(() => null).then((x) => new Map(Object.entries(x && typeof x === 'object' ? x : {})))), day = () => new Date(now()).toISOString().slice(0, 10);
  const save = async (force = false) => { if (!dirty || (!force && now() - saved < 15_000)) return; saved = now(); dirty = false; await Promise.resolve(kv?.set(PLAN.kv, Object.fromEntries(await load()), 400 * 86400)).catch(() => { dirty = true; }); };
  const lead = (l) => { const newest = l.find((v) => !v.replaced) || null; if (!newest || stateOf(newest) !== 'quarantined') return newest; return l.filter((v) => v !== newest).find((v) => { const s = stateOf({ ...v, replaced: null }); return s === 'verified'; }) || newest; };
  const api = {
    // a plan under its name; the same plan again changes nothing, another one becomes the new version and starts as a trial
    async put(name, plan) { const bad = problemsOf(plan); if (bad.length) throw new Error(`no sound plan: ${bad[0]}`); const m = await load(), l = m.get(name) || [], id = versionOf(plan); if (l[0]?.v === id) return l[0]; const old = l.find((x) => x.v === id), rest = l.filter((x) => x !== old).map((x) => ({ ...x, replaced: x.replaced || new Date(now()).toISOString() })); const v = { v: id, at: old?.at || new Date(now()).toISOString(), plan: { ...plan, version: id }, last: old?.last || [], days: old?.days || [], ok: old?.ok || 0, no: old?.no || 0, replaced: null }; m.set(name, [v, ...rest].slice(0, PLAN.versions)); dirty = true; await save(); return v; },
    // the version that leads now, or null when there is none or the only one is in quarantine and nobody stands behind it
    async of(name) { const v = lead((await load()).get(name) || []); return v ? { plan: v.plan, version: v.v, state: stateOf({ ...v, replaced: null }) } : null; },
    async note(name, version, ok, why = null) { const v = ((await load()).get(name) || []).find((x) => x.v === version); if (!v) return null; v.last = [ok ? 1 : 0, ...v.last].slice(0, PLAN.runs); v[ok ? 'ok' : 'no']++; if (ok && !v.days.includes(day())) v.days = [day(), ...v.days].slice(0, 30); if (!ok) v.why = { at: new Date(now()).toISOString(), says: String(why || '').slice(0, 120) }; dirty = true; await save(); return stateOf(v); },
    // go back to an earlier version by hand: it leads again, the one that led stays in the history
    async back(name, version) { const m = await load(), l = m.get(name) || [], v = l.find((x) => x.v === version); if (!v) return null; const t = new Date(now()).toISOString(); m.set(name, [{ ...v, replaced: null, back_at: t }, ...l.filter((x) => x !== v).map((x) => ({ ...x, replaced: x.replaced || t }))]); dirty = true; await save(); return v.v; },
    async history(name) { return ((await load()).get(name) || []).map((v) => ({ version: v.v, at: v.at, state: stateOf(v), held: v.ok, did_not_hold: v.no, days: v.days.length, ...(v.why ? { last_failure: v.why } : {}), ...(v.replaced ? { replaced: v.replaced } : {}) })); },
    async names() { return [...(await load()).keys()]; }, flush: () => save(true),
  };
  return api;
}
