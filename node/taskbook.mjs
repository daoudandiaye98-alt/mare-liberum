// Mare Liberum · one number for a whole task (since 3.250, OMEGA-12): what all levers together brought it, each page and each answer counted once.
// Every lever of the engine room says on its own what it spared: the page as Markdown against its HTML, the page fitted to a budget against the page as
// Markdown, the change against the whole page. An agent that reads a page whole and then again with budget= gets two savings that, added up, are more
// than the page ever weighed. So a task may carry a number through the doors:
//   x-mare-task: new            the answer brings the number back (x-mare-task: t_…); it is sent with every further call of the task
//   ?mare_task=t_…              the same where a caller cannot set headers; over MCP _meta["mareliberum.dev/task"]
//   GET /value/t_…?in=2&out=10  what it came to: tokens and, with the prices of the model the agent uses, a mare.value_receipt/1
// The rules of the sum:
//   a thing counts once   a page by its address, a text by its weight, a tool list by its weight, however many levers worked on it. Read again with since= is a
//                         second reading: it adds the page as Markdown, not as HTML
//   the strong opponent   the baseline takes a page as the Markdown any converter makes of it, and a tool list as short as a client that loads tools late has it.
//                         Against the raw HTML and the whole list it is the upper end of the interval, never the sum
//   the sea's own cost    everything else it sent (advice, lists), every call the model had to write, at the price of output, and what was paid
//   modelled stays that   what the shared brain spares is an estimate: said beside the receipt, once for a task, in no sum of it
// Nothing of it is a claim to money: nobody compared the quality here, so the receipt is never eligible for a fee; that is what /halves is for.
// Kept: sizes, under a hash of the number, 24 hours; pages as salted hashes. No address, no word, no caller. A leaf beside node/engine.mjs and node/omega.mjs.
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash, createHmac } from 'node:crypto';
import { tokensOf } from './engine.mjs';
import { plain } from './paths.mjs';
import { idOf, valueOf, OMEGA } from './omega.mjs';

export const TASKBOOK = Object.freeze({ path: '/value', header: 'x-mare-task', param: 'mare_task', meta: 'mareliberum.dev/task', see: 'x-mare-value', method: 'task-1', hours: 24, things: 400, live: 5000, body: 4_000_000, out: 5 });
const als = new AsyncLocalStorage(), ID = /^t_[a-z0-9]{20}$/, h = (s, n = 24) => createHash('sha256').update(s).digest('hex').slice(0, n), B = (s) => Buffer.byteLength(s);
export const taskNow = () => als.getStore()?.id || null;
// what a lever counted, noted for the task (nothing happens outside one, or after its answer left)
export function taskNote(note) { const t = als.getStore(); if (t && t.open && t.notes.length < 64) t.notes.push(note); }
// a solved part the brain handed over: true where the task had one already. The ledger then counts no second one for it
export function taskReuse(kind) { const t = als.getStore(); if (!t || !t.open) return false; const had = t.had; t.had = true; t.notes.push({ t: 'reuse', kind }); return had; }
// a number of the sea as it is; any other name becomes one that only this caller's name gives (two agents both call their first task "task-1")
// (since 3.256) made with a secret of the node: until 3.255 anybody who knew address and program of a caller could work out the number of its "task-1" at home
export const numberOf = (said, who, secret = '') => { const s = String(said ?? '').trim(); if (ID.test(s)) return s; if (!s || s.length > 200) return null; if (/^(?:new|1|true|yes)$/i.test(s)) return idOf('t'); const A = 'abcdefghijkmnpqrstuvwxyz23456789', d = createHmac('sha256', `mare-task|${secret}`).update(`${who}|${s}`).digest(); return `t_${Array.from(d.subarray(0, 20), (b) => A[b % 32]).join('')}`; };
export const taskAsked = (req) => req.headers.get(TASKBOOK.header) || (req.url.includes(`${TASKBOOK.param}=`) ? new URL(req.url).searchParams.get(TASKBOOK.param) : null);

// one answer of a task into its sum. notes: what the levers said of it; got, form: what was sent; asked: bytes the model wrote for the call
export function addTo(rec, { notes = [], got = 0, form = 'json', asked = 0, paid = 0, eur = 0, unknown = false }) {
  const r = rec, thing = (key, lo, hi, by) => { const k = h(`${r.salt}|${key}`, 16), o = r.things[k]; if (!o && Object.keys(r.things).length >= TASKBOOK.things) { r.full = true; return; } r.things[k] = o ? { lo: Math.max(o.lo, lo), hi: Math.max(o.hi, hi, lo) } : { lo, hi: Math.max(hi, lo) }; r.levers[by] = (r.levers[by] || 0) + 1; };
  const again = new Set(notes.filter((x) => x.t === 'eng' && x.lever === 'delta').map((x) => x.page)); let held = false, extra = 0;
  for (const x of notes) {
    if (x.t === 'read') { held = true; if (!again.has(x.page)) thing(`page|${x.page}`, tokensOf('md', x.md), tokensOf('html', x.html), 'markdown'); continue; }
    if (x.t === 'reuse') { r.reuse[x.kind] = (r.reuse[x.kind] || 0) + 1; continue; } if (x.t !== 'eng') continue; held = true;
    if (x.lever === 'delta') { thing(`again|${r.answers}|${x.page}`, x.before, x.before, 'delta'); continue; }
    // a text the task was handed before, sent in to be made smaller: it has its baseline already
    if (x.lever === 'squeeze' && r.sent.includes(x.bytes)) { r.levers.squeeze = (r.levers.squeeze || 0) + 1; continue; }
    if (x.page) thing(`page|${x.page}`, x.before, x.before, x.lever); else if (x.lever === 'lean') { const k = h(`${r.salt}|lean|${x.before}`, 16); if (!r.things[k]) extra += x.after; thing(`lean|${x.before}`, x.after, x.before, 'lean'); if (notes.every((y) => y.lever === 'lean' || y.t === 'reuse')) held = false; }
    // two levers on one answer say the same subject: the larger one is what stood there before the first of them
    else { const key = x.lever === 'squeeze' ? `text|${x.bytes}` : `door|${x.subject}|${Math.max(...notes.filter((y) => y.t === 'eng' && y.subject === x.subject).map((y) => y.before))}`; thing(key, x.before, x.before, x.lever); }
  }
  const tok = tokensOf(form, got); r.answers++; r.read += (held ? tok : 0) + extra; r.beside += held ? 0 : tok; r.written += tokensOf('text', asked); r.paid += paid; r.eur += eur; r.unknown ||= unknown; if (got >= 400) r.sent = [...r.sent, got].slice(-40); return r;
}
const fresh = (at) => ({ v: 1, at, last: at, salt: h(`${at}|${idOf('s')}`, 16), answers: 0, read: 0, beside: 0, written: 0, paid: 0, eur: 0, unknown: false, things: {}, levers: {}, reuse: {}, sent: [] });

export function createTaskbook({ kv, now = () => Date.now() }) {
  const live = new Map(), chains = new Map(), K = (id) => `vtask:${h(id, 32)}`, ttl = TASKBOOK.hours * 3600;
  const load = async (id) => { const k = K(id), l = live.get(k); if (l) { if (now() - l.last < ttl * 1000) return l; live.delete(k); return null; } const s = await kv.get(k).catch(() => null); return s && now() - s.last < ttl * 1000 ? s : null; };
  const serial = (id, f) => { const run = (chains.get(id) || Promise.resolve()).then(f, f), tail = run.then(() => {}, () => {}); chains.set(id, tail); tail.then(() => { if (chains.get(id) === tail) chains.delete(id); }); return run; };
  return {
    get: load,
    add: (id, answer) => serial(id, async () => { const r = addTo((await load(id)) || fresh(now()), answer), k = K(id); r.last = now(); live.delete(k); live.set(k, r); while (live.size > TASKBOOK.live) live.delete(live.keys().next().value); await kv.set(k, r, ttl).catch(() => {}); return r; }),
  };
}

// the sum as it is said. price: USD for a million tokens of the agent's own model, in and out; card: the middle of the sea's rate card; per: what a reuse spares (modelled)
export function valueDoc(id, r, { base = '', price = null, card = 2, per = {}, usdPerEur = null } = {}) {
  const T = Object.values(r.things), lo = T.reduce((s, x) => s + x.lo, 0), hi = T.reduce((s, x) => s + x.hi, 0), P = price || { in: card, out: card * TASKBOOK.out }, micro = (t, p) => Math.round(t * p), some = T.length > 0;
  const paid = r.unknown || (r.eur > 0 && !usdPerEur) ? null : r.paid + Math.round(r.eur * (usdPerEur || 0) * 1e6), added = paid === null ? null : micro(r.beside, P.in) + micro(r.written, P.out) + paid, actual = some ? micro(r.read, P.in) : null, net = (b) => micro(b, P.in) - actual - added;
  const receipt = valueOf({ task: id, baseline_micro: some ? micro(lo, P.in) : null, actual_micro: actual, added_micro: added, kind: !some ? 'unknown' : price ? 'measured' : 'modelled', ref: some ? `${T.length} thing${T.length > 1 ? 's' : ''} this task read, each once and whole, a page as Markdown, a tool list as a client has it that loads tools late` : null, interval: some && added !== null ? [net(lo), net(hi)] : null, method: TASKBOOK.method });
  const solved = Object.keys(r.reuse).filter((k) => per[k]?.tokens).sort((a, b) => per[b].tokens[1] - per[a].tokens[1])[0], own = r.beside + r.written;
  return { task: id, receipt, tokens: { would_have_read: some ? { at_least: lo, at_most: hi } : null, read: r.read, the_sea_said_beside: r.beside, the_calls_themselves: r.written, net: some ? { at_least: lo - r.read - own, at_most: hi - r.read - own } : null }, paid: { usd_micro: r.unknown ? null : r.paid, ...(r.eur ? { eur: Math.round(r.eur * 1e4) / 1e4 } : {}) },
    answers: r.answers, things: T.length, levers: r.levers, ...(r.full ? { note: `only the first ${TASKBOOK.things} things are in the sum` } : {}),
    price: { usd_per_million_in: P.in, usd_per_million_out: P.out, from: price ? 'you' : 'the middle of the rate card at /savings, a model of a price: name yours with ?in=&out=' }, ...(solved ? { modelled: { what: 'a part somebody had solved was handed over', kind: solved, tokens: { low: per[solved].tokens[0], mid: per[solved].tokens[1], high: per[solved].tokens[2] }, in_the_receipt: false } } : {}),
    at_most: 'against pages as raw HTML and the whole tool list in the context', counts: 'bytes as they were sent, made tokens with the ratio measured for each form (o200k_base); each thing once, however many levers worked on it', fee: 'none, and none can follow from this: the quality was not compared', compare: `${base}/halves`, schema: `${base}/schemas/value-receipt-1.schema.json`, kept: `sizes under a hash of the number, until ${new Date(r.last + TASKBOOK.hours * 3600_000).toISOString().slice(0, 16)}Z; no address, no word, no caller` };
}
export const valueHow = (base) => ({ what: 'What did the sea bring for one whole task? One number through all calls; each page and each answer counts once, the sea\'s own cost is taken off.', steps: [{ n: 1, send: `${TASKBOOK.header}: new`, with: 'any call of the sea', gives: `the header ${TASKBOOK.header}: t_…` }, { n: 2, send: `${TASKBOOK.header}: t_…`, with: 'every further call of the task', or: [`?${TASKBOOK.param}=t_…`, `over MCP _meta["${TASKBOOK.meta}"] of the call`] }, { n: 3, method: 'GET', url: `${base}${TASKBOOK.path}/t_…?in=2&out=10`, gives: 'the sum; in and out are the prices of your model in USD for a million tokens' }], own_number: 'a name of your own works too; it is a number only for the same key, or the same network and program: without a key two agents of one house that both say "task-1" share one sum, so say new and keep the number', who_sees_it: 'whoever holds the number: 100 random bits when the sea made it. It shows sizes and counts, never an address or a word', receipt: `${base}/schemas/value-receipt-1.schema.json`, fee: 'none', kept: `sizes under a hash of the number, ${TASKBOOK.hours} hours; no address, no word, no caller`, the_whole_sea: `${base}${TASKBOOK.path}.json` });

// the front: every call passes here, and one without a number goes on untouched. run(req) is the sea itself
const J = (v, status = 200) => new Response(`${JSON.stringify(v, null, 1)}\n`, { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'access-control-allow-origin': '*' } });
const formOf = (type) => (/toon/.test(type) ? 'toon' : /json/.test(type) ? 'json' : /markdown/.test(type) ? 'md' : /html/.test(type) ? 'html' : 'text');
const num = (v, most) => { const n = Number(v); return v !== null && v !== '' && Number.isFinite(n) && n >= 0 && n <= most ? n : null; };
export async function taskFront(req, run, { book, who = () => '', base = '', card = 2, per = {}, secret = '' }, said = taskAsked(req)) {
  const front = `${TASKBOOK.path}/`, isDoor = req.url.includes(front), url = isDoor || said ? new URL(req.url) : null;
  // /value itself is the book of value since 3.140 (node/value.mjs) and stays it: only what stands behind the slash is a task's
  if (isDoor && url.pathname.startsWith(front)) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return J({ error: { code: 'METHOD', message: 'GET' }, ...valueHow(base) }, 405); const name = plain(url.pathname.slice(TASKBOOK.path.length + 1)); if (!name) return J(valueHow(base)); const id = /^(?:new|1|true|yes)$/i.test(name) ? null : numberOf(name, who(req), secret), r = id && (await book().get(id));
    if (!r) return J({ error: { code: 'NOT_FOUND', message: `no call carried this number in the last ${TASKBOOK.hours} hours` }, ...valueHow(base) }, 404); const i = num(url.searchParams.get('in'), 10_000), o = num(url.searchParams.get('out'), 10_000); return J(valueDoc(id, r, { base, card, per, price: i === null ? null : { in: i, out: o ?? i * TASKBOOK.out }, usdPerEur: num(url.searchParams.get('usd_per_eur'), 10) }));
  }
  if (!said || als.getStore()) return run(req); const id = numberOf(said, who(req), secret); if (!id) return run(req); let inner = req, asked = 0;
  if (url.searchParams.has(TASKBOOK.param)) { url.search = url.search.slice(1).split('&').filter((p) => !p.startsWith(`${TASKBOOK.param}=`)).join('&'); const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await req.arrayBuffer(); inner = new Request(url, { method: req.method, headers: req.headers, ...(body ? { body } : {}) }); }
  try { asked = B(url.pathname + url.search) + (['GET', 'HEAD'].includes(req.method) ? 0 : (await inner.clone().arrayBuffer()).byteLength); } catch { /* a body that cannot be read twice costs its count */ }
  const task = { id, notes: [], open: true, had: Object.keys((await book().get(id).catch(() => null))?.reuse || {}).length > 0 }, res = await als.run(task, () => run(inner)), type = res.headers.get('content-type') || '', H = new Headers(res.headers); H.set(TASKBOOK.header, id); H.set(TASKBOOK.see, `${base}${TASKBOOK.path}/${id}`);
  const ex = H.get('access-control-expose-headers'); if (ex) H.set('access-control-expose-headers', `${ex},${TASKBOOK.header},${TASKBOOK.see}`);
  const done = async (got, body = null) => { task.open = false; let paid = 0, unknown = false; if (['payment-response', 'x-payment-response', 'payment-receipt', 'x-sea-pearls-left'].some((k) => res.headers.has(k))) { let p = null; try { p = JSON.parse(body)?.paid; } catch { /* no sum said */ } if (p?.status !== 'test') { const usd = Number(p?.amount_usd); if (p && Number.isFinite(usd)) paid = Math.round(usd * 1e6); else unknown = true; } }
    try { await book().add(id, { notes: task.notes, got, form: formOf(type), asked, paid, eur: Number(res.headers.get('x-mare-cost-eur')) || 0, unknown }); } catch (e) { console.error('mare_taskbook', e?.message); } };
  if (!res.body || req.method === 'HEAD' || [204, 304].includes(res.status)) { await done(0); return new Response(null, { status: res.status, headers: H }); }
  // a stream is counted while it runs, everything else before it leaves, so that the sum asked for next holds it
  if (/event-stream/.test(type)) { let n = 0; return new Response(res.body.pipeThrough(new TransformStream({ transform(c, out) { n += c.byteLength; out.enqueue(c); }, flush: () => done(n) })), { status: res.status, headers: H }); }
  const buf = new Uint8Array(await res.arrayBuffer()), text = /^(?:text\/|application\/(?:[\w.+-]*json|xml))/.test(type); await done(text && buf.byteLength <= TASKBOOK.body ? buf.byteLength : 0, buf.byteLength < 400_000 && text ? new TextDecoder().decode(buf) : null); return new Response(buf, { status: res.status, headers: H });
}
export const TASKBOOK_VERSION = `${TASKBOOK.method} · ${OMEGA.version}`;
