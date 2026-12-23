// Mare Liberum · the 0800 number for a service (since 3.249): the provider pays, the agent notices nothing.
// A line is for one host (example.com) and everything under it (*.example.com), never for a name that only looks like it (evil-example.com).
// While it runs, reading, checking or opening a page of that host through the sea costs the agent nothing and takes nothing from its free
// limit, up to LINE.calls calls in LINE.days days; then everything is as it was without the line. Three rules (tools/freeline-proof.mjs):
//   order     a line moves nothing: not the sonar, not a route, not a list. paid_by is written on a step after the order stands
//   open      who pays is always said: x-mare-0800 on the answer, paid_by on the step, the list at /0800.json
//   same      one offer at one price for every provider; a free trial once per domain in a year
// A call is carried when something came back; a page that did not answer, or that robots.txt keeps shut, is given back.
// Kept: the host, the days, the calls, the number of the order. No caller, no network (a trial counts a salted hash for the day).
// The book of one line is one key with a lifetime; the calls are written every few seconds and after LINE.ahead of them at the latest (since 3.256), so a
// stop forgets at most that many, always in favour of who pays: no line is ever charged for a call it did not carry, and show() says so.
// Who pays is said as it is (since 3.256): in a trial it is the sea; a host is named as the payer when its owner showed that it is theirs
// (node/hostproof.mjs); else it is a sponsor of that host.
// The terms below (what was bought, until when, paid or owed) serve the certificate as well (node/zeugnis.mjs).
import { safeHost } from './check.mjs';
import { registrable } from './areas.mjs';
import { decodeVia } from './via.mjs';
import { LINE } from './provider.mjs';

export { LINE };
const DAY = 86_400_000;

// ------------------------------------------------------------------ what was bought, until when
// a record has { since, terms: [{ k: 'trial' | 'paid', d: days, c: calls, o: order, s: sale, due }] }; a term on invoice past its due day does
// not count until it is paid, and then runs its full days
export const termView = (r, t) => { const on = r.terms.filter((x) => !x.due || Date.parse(x.due) > t); return { until: r.since + on.reduce((n, x) => n + x.d, 0) * DAY, calls: on.reduce((n, x) => n + (x.c || 0), 0), paused: on.length < r.terms.length, trial: r.terms.length > 0 && r.terms.every((x) => x.k === 'trial') }; };
// one more term: a trial gives way to what is paid, what runs is prolonged, what is over begins anew (an unpaid term stays in the book)
export function addTerm(r, term, t) {
  const v = r ? termView(r, t) : null;
  if (v && !v.trial && v.until > t) return { ...r, terms: [...r.terms, term] };
  return { ...(r || {}), since: t, used: 0, terms: [...(r ? r.terms.filter((x) => x.due) : []), term] };
}
export function settleTerm(r, order, t) { const x = r.terms.find((y) => y.o === order && y.due); if (!x) return false; const due = Date.parse(x.due); if (t > due && r.since <= due) r.since += t - due; delete x.due; return true; }
export function dropTerm(r, sale) { const n = r.terms.length; r.terms = r.terms.filter((x) => !sale || x.s !== sale); return r.terms.length < n; }
export const termOf = ({ kind = 'paid', days, calls, order, sale, due }) => Object.fromEntries(Object.entries({ k: kind, d: days, c: calls, o: order, s: sale, due }).filter(([, v]) => v != null));

// ------------------------------------------------------------------ the host
export const covers = (line, host) => { const h = String(host || '').toLowerCase().replace(/\.$/, ''); return !!line && (h === line || h.endsWith(`.${line}`)); };
// the host a line can be for, or null: a public name, never one that many share (co.uk, github.io); root: what the trial of a year counts by
export function lineHost(v) {
  const raw = String(v ?? '').trim(); if (!raw || raw.length > 300 || /[\s@,]/.test(raw)) return null;
  const host = safeHost(raw)?.replace(/^www\./, ''); if (!host || !host.includes('.')) return null;
  const own = registrable(host), under = registrable(`x.${host}`); if (own && (!under || !covers(under, host))) return null;
  return { host, root: own || host.split('.').slice(-3).join('.') };
}
// the place an address leads to: /r/<page>, /read?url= and /via/ of this sea lead on to somewhere else
export function hostBehind(u, own = null) {
  let x; try { x = new URL(String(u || '')); } catch { return null; } if (!/^https?:$/.test(x.protocol)) return null;
  const h = x.hostname.toLowerCase(); if (!own || h !== own) return h;
  const via = /^\/via\/([\w-]+)/.exec(x.pathname), to = via ? decodeVia(via[1])?.url : x.pathname.startsWith('/r/') ? x.pathname.slice(3) : /^\/(?:read|deal|x402\/(?:read|deal))$/.test(x.pathname) ? x.searchParams.get('url') : null;
  return to ? hostBehind(/^https?:\/\//i.test(to) ? to : `https://${to}`) : null;
}
const payerOf = (l) => (l.kind === 'trial' ? 'the sea' : l.proven ? l.host : `a sponsor of ${l.host}`);
export const paidBy = (l) => (l ? (l.kind === 'trial' ? `the sea, as a trial for ${l.host} (0800)` : `${payerOf(l)} (0800)`) : undefined);
// the one short header of an answer somebody else paid for; lines: what carried it, each once
export function payHeader(lines) { const said = [...new Map(lines.map((l) => [l.host, l])).values()]; const who = [...new Set(said.map(payerOf))]; return `${who.join(', ')} ${who.length > 1 ? 'pay' : 'pays'} this call${said.every((l) => l.kind === 'trial') ? ` (trial for ${said.map((l) => l.host).join(', ')})` : ''}`; }

// ------------------------------------------------------------------ the book
// proof: node/hostproof.mjs; without it nobody can show that a host is theirs, and none is named as the payer
export function createLines({ kv, now = () => Date.now(), own = null, proof = null, log = () => {} }) {
  const L = new Map(), dirty = new Set(), ahead = new Map(), K = (h) => `0800:l:${h}`; let timer = null, chain = Promise.resolve();
  const serial = (fn) => { const run = chain.then(fn, fn); chain = run.then(() => {}, () => {}); return run; };
  const save = async (r) => { dirty.delete(r.host); ahead.delete(r.host); await kv.set(K(r.host), r, Math.max(60, Math.ceil((termView(r, now()).until - now()) / 1000) + LINE.keepDays * 86_400)); };
  const index = () => kv.set(LINE.index, [...L.keys()], 400 * 86_400);
  const ready = (async () => { const l = await kv.get(LINE.index); for (const h of Array.isArray(l) ? l : []) { const r = await kv.get(K(h)); if (r?.host === h && Array.isArray(r.terms)) L.set(h, r); } })().catch((e) => log('mare_0800', e?.message));
  const flush = async () => { clearTimeout(timer); timer = null; for (const h of [...dirty]) { const r = L.get(h); dirty.delete(h); if (r) await save(r).catch(() => dirty.add(h)); } };
  const note = (r) => { dirty.add(r.host); ahead.set(r.host, (ahead.get(r.host) || 0) + 1); if (ahead.get(r.host) >= LINE.ahead) { save(r).catch(() => dirty.add(r.host)); return; } if (!timer) { timer = setTimeout(() => { flush().catch(() => {}); }, LINE.flushMs); timer.unref?.(); } };
  const runs = (r, t = now()) => { const v = termView(r, t); return v.until > t && r.used < v.calls; };
  // the line that carries a host now: its own first, then the names above it
  const find = (host) => { if (!L.size) return null; const p = String(host || '').toLowerCase().replace(/\.$/, '').split('.'); for (let i = 0; i < p.length - 1; i++) { const r = L.get(p.slice(i).join('.')); if (r && runs(r)) return r; } return null; };
  const out = (r) => (r ? { host: r.host, kind: termView(r, now()).trial ? 'trial' : 'paid', ...(r.proven ? { proven: true } : {}) } : null), iso = (t) => new Date(t).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const show = (r) => { const t = now(), v = termView(r, t), on = runs(r, t); return { host: r.host, covers: [r.host, `*.${r.host}`], kind: v.trial ? 'trial' : 'paid', active: on, since: iso(r.since), until: iso(v.until), calls_carried: r.used, calls_of: v.calls, owner_shown: !!r.proven, ...(on ? { said_as: payHeader([out(r)]), a_stop_may_forget: `at most ${LINE.ahead} calls, in favour of who pays` } : {}), ...(on ? {} : { ended: r.used >= v.calls && v.calls ? 'every call is used' : v.paused ? 'the invoice is past its due day: it runs again when it is paid' : 'the days are over' }) }; };
  const start = async (host, term) => { const shown = await proof?.known(host).catch(() => null), r = { ...addTerm(L.get(host), term, now()), host, ...(shown ? { proven: shown.at } : {}) }; L.set(host, r); await save(r); await index(); return show(r); };
  const api = {
    ready, flush, size: () => L.size,
    // hosts whose provider paid (a trial and an order that is not settled do not count); for the bets (node/bets.mjs)
    sold: () => [...L.values()].filter((r) => r.terms.some((x) => (x.k || 'paid') === 'paid' && !x.due)).length,
    of: (host) => out(find(host)),
    take(host) { const r = find(host); if (!r) return null; r.used++; note(r); return out(r); },
    back(l) { const r = l && L.get(l.host); if (r && r.used > 0) { r.used--; note(r); } },
    // bought: { order, sale, due }; the host was read by lineHost before
    open: (host, o) => serial(async () => { await ready; const s = await start(host, termOf({ days: LINE.days, calls: LINE.calls, ...o })); return s.owner_shown || !proof ? s : { ...s, to_be_named_as_the_payer: { ...proof.how(host), then: `POST ${LINE.path} {"host":"${host}"}` } }; }),
    settled: (order) => serial(async () => { for (const r of L.values()) if (settleTerm(r, order, now())) { await save(r); return show(r); } return null; }),
    // a payment that did not arrive takes its term back
    lost: (sale) => serial(async () => { if (sale) for (const r of L.values()) if (dropTerm(r, sale)) { if (r.terms.length) await save(r); else { L.delete(r.host); await kv.set(K(r.host), null, 60); await index(); } return true; } return false; }),
    trial: (v, net) => serial(async () => {
      await ready; const h = lineHost(v); if (!h) return { error: 'INVALID_ARGUMENT', message: 'host is the public name of your service, for example {"host": "example.com"}. A name that many share, such as co.uk or github.io, cannot have a line.' };
      if (own && covers(own, h.host)) return { error: 'INVALID_ARGUMENT', message: 'the sea pays its own calls already' };
      // the owner shows that the host is theirs: a line a stranger opened gives way, a paid one is named after the host from now on
      const shown = await proof?.check(h.host).catch(() => null), t = now(); { const r = L.get(h.host); if (shown && r && !r.proven && runs(r)) { r.proven = shown.at; if (r.terms.every((x) => x.k === 'trial')) L.delete(h.host); else { await save(r); return { line: show(r) }; } } }
      const was = find(h.host); if (was) return { error: 'ALREADY_EXISTS', message: `a line for ${was.host} runs already`, host: was.host, ...(shown || !proof ? {} : { prove: proof.how(h.host) }) };
      const mark = `0800:${shown ? 'to' : 't'}:${h.root}`, had = await kv.get(mark); if (had) return { error: 'ALREADY_EXISTS', message: shown ? `${h.root} had its free trial on ${String(had.at).slice(0, 10)}; one is free in ${LINE.trialEveryDays} days` : `a free trial for ${h.root} was opened on ${String(had.at).slice(0, 10)}, by somebody who did not show that it is theirs; one is free in ${LINE.trialEveryDays} days. Is it yours? Show it and have your own`, ...(shown || !proof ? {} : { prove: proof.how(h.host) }), again: iso(Date.parse(had.at) + LINE.trialEveryDays * DAY) };
      const nk = `0800:n:${iso(t).slice(0, 10)}:${net || '-'}`, n = Number(await kv.get(nk)) || 0; if (n >= LINE.trialsPerNetDay || L.size >= LINE.most) return { error: 'RESOURCE_EXHAUSTED', message: `at most ${LINE.trialsPerNetDay} trials a day from one network; come back tomorrow` };
      await kv.set(nk, n + 1, 2 * 86_400); await kv.set(mark, { at: iso(t) }, LINE.trialEveryDays * 86_400);
      return { line: await start(h.host, termOf({ kind: 'trial', days: LINE.trialDays, calls: LINE.trialCalls })) };
    }),
    view: (v) => { const h = lineHost(v), r = h && (find(h.host) || L.get(h.host)); return r ? show(r) : null; },
    // the open list, by name: no order that anybody could buy
    list: () => [...L.values()].filter((r) => runs(r)).map(show).sort((a, b) => (a.host < b.host ? -1 : 1)),
  };
  return api;
}
// paid_by on every step whose address leads to a host with a line; at: the member that holds the address. The list keeps its order and its
// members; nothing else about a step changes
export const markPaid = (list, lines, { own = null, at = 'to' } = {}) => (lines?.size() && Array.isArray(list) ? list.map((s) => { const by = s && typeof s === 'object' ? paidBy(lines.of(hostBehind(s[at] || s.url || s.endpoint, own) || s.site)) : undefined; return by ? { ...s, paid_by: by } : s; }) : list);
