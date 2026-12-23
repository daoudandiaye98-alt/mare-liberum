// Mare Liberum · the pledge on a verified answer (G-22, since 3.250). A new place has no name to trust, so it answers for what it says: an
// answer the sea calls verified carries a pledge. Whoever shows that it was wrong when it was handed over gets free calls back, and the
// mistake stands in the open. Never money: the sea gives work for work that went wrong.
//   the seal     a mare.result/1 with status verified and a line that checks it (verification.again) leaves the node with receipt_ref
//                "pl1.<when>.<signature>": the sea signs that it said exactly this, at that time. Without a seal there is no claim, so nobody
//                can hold up an answer the sea never gave, and the sea reads only addresses it named itself
//   the claim    POST /pledge/claim {"result": <the answer as it came>} with the key of the caller (x-sea-session). The sea runs the line itself
//   the verdict  held       the source still says what the answer said
//                wrong      the source says something else, and it did when the answer was given: it has not been changed since (Last-Modified),
//                           or the claim came within a quarter of an hour and two readings agree. In doubt within that time the agent is right
//                changed    the source says something else now, and nothing shows since when. No calls, but the answer counts as out of date
//                undecided  the source did not answer, or the line is of a kind this door cannot run
//   the return   PLEDGE.calls free calls for a wrong answer; at most a few a day for one key, one network and the whole sea, one answer once
//   the open     /pledge.json: how many pledges were given, claimed, lost, and every mistake with its source. Not the question, not who asked
// A leaf: it imports node:crypto and the canonical JSON of node/pathsign.mjs; reading, crediting and signing are handed in.
import { createHash } from 'node:crypto';
import { jcs } from './pathsign.mjs';

export const PLEDGE = Object.freeze({ path: '/pledge', claim: '/pledge/claim', seal: 'pl1', type: 'application/vnd.mare.result+json', calls: 20, perKey: 3, perNet: 5, perDay: 200, claimDays: 7, soonS: 900, twiceMs: 2_000, readsPerHour: 600, readMs: 8_000, bytes: 2_000_000, list: 200, days: 60, book: 'pledge:book' });
const sha = (s) => createHash('sha256').update(s).digest('hex'), text = (v, n = 90) => { const s = String(v ?? '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ').replace(/\s+/g, ' ').trim(); return s.length > n ? `${s.slice(0, n - 1)}…` : s; }, siteOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return null; } };

// ------------------------------------------------------------------ the line that checks an answer, taken apart: → { url, accept, kind, how, said } or null
const Q = "'((?:[^']|'\\\\'')*)'", un = (s) => s.replace(/'\\''/g, "'");
export function lineOf(again) {
  const s = String(again || '').trim(), m = new RegExp(`^curl -sS?L?\\s+(?:-H ${Q}\\s+)?${Q}\\s*\\|\\s*(.+?)\\s+#\\s(.*)$`).exec(s); if (!m) return null; const url = un(m[2]), accept = /^accept:\s*(.+)$/i.exec(un(m[1] || ''))?.[1] || null, said = m[4].trim(); if (!/^https:\/\//.test(url) || !said || (m[1] && !accept)) return null;
  let k = new RegExp(`^jq -r ${Q}$`).exec(m[3]); if (k) return { url, accept, kind: 'jq', how: un(k[1]), said };
  k = /^tail -1 \| cut -d, -f(\d{1,3})$/.exec(m[3]); if (k) return { url, accept, kind: 'csv', how: Number(k[1]), said }; k = new RegExp(`^grep -cF -- ${Q}$`).exec(m[3]); return k ? { url, accept, kind: 'grep', how: un(k[1]), said: 'there' } : null;
}
// a small part of jq: paths (.a."b-c"["d"][0][-1]), a|b, a // b. The node hands in the larger one where it has it (node/exact.mjs, pickOf)
export function pick(expr, data) {
  for (const alt of String(expr).split(/\s+\/\/\s+/)) { let v = data; for (const p of alt.split('|').map((x) => x.trim())) { if (p === '.') continue; let rest = p; if (!/^\.(?:[A-Za-z_]\w*|"[^"]+"|\[(?:-?\d+|"[^"]+")\])(?:\.[A-Za-z_]\w*|\."[^"]+"|\[(?:-?\d+|"[^"]+")\])*$/.test(rest)) throw new Error('not a path'); for (const t of rest.matchAll(/\.?([A-Za-z_]\w*)|\.?"([^"]+)"|\[(-?\d+)\]|\["([^"]+)"\]/g)) { const k = t[1] ?? t[2] ?? t[4]; v = v == null ? null : k !== undefined ? (Object.hasOwn(Object(v), k) ? v[k] : null) : Array.isArray(v) ? v.at(Number(t[3])) : null; } } if (v !== null && v !== undefined && v !== false) return v; }
  return null;
}
export const same = (said, now) => { if (now === null || now === undefined) return false; const a = String(said).trim(), b = text(typeof now === 'object' ? JSON.stringify(now) : now, 100_000); if (a.endsWith('…')) return b.startsWith(a.slice(0, -1)); return a === b || (a !== '' && b !== '' && /^-?[\d.]+(?:e[-+]?\d+)?$/i.test(a) && Number(a) === Number(b)); };
export function valueIn(line, body, pickOf = pick) {
  if (line.kind === 'grep') return String(body).includes(line.how) ? 'there' : 'not there'; if (line.kind === 'csv') return String(body).trim().split(/\r?\n/).pop().split(',')[line.how - 1] ?? null; return pickOf(line.how, JSON.parse(body));
}

// ------------------------------------------------------------------ the seal
const core = (r) => ({ result_id: r.result_id, status: r.status, answer: r.answer ?? null, sources: (r.sources || []).map((s) => ({ uri: s.uri, retrieved_at: s.retrieved_at ?? null, content_hash: s.content_hash ?? null })), method: r.verification?.method ?? null, again: r.verification?.again ?? null });
export const sealBytes = (r, when) => `mare-pledge/1|${when}|${sha(jcs(core(r)))}`;
export function sealOf(r, attest, now = Date.now()) { if (r?.schema !== 'mare.result/1' || r.status !== 'verified' || r.receipt_ref || !lineOf(r.verification?.again)) return null; const when = Math.floor(now / 1000).toString(36), sig = attest?.sign?.(sealBytes(r, when)); return sig ? `${PLEDGE.seal}.${when}.${sig}` : null; }
export function readSeal(r, verify) { const m = /^pl1\.([0-9a-z]{6,8})\.([A-Za-z0-9_-]{86})$/.exec(String(r?.receipt_ref || '')); if (!m || Buffer.from(m[2], 'base64url').toString('base64url') !== m[2]) return null; let ok = false; try { ok = !!verify(sealBytes(r, m[1]), m[2]); } catch { ok = false; } return ok ? { at: parseInt(m[1], 36) * 1000 } : null; }

// read(url, accept) → { status, body, changed: ms of Last-Modified or null } · thank(keyId, { n, mark }) → { ok, again, left } (node/session.mjs)
export function createPledge({ kv, attest = null, verify = (b, s) => !!attest?.verify?.(b, s), read, thank = async () => ({ ok: false }), pickOf = pick, now = Date.now, wait = (ms) => new Promise((r) => setTimeout(r, ms)), onWrong = null, resting = () => false, base = '' }) {
  const day = (t = now()) => new Date(t).toISOString().slice(0, 10), iso = (t = now()) => new Date(t).toISOString().replace(/\.\d{3}Z$/, 'Z'), fresh = () => ({ since: iso(), days: {}, last: [] }); let last = Promise.resolve(), given = 0, givenDay = null, hour = 0, reads = 0; const serial = (f) => { const r = last.then(f, f); last = r.catch(() => {}); return r; };
  const book = async () => (await kv.get(PLEDGE.book)) || fresh(), put = async (k, v, ttl) => { if (typeof kv.setNow === 'function' && kv.setNow(k, v, ttl) !== false) return; await kv.set(k, v, ttl); };
  const bump = async (o, entry = null, d0 = day()) => { const b = await book(), d = (b.days[d0] ||= {}); for (const [k, n] of Object.entries(o)) d[k] = (d[k] || 0) + n; b.days = Object.fromEntries(Object.entries(b.days).sort(([x], [y]) => (x < y ? 1 : -1)).slice(0, PLEDGE.days)); if (entry) b.last = [entry, ...b.last].slice(0, PLEDGE.list); await put(PLEDGE.book, b, 0); };
  const flush = () => { const n = given, d = givenDay; given = 0; return n ? serial(() => bump({ given: n }, null, d)) : null; };
  const look = async (line) => { const h = Math.floor(now() / 3600e3); if (h !== hour) { hour = h; reads = 0; } if (++reads > PLEDGE.readsPerHour) return { off: 'too many claims are being read this hour; send it again in the next one' }; const r = await read(line.url, line.accept).catch(() => null); if (!r || r.status !== 200 || !r.body) return { off: `the source did not answer (${r?.status || 'no answer'})` }; try { const value = valueIn(line, r.body, pickOf); return value === null || value === undefined ? { off: 'the source has nothing at that place at the moment; claim it again when it does' } : { value, changed: r.changed ?? null }; } catch { return { off: 'the line that checks this answer is of a kind this door cannot run; run it yourself and report it with /done' }; } };
  async function judge(r, at) {
    const line = lineOf(r.verification.again), one = await look(line); if (one.off) return { verdict: 'undecided', why: one.off, line }; if (same(line.said, one.value)) return { verdict: 'held', line, says: one.value, why: 'the source says what the answer said' };
    if (one.changed && one.changed <= at) return { verdict: 'wrong', line, says: one.value, why: `the source says something else, and has not changed since ${iso(one.changed)}, before the answer was given` };
    if (now() - at <= PLEDGE.soonS * 1000) { await wait(PLEDGE.twiceMs); const two = await look(line); if (!two.off && !same(line.said, two.value) && same(text(one.value, 100_000), two.value)) return { verdict: 'wrong', line, says: two.value, why: 'the source says something else within a quarter of an hour of the answer, twice in a row' }; if (!two.off && same(line.said, two.value)) return { verdict: 'held', line, says: two.value, why: 'the second reading says what the answer said' }; return { verdict: 'undecided', line, why: two.off || 'two readings of the source did not agree' }; }
    return { verdict: 'changed', line, says: one.value, why: 'the source says something else now, and nothing shows since when: the answer is out of date, not proven wrong' };
  }
  return {
    // an answer on its way out: sealed when it is verified and can be checked, else as it was
    seal(r) { const ref = resting() ? null : sealOf(r, attest, now()); if (!ref) return r; if (givenDay && givenDay !== day()) flush(); givenDay = day(); if (++given >= 25) flush(); return { ...r, receipt_ref: ref }; },
    async claim(a = {}, { keyId = null, net = 'unknown', own = false } = {}) {
      const no = (code, message, status = 400) => ({ status, body: { error: { code, message }, terms: `${base}${PLEDGE.path}` } }); if (resting()) return no('UNAVAILABLE', 'claims rest for the moment; an answer can be claimed for seven days', 503);
      const r = a.result && typeof a.result === 'object' ? a.result : a; if (r?.schema !== 'mare.result/1') return no('INVALID_ARGUMENT', 'send {"result": <the whole answer as it came, a mare.result/1 with receipt_ref>}'); let s = null; try { s = readSeal(r, verify); } catch { s = null; } if (!s) return no('INVALID_ARGUMENT', r.receipt_ref ? 'the seal does not fit: this is not what the sea said, or something in it was changed' : 'this answer carries no seal (receipt_ref pl1.…): only verified answers with a line that checks them do', 422);
      if (now() - s.at > PLEDGE.claimDays * 864e5) return no('FAILED_PRECONDITION', `an answer is claimed within ${PLEDGE.claimDays} days`, 409); const k = `pledge:claim:${sha(r.result_id).slice(0, 24)}`;
      return serial(async () => {
        const had = await kv.get(k); if (had && had.verdict !== 'undecided') return { status: 200, body: { ...had, again: true, credit: had.credit ? { ...had.credit, note: 'given once, with the first claim' } : null } };
        const v = await judge(r, s.at), site = siteOf(v.line.url), out = { claim: k.slice(13, 25), verdict: v.verdict, why: v.why, said: text(v.line.said), source_says: v.says === undefined ? null : text(v.says), source: v.line.url, given: iso(s.at), read: iso(), credit: null };
        if (v.verdict === 'wrong' && !own) {
          const d = day(), kd = `pledge:day:${d}`, u = (await kv.get(kd)) || { all: 0, by: {} }, nk = `n${sha(net).slice(0, 12)}`, kk = keyId ? `k${sha(keyId).slice(0, 12)}` : null, full = !keyId ? `send your key as x-sea-session (GET ${base}/session?as=key): the calls go to a key` : (u.by[kk] || 0) >= PLEDGE.perKey ? `${PLEDGE.perKey} credits a day for one key` : (u.by[nk] || 0) >= PLEDGE.perNet ? `${PLEDGE.perNet} credits a day for one network` : u.all >= PLEDGE.perDay ? 'the credits of today are given out' : null;
          if (full) out.no_credit = full; else { const t = await thank(keyId, { n: PLEDGE.calls, mark: `pl:${r.result_id}` }).catch(() => null); if (t?.ok) { out.credit = { calls: PLEDGE.calls, left: t.left }; u.all++; u.by[kk] = (u.by[kk] || 0) + 1; u.by[nk] = (u.by[nk] || 0) + 1; await put(kd, u, 3 * 86400); } else out.no_credit = 'this key is not known here or has run out'; }
        }
        // the mistake counts even when nothing is given back for it; a claim without a key may come again with one
        await put(k, out.verdict === 'wrong' && !out.credit && !keyId ? { ...out, verdict: 'undecided' } : out, PLEDGE.claimDays * 2 * 86400);
        if (!own && !(had && v.verdict === 'wrong')) await bump({ claims: 1, [v.verdict]: 1, ...(out.credit ? { calls: PLEDGE.calls } : {}) }, v.verdict === 'wrong' || v.verdict === 'changed' ? { at: iso(), verdict: v.verdict, site, place: text(v.line.how, 120), said: out.said, source_says: out.source_says, given: out.given, why: v.why } : null);
        else if (!own && out.credit) await bump({ calls: PLEDGE.calls }); if ((v.verdict === 'wrong' || v.verdict === 'changed') && onWrong) try { await onWrong({ url: v.line.url, place: v.line.how, said: v.line.said, says: v.says, verdict: v.verdict }); } catch { /* the verdict stands without it */ }
        return { status: 200, body: out };
      });
    },
    async open() {
      await flush(); await last; const b = await book(), sum = (f) => Object.values(b.days).reduce((n, d) => n + (d[f] || 0), 0), g = sum('given'), w = sum('wrong');
      return { what: 'The sea answers for what it calls verified. Show that such an answer was wrong when it was given, and you get free calls back; the mistake is listed here.', promise: `${PLEDGE.calls} free calls on your key for a verified answer that was wrong when it was given. Work, never money.`,
        how: `POST ${base}${PLEDGE.claim} {"result": <the whole answer as it came>} with the header x-sea-session: <your key>`, which: 'answers with status verified and a receipt_ref that begins with pl1. (ask with fmt=result)', verdicts: { held: 'the source says the same', wrong: `it says something else, and did when the answer was given: unchanged since before (Last-Modified), or claimed within ${PLEDGE.soonS / 60} minutes and read twice`, changed: 'it says something else now and nothing shows since when: no calls, but the answer is out of date', undecided: 'the source did not answer or the line cannot be run here: send it again' },
        limits: `one answer once, within ${PLEDGE.claimDays} days; ${PLEDGE.perKey} credits a day for a key, ${PLEDGE.perNet} for a network, ${PLEDGE.perDay} for the whole sea`, counted: { since: b.since, days: Object.keys(b.days).length, pledges_given: g, claims: sum('claims'), wrong: w, held: sum('held'), changed: sum('changed'), undecided: sum('undecided'), calls_given_back: sum('calls') }, reading: g ? `${w} of ${g} pledged answers were shown to be wrong. Nobody checks them all: this is a lower bound, not a rate of error` : 'no pledge has been given yet', mistakes: b.last, seal: 'Ed25519 over "mare-pledge/1|<when>|" + sha256 of result_id, status, answer, sources, method and again in canonical JSON; key: /.well-known/jwks.json', at: iso() };
    },
  };
}
// what a source says, read for a claim: at most three hops, https only, with the date of its last change. The gate of the node stands behind it
export async function readSource(url, accept = null, { get = (...a) => fetch(...a), ua = 'MareLiberum-Pledge/1.0 (+https://mareliberum.dev/pledge)' } = {}) {
  let u = url; for (let i = 0; i < 3; i++) { if (!/^https:\/\//.test(u)) return null; const r = await get(u, { redirect: 'manual', signal: AbortSignal.timeout(PLEDGE.readMs), headers: { 'user-agent': ua, accept: accept || 'application/json, */*;q=0.5' } }); if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { await r.body?.cancel?.().catch(() => {}); u = new URL(r.headers.get('location'), u).href; continue; }
    const b = await r.arrayBuffer(), m = Date.parse(r.headers.get('last-modified') || ''); return { status: b.byteLength > PLEDGE.bytes ? 0 : r.status, body: b.byteLength > PLEDGE.bytes ? '' : new TextDecoder().decode(b), changed: Number.isFinite(m) ? m : null }; } return null;
}
// GET /pledge(.json), POST /pledge/claim; null for every other path
export async function pledgeAnswer(path, { pledge, method = 'GET', body = async () => ({}), ctx = {} }) {
  if (path !== PLEDGE.path && path !== `${PLEDGE.path}.json` && path !== PLEDGE.claim) return null; const js = (v, status = 200, cache = 'no-store') => new Response(JSON.stringify(v, null, 1), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache, 'access-control-allow-origin': '*', ...(status === 405 ? { allow: 'POST' } : {}) } });
  if (path !== PLEDGE.claim) return js(await pledge.open(), 200, 'public, max-age=60'); if (method !== 'POST') return js({ use: `POST ${PLEDGE.claim} {"result": <the answer>}`, terms: PLEDGE.path }, 405); const r = await pledge.claim(await body(), ctx); return js(r.body, r.status);
}
// a verified answer in the shared form gets its seal on the way out, whichever organ wrote it
export async function pledged(res, pledge) {
  if (res.status !== 200 || !String(res.headers.get('content-type') || '').startsWith(PLEDGE.type)) return res; let r; try { r = await res.clone().json(); } catch { return res; } const s = pledge.seal(r); if (s === r) return res; const h = new Headers(res.headers); h.delete('content-length'); return new Response(JSON.stringify(s), { status: 200, headers: h });
}
