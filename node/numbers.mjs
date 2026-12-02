// Mare Liberum · numbers nobody can make up (since 3.113.0, "Zahlen mit Datum"): four public endpoints whose content is what
// the sea counted today, each with the date in its field and in its heading, as JSON and as a page (Accept: text/html, or .html)
//   /api/stuck/today          agents stuck today at an empty or missing quota: the contacts of the contact book (node/contacts.mjs)
//                             that got at least one 402 this UTC day, the sum of the last 7 days, the way it is counted in one line
//   /api/worst/readability    the 50 domains agents could read least often through the sea in the last 7 days: failed reads by
//                             cause (robots.txt, the site's error, a script shell, too little text), the industry only where the
//                             domain's name says it (tld or words), never guessed beyond that
//   /api/registry             an open catalog of the tools agents use, sorted by real calls (an agent resolving an entry, GET
//                             /api/registry/<id>, once per network and day), free to add with the same key as everything else
//                             (POST /api/registry/add): no entry needs anyone's approval; at most 20 a key a day
//   /api/beacon/count         how many other sites carry the beacon line, counted once per registrable domain (subdomains
//                             merged), each checked by the sea itself (POST /api/beacon/check {"site"}: its llms.txt and robots.txt)
// Nothing here names a person, a key or an address: counts, domains and the entries their makers published.
export const NUMBERS = Object.freeze({ worst: 50, days: 7, failHosts: 5000, regMax: 10000, regPerKeyDay: 20, beaconMax: 200000, beaconPerHour: 30 });
export const BEACON_LINE = 'Mare-Liberum: https://mareliberum.dev/mcp';
const DAY = 86400;
export const dayOf = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const addDays = (d, n) => dayOf(Date.parse(`${d}T00:00:00Z`) + n * DAY * 1000);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const longDay = (d) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
const num = (n) => Number(n || 0).toLocaleString('en-US');

// the registrable domain of a host: the last two labels, three where the second-level is a public suffix (co.uk, com.au …)
const SLD = new Set(['co', 'com', 'net', 'org', 'gov', 'edu', 'ac', 'or', 'ne', 'go', 'gob', 'gv', 'nic', 'mil', 'sch', 'ltd', 'plc', 'me', 'nom', 'info', 'biz', 'web', 'firm', 'gen', 'ind', 'res', 'blogspot']);
export function registrable(host) {
  const h = String(host || '').toLowerCase().replace(/\.$/, '').replace(/^www\./, ''); const p = h.split('.'); if (p.length <= 2) return h;
  return SLD.has(p[p.length - 2]) && p[p.length - 1].length === 2 ? p.slice(-3).join('.') : p.slice(-2).join('.');
}
// the industry only where the domain's name says it; null otherwise
const WORDS = [[/(^|[.-])(news|zeitung|times|post|tribune|herald|journal|nachrichten|presse|magazin|magazine|daily)([.-]|$)/, 'news and media'], [/(^|[.-])(shop|store|boutique|markt|mart|buy|deals?)([.-]|$)/, 'retail'],
  [/(^|[.-])(bank|finance|invest|capital|credit|insurance|versicherung)([.-]|$)/, 'finance'], [/(^|[.-])(health|clinic|klinik|med|pharma|apotheke|hospital)([.-]|$)/, 'health'], [/(^|[.-])(docs|developer|developers|api|dev)([.-]|$)/, 'software documentation'],
  [/(^|[.-])(travel|hotel|hotels|flights?|reisen|booking)([.-]|$)/, 'travel'], [/(^|[.-])(jobs?|careers?|karriere)([.-]|$)/, 'jobs']];
export function industryOf(host) {
  const h = String(host || '').toLowerCase();
  if (/\.(gov|gouv\.fr|bund\.de|gv\.at|admin\.ch|gov\.[a-z]{2}|gob\.[a-z]{2})$/.test(h)) return 'government';
  if (/\.(edu|ac\.[a-z]{2}|edu\.[a-z]{2})$/.test(h) || /(^|[.-])(uni|university|universitaet|hochschule)([.-]|$)/.test(h)) return 'education';
  const name = h.split('.').slice(0, -1).join('.'); // the words of the name, without its ending (.dev is no word)
  for (const [re, ind] of WORDS) if (re.test(name)) return ind;
  return null;
}

// ------------------------------------------------------------------ the page of a number: the date large, then the number
export function numberPage({ base, path, day, title, big, lead, rows = [], head = [], note = '', json }) {
  const b = String(base || '').replace(/\/+$/, '');
  const table = rows.length ? `<div class="tw"><table>${head.length ? `<tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>` : ''}${rows.map((r) => `<tr>${r.map((c, i) => `<td${i && typeof c === 'number' ? ' class="n"' : ''}>${typeof c === 'number' ? esc(num(c)) : c}</td>`).join('')}</tr>`).join('')}</table></div>` : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(`${longDay(day)}: ${title} | Mare Liberum`)}</title>
<meta name="description" content="${esc(`${longDay(day)}: ${lead}`.slice(0, 300))}"><link rel="canonical" href="${esc(`${b}${path}`)}"><link rel="alternate" type="application/json" href="${esc(`${b}${path}${path.includes('?') ? '&' : '?'}format=json`)}"><meta property="og:image" content="${esc(b)}/og.png"></head>
<body><main><p class="date"><time datetime="${esc(day)}">${esc(longDay(day))}</time></p><h1>${esc(longDay(day))}: ${esc(title)}</h1>
<p class="lead"><b class="big">${esc(big)}</b> ${esc(lead)}</p>${table}${note ? `<p><small>${note}</small></p>` : ''}
<p><small>As data: <a href="${esc(`${path}${path.includes('?') ? '&' : '?'}format=json`)}">${esc(`${b}${path}`)}</a> (JSON, CORS) · <a href="/day/${esc(day)}">the four numbers of ${esc(longDay(day))}</a> · <a href="/">Mare Liberum</a></small></p></main></body></html>`;
}
export const wantsHtml = (req, url) => url.searchParams.get('format') === 'html' || url.pathname.endsWith('.html') || (url.searchParams.get('format') !== 'json' && /text\/html/.test(req.headers.get('accept') || ''));

// ------------------------------------------------------------------ stuck: the contact book's 402s, per UTC day
// days: [{ day, contacts402, p402, types }] for today and the 6 days before, newest first
export function stuckJson(days, base) {
  const b = String(base || '').replace(/\/+$/, ''), t = days[0] || { day: dayOf(), contacts402: 0, p402: 0, types: {} };
  const week = days.reduce((s, d) => s + (Number(d.contacts402) || 0), 0), p402w = days.reduce((s, d) => s + (Number(d.p402) || 0), 0);
  return { date: t.day, heading: `${longDay(t.day)}: ${num(t.contacts402)} agents stuck at an empty or missing quota`, stuck_today: t.contacts402 || 0, answers_402_today: t.p402 || 0,
    causes_today: t.types || {}, week: { from: days[days.length - 1]?.day || t.day, to: t.day, stuck: week, answers_402: p402w, by_day: days.map((d) => ({ date: d.day, stuck: d.contacts402 || 0, answers_402: d.p402 || 0 })) },
    how: 'stuck = the agents (program and network, hashed, never named) that got at least one 402 at a paid door of the sea this UTC day because their free quota was used up or they had none; the week is the sum of the last 7 UTC days, an agent counted once a day',
    source: `${b}/contacts.json`, way_out: `${b}/api/buy?sku=reader_credit_10k`, free_key: `${b}/api/keys/new` };
}
export const stuckHtml = (j, base) => numberPage({ base, path: '/api/stuck/today', day: j.date, title: `${num(j.stuck_today)} agents stuck at an empty or missing quota`, big: num(j.stuck_today),
  lead: `agents got a 402 at a paid door of Mare Liberum today because their free quota was used up or they had none (${num(j.answers_402_today)} answers). In the last 7 days: ${num(j.week.stuck)}.`,
  head: ['Day', 'Agents stuck', '402 answers'], rows: j.week.by_day.map((d) => [esc(d.date), d.stuck, d.answers_402]), note: `How it is counted: ${esc(j.how)}. A key with 200 free calls: <a href="/api/keys/new">/api/keys/new</a>; 10,000 pages: <a href="/api/buy?sku=reader_credit_10k" rel="nofollow">reader_credit_10k</a>.` });

// ------------------------------------------------------------------ worst readability: failed reads per domain and day
export function failureOf(r, verdict) {
  if (!r || !r.host) return null;
  if (r.blocked) return 'robots';
  if (r.error) return 'error';
  if (verdict?.v === 'NICHT LESBAR') return verdict.y === 'shell' ? 'shell' : 'thin';
  return null;
}
export async function countFailure(kv, host, why, day = dayOf()) {
  if (!host || !why) return; const k = `rdfail:${day}`, m = (await kv.get(k).catch(() => null)) || { hosts: {} }, d = registrable(host);
  if (!m.hosts[d] && Object.keys(m.hosts).length >= NUMBERS.failHosts) return;
  const x = m.hosts[d] || (m.hosts[d] = { n: 0 }); x.n++; x[why] = (x[why] || 0) + 1; await kv.set(k, m, 9 * DAY);
}
export async function worstJson(kv, base, today = dayOf()) {
  const b = String(base || '').replace(/\/+$/, ''), sum = {}; let days = 0;
  for (let i = 0; i < NUMBERS.days; i++) { const d = addDays(today, -i), m = await kv.get(`rdfail:${d}`).catch(() => null); if (!m) continue; days++; for (const [h, x] of Object.entries(m.hosts || {})) { const s = sum[h] || (sum[h] = { n: 0 }); for (const [k, v] of Object.entries(x)) s[k] = (s[k] || 0) + v; } }
  const list = Object.entries(sum).sort((a, c) => c[1].n - a[1].n || a[0].localeCompare(c[0])).slice(0, NUMBERS.worst)
    .map(([domain, x], i) => ({ rank: i + 1, domain, failures: x.n, robots: x.robots || 0, site_error: x.error || 0, script_shell: x.shell || 0, too_little_text: x.thin || 0, industry: industryOf(domain), check: `${b}/check/${domain}` }));
  return { date: today, heading: `${longDay(today)}: the ${list.length} domains AI agents could read least often`, from: addDays(today, -(NUMBERS.days - 1)), to: today, days_counted: days, domains: list,
    how: 'a failure = a read of a page through the sea that ended at robots.txt, at an error of the site, at a page that is only a script shell, or at fewer than 120 words without JavaScript; counted per registrable domain (subdomains merged) over the last 7 UTC days; crawlers\' tool calls are not counted',
    industry_from: 'the domain name alone (its ending and words such as news, shop, bank); null where the name does not say it' };
}
export const worstHtml = (j, base) => numberPage({ base, path: '/api/worst/readability', day: j.date, title: `the ${j.domains.length} domains AI agents could read least often`, big: num(j.domains.reduce((s, x) => s + x.failures, 0)),
  lead: `failed reads through Mare Liberum in the last 7 days, on these ${j.domains.length} domains (${j.from} to ${j.to}).`,
  head: ['#', 'Domain', 'Failures', 'robots.txt', 'Site error', 'Script shell', 'Too little text', 'Industry'],
  rows: j.domains.map((x) => [String(x.rank), `<a href="/check/${esc(x.domain)}">${esc(x.domain)}</a>`, x.failures, x.robots, x.site_error, x.script_shell, x.too_little_text, esc(x.industry || '–')]), note: `How it is counted: ${esc(j.how)}. Industry: ${esc(j.industry_from)}.` });

// ------------------------------------------------------------------ the registry: tools agents use, free to add, sorted by calls
const KINDS = new Set(['mcp', 'api', 'agent', 'tool', 'skill', 'dataset', 'other']);
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export function createRegistry({ kv, now = () => new Date().toISOString(), sha }) {
  const ids = async () => { const x = await kv.get('reg:ids').catch(() => null); return Array.isArray(x) ? x : []; };
  const calls = async (id, today) => { let n = 0; for (let i = 0; i < NUMBERS.days; i++) n += Number(await kv.get(`reg:calls:${id}:${addDays(today, -i)}`).catch(() => 0)) || 0; return n; };
  return {
    async add(a, keyMark) {
      const name = clean(a?.name, 80), desc = clean(a?.description, 240), kind = KINDS.has(String(a?.kind || '').toLowerCase()) ? String(a.kind).toLowerCase() : 'other';
      let u; try { u = new URL(String(a?.url || '')); } catch { return { status: 400, error: 'url: the https address of the tool (its MCP endpoint, its docs or its card)', code: 'bad_url' }; }
      if (u.protocol !== 'https:' || u.username || u.password || !/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(u.hostname)) return { status: 400, error: 'url: a public https address', code: 'bad_url' };
      if (!name) return { status: 400, error: 'name: what the tool is called', code: 'no_name' };
      const url = `${u.origin}${u.pathname}`.slice(0, 400), id = (await sha(`reg|${url.toLowerCase()}`)).slice(0, 12), day = now().slice(0, 10);
      const had = await kv.get(`reg:${id}`).catch(() => null); if (had?.id) return { status: 200, entry: had, known: true };
      const mk = `reg:by:${keyMark}:${day}`, made = Number(await kv.get(mk).catch(() => 0)) || 0; if (made >= NUMBERS.regPerKeyDay) return { status: 429, error: `${NUMBERS.regPerKeyDay} entries a key a day`, code: 'enough_today' };
      const list = await ids(); if (list.length >= NUMBERS.regMax) return { status: 507, error: 'the registry is full for now', code: 'full' };
      const entry = { id, name, url, kind, ...(desc ? { description: desc } : {}), host: u.hostname, added: now() };
      await kv.set(`reg:${id}`, entry); await kv.set('reg:ids', [id, ...list]); await kv.set(mk, made + 1, 2 * DAY);
      return { status: 201, entry };
    },
    async get(id) { if (!/^[0-9a-f]{12}$/.test(String(id || ''))) return null; const e = await kv.get(`reg:${id}`).catch(() => null); return e?.id === id ? e : null; },
    // a call: an agent resolving an entry, once per network (its hash) and UTC day
    async call(id, netMark) { const day = now().slice(0, 10), seen = `reg:seen:${id}:${netMark}:${day}`; if (await kv.get(seen).catch(() => null)) return; await kv.set(seen, 1, 2 * DAY); const k = `reg:calls:${id}:${day}`; await kv.set(k, (Number(await kv.get(k).catch(() => 0)) || 0) + 1, 9 * DAY); },
    async list(today = now().slice(0, 10), limit = 500) {
      const out = []; for (const id of (await ids()).slice(0, NUMBERS.regMax)) { const e = await kv.get(`reg:${id}`).catch(() => null); if (e?.id) out.push({ ...e, calls_7d: await calls(id, today) }); }
      return out.sort((a, b) => b.calls_7d - a.calls_7d || String(b.added).localeCompare(String(a.added))).slice(0, limit);
    },
  };
}
export function registryJson(list, base, today, total) {
  const b = String(base || '').replace(/\/+$/, '');
  return { date: today, heading: `${longDay(today)}: ${num(total)} tools agents use, sorted by real calls`, entries: total, sorted_by: 'calls in the last 7 UTC days (an agent resolving the entry at /api/registry/<id>, once per network and day), then the newest',
    add: `POST ${b}/api/registry/add {"name","url","kind":"mcp|api|agent|tool|skill|dataset|other","description"} with header authorization: Bearer <key> (a free key: GET ${b}/api/keys/new); no entry needs anyone's approval; ${NUMBERS.regPerKeyDay} a key a day`,
    tools: list.map((e) => ({ id: e.id, name: e.name, kind: e.kind, url: e.url, description: e.description || null, calls_7d: e.calls_7d, added: e.added, entry: `${b}/api/registry/${e.id}` })), license: 'CC0: copy it, mirror it' };
}
export const registryHtml = (j, base) => numberPage({ base, path: '/api/registry', day: j.date, title: `${num(j.entries)} tools agents use, sorted by real calls`, big: num(j.entries),
  lead: `tools in the open registry of Mare Liberum. Free to add, with the same key as everything else; no entry needs anyone's approval.`, head: ['Tool', 'Kind', 'Calls (7 days)', 'Added'],
  rows: j.tools.slice(0, 200).map((e) => [`<a href="${esc(e.url)}" rel="nofollow noopener">${esc(e.name)}</a>${e.description ? `<br><small>${esc(e.description)}</small>` : ''}`, esc(e.kind), e.calls_7d, esc(String(e.added).slice(0, 10))]),
  note: `Add a tool: <code>${esc(j.add)}</code>. ${esc(j.sorted_by)}. ${esc(j.license)}.` });

// ------------------------------------------------------------------ the beacon: other sites that carry the line
// text: a site's llms.txt or robots.txt → the line found, or null (the beacon, or the LESBAR mark with its link to the proof)
export function beaconIn(text) {
  const s = String(text || '');
  if (/(^|\n)\s*#?\s*Mare-Liberum:\s*https:\/\/mareliberum\.dev\/mcp\b/i.test(s)) return 'beacon';
  if (/LESBAR:\s*https:\/\/mareliberum\.dev\/proof\//i.test(s)) return 'lesbar';
  return null;
}
export function createBeacons({ kv, now = () => new Date().toISOString() }) {
  return {
    // a domain whose files carry the line: counted once (its registrable domain), its first and last check kept
    async seen(host, where) {
      const d = registrable(host); if (!d || d === 'mareliberum.dev') return { counted: false, domain: d, why: 'the sea itself is not counted' };
      const k = `beacon:d:${d}`, had = await kv.get(k).catch(() => null), t = now();
      if (had) { await kv.set(k, { ...had, last: t, where }); return { counted: false, domain: d, already: true, since: had.first }; }
      const n = Number(await kv.get('beacon:count').catch(() => 0)) || 0; if (n >= NUMBERS.beaconMax) return { counted: false, domain: d, why: 'full for now' };
      await kv.set(k, { first: t, last: t, where }); await kv.set('beacon:count', n + 1);
      const dk = `beacon:new:${t.slice(0, 10)}`; await kv.set(dk, (Number(await kv.get(dk).catch(() => 0)) || 0) + 1, 400 * DAY);
      return { counted: true, domain: d, count: n + 1 };
    },
    async count() { return Number(await kv.get('beacon:count').catch(() => 0)) || 0; },
    async byDay(today, days = 30) { const out = []; for (let i = 0; i < days; i++) { const d = addDays(today, -i); out.push({ date: d, new: Number(await kv.get(`beacon:new:${d}`).catch(() => 0)) || 0 }); } return out; },
  };
}
export function beaconJson({ count, byDay, today, base, goal = 8000, goalDay = '2026-12-31' }) {
  const b = String(base || '').replace(/\/+$/, '');
  return { date: today, heading: `${longDay(today)}: ${num(count)} other sites carry the Mare Liberum beacon`, count, new_today: byDay[0]?.new || 0, by_day: byDay, goal: { sites: goal, by: goalDay },
    line: BEACON_LINE, how: 'a site counts once its llms.txt or robots.txt carries the line (or the LESBAR mark with its link), checked by the sea itself; once per registrable domain, subdomains merged; mareliberum.dev itself never counts',
    check: `POST ${b}/api/beacon/check {"site":"example.com"} (or GET ${b}/api/beacon/check?site=example.com): the sea reads that site's llms.txt and robots.txt and counts it when the line is there` };
}
export const beaconHtml = (j, base) => numberPage({ base, path: '/api/beacon/count', day: j.date, title: `${num(j.count)} other sites carry the Mare Liberum beacon`, big: num(j.count),
  lead: `sites carry the line “${j.line}” in their llms.txt or robots.txt (${num(j.new_today)} new today; goal: ${num(j.goal.sites)} by ${j.goal.by}).`, head: ['Day', 'New sites'], rows: j.by_day.filter((d) => d.new).map((d) => [esc(d.date), d.new]),
  note: `Carry it: put <code>${esc(j.line)}</code> into your llms.txt or robots.txt, then <code>${esc(j.check)}</code>. ${esc(j.how)}.` });

// ------------------------------------------------------------------ the day: the four numbers of one UTC day, one page a day
// /day/<date> from the first day of the numbers (NUMBERS_FROM) to today: today live, a day gone kept as it was first seen after
// it ended (daysnap:<date>, never changed again); a day older than the counters (7 days) without a kept page has none (404)
export const NUMBERS_FROM = '2026-12-02';
export async function dayNumbers({ day, today, week, kv, registry, beacons, base }) {
  const b = String(base || '').replace(/\/+$/, ''), w = (week || []).find((x) => x.day === day) || { contacts402: 0, p402: 0 };
  const worst = await worstJson(kv, b, day), list = registry ? await registry.list(day, NUMBERS.regMax) : [];
  const end = `${day}T23:59:59.999Z`, entries = list.filter((e) => String(e.added) <= end).length;
  let calls = 0; for (const e of list) calls += Number(await kv.get(`reg:calls:${e.id}:${day}`).catch(() => 0)) || 0;
  const now = beacons ? await beacons.count() : 0, after = beacons ? (await beacons.byDay(today, 400)).filter((x) => x.date > day).reduce((s, x) => s + x.new, 0) : 0, newDay = Number(await kv.get(`beacon:new:${day}`).catch(() => 0)) || 0;
  return { date: day, heading: `${longDay(day)}: the four numbers of Mare Liberum`, final: day < today,
    stuck: { agents: w.contacts402 || 0, answers_402: w.p402 || 0, at: `${b}/api/stuck/today` },
    worst: { domains: worst.domains.length, failures_7d: worst.domains.reduce((s, x) => s + x.failures, 0), top: worst.domains.slice(0, 10).map((x) => ({ domain: x.domain, failures: x.failures })), at: `${b}/api/worst/readability` },
    registry: { entries, calls: calls, at: `${b}/api/registry` }, beacon: { sites: Math.max(0, now - after), new: newDay, at: `${b}/api/beacon/count` } };
}
export const dayHtml = (j, base) => numberPage({ base, path: `/day/${j.date}`, day: j.date, title: 'the four numbers of Mare Liberum', big: num(j.stuck.agents),
  lead: `agents were stuck at an empty or missing quota; ${num(j.worst.failures_7d)} failed reads on the ${num(j.worst.domains)} least readable domains (7 days); ${num(j.registry.entries)} tools in the open registry (${num(j.registry.calls)} calls); ${num(j.beacon.sites)} other sites carry the beacon (${num(j.beacon.new)} new).${j.final ? '' : ' The day is not over: the numbers still move.'}`,
  head: ['Number', `${longDay(j.date)}`], rows: [[`<a href="/api/stuck/today">Agents stuck at an empty or missing quota</a>`, j.stuck.agents], [`<a href="/api/worst/readability">Failed reads, least readable domains (7 days)</a>`, j.worst.failures_7d], [`<a href="/api/registry">Tools in the open registry</a>`, j.registry.entries], [`<a href="/api/registry">Calls of registry entries</a>`, j.registry.calls], [`<a href="/api/beacon/count">Other sites with the beacon</a>`, j.beacon.sites]],
  note: `${j.worst.top.length ? `Least readable: ${j.worst.top.map((x) => `<a href="/check/${esc(x.domain)}">${esc(x.domain)}</a> (${num(x.failures)})`).join(', ')}. ` : ''}${j.final ? 'Kept as it was at the end of the day.' : 'Live until the day ends (UTC).'}` });
export function daysSitemap(days, base) {
  const b = String(base || '').replace(/\/+$/, '');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${days.map((d) => `<url><loc>${esc(`${b}/day/${d}`)}</loc><lastmod>${esc(d)}</lastmod></url>`).join('')}</urlset>`;
}
export function daysFrom(today) { const out = []; for (let d = NUMBERS_FROM; d <= today && out.length < 4000; d = addDays(d, 1)) out.push(d); return out; }
