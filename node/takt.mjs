// Mare Liberum · the Takt (since 3.248): the one unit of the tariff, and how much of it agents used today. Counted and shown, not charged.
// On 18 December 2026 the sea had nine ways to count a purchase (paths, pages, pulls, probe calls, seats, packs, a share, a fee, a term) and
// 46 prices. From now on one unit stands for all of them: 1 Takt = 0.001 USD.
//   passage   one Takt for a minute in which a key or an MCP session got at least one usable answer, with up to ten light calls in it
//             (the shared brain, the sonar, the search, the reader, the index); every further ten begun count as one minute more. The first
//             ten of a day are free, and nobody pays for more than 50 a day or 1,000 a month
//   freight   what is bought by the piece stands outside that cap: a page past the free hundred 1, a check 10, a pack 50
//   nothing   an empty answer, an error and "nothing new" cost nothing
// The switch is MARE_TAKT: off (nothing is counted), count (the default: counted and shown), on. This release has no code that charges a
// minute, so "on" counts and shows exactly as "count" does, and GET /takt says so: the switch can never claim more than the node does.
// Who is counted: a caller with a key the sea knows, or with a session id this node signed, and only one that may count (node/core.mjs: not
// the sea itself, its house agent, a crawler, a program that only checks a directory, a registry or a person in a browser).
// Kept: who was here stands in memory for the UTC day under a salted hash; only the sums of a day are written. A restart forgets who was here,
// so the numbers are a floor. No key, no address, no question. A leaf: it imports the frame of a page and nothing else.
import { createHash, randomBytes } from 'node:crypto';
import { page, esc } from './pages.mjs';

export const TAKT = Object.freeze({ path: '/takt', data: '/takt.json', header: 'x-mare-takt', usd: 0.001, callsPerMinute: 10, freeDay: 10, capDay: 50, capMonth: 1000, key: 'takt:days', keepDays: 400, names: 100_000, flushMs: 3000,
  freight: Object.freeze([['a page of the reader past the free 100 a day', 1], ['a check of a site, a price check, a single route', 10], ['a site read for one question (pack)', 50]]) });
export const taktMode = (v = process.env.MARE_TAKT) => { const m = String(v ?? '').trim().toLowerCase(); return m === 'off' || m === 'on' ? m : 'count'; };

// (since 3.262) the list names ten and fifty Takte, and a key with bought calls has always been asked for one: both are true, and only one was said
const FREIGHT_IS = 'This is the price of one piece paid by itself. With credit you bought, each of these takes one call, whatever the door.';
// the doors whose answers are the passage; what is sold by the piece (route, check, deal, pack, x402) is freight and not counted here
const LIGHT = /^\/(?:brain|think|reef|ask|decide|doors|find|search|sonar|ways|reach|read|r|pull|site|searx|s|extract|places|paths|mcp|v[12]\/(?:scrape|search)|res\/v1|api\/(?:r|find|search|think|brain|v1\/(?:sonar|search|discover|context|research)))(?:[/.]|$)/;
export const isLight = (path) => LIGHT.test(String(path || '')) && !/^\/pull\/(?:plan|contract)/.test(path);
const LISTS = ['paths', 'places', 'results', 'items', 'entries', 'agents', 'ways', 'hits', 'data', 'organic', 'sites', 'web'];
// an answer with nothing in it: no words, NO_REPLY, an error, or lists that are all empty
const emptyDoc = (j) => { if (!j || typeof j !== 'object') return !j; if (Array.isArray(j)) return !j.length; if (j.error) return true; const l = LISTS.filter((k) => Array.isArray(j[k])); return l.length > 0 && l.every((k) => !j[k].length); };
const emptyText = (t) => { const s = String(t ?? '').trim(); if (!s || /^(?:NO_REPLY$|error:)/i.test(s)) return true; if (/^[{[]/.test(s)) { try { return emptyDoc(JSON.parse(s)); } catch {} } return false; };
// how many usable answers stand in one HTTP answer: 0 or 1 at a door, one for each tool call that brought something over MCP
export function usableIn({ path, method = 'GET', status, text }) {
  if (status !== 200 || method === 'HEAD' || !isLight(path)) return 0;
  if (!/^\/mcp(?:\/|$)/.test(path)) return emptyText(text) ? 0 : 1;
  if (method !== 'POST') return 0;
  const docs = []; for (const part of /^\s*(?:event|data|id|retry|:)/.test(text) ? String(text).split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5)) : [text]) { try { const j = JSON.parse(part); docs.push(...(Array.isArray(j) ? j : [j])); } catch {} }
  return docs.filter((d) => Array.isArray(d?.result?.content) && !d.result.isError && !(d.result.structuredContent ? emptyDoc(d.result.structuredContent) : d.result.content.every((c) => c.type === 'text' && emptyText(c.text)))).length;
}
// the Takte of a day from its active minutes
export const takteOf = (minutes) => Math.min(TAKT.capDay, Math.max(0, minutes - TAKT.freeDay));

const num = (v) => Number(v) || 0, dayOf = (t) => new Date(t).toISOString().slice(0, 10);
export function createTakt({ kv, now = () => Date.now(), mode = taktMode(), timer = (f, ms) => { const t = setTimeout(f, ms); t.unref?.(); return t; } } = {}) {
  const salt = randomBytes(16).toString('hex');
  let cur = '', who = new Map(), pend = {}, chain = Promise.resolve(), due = null;
  const roll = () => { const d = dayOf(now()); if (d !== cur) { cur = d; who = new Map(); } return d; };
  const idOf = (w) => createHash('sha256').update(`${salt}|${cur}|${w}`).digest('hex').slice(0, 24);
  const bump = (d, add) => { const b = (pend[d] ||= {}); for (const [k, v] of Object.entries(add)) b[k] = num(b[k]) + v; if (!due) due = timer(() => { due = null; flush(); }, TAKT.flushMs); };
  const flush = () => (chain = chain.then(async () => {
    const p = pend; pend = {}; if (!Object.keys(p).length) return;
    try {
      const old = await kv.get(TAKT.key), book = old && typeof old === 'object' && !Array.isArray(old) ? { ...old } : {};
      for (const [d, b] of Object.entries(p)) { const x = { ...book[d] }; for (const [k, v] of Object.entries(b)) x[k] = num(x[k]) + v; book[d] = x; }
      await kv.set(TAKT.key, Object.fromEntries(Object.entries(book).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, TAKT.keepDays)), TAKT.keepDays * 86400);
    } catch { for (const [d, b] of Object.entries(p)) { const x = (pend[d] ||= {}); for (const [k, v] of Object.entries(b)) x[k] = num(x[k]) + v; } }
  }));
  const state = (x) => ({ minutes: x?.units || 0, takte: takteOf(x?.units || 0), cap: TAKT.capDay });
  return {
    mode, flush,
    has(w) { roll(); return who.has(idOf(w)); },
    // n usable answers for a caller in this minute → its day so far. A minute counts once; the eleventh call in it begins another
    note(w, n = 1, kind = 'key') {
      if (mode === 'off' || !w) return null; const d = roll(), id = idOf(w); let x = who.get(id);
      if (!x) { if (who.size >= TAKT.names) return null; x = { m: -1, n: 0, units: 0 }; who.set(id, x); }
      if (n > 0) {
        const m = Math.floor(now() / 60_000), had = x.units; if (x.m !== m) { x.m = m; x.n = 0; }
        const before = Math.ceil(x.n / TAKT.callsPerMinute); x.n += n; x.units += Math.ceil(x.n / TAKT.callsPerMinute) - before;
        const minutes = x.units - had, takte = takteOf(x.units) - takteOf(had); bump(d, { calls: n, ...(minutes ? { minutes } : {}), ...(takte ? { takte } : {}), ...(had ? {} : { callers: 1, [`by_${kind}`]: 1 }) });
      }
      return state(x);
    },
    look(w) { if (mode === 'off' || !w) return null; roll(); return state(who.get(idOf(w))); },
    async read() {
      await flush(); const book = (await kv.get(TAKT.key).catch(() => null)) || {}, t = now();
      const one = (d) => { const b = book[d] || {}; return { day: d, callers: num(b.callers), with_a_key: num(b.by_key), mcp_sessions: num(b.by_session), usable_answers: num(b.calls), active_minutes: num(b.minutes), takte: num(b.takte), would_have_cost_usd: Number((num(b.takte) * TAKT.usd).toFixed(3)), charged_usd: 0 }; };
      return { today: one(dayOf(t)), yesterday: one(dayOf(t - 86_400_000)) };
    },
  };
}
export const taktHeader = (s) => (s ? `${s.takte}/${s.cap}` : null);

const NOTHING = 'Nothing is charged by the minute at the moment: the minutes are counted and shown.';
// (since 3.256) what is said about charging has one source, the law of the book (node/taktbook.mjs): until 3.255 this page would have gone on saying
// "nothing is charged" on the first day a minute was
export const CHARGING = Object.freeze({ canary: 'Minutes past the free ones are charged to those who said yes themselves, from credit they bought before; to everybody else they are counted and shown.', live: 'Minutes past the free ones are charged to those who said yes, from credit they bought before; to everybody else they are counted and shown.' });
export const chargingNow = (law) => CHARGING[law?.state] || NOTHING;
// the tariff and the count as data; offers: [{ id, name, price, takte, benefit }] from the shop, so a price stands in one place
export const taktDoc = (base, { mode, days, offers = [], law = null, mine = null, version = null }) => ({
  what: 'the tariff of Mare Liberum in one unit: 1 Takt = 0.001 USD', charged: !!CHARGING[law?.state], now: chargingNow(law), ...(version ? { price_version: version } : {}), switch: mode,
  ...((mode === 'on' || mode === 'canary') && !CHARGING[law?.state] ? { switch_note: `the switch stands on "${mode}", and nobody is charged yet: ${law?.why || 'the book of the tariff is not open'}` } : mode === 'off' ? { switch_note: 'the count is switched off on this node' } : {}),
  unit: { name: 'Takt', usd: TAKT.usd },
  passage: { one_takt: `a minute in which a key or an MCP session got at least one usable answer, with up to ${TAKT.callsPerMinute} light calls in it (the shared brain, the sonar, the search, the reader, the index); every further ${TAKT.callsPerMinute} begun count as one minute more`, free_a_day: TAKT.freeDay, at_most_a_day: TAKT.capDay, at_most_a_month: TAKT.capMonth, costs_nothing: 'an empty answer, an error and "nothing new"', month: 'the count here sees one day at a time (who was here is forgotten at 00:00 UTC), so the cap of a month is part of the tariff and not of these numbers' },
  freight: TAKT.freight.map(([what, takte]) => ({ what, takte, usd: Number((takte * TAKT.usd).toFixed(3)) })), freight_is: FREIGHT_IS,
  offers, today: days.today, yesterday: days.yesterday,
  counted: 'callers with a key the sea knows, or with a session id this node signed. Never the sea itself, its tests and house agent, crawlers, programs that only check a directory, registries or people in a browser. A floor: a restart of the node forgets who was here',
  your_own: `every answer to a call with your key carries ${TAKT.header}: <Takte today after the free ${TAKT.freeDay}>/<the most a day>; an answer without a key carries none`,
  before_it_charges: 'Minutes are charged only after seven days of counting, and only after a notice on this page and in /prices.json. Credit bought before that day keeps one unit a page and one a call; running contracts stay as they are.',
  prices: `${base}/prices.json`, page: `${base}${TAKT.path}`,
  // (since 3.250) what the switch really does today, what was taken from whom, and how to say yes or no (node/taktbook.mjs)
  ...(law ? { law, say_yes: { method: 'POST', url: `${base}${TAKT.path}`, body: { join: true }, with: 'a key that holds bought credit', then: 'its minutes past the free ten of a day cost one unit of that credit each, never more than the cap', undo: { body: { leave: true }, works: 'at once' } }, ...(mine ? { yours: mine } : {}) } : {}),
});
export function taktPage(base, doc) {
  const n = (x) => Number(x).toLocaleString('en-US'), usd = (x) => `${Number(x).toFixed(3)} USD`, row = (cells) => `<tr>${cells.map((c, i) => `<td${i ? ' class="n"' : ''}>${c}</td>`).join('')}</tr>`;
  const t = doc.today, y = doc.yesterday;
  return page(base, TAKT.path, 'One unit, one cap: the tariff of Mare Liberum in Takte', `1 Takt = 0.001 USD. A minute in which your agent got something costs one Takt, ten a day are free, never more than ${TAKT.capDay} a day. ${doc.now}`.slice(0, 300),
    `<h1>One unit, one cap</h1>
<p class="lead">1 Takt = 0.001 USD. <b>${esc(doc.now)}</b></p>
${doc.switch_note ? `<p>${esc(doc.switch_note)}</p>` : ''}
<h2 id="passage">Time: what a minute costs</h2>
<ul><li>One Takt for a minute in which your agent got at least one usable answer, with up to ${TAKT.callsPerMinute} light calls in it: the shared brain, the sonar, the search, the reader, the index. Every further ${TAKT.callsPerMinute} begun count as one minute more.</li>
<li>The first ${TAKT.freeDay} Takte of a day are free.</li><li>Never more than ${TAKT.capDay} Takte a day (${usd(TAKT.capDay * TAKT.usd)}) or ${n(TAKT.capMonth)} a month (${usd(TAKT.capMonth * TAKT.usd)}), however long it works.</li>
<li>An empty answer, an error and "nothing new" cost nothing.</li></ul>
<h2 id="freight">Quantity: what is bought by the piece</h2>
<p>${esc(FREIGHT_IS)}</p>
<table><thead><tr><th>What</th><th>Takte</th><th>USD</th></tr></thead><tbody>${doc.freight.map((f) => row([esc(f.what), n(f.takte), usd(f.usd)])).join('')}</tbody></table>
<h2 id="count">Counted today and yesterday</h2>
<table><thead><tr><th></th><th>Today (${esc(t.day)}, UTC)</th><th>Yesterday (${esc(y.day)})</th></tr></thead><tbody>
${[['Callers with at least one usable answer', 'callers'], ['Active minutes', 'active_minutes'], [`Takte after the free ${TAKT.freeDay} and under the cap`, 'takte']].map(([w, k]) => row([esc(w), n(t[k]), n(y[k])])).join('')}${row(['What they would have cost', usd(t.would_have_cost_usd), usd(y.would_have_cost_usd)])}${row(['What was charged', usd(doc.law?.today?.taken_from_credit_usd || 0), usd(doc.law?.yesterday?.taken_from_credit_usd || 0)])}</tbody></table>
<p><small>Counted: ${esc(doc.counted)}.</small></p>
<h2 id="offers">What you can buy today</h2>
<table><thead><tr><th>Offer</th><th>Price</th><th>Takte in it</th></tr></thead><tbody>${doc.offers.map((o) => row([`<b>${esc(o.name)}</b><br><small>${esc(o.benefit)}</small>`, esc(o.price), o.takte ? n(o.takte) : '—'])).join('')}</tbody></table>
<p>${esc(doc.before_it_charges)}</p>${doc.law ? `
<h2 id="yes">Nobody pays who did not say yes</h2><p>Today: <b>${esc(doc.law.why)}</b>. ${n(doc.law.said_yes)} said yes. Taken from credit bought before: ${usd(doc.law.today.taken_from_credit_usd)} today, ${usd(doc.law.yesterday.taken_from_credit_usd)} yesterday.</p>
<p>Saying yes and taking it back is one call each, with the key that holds the credit: <code>POST ${TAKT.path} {"join": true}</code> and <code>{"leave": true}</code>. All keys cut from one credit (<a href="/mandate">/mandate</a>) share one free ten, one cap a day and one a month.</p>` : ''}
<p>For agents: ${esc(doc.your_own).replace(TAKT.header, `<code>${TAKT.header}</code>`)}. The same as data: <a href="${TAKT.data}">${TAKT.data}</a> · <a href="/pricing">all prices</a></p>`);
}
