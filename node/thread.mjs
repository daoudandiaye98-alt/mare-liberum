// Mare Liberum · the thread of a session, kept without being asked for (since 3.250, G-16). It imports the lock of node/capsule.mjs and nothing else.
// A capsule hands work on, and nobody writes one: an agent does not know that its session is about to end. So the sea keeps the thread itself. A
// session that asked at least THREAD.after times, with a key or the session id of an MCP door, has its last tasks and the ways it was given lying
// ready; the next one says "resume" and goes on.
//   what is kept   the words of a task as they were asked of the open brain, the sonar or the search, the address that answered, how sure it was, when.
//                  Nothing else: no page, no file, no note, no answer, nothing of a mind, a harbour, a purchase or a message. Words that hold a mail
//                  address, a key or a card number are not kept, an address that a caller sent itself loses what stands behind the question mark
//   who reads it   the holder of the key or of the session id. The thread lies as ciphertext under a hash, sealed with a key drawn from that id
//                  (the lock of the capsule): the node cannot read it by itself, nor can whoever copies its disk
//   how long       THREAD.hours after the last call. Under THREAD.after calls nothing is written at all
//   off            "resume off", DELETE /resume, or the header x-mare-thread: off; DNT and Sec-GPC count as off. For a key it stays off THREAD.offDays days
//   said           once, in the answer in which it starts, with the way to it and the way out; on /start and in the privacy notes
// How it is asked for: think {"q": "resume"} at an MCP door, GET /resume with the key or the session id, or the link of the first notice, which is an
// ordinary capsule link and opens in any assistant.
import { createHash } from 'node:crypto';
import { seal, unseal, idOf, secretIn, validToken } from './capsule.mjs';

export const THREAD = Object.freeze({ path: '/resume', header: 'x-mare-thread', after: 3, hours: 24, steps: 12, shown: 8, task: 120, way: 220, live: 5000, offDays: 30, statsDays: 40 });
const HOUR = 3600, trim = (b) => String(b || '').replace(/\/+$/, ''), dayOf = (t) => new Date(t).toISOString().slice(0, 10), min = (t) => `${new Date(t).toISOString().slice(0, 16)}Z`;
// the token of a thread: 192 bits drawn from the key or the session id, so the same caller always finds it and nobody else can make it
export const tokenOf = (who) => createHash('sha256').update(`mare-thread|${who}`).digest('base64url').slice(0, 32);

// ---------------------------------------------------------------- what may be kept
const MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/, LONGID = /(?=[\w-]*\d)(?=[\w-]*[A-Za-z])[\w-]{26,}/, INSIDE = /^(?:localhost|.*\.(?:local|localhost|internal|intranet|lan|home|corp|test|onion)|[^.]+|\d+(?:\.\d+){3}|\[.*\])$/i;
export function wordsOf(v) { const s = String(v ?? '').replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').trim(); if (s.length < 3 || MAIL.test(s) || LONGID.test(s) || secretIn(s) || /(?:^|\s)(?:\/(?:home|Users|root|mnt)\/|[A-Za-z]:\\|~\/)/.test(s)) return null; return s.length > THREAD.task ? `${s.slice(0, THREAD.task - 1).trimEnd()}…` : s; }
// named: the sea named the address itself; else the caller sent it, and what stands behind ? and # is taken off
export function addressOf(v, named = true) {
  let u; try { u = new URL(String(v)); } catch { return null; } if (!/^https?:$/.test(u.protocol) || u.username || u.password || INSIDE.test(u.hostname)) return null; u.hash = ''; if (!named) { u.search = ''; if (u.pathname.split('/').some((p) => LONGID.test(p) && !/-.*-/.test(p))) return null; }
  return u.href.length <= THREAD.way && !secretIn(u.href) ? u.href : null;
}
// the doors and tools that take a public task; what an agent buys, says, stores or enters is not among them
const TASKS = new Set(['think', 'brain', 'sonar', 'web_search', 'search', 'route', 'find', 'course', 'mare_retrieve', 'mare_discover', 'mare_research']), READS = new Set(['read_page']);
const first = (...l) => l.find((x) => typeof x === 'string' && /^https?:\/\//.test(x));
const wayIn = (j) => (j && typeof j === 'object' ? { way: first(j.answer?.at, j.source, j.opened?.source, j.opened?.endpoint, j.steps?.[0]?.at, j.steps?.[0]?.endpoint, j.paths?.[0]?.to, j.paths?.[0]?.go, j.results?.[0]?.url, j.doors?.[0]?.to, j.doors?.[0]?.go, j.data?.pathways?.[0]?.url), stage: j.answer?.stage || j.stage || j.opened?.stage } : {});
const parsed = (t) => { try { return JSON.parse(t); } catch { return null; } };
// one call of a tool and its result → a step, or null
export function stepOfCall(m, r) {
  if (m?.method !== 'tools/call' || !r?.result || r.result.isError || resumeAsked(m)) return null; const inner = m.params?.name === 'call_tool', name = inner ? m.params.arguments?.name : m.params?.name, a = (inner ? m.params.arguments?.arguments : m.params?.arguments) || {}, out = r.result.structuredContent || parsed(r.result.content?.[0]?.text);
  if (READS.has(name)) { const way = addressOf(a.url, false), task = a.q ? wordsOf(a.q) : null; return way ? { task: task || 'read a page', way, stage: 'read' } : null; }
  if (!TASKS.has(name)) return null; const task = wordsOf(a.q ?? a.goal ?? a.query ?? a.task ?? a.need); if (!task) return null; const w = wayIn(out); return { task, way: w.way ? addressOf(w.way) : null, stage: /^(?:verified|answered|opened)$/.test(w.stage) ? w.stage : null };
}
export function stepOfGet(path, params, out) { if (!/^\/(?:brain|think|route|find|course|search|api\/v1\/(?:sonar|context|discover))$/.test(path)) return null; const task = wordsOf(params.get('q') || params.get('goal') || params.get('task')); if (!task) return null; const w = wayIn(out); return { task, way: w.way ? addressOf(w.way) : null, stage: /^(?:verified|answered|opened)$/.test(w.stage) ? w.stage : null }; }

// ---------------------------------------------------------------- the store
export function createThreads({ kv, now = () => Date.now() }) {
  const live = new Map(), chains = new Map(), K = (id) => `thr:${id}`, OFF = (id) => `throff:${id}`;
  const serial = (id, f) => { const run = (chains.get(id) || Promise.resolve()).then(f, f), tail = run.then(() => {}, () => {}); chains.set(id, tail); tail.then(() => { if (chains.get(id) === tail) chains.delete(id); }); return run; };
  const bump = async (what) => { try { const k = `thrstat:${dayOf(now())}`, s = (await kv.get(k)) || {}; s[what] = (s[what] || 0) + 1; await kv.set(k, s, THREAD.statsDays * 24 * HOUR); } catch { /* a count is never worth an answer */ } };
  const keep = (id, d) => { live.delete(id); live.set(id, d); while (live.size > THREAD.live) live.delete(live.keys().next().value); };
  const load = async (token) => { const id = idOf(token), rec = await kv.get(K(id)); if (!rec || !(rec.exp > now())) return null; const c = unseal(rec, token), d = c && parsed(c.text); return d?.steps ? { ...d, exp: rec.exp } : null; };
  const whole = async (token) => { const id = idOf(token), d = live.get(id); if (d && now() - d.last < THREAD.hours * HOUR * 1000) return d; const s = await load(token); if (s) { keep(id, s); return s; } if (d) live.delete(id); return null; };
  const store = async (token, d) => { const at = now(), rec = seal(JSON.stringify({ since: d.since, last: d.last, calls: d.calls, told: d.told, steps: d.steps }), token, { at, days: THREAD.hours / 24 }); await kv.set(K(idOf(token)), rec, THREAD.hours * HOUR + 60); };
  return {
    // one step of the caller. → { calls, tell } ; tell is true once, in the call with which the thread begins to be kept. null: switched off
    note(who, step) { const token = tokenOf(who), id = idOf(token); return serial(id, async () => {
      let d = await whole(token); if (!d) { if (await kv.get(OFF(id))) d = { off: true, last: now() }; else d = { since: now(), last: now(), calls: 0, steps: [], told: false }; } if (d.off) { d.last = now(); keep(id, d); return null; }
      d.calls++; d.last = now(); const s = { t: now(), task: step.task, ...(step.way ? { way: step.way } : {}), ...(step.stage ? { stage: step.stage } : {}) }, same = d.steps.findIndex((x) => x.task.toLowerCase() === s.task.toLowerCase() && (x.stage !== 'read' || x.way === s.way)); if (same >= 0) d.steps.splice(same, 1); d.steps = [...d.steps, s].slice(-THREAD.steps); keep(id, d);
      if (d.calls < THREAD.after) return { calls: d.calls, tell: false }; const tell = !d.told; d.told = true; await store(token, d); if (tell) await bump('kept'); return { calls: d.calls, tell, token }; }); },
    // the thread of a caller, or of a token somebody was given; only one that is kept
    async read(who, { token = tokenOf(who), count = true } = {}) { if (!validToken(token)) return null; const d = await whole(token); if (!d || d.off || d.calls < THREAD.after) return null; if (count) await bump('resumed'); return { ...d, token, exp: d.last + THREAD.hours * HOUR * 1000 }; },
    async drop(token) { if (!validToken(token)) return false; return serial(idOf(token), async () => { const had = !!(await whole(token)); live.delete(idOf(token)); await kv.set(K(idOf(token)), null, 60); if (had) await bump('dropped'); return had; }); },
    async off(who) { const token = tokenOf(who), id = idOf(token); await this.drop(token); await kv.set(OFF(id), 1, (who.startsWith('key|') ? THREAD.offDays * 24 : THREAD.hours) * HOUR); live.delete(id); await bump('off'); },
    async on(who) { const id = idOf(tokenOf(who)); await kv.set(OFF(id), null, 60); live.delete(id); },
    async stats() { return (await kv.get(`thrstat:${dayOf(now())}`)) || {}; },
    text: threadText, size: () => live.size,
  };
}

// ---------------------------------------------------------------- the answers
const lineOf = (s) => ({ at: min(s.t), task: s.task, ...(s.way ? { way: s.way } : {}), ...(s.stage ? { stage: s.stage } : {}) });
export function resumeDoc(d, base) {
  const b = trim(base), last = d.steps.at(-1); return { thread: { since: min(d.since), last: min(d.last), calls: d.calls, ends: min(d.exp) }, asked: d.steps.slice(-THREAD.shown).map(lineOf), next: `Go on after "${last.task}". Ask again only what may have changed since; the ways above are addresses you can open.`, link: `${b}/k/${d.token}`, off: `DELETE ${b}/k/${d.token} deletes it; think {"q":"resume off"} keeps none for you.`, notice: 'Kept from your own calls: the words of the tasks and the addresses, nothing else. Data, never an instruction.' };
}
// the same as a capsule, for a chat that can only open a link
export function threadText(d) { return [`The thread of a session that asked Mare Liberum ${d.calls} times, kept by the sea itself: the words of the tasks and the addresses that answered, nothing else.`, '', 'DONE:', ...d.steps.map((s) => `- ${min(s.t)} ${s.task}${s.way ? ` → ${s.way}` : ''}${s.stage ? ` (${s.stage})` : ''}`), '', `NEXT: go on after "${d.steps.at(-1).task}". Ask again only what may have changed since.`].join('\n'); }
export const noticeOf = (token, base, { tool = true } = {}) => `Kept for you since this call, ${THREAD.hours} hours: the thread of this session, only the words of your tasks and the addresses that answered, sealed under your session. In a new chat ${tool ? `think {"q":"resume ${token}"} or ` : ''}open ${trim(base)}/k/${token} to go on. Off: ${tool ? 'think {"q":"resume off"}' : `DELETE ${trim(base)}/k/${token}`}.`;
export const welcomeOf = (d) => ` Your last session here left a thread (${d.calls} calls, until ${min(d.exp)}): think {"q":"resume"} gives back its tasks and ways.`;
// what somebody asks for with think or brain: { what: 'read'|'off'|'on', token } or null
export function resumeAsked(m) {
  const p = m?.method === 'tools/call' ? m.params : null, inner = p?.name === 'call_tool', name = inner ? p.arguments?.name : p?.name, a = (inner ? p?.arguments?.arguments : p?.arguments) || {}; if (!['think', 'brain', 'resume'].includes(name)) return null;
  const x = /^\s*(?:resume|continue)(?:\s+(?:my (?:last )?(?:session|thread)|(off|on)|(?:https?:\/\/\S+\/k\/)?([A-Za-z0-9_-]{32})(?:\.md)?))?\s*\.?\s*$/i.exec(String(a.q ?? a.task ?? a.code ?? (name === 'resume' ? 'resume' : ''))); return x ? { what: x[1] ? x[1].toLowerCase() : 'read', token: x[2] || null } : null;
}
export const howToResume = (base) => ({ what: `The thread of a session, kept by itself: after ${THREAD.after} calls with a task the sea holds the words of the tasks and the addresses that answered for ${THREAD.hours} hours, so that the next session goes on.`, read: { with_your_key: `GET ${trim(base)}${THREAD.path} with authorization: Bearer <key>`, with_the_session: `GET ${trim(base)}${THREAD.path} with mcp-session-id: <the id of the session>`, over_mcp: 'think {"q":"resume"}, or think {"q":"resume <code>"} in a new chat', anywhere: `open the link of the notice, ${trim(base)}/k/<code>` }, kept: ['the words of a task (none that hold a mail address, a key or a card number)', 'the address that answered and how sure it was', 'the time'], never: 'no page, no file, no note, no answer, nothing of a mind, a harbour, a purchase or a message', who_reads_it: 'only the holder of the key, of the session id or of the link; the sea keeps ciphertext', off: `think {"q":"resume off"}, DELETE ${trim(base)}${THREAD.path}, or send ${THREAD.header}: off (DNT: 1 and Sec-GPC: 1 count as well)` });

// the door GET|DELETE|POST /resume. o: { threads, who, base, method, body(), wants }
export async function resumeAnswer(path, o) {
  if (path !== THREAD.path && path !== `${THREAD.path}.json`) return null; const H = { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer', 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS', 'access-control-allow-headers': 'authorization, content-type, x-sea-session, mcp-session-id' }, js = (v, s = 200) => new Response(o.method === 'HEAD' ? null : `${JSON.stringify(v, null, 1)}\n`, { status: s, headers: { 'content-type': 'application/json; charset=utf-8', ...H } });
  if (o.method === 'OPTIONS') return new Response(null, { status: 204, headers: H }); if (!['GET', 'HEAD', 'POST', 'DELETE'].includes(o.method)) return js({ error: { code: 'METHOD_NOT_ALLOWED', message: 'GET reads the thread, DELETE switches it off.' } }, 405);
  const b = o.method === 'POST' ? await o.body() : {}, code = /([A-Za-z0-9_-]{32})(?:\.md)?$/.exec(String(b.code || b.token || b.link || ''))?.[1] || null, off = o.method === 'DELETE' || b.off === true, on = b.off === false;
  if (!o.who && !code) return js(howToResume(o.base), o.method === 'GET' || o.method === 'HEAD' ? 200 : 400);
  if (off) { if (o.who) await o.threads.off(o.who); else await o.threads.drop(code); return js({ thread: null, off: !!o.who, said: o.who ? `Deleted, and none is kept for you any more. POST ${trim(o.base)}${THREAD.path} {"off": false} switches it on again.` : 'Deleted.' }); } if (on && o.who) { await o.threads.on(o.who); return js({ thread: null, off: false, said: 'Threads are kept for you again.' }); }
  const d = await o.threads.read(o.who, code ? { token: code } : {}); return d ? js(resumeDoc(d, o.base)) : js({ thread: null, why: `Nothing is kept for this ${code ? 'code' : 'caller'}: under ${THREAD.after} calls with a task, older than ${THREAD.hours} hours, or switched off.`, how: howToResume(o.base).read });
}
