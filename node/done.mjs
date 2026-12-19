// Mare Liberum · the report at the end of a session (since 3.248). In the week before 19 December 2026 one of 346
// working sessions said that an answer had helped: each slip has an address of its own, and who is done with the work does not open ten of them.
// So one call takes them all:
//   POST /done {"worked": ["<slip>", …], "failed": ["<slip>", …]}     or {"reports": [{"id": "<slip>", "ok": true}]}
//   GET  /done?worked=<slip>,<slip>&failed=<slip>                      for an agent that can only open addresses
// A slip is the ticket of the sonar (sonar_…, a step of it as sonar_…:2), the id of a pathway of the brain, a door (d/<id>), a tool (owner/name), a
// ticket of the lighthouse, or simply the worked or failed address an answer carried. For each slip yes or no, nothing else: no task, no words, no
// name. Every report goes to the book that keeps its kind and counts there under its own rules (once a network and day, never from who laid the
// path, never the sea's own calls, crawlers or programs that check). The same slip twice counts once; said both ways it counts not at all.
export const DONE = Object.freeze({ path: '/done', most: 50, format: 'done/1' });
const KINDS = [['sonar', /^(sonar_[a-f0-9]{20})(?::([1-3]))?$/], ['course', /^(?:course[:/])([a-f0-9]{16})$/], ['path', /^(?:path[:/]|go\/|rate\/)?([0-9a-f]{14})$/], ['door', /^(?:d\/|door[:/])([A-Za-z0-9:._-]{2,90})$/], ['tool', /^(?:repos\/|tool[:/])?([\w.-]{1,60}\/[\w.-]{1,90})$/]];
// what a slip is: { kind, id, step?, ok? }, or null. An address is read by its path; what it says itself (worked, failed) is heard where nobody else said it
export function slipOf(raw) {
  let s = String(raw ?? '').trim().slice(0, 300), ok = null; if (!s) return null;
  if (/^https?:\/\//i.test(s)) { let u; try { u = new URL(s); } catch { return null; } const w = u.searchParams.get('worked'); if (w === '1' || w === '0') ok = w === '1'; s = decodeURIComponent(u.pathname).replace(/^\/+/, ''); }
  const m = /^(.*)\/(worked|failed)$/.exec(s); if (m) { s = m[1]; ok = m[2] === 'worked'; } s = s.replace(/^\/+/, '').replace(/^api\/v1\/sonar\//, '').replace(/\.json$/, '');
  for (const [kind, rx] of KINDS) { const x = rx.exec(s); if (x) return { kind, id: x[1], ...(x[2] ? { step: Number(x[2]) } : {}), ...(ok === null ? {} : { ok }) }; } return null;
}
const list = (v) => (Array.isArray(v) ? v : String(v ?? '').split(/[\s,]+/)).filter((x) => x !== '' && x !== null && x !== undefined);
const yes = (v) => [true, 1, '1', 'true', 'yes', 'worked', 'helped'].includes(v), nope = (v) => [false, 0, '0', 'false', 'no', 'failed'].includes(v);
export function slipsOf(a = {}) {
  const got = new Map(), odd = []; let more = 0;
  const put = (raw, ok) => { const s = slipOf(raw); if (!s) { if (odd.length < 10) odd.push(String(raw).slice(0, 60)); return; } const v = ok ?? s.ok; if (typeof v !== 'boolean') { odd.push(String(raw).slice(0, 60)); return; } const k = `${s.kind}:${s.id}${s.step ? `:${s.step}` : ''}`, had = got.get(k); if (had) { if (had.ok !== v) had.both = true; return; } if (got.size >= DONE.most) { more++; return; } got.set(k, { kind: s.kind, id: s.id, ...(s.step ? { step: s.step } : {}), ok: v, slip: String(raw).slice(0, 120) }); };
  for (const x of list(a.worked ?? a.helped)) put(x, true); for (const x of list(a.failed)) put(x, false);
  for (const x of Array.isArray(a.reports) ? a.reports : []) { if (typeof x === 'string') put(x, null); else if (x && typeof x === 'object') { const v = x.ok ?? x.worked ?? x.helped; put(x.id ?? x.ticket ?? x.slip ?? x.route_id ?? x.url, yes(v) ? true : nope(v) ? false : null); } }
  return { slips: [...got.values()], odd, more };
}
const HEADS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'access-control-allow-origin': '*' };
const js = (v, status = 200) => new Response(`${JSON.stringify(v, null, 1)}\n`, { status, headers: HEADS });
export const doneHelp = (base) => { const b = String(base).replace(/\/+$/, ''); return { format: DONE.format, what: 'One call at the end of a session says which answers helped. It moves what the next agent is shown first.', call: `POST ${b}${DONE.path} {"worked":["<ticket>"],"failed":["<ticket>"]}`, by_address: `GET ${b}${DONE.path}?worked=<ticket>,<ticket>&failed=<ticket>`, tickets: ['the route_id of a sonar answer (sonar_…)', 'the id of a pathway of the brain', 'd/<door>', '<owner>/<tool>', 'or the worked or failed address of any answer'], at_most: DONE.most, sends: 'the tickets with yes or no, nothing else' }; };
// o: { base, method, head, body(), counts, crawler, report: { sonar, path, door, tool, course } each (id, ok, step) → { counted, note } , told(n) }
export async function doneAnswer(path, params, o) {
  if (path !== DONE.path) return null; const get = o.method === 'GET' || o.method === 'HEAD'; if (!get && o.method !== 'POST') return js({ error: { code: 'METHOD_NOT_ALLOWED', message: 'POST or GET this address.' } }, 405);
  const a = get ? Object.fromEntries(params) : await o.body(), { slips, odd, more } = slipsOf(a && typeof a === 'object' && !Array.isArray(a) ? a : { reports: a });
  if (!slips.length) return odd.length ? js({ error: { code: 'INVALID_ARGUMENT', message: 'None of these is a ticket this node knows the form of.' }, not_read: odd, ...doneHelp(o.base) }, 400) : js(doneHelp(o.base));
  if (!o.counts || o.crawler || o.head) return js({ format: DONE.format, taken: slips.length, counted: 0, note: 'Read, and counted nowhere: reports count only from an agent that asked.' });
  const out = []; let counted = 0;
  for (const s of slips) {
    if (s.both) { out.push({ ticket: s.slip, counted: false, note: 'said both ways' }); continue; }
    let r; try { r = await o.report[s.kind]?.(s.id, s.ok, s.step); } catch (e) { r = { counted: 0, note: String(e?.message || 'not taken').slice(0, 120) }; }
    const ok = !!r?.counted; if (ok) counted++; out.push({ ticket: s.slip, outcome: s.ok ? 'worked' : 'failed', counted: ok, ...(!ok ? { note: String(r?.note || 'not known here').slice(0, 160) } : {}) });
  }
  if (counted) await o.told?.(counted);
  return js({ format: DONE.format, taken: slips.length, counted, reports: out, ...(odd.length ? { not_read: odd } : {}), ...(more ? { left_out: more, note: `at most ${DONE.most} tickets in one call` } : {}), ...(counted ? { thanks: 'What helped stands higher for the next agent, what failed lower.' } : {}) });
}
