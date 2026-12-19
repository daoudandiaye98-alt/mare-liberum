// Mare Liberum · the ledger of the till and of the via addresses
// Two records the sea keeps since 3.27.0, both in its own database (schema mare, see supabase/schema.sql):
//   sales      one line for every sale of the paid move (POST /route): when, for which task, how much, how it was paid,
//              and whether the money was seen to arrive (settled) or only claimed (unverified)
//   via_hits   one line for every walk through a /via/ address: when, to which site, for which task, a hash of the
//              caller (its program and network, salted per day; no address is kept) and, once the agent says so,
//              whether the place worked. Since 3.28.0 also what else passed through toward a site or a task
//              (kind: read, door, go, site, ask), so the pulse counts the whole of it
// Nothing here stands in the way of an answer: lines are handed over and written behind it, a few at a time. A
// database that does not answer is left alone for a while and the lines wait. The node keeps its own copy of the last
// day in memory; /treasury and /pulse answer from that copy, and say so, when the database cannot.
const READ_MS = 2500, WRITE_MS = 5000, REST_MS = 30_000, DAYMS = 864e5;
// what counts as money that arrived, and what is claimed or still on its way
export const ARRIVED = new Set(['settled']);
export const OPEN = new Set(['pending', 'unverified', 'unsettled']);
// a sale of the paid move (whatever became of its money); a test and a free sample are no sales
export const PAID = new Set([...ARRIVED, ...OPEN]);
// (since 3.231) a payment the operator made himself to try the till is money that arrived and stays in the sums above, but it is nobody's
// purchase: it stands here by the id of its sale, and every place that shows the sums says beside them what came from others
export const OWN_PAID = Object.freeze([Object.freeze({ id: 'seat2f971aaaf60efcdda227a4aa', usd: 0.99, at: '2026-12-03', what: 'a micro pack the operator bought himself to try the card till' })]);
export function othersOf(t, base) {
  const own = t?.source === 'database' && base === 'https://mareliberum.dev' ? OWN_PAID : [], sum = Math.round(own.reduce((n, x) => n + x.usd, 0) * 100) / 100;
  return { from_others: { count: Math.max(0, (Number(t?.total_count) || 0) - own.length), usd: Math.max(0, Math.round(((Number(t?.total_usd) || 0) - sum) * 100) / 100) }, own_payments: { count: own.length, usd: sum, ...(own.length ? { list: own } : {}) } };
}
// what passed through the sea, line by line in via_hits (since 3.28.0; lines from before are walks)
export const KINDS = new Set(['walk', 'read', 'door', 'go', 'site', 'ask']);
const usd = (cents) => Math.round(Number(cents) || 0) / 100;
const dayOf = (t) => new Date(t).toISOString().slice(0, 10);
const short = (tx) => (typeof tx === 'string' && tx.length > 16 ? `${tx.slice(0, 10)}…${tx.slice(-6)}` : tx || undefined);

// a fair-share payment (since 3.34, node/fair.mjs): a voluntary contribution, never a sale of the paid move; counted apart
export const isFair = (s) => s?.kind === 'fair' || /^fair-/.test(String(s?.method || ''));
const micro = (s) => (Number.isInteger(s.amount_micro) ? s.amount_micro : Math.round((Number(s.amount_cents) || 0) * 1e4));
const usd6 = (m) => Math.round(m) / 1e6;
function fairOf(list, today) {
  const sum = (l, set) => usd6(l.filter((s) => set.has(s.status)).reduce((n, s) => n + micro(s), 0)), now1 = list.filter((s) => dayOf(s.ts) === today);
  return { today_count: now1.filter((s) => PAID.has(s.status)).length, today_usd: sum(now1, ARRIVED), today_usd_unconfirmed: sum(now1, OPEN),
    total_count: list.filter((s) => PAID.has(s.status)).length, total_usd: sum(list, ARRIVED), total_usd_unconfirmed: sum(list, OPEN),
    note: 'voluntary fair-share payments for receipts (/fair), counted apart: they are no sales of the paid move' };
}
// the same numbers the database gives (mare_treasury), from a list of sales, newest first; fair-share payments apart
export function summarize(all, t = Date.now()) {
  const sales = all.filter((s) => !isFair(s));
  const today = dayOf(t), real = sales.filter((s) => PAID.has(s.status)), now1 = real.filter((s) => dayOf(s.ts) === today);
  const sum = (list, set) => usd(list.filter((s) => set.has(s.status)).reduce((n, s) => n + (Number(s.amount_cents) || 0), 0));
  const by = {}; for (const s of now1) by[s.status] = (by[s.status] || 0) + 1;
  const todayOf = (status) => sales.filter((s) => s.status === status && dayOf(s.ts) === today).length;
  return {
    // today_paid: sales of the paid move today; today_free: free samples today (POST /route?free=true), never money
    today, today_count: now1.length, today_paid: now1.length, today_free: todayOf('free_sample'), today_usd: sum(now1, ARRIVED), today_usd_unconfirmed: sum(now1, OPEN), today_by_status: by,
    tests_today: todayOf('test'),
    total_count: real.length, total_usd: sum(real, ARRIVED), total_usd_unconfirmed: sum(real, OPEN),
    last_5: sales.filter((s) => s.status !== 'free_sample').slice(0, 5).map((s) => ({ id: s.id, ts: s.ts, q: s.q ? String(s.q).slice(0, 80) : null, amount_usd: usd(s.amount_cents), status: s.status, method: s.method || undefined, tx: short(s.tx) })),
    fair: fairOf(all.filter(isFair), today),
  };
}

// an unfilled placeholder in a task (since 3.86): "example", "<words>", "{q}", "%3Cwords%3E" and the bare names of a search
// field. Programs that walk the maps of the sea call the example addresses as they are; such a word is no demand, so it
// never becomes a task in the pulse, and the node counts it apart (template_hits_today on /pulse).
const PLACEHOLDER_WORDS = new Set(['example', 'q', 'query', 'search', 'test', 'searchterms']);
export function placeholderQ(q) {
  if (typeof q !== 'string') return false;
  let t = q.trim(); try { t = decodeURIComponent(t.replace(/\+/g, ' ')); } catch {}
  t = t.trim().toLowerCase();
  if (!t) return false;
  return PLACEHOLDER_WORDS.has(t) || /^<[^<>]{1,40}>$/.test(t) || /^\{[^{}]{1,40}\}$/.test(t);
}
// the name a placeholder is counted under: the word itself, short
const placeholderKey = (q) => { let t = String(q).trim(); try { t = decodeURIComponent(t.replace(/\+/g, ' ')); } catch {} return t.trim().toLowerCase().slice(0, 24); };
export const TEMPLATE_KEYS = 8;

// the same numbers the database gives (mare_pulse), from the hits of the last day and the sales. Today is the UTC day.
// A task is put on show only once two different callers carried it: one agent's words alone never are.
export const PULSE_FIRST = ['unique_domains_today', 'top_queries', 'top_domains', 'agents_today', 'hits_today', 'hits_last_hour', 'paid_today_usd', 'free_samples_today'];
export function pulseOf(hits, sales, t = Date.now()) {
  const hour = t - 3600e3, day = t - DAYMS, today = dayOf(t);
  const last = hits.filter((h) => Date.parse(h.ts) >= hour), day1 = hits.filter((h) => Date.parse(h.ts) >= day), now1 = hits.filter((h) => dayOf(h.ts) === today);
  const count = (list, f) => { const m = new Map(); for (const h of list) { const k = f(h); if (k) m.set(k, (m.get(k) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); };
  const shown = (list) => { const m = new Map(); for (const h of list) { if (!h.q) continue; const x = m.get(h.q) || { n: 0, who: new Set() }; x.n++; if (h.ua_hash) x.who.add(h.ua_hash); m.set(h.q, x); } return [...m.entries()].filter(([, x]) => x.who.size >= 2).sort((a, b) => b[1].n - a[1].n || (a[0] < b[0] ? -1 : 1)); };
  const kinds = {}; for (const h of now1) { const k = h.kind || 'walk'; kinds[k] = (kinds[k] || 0) + 1; }
  const s = summarize(sales, t);
  return {
    unique_domains_today: new Set(now1.map((h) => h.target_domain).filter(Boolean)).size,
    top_queries: shown(now1).slice(0, 10).map(([q, x]) => ({ query: String(q).slice(0, 80), count: x.n })),
    top_domains: count(now1, (h) => h.target_domain).slice(0, 10).map(([domain, n]) => ({ domain, count: n })),
    agents_today: new Set(now1.map((h) => h.ua_hash).filter(Boolean)).size,
    hits_today: now1.length,
    hits_last_hour: last.length,
    paid_today_usd: s.today_usd,
    free_samples_today: s.today_free,
    // what the numbers above are made of, and the numbers of 3.27.0 (the last 24 hours), as they were
    by_kind_today: kinds,
    paid_today_usd_unconfirmed: s.today_usd_unconfirmed,
    unique_domains_last_hour: new Set(last.map((h) => h.target_domain).filter(Boolean)).size,
    hits_last_24h: day1.length,
    worked_last_24h: day1.filter((h) => h.outcome === 'worked').length,
    failed_last_24h: day1.filter((h) => h.outcome === 'failed').length,
    top_10_domains: count(day1, (h) => h.target_domain).slice(0, 10).map(([domain, n]) => ({ domain, hits: n })),
    top_5_queries: shown(day1).slice(0, 5).map(([q, x]) => ({ q: String(q).slice(0, 80), hits: x.n })),
    paid_today: { count: s.today_paid, usd: s.today_usd, usd_unconfirmed: s.today_usd_unconfirmed },
    // voluntary fair-share payments (since 3.34), apart from the paid move
    fair_today_usd: s.fair.today_usd,
  };
}
// the pulse in the order a reader takes it in: the eight numbers of the day first, then the rest as it came
export function pulseOrdered(p) {
  const out = {}; for (const k of PULSE_FIRST) out[k] = p?.[k] ?? (k.startsWith('top_') ? [] : 0);
  for (const [k, v] of Object.entries(p || {})) if (!(k in out)) out[k] = v;
  return out;
}

export function createLedger({ url, key, secret, fetch: get = (...a) => fetch(...a), log = () => {}, waitUntil, now = () => Date.now(), keepHits = 100_000, keepSales = 2000 } = {}) {
  const on = !!(url && key && secret);
  const base = on ? String(url).replace(/\/+$/, '') + '/rest/v1/rpc/' : '';
  const headers = on ? { apikey: key, 'content-type': 'application/json', ...(String(key).startsWith('eyJ') ? { authorization: `Bearer ${key}` } : {}) } : {};
  const rpc = async (fn, body, ms) => {
    const r = await get(base + fn, { method: 'POST', signal: AbortSignal.timeout(ms), headers, body: JSON.stringify({ secret, ...body }) });
    if (!r.ok) { const e = new Error(`ledger ${fn}: ${r.status} ${(await r.text().catch(() => '')).slice(0, 160)}`); e.status = r.status; throw e; }
    return r.json();
  };
  let downUntil = 0, lastError = null, lastWrite = null, dropped = 0;
  const down = () => now() < downUntil;
  const failed = (e) => { const was = down(); downUntil = now() + REST_MS; lastError = { at: new Date(now()).toISOString(), error: String(e?.message || e).slice(0, 200) }; if (!was) log('mare_ledger', lastError.error); };
  const hold = (p) => { try { waitUntil?.(p); } catch {} return p; };

  // ---- the node's own copy of the last day
  const mem = { sales: [], hits: [], templates: { day: null, n: 0, by: {} } };
  // a placeholder counted for the UTC day (since 3.86): at most TEMPLATE_KEYS names, the rest under "other"
  const template = (q) => {
    const day = dayOf(now()), t = mem.templates;
    if (t.day !== day) { t.day = day; t.n = 0; t.by = {}; }
    const k = placeholderKey(q), key = k in t.by || Object.keys(t.by).filter((x) => x !== 'other').length < TEMPLATE_KEYS ? k : 'other';
    t.n++; t.by[key] = (t.by[key] || 0) + 1;
  };
  const prune = () => {
    const cut = now() - DAYMS;
    let i = 0; while (i < mem.hits.length && Date.parse(mem.hits[i].ts) < cut) i++;
    if (i) mem.hits.splice(0, i);
    if (mem.hits.length > keepHits) mem.hits.splice(0, mem.hits.length - keepHits);
  };

  // ---- what waits to be written goes out together, behind the answers
  const queue = { sales: [], hits: [], outcomes: [] };
  const waiting = () => queue.sales.length + queue.hits.length + queue.outcomes.length;
  let flushing = null, timer = null;
  const schedule = (ms) => { if (!on || timer) return; timer = setTimeout(() => { timer = null; flush(); }, ms); timer.unref?.(); };
  // one item the database refuses as such (a bad line, not a bad moment) is let go, so it cannot hold up the rest
  const refused = (e) => e?.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429;
  async function send(list, fn, take) {
    while (list.length) {
      const n = take(list);
      try { await fn(list.slice(0, n)); list.splice(0, n); }
      catch (e) { if (!refused(e)) throw e; log('mare_ledger', `a line was refused and let go: ${String(e.message).slice(0, 160)}`); list.splice(0, n); dropped += n; }
    }
  }
  function flush() {
    if (!on || flushing || down() || !waiting()) return flushing;
    flushing = hold((async () => {
      try {
        await send(queue.sales, ([x]) => x.op === 'put' ? rpc('mare_sale_put', { s: x.row }, WRITE_MS) : rpc('mare_sale_set', { i: x.id, s: x.patch }, WRITE_MS), () => 1);
        await send(queue.hits, (rows) => rpc('mare_via_put', { rows }, WRITE_MS), (l) => Math.min(l.length, 200));
        await send(queue.outcomes, ([o]) => rpc('mare_via_outcome', { o }, WRITE_MS), () => 1);
        lastWrite = new Date(now()).toISOString();
      } catch (e) { failed(e); }
      finally { flushing = null; if (waiting()) schedule(down() ? REST_MS : 1000); }
    })());
    return flushing;
  }
  const soon = (ms = 20) => { if (!on) return; if (!flushing && !timer) schedule(ms); };
  // (since 3.118) who wants to hear of a sale and of what became of it (node/traffic.mjs: purchases per channel); a listener never stops a sale
  const listeners = [];
  // (since 3.125) who counts the walks as they come (node/publishers.mjs): a walk, never a sale
  const hitListeners = [];
  const tell = (what, row) => { for (const f of listeners) { try { f(what, row); } catch {} } };

  return {
    on,
    // a sale: written at once (behind the answer), kept in the node's copy as well; returns the line with its id
    sale(row) {
      const r = { id: row.id || `s${now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, ts: new Date(now()).toISOString(), q: row.q ?? null, amount_cents: Math.round(Number(row.amount_cents) || 0), status: String(row.status || 'unverified'),
        agent_ua_hash: row.agent_ua_hash ?? null, settled_at: row.settled_at ?? null, method: row.method ?? null, tx: row.tx ?? null, payer: row.payer ?? null, network: row.network ?? null,
        // a fair share (since 3.34, node/fair.mjs): its exact amount in millionths of a dollar and its kind; other sales carry neither
        ...(Number.isInteger(row.amount_micro) && row.amount_micro >= 0 ? { amount_micro: row.amount_micro } : {}), ...(row.kind === 'fair' ? { kind: 'fair' } : {}),
        // (since 3.248) a call of the sea itself that paid (a try): known in this node only, so that it never fills the reserve (node/reserve.mjs)
        ...(row.own ? { own: true } : {}) };
      // a receipt handed in before is the same sale: handing it in again delivers again and counts nothing new
      if (r.tx) { const seen = mem.sales.find((x) => x.tx && x.tx.toLowerCase() === r.tx.toLowerCase()); if (seen) return { ...seen, again: true }; }
      mem.sales.unshift(r); if (mem.sales.length > keepSales) mem.sales.length = keepSales;
      tell('sale', r);
      if (on) { queue.sales.push({ op: 'put', row: r.own ? { ...r, own: undefined } : r }); if (queue.sales.length > 1000) { queue.sales.shift(); dropped++; } soon(5); }
      return r;
    },
    onHit(f) { if (typeof f === 'function' && !hitListeners.includes(f)) hitListeners.push(f); return () => { const i = hitListeners.indexOf(f); if (i >= 0) hitListeners.splice(i, 1); }; },
    listen(f) { if (typeof f === 'function' && !listeners.includes(f)) listeners.push(f); return () => { const i = listeners.indexOf(f); if (i >= 0) listeners.splice(i, 1); }; },
    // what became of a sale later (a settlement that took longer than the answer)
    saleSet(id, patch) {
      const x = mem.sales.find((s) => s.id === id); if (x) Object.assign(x, patch);
      tell('set', { ...(x || {}), id, ...patch });
      if (on) { queue.sales.push({ op: 'set', id, patch }); soon(5); }
    },
    // one walk through a /via/ address; never awaited by the one who walks
    hit(row) {
      // kind: walk (through /via/), read (the reader), door (/d/…), go (a pathway's go link), site (/site/<domain> as data), ask (a question to the brain)
      // an unfilled placeholder keeps its line (kind, site and caller still count), but never as a task
      const ph = placeholderQ(row.q); if (ph) template(row.q);
      const h = { ts: new Date(now()).toISOString(), kind: KINDS.has(row.kind) ? row.kind : 'walk', target_domain: row.target_domain ?? null, q: ph ? null : row.q ?? null, ua_hash: row.ua_hash ?? null, token_host: row.token_host ?? null, outcome: row.outcome ?? null, status: Number.isInteger(row.status) ? row.status : null };
      mem.hits.push(h); if (mem.hits.length % 500 === 0) prune();
      for (const f of hitListeners) { try { f(h); } catch {} }
      if (on) { queue.hits.push(h); if (queue.hits.length > 5000) { queue.hits.splice(0, queue.hits.length - 5000); dropped++; } if (queue.hits.length >= 200) soon(5); else soon(1000); }
    },
    // the agent says how the place it walked to worked: the newest walk of that caller to that site of the last day
    // (the site by its registrable name: a door kept as x.wikipedia.org is walked as en.wikipedia.org)
    outcome({ ua_hashes, target_domain, outcome }) {
      const hs = (ua_hashes || []).filter(Boolean); if (!hs.length || !target_domain || !/^(worked|failed)$/.test(outcome)) return;
      const cut = now() - DAYMS;
      for (let i = mem.hits.length - 1; i >= 0; i--) { const h = mem.hits[i]; if (Date.parse(h.ts) < cut) break; if (!h.outcome && h.target_domain === target_domain && hs.includes(h.ua_hash)) { h.outcome = outcome; break; } }
      if (on) { queue.outcomes.push({ ua_hashes: hs, target_domain, outcome }); if (queue.outcomes.length > 2000) queue.outcomes.shift(); soon(1000); }
    },
    async treasury() {
      if (on && !down()) { try { await flush(); return { ...(await rpc('mare_treasury', {}, READ_MS)), source: 'database' }; } catch (e) { failed(e); } }
      return { ...summarize(mem.sales, now()), source: on ? 'this node: the database did not answer, so these are only the sales since the node started' : 'this node (no database): the sales since the node started' };
    },
    // what became of some sales, by id: the node's own copy first, then the database (mare_sale_get, supabase/fair-3.34.sql);
    // a database without that function, or one that does not answer, gives nothing and changes nothing
    async saleStatuses(ids) {
      const want = [...new Set((ids || []).filter((x) => typeof x === 'string' && /^[a-z0-9]{6,40}$/.test(x)))].slice(0, 200), out = {};
      for (const id of want) { const x = mem.sales.find((s) => s.id === id); if (x) out[id] = { status: x.status, tx: x.tx || null, payer: x.payer || null, settled_at: x.settled_at || null }; }
      const rest = want.filter((id) => !out[id]);
      if (rest.length && on && !down()) { try { for (const r of (await rpc('mare_sale_get', { ids: rest }, READ_MS)) || []) if (r?.id && rest.includes(r.id)) out[r.id] = { status: String(r.status || ''), tx: r.tx || null, payer: r.payer || null, settled_at: r.settled_at || null }; } catch (e) { if (!refused(e)) failed(e); } }
      return out;
    },
    async pulse() {
      prune();
      if (on && !down()) { try { await flush(); return { ...(await rpc('mare_pulse', {}, READ_MS)), source: 'database' }; } catch (e) { failed(e); } }
      return { ...pulseOf(mem.hits, mem.sales, now()), source: on ? 'this node: the database did not answer, so these are only the walks since the node started' : 'this node (no database): the walks since the node started' };
    },
    // the unfilled placeholders of the UTC day, since the node started (since 3.86); null on a new day before the first
    templates() { const t = mem.templates; return t.day === dayOf(now()) && t.n ? { day: t.day, n: t.n, by: { ...t.by } } : null; },
    // everything that waits goes out now (the end of a run, the proofs)
    async settle() { for (let i = 0; i < 6 && on && waiting() && !down(); i++) { if (timer) { clearTimeout(timer); timer = null; } await (flushing || flush()); } return waiting(); },
    state() { return { on, resting: down(), waiting: waiting(), dropped, lastWrite, lastError, kept: { sales: mem.sales.length, hits: mem.hits.length } }; },
    mem,
  };
}
