// Mare Liberum · work on one capsule by several (since 3.250, OMEGA-15). It imports the lock of node/capsule.mjs and nothing else.
// A capsule had one link for everybody: to take it from one receiver was to end it for all, and two who worked on at the same time overwrote nothing,
// because nobody could write at all: each made a capsule of its own and the work fell apart. Now the holder of the link can
//   share      POST /k/<link>/share {"for":"claude","may":"read"|"work"}   a link of its own for each receiver. It holds the owner's token only sealed under itself: the
//                                                                           receiver never sees it, and the capsule itself stays as it is, a capsule made before 3.250 too
//   withdraw   DELETE /k/<link>/share/<n>                                   that link reads nothing from now on, the others go on. What was read has been read
//   go on      POST /k/<link>/next {"base":3,"text":"…"}                    the next version, only when base is the present one. Else 409 with the present text, and nothing is
//                                                                           overwritten; "merge":true puts both together where they do not touch each other
//   fork       POST /k/<link>/fork                                          a capsule of its own that knows where it came from
//   merge      POST /k/<link>/merge {"from":"<link of the fork>"}           the fork back into it, by the same rules; only a fork of this very capsule, never of another
//   versions   GET /k/<link>/versions, ?n=2                                 who wrote which, the last CAPWORK.kept
// Two sides are put together line by line against the version both came from. Lines both added at one place stand one after the other only in a list (DONE, OPEN, AVOID):
// two goals, two decisions or two next steps are a conflict, and a conflict is decided by whoever writes, never by the sea. Everything lies sealed like the capsule.
import { CAPSULE, seal, unseal, newToken, validToken, idOf, storeKey, secretIn, tidy, tokensOf } from './capsule.mjs';
import { createHash } from 'node:crypto';

export const CAPWORK = Object.freeze({ receivers: 20, kept: 20, lines: 1500, name: 40, writesPerDay: 600, lists: ['DONE', 'OPEN', 'AVOID'], verbs: ['share', 'next', 'fork', 'merge', 'versions'] });
const DAY = 86_400, sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16), nameOf = (v) => String(v ?? '').replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, CAPWORK.name);
export const workPath = (p) => { const m = /^\/k\/([A-Za-z0-9_-]{32})\/(share|next|fork|merge|versions)(?:\/(\d{1,3}))?\/?$/.exec(p); return m ? { token: m[1], verb: m[2], n: m[3] ? Number(m[3]) : null } : null; };

// ---------------------------------------------------------------- putting two sides together
// the lines of b that stand in a too, as pairs [i, j] in order (longest common subsequence, ends that are the same taken off first)
function pairs(a, b) {
  let s = 0, e = 0; while (s < a.length && s < b.length && a[s] === b[s]) s++; while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
  const n = a.length - s - e, m = b.length - s - e, w = m + 1, t = new Uint16Array((n + 1) * w); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i * w + j] = a[s + i] === b[s + j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
  const out = []; for (let i = 0; i < s; i++) out.push([i, i]); for (let i = 0, j = 0; i < n && j < m;) { if (a[s + i] === b[s + j]) { out.push([s + i, s + j]); i++; j++; } else if (t[(i + 1) * w + j] >= t[i * w + j + 1]) i++; else j++; } for (let k = e; k > 0; k--) out.push([a.length - k, b.length - k]); return out;
}
const HEADING = /^\s*(?:#+\s*|\*\*)?([A-Z]{3,12})\b\**\s*:?/;
// base: the version both came from. → { text } or { conflicts: [{ section, base, mine, theirs }] }
export function merge3(base, mine, theirs) {
  if (mine === theirs || mine === base) return { text: theirs, conflicts: [] }; if (theirs === base) return { text: mine, conflicts: [] };
  const B = base.split('\n'), M = mine.split('\n'), T = theirs.split('\n'); if (Math.max(B.length, M.length, T.length) > CAPWORK.lines) return { conflicts: [{ section: null, why: `more than ${CAPWORK.lines} lines: put them together yourself` }] };
  const pm = new Map(pairs(B, M)), pt = new Map(pairs(B, T)), out = [], conflicts = [], both = []; let i = 0, m = 0, t = 0, section = null; const put = (l) => { for (const x of l) { const h = HEADING.exec(x)?.[1]; if (h) section = h; out.push(x); } }, eq = (x, y) => x.length === y.length && x.every((v, k) => v === y[k]);
  while (i <= B.length) {
    // the next line of the base that both sides still have: up to there is one piece
    let k = i; while (k < B.length && !(pm.has(k) && pt.has(k))) k++; const m2 = k < B.length ? pm.get(k) : M.length, t2 = k < B.length ? pt.get(k) : T.length, b = B.slice(i, k), x = M.slice(m, m2), y = T.slice(t, t2);
    if (eq(x, y) || eq(x, b)) put(y); else if (eq(y, b)) put(x);
    else { // both changed the same piece. Only added, in a list: one after the other, what both added once
      const within = [...b, ...x, ...y].map((l) => HEADING.exec(l)?.[1]).filter(Boolean), only = (l) => { let p = 0; for (const v of l) if (p < b.length && v === b[p]) p++; return p === b.length; };
      if (!b.length && !within.length && CAPWORK.lists.includes(section) && only(x) && only(y)) { const add = x.filter((l) => !y.includes(l)); both.push({ section, mine: add, theirs: y }); put([...y, ...add]); } else { conflicts.push({ section: within[0] || section, base: b.join('\n'), mine: x.join('\n'), theirs: y.join('\n') }); put(y); }
    }
    if (k >= B.length) break; put([B[k]]); i = k + 1; m = m2 + 1; t = t2 + 1;
  }
  return conflicts.length ? { conflicts } : { text: out.join('\n'), conflicts: [], ...(both.length ? { both_added: both } : {}) };
}

// ---------------------------------------------------------------- the store
export function createCapsuleWork({ kv }) {
  const chains = new Map(), serial = (id, f) => { const run = (chains.get(id) || Promise.resolve()).then(f, f), tail = run.then(() => {}, () => {}); chains.set(id, tail); tail.then(() => { if (chains.get(id) === tail) chains.delete(id); }); return run; };
  const X = (o) => `capx:${idOf(o)}`, V = (o, n) => `capv:${idOf(o)}:${n}`, F = (o, f) => `capf:${idOf(o)}:${idOf(f)}`, left = (exp, now) => Math.max(60, Math.ceil((exp - now) / 1000) + 60);
  const lock = (v, token, now, exp) => ({ ...seal(typeof v === 'string' ? v : JSON.stringify(v), token, { at: now, days: 1 }), exp }), open = (rec, token) => (rec ? unseal(rec, token)?.text ?? null : null);
  const book = async (o) => { const t = open(await kv.get(X(o)), o); return t ? JSON.parse(t) : { n: 1, next: 1, by: 'the first holder', receivers: [], versions: [] }; }, keep = (o, b, now, exp) => kv.set(X(o), lock(b, o, now, exp), left(exp, now));
  const drop = (k) => kv.set(k, null, 60);
  return {
    // a link of the store → who holds it: { owner, may, for, n } ; null where it is no receiver's or was withdrawn
    async open(rec, token) { if (rec?.v !== 2) return null; const t = open({ ...rec, v: 1 }, token); return t ? JSON.parse(t) : null; },
    async holder(token) { const rec = await kv.get(storeKey(token)); return rec?.v === 2 ? this.open(rec, token) : rec ? { owner: token, may: 'own', for: null, n: null } : null; },
    book,
    // a receiver opened its link: the owner sees when and how often
    opened: (o, n, now, exp) => serial(o, async () => { const b = await book(o), r = b.receivers.find((x) => x.n === n); if (r) { r.opened = (r.opened || 0) + 1; r.last = now; await keep(o, b, now, exp); } }),
    share: (o, c, { who, may }, now) => serial(o, async () => { const b = await book(o); if (b.receivers.length >= CAPWORK.receivers) return null; const token = newToken(), r = { n: b.next++, for: who, may, id: idOf(token), at: now }; b.receivers.push(r); await kv.set(storeKey(token), { ...lock({ owner: o, may, for: who, n: r.n }, token, now, c.exp), v: 2 }, left(c.exp, now)); await keep(o, b, now, c.exp); return { token, r }; }),
    withdraw: (o, c, n, now) => serial(o, async () => { const b = await book(o), i = b.receivers.findIndex((x) => x.n === n); if (i < 0) return null; const [r] = b.receivers.splice(i, 1); await drop(`cap:${r.id}`); await keep(o, b, now, c.exp); return { r, others: b.receivers.length }; }),
    // the next version. merge: put together with what came in between. → { n, text } | { same, n } | { conflict, n, text, conflicts }
    next: (o, { text, base, merge = false, by, from = null, baseText = null }, now) => serial(o, async () => {
      const rec = await kv.get(storeKey(o)), c = rec && rec.exp > now ? unseal(rec, o) : null; if (!c) return null; const b = await book(o); let mine = text, both; if (mine === c.text) return { same: true, n: b.n, text: c.text };
      if (from === null && base !== b.n || from !== null) {
        const old = from !== null ? baseText : base >= 1 && base < b.n ? open(await kv.get(V(o, base)), o) : null; if (!merge) return { conflict: true, n: b.n, text: c.text, by: b.by, conflicts: old === null ? null : merge3(old, mine, c.text).conflicts }; if (old === null) return { conflict: true, unknown: true, n: b.n, text: c.text, by: b.by, conflicts: null };
        const r = merge3(old, mine, c.text); if (r.conflicts.length) return { conflict: true, n: b.n, text: c.text, by: b.by, conflicts: r.conflicts }; mine = tidy(r.text); both = r.both_added; if (mine.length > CAPSULE.maxChars) return { tooLong: true, n: b.n }; if (mine === c.text) return { same: true, n: b.n, text: c.text };
      }
      await kv.set(V(o, b.n), lock(c.text, o, now, c.exp), left(c.exp, now)); if (b.n > CAPWORK.kept) await drop(V(o, b.n - CAPWORK.kept)); b.versions = [...b.versions, { n: b.n, at: c.at, by: b.by, sha: sha(c.text), tokens: tokensOf(c.text) }].slice(-CAPWORK.kept); b.n++; b.by = by; if (from) b.forks = { ...(b.forks || {}), [idOf(from)]: b.n };
      await kv.set(storeKey(o), { ...seal(mine, o, { at: now, days: 1 }), exp: c.exp, burn: false }, left(c.exp, now)); await keep(o, b, now, c.exp); return { n: b.n, text: mine, both_added: both, exp: c.exp };
    }),
    async version(o, n) { const b = await book(o); if (n === b.n) { const rec = await kv.get(storeKey(o)); return rec ? open(rec, o) : null; } return b.versions.some((v) => v.n === n) ? open(await kv.get(V(o, n)), o) : null; },
    // a capsule of its own with the present text; it keeps from which one it came, and the text both start from
    async fork(o, c, { by, text = null }, now) { const f = newToken(), b = await book(o), exp = c.exp; await kv.set(storeKey(f), { ...seal(text || c.text, f, { at: now, days: 1 }), exp, burn: false }, left(exp, now)); await kv.set(F(f, f), lock(c.text, f, now, exp), left(exp, now)); await keep(f, { n: 1, next: 1, by, receivers: [], versions: [], origin: { id: idOf(o), n: b.n } }, now, exp); return { token: f, from: b.n }; },
    // the text both sides started from: at the first merge the one of the fork, later the fork as it was at the last merge
    async started(o, f) { const fb = await book(f); if (fb.origin?.id !== idOf(o)) return null; return open(await kv.get(F(o, f)), o) ?? open(await kv.get(F(f, f)), f); },
    merged: (o, f, text, now, exp) => kv.set(F(o, f), lock(text, o, now, exp), left(exp, now)),
    // the end of a capsule: its versions, its receivers and their links go with it
    end: (o) => serial(o, async () => { const b = await book(o); for (const r of b.receivers) await drop(`cap:${r.id}`); for (const v of b.versions) await drop(V(o, v.n)); await drop(F(o, o)); await drop(X(o)); await drop(storeKey(o)); return b.receivers.length; }),
  };
}

// ---------------------------------------------------------------- the doors. ctx: { kv, base, now, by (the family of the caller), take, bump, json, read (the body) }
const GONE = 'No capsule here: it ended, it was deleted, the link was withdrawn or is not complete.';
export async function workAnswer(req, url, at, method, { work, kv, base, now, json, body, pace, bump }) {
  const { token, verb, n } = at, link = (t) => `${base}${CAPSULE.prefix}${t}`, no = (status, error, more = {}) => json({ error, ...more }, status), allow = { share: n === null ? 'GET, HEAD, POST' : 'DELETE', versions: 'GET, HEAD' }[verb] || 'POST';
  if (!allow.split(', ').includes(method)) return json({ error: `${allow} here.` }, 405, { allow }); if (!validToken(token) || !(await pace())) return no(404, GONE); const who = await work.holder(token), o = who?.owner, rec = o ? await kv.get(storeKey(o)) : null, c = rec && rec.v === 1 && rec.exp > now ? unseal(rec, o) : null;
  if (!c) return no(404, GONE); if (c.burn) return no(409, 'This capsule ends with its first reading: it has one link and one version.'); const own = who.may === 'own', mayWrite = own || who.may === 'work', by = who.for || 'the holder of the link', ends = new Date(c.exp).toISOString();
  if (verb === 'share') {
    if (!own) return no(403, 'Only the holder of the first link shares it or withdraws a receiver.'); const b = await work.book(o), list = (l) => l.map((r) => ({ n: r.n, for: r.for, may: r.may, since: new Date(r.at).toISOString(), opened: r.opened || 0, ...(r.last ? { last: new Date(r.last).toISOString() } : {}), withdraw: `DELETE ${link(token)}/share/${r.n}` }));
    if (method === 'GET' || method === 'HEAD') return json({ receivers: list(b.receivers), share: { post: `${link(token)}/share`, body: { for: 'a name', may: 'read | work' } } }); if (method === 'DELETE') { const r = await work.withdraw(o, c, n, now); if (!r) return no(404, `No receiver ${n} here.`); await bump('withdrawn'); return json({ withdrawn: true, for: r.r.for, others: r.others, note: 'Its link reads nothing from now on, the capsule and the other links go on. What it has read, it has read; a fork it made is its own.' }); }
    const x = await body(), name = nameOf(x.for); if (x.bad || !name) return no(400, 'Say for whom.', { fix: 'POST {"for":"claude","may":"read"}' }); if (secretIn(name)) return no(422, 'The name looks like a key. Nothing was stored.'); const may = x.may === undefined ? 'read' : x.may; if (!['read', 'work'].includes(may)) return no(400, 'may is read or work.'); const s = await work.share(o, c, { who: name, may }, now); if (!s) return no(409, `At most ${CAPWORK.receivers} receivers at a time.`); await bump('shared');
    return json({ url: link(s.token), md: `${link(s.token)}.md`, for: name, may, n: s.r.n, ends, say: `Continue from this handoff: ${link(s.token)}`, withdraw: `DELETE ${link(token)}/share/${s.r.n}`, note: 'A link for this receiver alone: withdraw it and the others go on. You see when it was opened.' }, 201);
  }
  if (verb === 'versions') { const b = await work.book(o), ask = url.searchParams.get('n'); if (ask !== null) { const t = await work.version(o, Number(ask)); return t === null ? no(404, `Version ${String(ask).slice(0, 6)} is not kept: the last ${CAPWORK.kept} are.`) : json({ version: Number(ask), present: b.n, text: t }); } return json({ present: b.n, by: b.by, versions: [...b.versions.map((v) => ({ ...v, at: new Date(v.at).toISOString() })), { n: b.n, at: new Date(c.at).toISOString(), by: b.by, sha: sha(c.text), tokens: tokensOf(c.text) }], ...(b.origin ? { forked_from_version: b.origin.n } : {}), read: `${link(token)}/versions?n=1` }); }
  const x = await body(); if (x.bad) return no(400, 'The body is no JSON.'); if (x.tooBig) return no(413, `A capsule holds at most ${CAPSULE.maxChars.toLocaleString('en-US')} characters.`);
  const soundText = (v) => { const t = tidy(v), s = secretIn(t); return t.length < CAPSULE.minChars ? { no: no(400, `A capsule needs at least ${CAPSULE.minChars} characters.`) } : t.length > CAPSULE.maxChars ? { no: no(413, `A capsule holds at most ${CAPSULE.maxChars.toLocaleString('en-US')} characters.`) } : s ? { no: no(422, `Not kept: the text holds what looks like ${s}. Nothing was stored.`) } : { t }; };
  if (verb === 'fork') { let t = null; if (x.text !== undefined) { const s = soundText(x.text); if (s.no) return s.no; t = s.t; } const f = await work.fork(o, c, { by, text: t }, now); await bump('forked'); return json({ url: link(f.token), md: `${link(f.token)}.md`, forked_from_version: f.from, ends, go_on: `POST ${link(f.token)}/next {"base":1,"text":"…"}`, merge_back: `POST <link of the capsule it came from>/merge {"from":"${link(f.token)}"}`, note: 'A capsule of its own: whoever has this link holds it.' }, 201); }
  if (!mayWrite) return no(403, 'This link reads. To work on, fork it, or ask its holder for a link with "may":"work".', { fork: `POST ${link(token)}/fork` });
  const answer = (r, okay) => { if (!r) return no(404, GONE); if (r.tooLong) return no(413, 'Put together it is longer than a capsule holds. Nothing was changed.'); if (r.conflict) return no(409, r.unknown ? `The version you name is not kept here: the last ${CAPWORK.kept} are. Nothing was changed.` : `Somebody was faster: version ${r.n} by ${r.by} is the present one. Nothing was changed.`, { present: { version: r.n, by: r.by, text: r.text }, ...(r.conflicts ? { conflicts: r.conflicts, ...(r.conflicts.length ? {} : { fits: 'the two do not touch each other: send the same with "merge":true' }) } : {}), go_on: `put both together and POST ${link(token)}/next {"base":${r.n},"text":"…"}` }); return json({ version: r.n, ...(r.same ? { unchanged: true } : {}), ...okay, ...(r.both_added ? { both_added: r.both_added } : {}), ends }, r.same ? 200 : 201); };
  if (verb === 'next') { const s = soundText(x.text); if (s.no) return s.no; if (!Number.isInteger(x.base) || x.base < 1) return no(400, 'base is the version you worked from.', { versions: `${link(token)}/versions` }); const r = await work.next(o, { text: s.t, base: x.base, merge: x.merge === true, by }, now); await bump(r?.conflict ? 'conflict' : 'worked'); return answer(r, r?.text !== s.t && !r?.conflict ? { text: r?.text } : {}); }
  // merge: a fork back into the capsule it came from
  const f = /([A-Za-z0-9_-]{32})(?:\.md)?\/?$/.exec(String(x.from || ''))?.[1], fh = f ? await work.holder(f) : null, frec = fh ? await kv.get(storeKey(fh.owner)) : null, fc = frec && frec.exp > now ? unseal(frec, fh.owner) : null; if (!fc) return no(404, 'from is the link of a fork that is still there.'); const start = await work.started(o, fh.owner); if (start === null) return no(409, 'That is no fork of this capsule. Nothing was changed.');
  const r = await work.next(o, { text: fc.text, merge: true, by, from: fh.owner, baseText: start }, now); await bump(r?.conflict ? 'conflict' : 'merged'); if (r && !r.conflict && !r.tooLong) await work.merged(o, fh.owner, fc.text, now, c.exp); return answer(r, { text: r?.text });
}
export const workHow = (base) => { const k = `${base}${CAPSULE.prefix}<token>`; return { share: `POST ${k}/share {"for":"claude","may":"read|work"}: a link of its own for each receiver; DELETE ${k}/share/<n> withdraws one and leaves the others`, go_on: `POST ${k}/next {"base":<version>,"text":"…"}: the next version; 409 with the present text when somebody was faster, "merge":true puts both together where they do not touch`, fork: `POST ${k}/fork, and back with POST ${k}/merge {"from":"<link of the fork>"}`, versions: `GET ${k}/versions` }; };
