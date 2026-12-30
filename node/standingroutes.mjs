// Mare Liberum · the doors of the standing order (node/standing.mjs) and of the free try (node/wide.mjs) as the router meets them (since 29 December 2026).
//   GET  /cents/try/<door>?…    the whole answer of a door, free, five a day for one network
//   POST /orders              lay an order down · GET the orders of a key · /orders/<id> read, change (POST), end (DELETE) · /orders/confirm?code= the yes of an address
//   POST /on/<token>            an event rings: one piece of work, answered in the same call. A slash command of Slack or Mattermost rings here as well
//   POST /rows/<door>           a whole list, as JSON or as a table (CSV in, CSV out)
// A leaf: the router hands in the request and its own helpers (node/smallroutes.mjs). A path it does not know gives null.
import { STANDING, csvOf, csvRows, standingDoc, standingMd, standingPage } from './standing.mjs';
import { TRY, WIDE, wideOf } from './wide.mjs';
import { wideOf as wideNetOf } from './frontdeskroutes.mjs';

const none = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }, MOST = 400_000, SLASH_MS = 2400, wideNet = (x) => { const w = wideNetOf(x.ip); return w.endsWith('::') ? x.workNet(w) : x.workNet(x.ip); };
export const standingPaths = (p) => p === STANDING.path || p === STANDING.data || p.startsWith(`${STANDING.path}/`) || p.startsWith(STANDING.on) || p.startsWith(STANDING.rows) || p.startsWith(TRY.path);
const tries = { day: '', all: 0, by: new Map() };
// may this network try once more today? The count is of this node and this day, and nothing of the question is in it
// wide: the same network, for IPv6 the whole /48 a customer of a provider gets: three times as many, not 65,536 times
export function mayTry(net, now = Date.now(), wide = net) { const d = new Date(now).toISOString().slice(0, 10); if (tries.day !== d) { tries.day = d; tries.all = 0; tries.by.clear(); } const n = tries.by.get(net) || 0, all = wide === net ? null : `w|${wide}`, m = all ? tries.by.get(all) || 0 : 0; if (n >= TRY.perNetDay || m >= 3 * TRY.perNetDay || tries.all >= TRY.perDay) return { ok: false, left: 0 }; tries.by.set(net, n + 1); if (all) { tries.by.delete(all); tries.by.set(all, m + 1); } tries.all++; if (tries.by.size > 50_000) tries.by.delete(tries.by.keys().next().value); return { ok: true, left: TRY.perNetDay - n - 1, back: () => { for (const k of all ? [net, all] : [net]) tries.by.set(k, Math.max(0, (tries.by.get(k) || 1) - 1)); tries.all = Math.max(0, tries.all - 1); } }; }

// what somebody sent, as fields: the address, a JSON body, a form, or a text
async function sentBody(req, url) {
  const type = String(req.headers.get('content-type') || '').toLowerCase(), q = Object.fromEntries(url.searchParams); if (req.method === 'GET' || req.method === 'HEAD') return { a: q, type, text: '' }; const text = (await req.text().catch(() => '')).slice(0, MOST + 1); if (text.length > MOST) return { big: true };
  if (/x-www-form-urlencoded/.test(type)) return { a: { ...q, ...Object.fromEntries(new URLSearchParams(text)) }, type, text }; if (/csv|tab-separated/.test(type)) return { a: q, type, text }; let j = null; try { j = JSON.parse(text); } catch { /* not JSON */ } return { a: { ...q, ...(j && typeof j === 'object' && !Array.isArray(j) ? j : j != null ? { items: j } : text.trim() ? { text: text.trim() } : {}) }, type, text, list: Array.isArray(j) ? j : null };
}
// "url: https://example.com/" line by line, as somebody types it into the page
export const linesOf = (s) => Object.fromEntries(String(s || '').split(/\r?\n/).map((l) => /^\s*([\w-]{1,40})\s*[:=]\s*(.*\S)\s*$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2]]));

export async function standingRoutes(x) {
  const { path, url, req, base, accept, ctx, json, CORS } = x; if (!standingPaths(path)) return null;
  const get1 = req.method === 'GET' || req.method === 'HEAD', asPage = /text\/html/.test(accept), asText = !asPage && x.wantsMarkdown(accept), hdr = { vary: 'accept', ...CORS }, wrong = (code, message, status = 400, more = {}) => json({ error: { code, message, ...more } }, status, { ...hdr, ...none }), only = (m) => json({ error: { code: 'METHOD_NOT_ALLOWED', message: m } }, 405, { allow: m, ...CORS });
  const S = x.standing(), html = (b, h = none, status = 200) => new Response(req.method === 'HEAD' ? null : b, { status, headers: { 'content-type': 'text/html; charset=utf-8', ...hdr, ...h } }), refuse = (r) => json({ error: r.error, ...(r.error.short ? { buy_calls: { by_card: `${base}/c/micro`, over_x402: { method: 'POST', url: `${base}/api/buy`, body: { sku: 'micro_pack_1000', method: 'x402' } } } } : {}) }, r.status, { ...hdr, ...none });

  // ---- the free try
  if (path.startsWith(TRY.path)) {
    if (!get1) return only('GET, HEAD'); const d = wideOf(path.slice(TRY.path.length)); if (!d) return wrong('NOT_FOUND', `one of ${WIDE.map((w) => w.id).join(', ')} stands here`, 404); const a = Object.fromEntries(url.searchParams), lacks = d.wrong(a);
    if (req.method === 'HEAD' || ctx.readOnly) return json({ door: d.id, does: d.gives, call: d.free(base, d.call) }, 200, { ...hdr, 'cache-control': 'public, max-age=3600', 'x-robots-tag': 'noindex' }); if (lacks) return wrong('INVALID_ARGUMENT', lacks, 422, { example: d.free(base, d.call) });
    const may = ctx.own ? { ok: true, left: TRY.perNetDay, back() {} } : mayTry(x.workNet(x.ip), Date.now(), wideNet(x)); if (!may.ok) return json({ error: { code: 'RESOURCE_EXHAUSTED', message: `${TRY.perNetDay} free tries a day for one network, and they are used; they start again at 00:00 UTC` }, go_on: { with_a_wallet: `GET ${base}${d.path} (${(d.micro / 1e6).toFixed(2)} USDC, x402)`, with_a_key: `the same address with authorization: Bearer <key>; a key with 1,000 calls costs 0.99 USD: ${base}/c/micro`, by_itself: `POST ${base}${STANDING.path}` } }, 402, { ...hdr, ...none });
    try { return json({ ...(await x.desk(d, a)), free: { tries_left_today: may.left, without_a_limit: `${base}${d.path} (${(d.micro / 1e6).toFixed(2)} USD a call)`, by_itself: `POST ${base}${STANDING.path} {"door":"${d.id}","with":${JSON.stringify(a).slice(0, 300)},"every":"1d"}: told only when something is new` } }, 200, { ...hdr, ...none }); }
    catch (e) { may.back(); if (!e?.status) console.error('mare_small', d.id, String(e?.message || e).slice(0, 200)); return wrong(e?.code || 'UNAVAILABLE', e?.status ? String(e.message) : 'the work failed here', Number(e?.status) || 502); }
  }

  // ---- an event rings
  if (path.startsWith(STANDING.on)) {
    if (get1) return json({ what: 'a bell: each POST to this address is one piece of work, answered in the same call', send: 'JSON, a form or a text', about: `${base}${STANDING.path}` }, 200, { ...hdr, ...none }); if (req.method !== 'POST' && req.method !== 'PUT') return only('GET, HEAD, POST, PUT'); const rests = x.tillRests(); if (rests) return rests;
    const s = await sentBody(req, url); if (s.big) return wrong('INVALID_ARGUMENT', `an event of more than ${MOST.toLocaleString('en-US')} characters is not read. Nothing was charged`, 413); const go = S.ring(path.slice(STANDING.on.length), s.a);
    // a slash command waits three seconds and no longer: what takes more is sent to the address the chat gave for it
    if (typeof s.a.command === 'string' && typeof s.a.response_url === 'string') { const word = (r) => ({ response_type: r.error ? 'ephemeral' : 'in_channel', text: r.error ? r.error.message : String(r.doc.says || 'done') }), soon = await Promise.race([go, new Promise((ok) => { setTimeout(() => ok(null), SLASH_MS).unref?.(); })]); if (soon) return json(word(soon), 200, none); x.behind(go.then((r) => x.sendTo(s.a.response_url, { body: JSON.stringify(word(r)), type: 'application/json' })).catch(() => {})); return json({ response_type: 'ephemeral', text: 'One moment, the answer comes here.' }, 200, none); }
    const r = await go; return r.error ? refuse(r) : json(r.doc, r.status, { ...hdr, ...none });
  }

  if (path === STANDING.data) return get1 ? json(standingDoc(base, S.DOORS, await S.numbers().catch(() => undefined)), 200, { ...CORS, 'cache-control': 'public, max-age=300' }) : only('GET, HEAD');
  if (path === `${STANDING.path}/confirm`) { if (!get1) return only('GET, HEAD'); if (req.method === 'HEAD' || ctx.readOnly) return json({ what: 'opened by a person or a program, this address says yes' }, 200, { ...hdr, ...none }); const ok = await S.confirm(url.searchParams.get('code')), text = ok ? 'Yes heard. From now on this address is told when something is new.' : 'This code is not known any more. Lay the order down again.'; return asPage ? html(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Mare Liberum</title><body style="font:1.1rem/1.5 system-ui;max-width:34rem;margin:4rem auto;padding:0 1rem"><p>${text}</p><p><a href="${STANDING.path}">Standing orders</a></p>`, none, ok ? 200 : 404) : json({ ok, says: text }, ok ? 200 : 404, { ...hdr, ...none }); }

  const s = get1 ? { a: Object.fromEntries(url.searchParams), text: '' } : await sentBody(req, url); if (s.big) return wrong('INVALID_ARGUMENT', `at most ${MOST.toLocaleString('en-US')} characters a call. Nothing was charged`, 413);
  const raw = String((typeof s.a.key === 'string' && s.a.key) || req.headers.get('x-sea-session') || /^\s*bearer\s+(mls_\S+)/i.exec(req.headers.get('authorization') || '')?.[1] || '').trim(), sv = raw ? x.sessionOf(new Headers({ 'x-sea-session': raw })) : null, known = sv && !sv.bad ? await x.knows(sv.h) : false;
  const noKey = () => wrong('UNAUTHENTICATED', sv ? 'the sea does not know this key' : 'this runs by itself, so it needs a key with bought calls: authorization: Bearer <key>', 401, { a_key: { by_card: `${base}/c/micro (0.99 USD for 1,000 calls)`, over_x402: `POST ${base}/api/buy {"sku":"micro_pack_1000","method":"x402"}` }, about: `${base}${STANDING.path}` }), { key: _k, ...a } = s.a;

  // ---- a list
  if (path.startsWith(STANDING.rows)) {
    const id = path.slice(STANDING.rows.length); if (get1) { const d = S.doorOf(id); return d ? json({ door: d.id, does: d.gives, send: { method: 'POST', url: `${base}${path}`, headers: { authorization: 'Bearer <key>' }, json: { rows: [d.call] }, or_a_table: `text/csv with the names ${Object.keys(d.params).join(', ')} on top; the answer is a table with your columns and ours` }, a_row_usd: d.micro / 1e6, at_most: STANDING.rowsMost }, 200, { ...hdr, 'cache-control': 'public, max-age=3600' }) : wrong('NOT_FOUND', `one of ${S.DOORS.map((w) => w.id).join(', ')} stands behind ${STANDING.rows}`, 404); } if (req.method !== 'POST') return only('GET, HEAD, POST');
    const rests = x.tillRests(); if (rests) return rests; if (!known) return noKey(); const table = /csv|tab-separated/.test(s.type || '') ? csvRows(s.text) : null, r = await S.rows(sv.h, id, table ? table.rows : s.list || (Array.isArray(a.rows) ? a.rows : Array.isArray(a.items) ? a.items : null)); if (r.error) return refuse(r); if (!table && !/text\/csv/.test(accept)) return json(r.doc, 200, { ...hdr, ...none });
    const facts = r.out.map((o) => (o.ok ? (r.d.facts ? r.d.facts(o.answer) : { found: r.d.lines(o.answer).length }) : {})), cols = [...new Set(facts.flatMap((f) => Object.keys(f)))], names = table?.names || Object.keys(r.d.params), rows = table?.rows || s.list || a.rows || []; return new Response(csvOf([...names, ...cols, 'says', 'not_answered'], r.out.map((o, i) => [...names.map((n) => rows[i]?.[n] ?? ''), ...cols.map((c) => facts[i][c] ?? ''), o.ok ? o.answer.says ?? '' : '', o.ok ? '' : o.why]), table?.sep || ','), { status: 200, headers: { 'content-type': 'text/csv; charset=utf-8', 'x-sea-session-left': String(r.doc.charged.calls_left), ...hdr, ...none } });
  }

  // ---- the orders of a key
  if (path === STANDING.path) {
    if (get1) { if (known && !asPage) return json({ format: 'mare.standing-orders/1', orders: await S.list(sv.h), lay_one_down: `POST ${base}${STANDING.path}` }, 200, { ...hdr, ...none }); if (sv && !asPage) return noKey(); const d = standingDoc(base, S.DOORS, await S.numbers().catch(() => undefined)), h = { 'cache-control': 'public, max-age=300' }; return asPage ? html(standingPage(base, d), h) : asText ? new Response(req.method === 'HEAD' ? null : standingMd(d), { status: 200, headers: { 'content-type': 'text/markdown; charset=utf-8', ...hdr, ...h } }) : json(d, 200, { ...hdr, ...h }); }
    if (req.method !== 'POST') return only('GET, HEAD, POST'); if (ctx.readOnly) return wrong('PERMISSION_DENIED', 'a crawler reads this page; an order is for whoever holds a key', 403); const form = asPage && /x-www-form-urlencoded/.test(s.type || ''), back = async (o, status) => html(standingPage(base, standingDoc(base, S.DOORS), { ...o, asked: a }), none, status);
    if (!known) return form ? back({ said: sv ? 'This key is not known here.' : 'A key with bought calls is missing: the line under the button says how to get one.' }, 401) : noKey(); const rests = x.tillRests(); if (rests) return rests; const { lines, ...plain } = a, r = await S.open(sv.h, lines != null && a.with == null ? { ...plain, with: linesOf(lines) } : a); if (r.error) return form ? back({ said: `${r.error.message}.` }, r.status) : refuse(r); return form ? back({ said: 'It stands. Keep what is written below: the address to ring and the secret are shown once.', order: r.doc }, 201) : json(r.doc, 201, { ...hdr, ...none });
  }
  const id = path.slice(STANDING.path.length + 1); if (!known) return noKey();
  if (get1) { const r = await S.read(sv.h, id, { since: url.searchParams.get('since') }); if (!r) return wrong('NOT_FOUND', 'no such order hangs on this key', 404); if (url.searchParams.get('fmt') === 'line') return new Response(r.got.length ? `${[...r.got].reverse().map((g) => `${g.n} ${g.at} ${g.says}`).join('\n')}\n` : 'NO_REPLY', { status: 200, headers: { 'content-type': 'text/plain; charset=utf-8', ...hdr, ...none } }); return json(r, 200, { ...hdr, ...none }); }
  if (req.method === 'DELETE') return (await S.end(sv.h, id)) ? json({ ended: id, says: 'ended at once; what was kept of it is gone' }, 200, { ...hdr, ...none }) : wrong('NOT_FOUND', 'no such order hangs on this key', 404); if (req.method !== 'POST' && req.method !== 'PATCH') return only('GET, HEAD, POST, PATCH, DELETE'); const r = await S.change(sv.h, id, a); return r.error ? refuse(r) : json(r.doc, 200, { ...hdr, ...none });
}
