// Mare Liberum · the answer that comes later (since 3.250, OMEGA-16 and chapter "Bleiben ohne Entschluss" of the plan Gegenkurs). A task can live here
// (/stay), and in the first days nobody left one: it takes a decision and a card. So a question that stayed open stays by itself. The agent goes on with its
// own tools, the sea looks on, and the next time the same caller asks anything, the answer to the old question stands beside the new one, once.
//   whose        a caller with a key or the session id of an MCP door, as for the thread (node/thread.mjs), with the same ways to switch it off
//   open         no place answered, or the one that did only opened and does not hold what was asked
//   what         the words of the task (the same sieve: none with a mail address, a key, a card number) and, once found, the answer: EARLIER.text letters, its
//                place, how sure. Sealed with the lock of the capsule under the id of the caller, EARLIER.hours hours
//   looks on     what was still under way when the time ran out counts first; then again after 10 minutes, 2 hours and 12 hours, then it lets go
//   says         only what holds the answer ("answered", "verified"), never a page that merely opened; the newest first; and not when it is asked again anyway
// Counted by day, without a word of the task: open, found, brought, used (the caller went on asking within half an hour after it was brought).
import { seal, unseal, idOf } from './capsule.mjs';
import { tokenOf, wordsOf } from './thread.mjs';

export const EARLIER = Object.freeze({ hours: 72, each: 4, queue: 500, again: [600_000, 7_200_000, 43_200_000], text: 400, usedMs: 1_800_000, atOnce: 4, tickMs: 60_000, statsDays: 40 });
const cut = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; }, parsed = (t) => { try { return JSON.parse(t); } catch { return null; } }, day = (t) => new Date(t).toISOString().slice(0, 10), same = (a, b) => String(a || '').toLowerCase().trim() === String(b || '').toLowerCase().trim();
// what a look brought, when it holds the answer
export const heldOf = (x) => { const g = x?.got; return g?.text && /^(?:answered|verified)$/.test(g.stage || '') ? { answer: cut(g.answer?.value ? `${g.answer.value}${g.answer.unit ? ` ${g.answer.unit}` : ''} · ${g.found || ''}` : g.found && g.found.length > 20 ? g.found : g.text, EARLIER.text), from: cut(g.name, 80), at: String(g.endpoint || '').slice(0, 400), stage: g.stage } : null; };
// look(goal) → { ticket, got } or null, without a limit of its own
export function createLater({ kv, look, now = () => Date.now(), log = () => {} }) {
  const K = (id) => `late:${id}`, open = new Map(), given = new Map(), chains = new Map(); let timer = null, busy = false;
  const serial = (id, f) => { const run = (chains.get(id) || Promise.resolve()).then(f, f), tail = run.then(() => {}, () => {}); chains.set(id, tail); tail.then(() => { if (chains.get(id) === tail) chains.delete(id); }); return run; };
  const bump = async (what) => { try { const k = `latestat:${day(now())}`, s = (await kv.get(k)) || {}; s[what] = (s[what] || 0) + 1; await kv.set(k, s, EARLIER.statsDays * 86_400); } catch { /* a count is never worth an answer */ } };
  const load = async (token) => { const rec = await kv.get(K(idOf(token))); if (!rec || !(rec.exp > now())) return []; const c = unseal(rec, token), l = c && parsed(c.text); return Array.isArray(l) ? l : []; };
  const save = (token, list) => (list.length ? kv.set(K(idOf(token)), seal(JSON.stringify(list), token, { at: now(), days: EARLIER.hours / 24 }), EARLIER.hours * 3600) : kv.set(K(idOf(token)), null, 60));
  const found = (token, task, held) => serial(idOf(token), async () => { const l = await load(token), i = l.findIndex((x) => same(x.task, task)); open.delete(`${idOf(token)}|${task.toLowerCase()}`); if (i < 0 || l[i].held) return false; l[i] = { ...l[i], held, found: now() }; await save(token, l); await bump('found'); return true; });
  const api = {
    // a question that stayed without an answer. whole: the look that was still under way, or null
    async miss(who, goal, whole = null) {
      const task = who ? wordsOf(goal) : null; if (!task) return false; const token = tokenOf(who), id = idOf(token), key = `${id}|${task.toLowerCase()}`; if (open.has(key)) return false;
      const fresh = await serial(id, async () => { const l = await load(token); if (l.some((x) => same(x.task, task))) return false; await save(token, [...l, { task, t: now() }].slice(-EARLIER.each)); return true; }); if (!fresh) return false; await bump('open');
      const e = { token, task, tries: 0, next: now() + EARLIER.again[0] }; open.set(key, e); while (open.size > EARLIER.queue) open.delete(open.keys().next().value);
      if (whole) Promise.resolve(whole).then((x) => { const h = heldOf(x); return h ? found(token, task, h) : null; }).catch(() => {}); return true;
    },
    // what was found for this caller since, once; goal: what it asks now
    async take(who, goal) {
      if (!who) return null; const token = tokenOf(who), id = idOf(token), g = given.get(id); if (g) { given.delete(id); if (now() - g < EARLIER.usedMs) await bump('used'); }
      return serial(id, async () => { const l = await load(token); if (!l.length) return null; const asked = l.filter((x) => same(x.task, goal)), rest = l.filter((x) => !same(x.task, goal)), hit = [...rest].reverse().find((x) => x.held); if (!hit && !asked.length) return null; for (const x of asked) open.delete(`${id}|${x.task.toLowerCase()}`);
        await save(token, rest.filter((x) => x !== hit)); if (!hit) return null; await bump('brought'); given.set(id, now()); while (given.size > 2000) given.delete(given.keys().next().value);
        return { task: hit.task, asked_at: `${new Date(hit.t).toISOString().slice(0, 16)}Z`, ...hit.held, note: 'You asked this before and got no answer. It is here now, once.' }; });
    },
    // the round: every open question whose time has come is looked up again
    async tick() { if (busy) return 0; busy = true; let n = 0; try { const due = [...open.entries()].filter(([, e]) => e.next <= now()).slice(0, 40); for (let i = 0; i < due.length; i += EARLIER.atOnce) await Promise.all(due.slice(i, i + EARLIER.atOnce).map(async ([key, e]) => { e.tries++; e.next = e.tries < EARLIER.again.length ? now() + EARLIER.again[e.tries] : Infinity; const h = heldOf(await Promise.resolve(look(e.task)).catch(() => null)); if (h && await found(e.token, e.task, h)) n++; else if (e.next === Infinity) open.delete(key); })); } finally { busy = false; } return n; },
    // everything of a caller goes; with "resume off" and beside the thread
    async drop(who) { const token = tokenOf(who), id = idOf(token); for (const k of [...open.keys()]) if (k.startsWith(`${id}|`)) open.delete(k); given.delete(id); await serial(id, () => save(token, [])); },
    start() { if (!timer) { timer = setInterval(() => api.tick().catch((e) => log('mare_later', e?.message)), EARLIER.tickMs); timer.unref?.(); } }, stop() { clearInterval(timer); timer = null; }, size: () => open.size,
    async stats(t = now()) { return (await kv.get(`latestat:${day(t)}`)) || {}; },
    // brought and used a day, the mean of the seven whole days before today; null until one of them has a number
    async week() { let n = 0, any = false; for (let i = 1; i <= 7; i++) { const s = await kv.get(`latestat:${day(now() - i * 86_400_000)}`); if (s) { any = true; n += s.used || 0; } } return any ? n / 7 : null; },
  };
  return api;
}
