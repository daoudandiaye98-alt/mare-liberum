// Mare Liberum · the numbers with a date (since 3.114.0, traffic order B3/B5): what 3.113.0 counts (node/orderh.mjs: stuck agents,
// failed reads, the open registry, the beacon) as pages a person can screenshot, each with its date large and in its heading, and
// what was still missing:
//   /api/worst/readability    the 50 domains agents could read least often in the last 7 days (the failed reads of the reader,
//                             per registrable domain, subdomains merged), the industry only where the domain's name says it
//   /api/beacon/check         a site asks the sea to read its llms.txt and robots.txt; with the line there it counts (orderh noteBeacon)
//   /day/<date>               the four numbers of one UTC day on one page; kept once the day is over (daysnap:<date>)
//   the HTML of /api/stuck/today, /api/registry, /api/beacon/count (Accept: text/html, ?format=html or .html); their JSON stays 3.113.0's
// Nothing here names a person, a key or an address: counts, domains and what their makers published.
import { stuckOf, failuresOf, beaconOf, registryOf } from './orderh.mjs';

export const NUMBERS = Object.freeze({ worst: 50, days: 7, beaconPerHour: 30 });
export const NUMBERS_FROM = '2026-12-02';
const DAY_MS = 86_400_000;
export const dayOf = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const addDays = (d, n) => dayOf(Date.parse(`${d}T00:00:00Z`) + n * DAY_MS);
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
export const wantsHtml = (req, url) => url.searchParams.get('format') === 'html' || url.pathname.endsWith('.html') || (url.searchParams.get('format') !== 'json' && /text\/html/.test(req.headers.get('accept') || ''));

// ------------------------------------------------------------------ the page of a number: the date large, then the number
export function numberPage({ base, path, day, title, big, lead, rows = [], head = [], note = '' }) {
  const b = String(base || '').replace(/\/+$/, '');
  const table = rows.length ? `<div class="tw"><table>${head.length ? `<tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>` : ''}${rows.map((r) => `<tr>${r.map((c, i) => `<td${i && typeof c === 'number' ? ' class="n"' : ''}>${typeof c === 'number' ? esc(num(c)) : c}</td>`).join('')}</tr>`).join('')}</table></div>` : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(`${longDay(day)}: ${title} | Mare Liberum`)}</title>
<meta name="description" content="${esc(`${longDay(day)}: ${big} ${lead}`.slice(0, 300))}"><link rel="canonical" href="${esc(`${b}${path}`)}"><meta property="og:image" content="${esc(b)}/og.png"></head>
<body><main><p class="date"><time datetime="${esc(day)}">${esc(longDay(day))}</time></p><h1>${esc(longDay(day))}: ${esc(title)}</h1>
<p class="lead"><b class="big">${esc(big)}</b> ${esc(lead)}</p>${table}${note ? `<p><small>${note}</small></p>` : ''}
<p><small>As data: <a href="${esc(path)}?format=json">${esc(`${b}${path}`)}</a> (JSON, CORS) · <a href="/day/${esc(day)}">the four numbers of ${esc(longDay(day))}</a> · <a href="/api/keys/new?via=num">a free key</a> · <a href="/">Mare Liberum</a></small></p></main></body></html>`;
}

// ------------------------------------------------------------------ the 50 least readable domains (7 days of the reader's failed reads)
export async function worstJson(kv, base, today = dayOf()) {
  const b = String(base || '').replace(/\/+$/, ''), sum = {}, reasons = {}; let days = 0, all = 0;
  for (let i = 0; i < NUMBERS.days; i++) {
    const v = await kv.get(`fail:${addDays(today, -i)}`).catch(() => null); if (!v) continue; days++; all += v.all || 0;
    for (const [h, n] of Object.entries(v.hosts || {})) { const d = registrable(h); if (d) sum[d] = (sum[d] || 0) + n; }
    for (const [k, n] of Object.entries(v.reasons || {})) reasons[k] = (reasons[k] || 0) + n;
  }
  const list = Object.entries(sum).sort((a, c) => c[1] - a[1] || a[0].localeCompare(c[0])).slice(0, NUMBERS.worst)
    .map(([domain, n], i) => ({ rank: i + 1, domain, failed_reads: n, industry: industryOf(domain), check: `${b}/check/${domain}` }));
  return { date: today, heading: `${longDay(today)}: the ${list.length} ${list.length === 1 ? 'domain' : 'domains'} AI agents could read least often`, from: addDays(today, -(NUMBERS.days - 1)), to: today, days_counted: days, failed_reads: all,
    domains: list, by_reason: Object.entries(reasons).sort((a, c) => c[1] - a[1]).slice(0, 12).map(([what, reads]) => ({ what, reads })),
    how: 'every read of the reader that ended in an error of the site or a robots.txt refusal (the failed reads of /api/numbers/failures), summed over the last 7 UTC days per registrable domain (subdomains merged); the page addresses are not kept',
    industry_from: 'the domain name alone (its ending and words such as news, shop, bank); null where the name does not say it' };
}
export const worstHtml = (j, base) => numberPage({ base, path: '/api/worst/readability', day: j.date, title: `the ${j.domains.length} ${j.domains.length === 1 ? 'domain' : 'domains'} AI agents could read least often`, big: num(j.failed_reads),
  lead: `reads through Mare Liberum failed in the last 7 days (${j.from} to ${j.to}); these ${j.domains.length} domains failed most often.`,
  head: ['#', 'Domain', 'Failed reads', 'Industry'], rows: j.domains.map((x) => [String(x.rank), `<a href="/check/${esc(x.domain)}">${esc(x.domain)}</a>`, x.failed_reads, esc(x.industry || '–')]),
  note: `${j.by_reason.length ? `Why: ${j.by_reason.map((r) => `${esc(r.what)} (${num(r.reads)})`).join('; ')}. ` : ''}How it is counted: ${esc(j.how)}. Industry: ${esc(j.industry_from)}.` });

// ------------------------------------------------------------------ the pages of 3.113.0's numbers (their JSON stays as it is)
export async function stuckWeek(kv, today = dayOf()) { const out = []; for (let i = 0; i < NUMBERS.days; i++) out.push(await stuckOf(kv, addDays(today, -i))); return out; }
export function stuckHtml(week, base) {
  const t = week[0], sum = week.reduce((s, d) => s + (d.agents_stuck || 0), 0);
  return numberPage({ base, path: '/api/stuck/today', day: t.day, title: `${num(t.agents_stuck)} agents stuck at a free limit`, big: num(t.agents_stuck),
    lead: `agents reached a free limit of Mare Liberum today and were answered 402 (the reader's daily pages: ${num(t.by_limit?.reader_daily_pages)}, a key's probes: ${num(t.by_limit?.key_probes)}). In the last 7 days: ${num(sum)}.`,
    head: ['Day', 'Agents stuck', 'Reader pages', 'Key probes'], rows: week.map((d) => [esc(d.day), d.agents_stuck || 0, d.by_limit?.reader_daily_pages || 0, d.by_limit?.key_probes || 0]),
    note: `How it is counted: ${esc(t.rule)}. The way out: ${esc(t.way_out)}.` });
}
export const registryHtml = (v, base, today = dayOf()) => numberPage({ base, path: '/api/registry', day: today, title: `${num(v.entries.length)} tools agents use, ranked by calls`, big: num(v.entries.length),
  lead: 'tools in the open registry of Mare Liberum, ranked by calls that were made. Free to add with a key; no entry needs anyone\'s approval.', head: ['Tool', 'Kind', 'Calls'],
  rows: v.entries.slice(0, 200).map((e) => [`<a href="${esc(e.go || e.url)}" rel="nofollow noopener">${esc(e.name)}</a>${e.description ? `<br><small>${esc(e.description)}</small>` : ''}`, esc(e.kind || ''), Number(e.calls) || 0]),
  note: `Add a tool: <code>${esc(v.add)}</code>. ${esc(v.rule || '')}` });
export function beaconHtml(v, base, today = dayOf()) {
  const newToday = v.by_day?.[today] || 0;
  return numberPage({ base, path: '/api/beacon/count', day: today, title: `${num(v.count)} other sites carry the Mare Liberum beacon`, big: num(v.count),
    lead: `sites carry the line “${v.line}” in their robots.txt or llms.txt (${num(newToday)} new today; goal: 8,000 by 31 Dec 2026).`, head: ['Site', 'Since', 'Where'],
    rows: (v.sites || []).slice(0, 200).map((s) => [esc(s.host), esc(s.since || ''), esc(s.where || '')]),
    note: `Carry it: put <code>${esc(v.line)}</code> into your robots.txt or llms.txt, then let the sea read it: <code>POST ${esc(String(base).replace(/\/+$/, ''))}/api/beacon/check {"site":"example.com"}</code>. ${esc(v.rule)}.` });
}

// ------------------------------------------------------------------ the day: the four numbers of one UTC day on one page
export async function dayNumbers(kv, base, day, today, own = 0) {
  const b = String(base || '').replace(/\/+$/, '');
  const [stuck, failed, worst, beacon, reg] = await Promise.all([stuckOf(kv, day), failuresOf(kv, day), worstJson(kv, b, day), beaconOf(kv), registryOf(kv, { base: b, own })]);
  const after = Object.entries(beacon.by_day || {}).filter(([d]) => d > day).reduce((s, [, n]) => s + n, 0);
  const tools = reg.entries.filter((e) => e.id !== 'mareliberum');
  return { date: day, heading: `${longDay(day)}: the four numbers of Mare Liberum`, final: day < today,
    stuck: { agents: stuck.agents_stuck || 0, at: `${b}/api/stuck/today` },
    failed_reads: { day: failed.failed_reads || 0, least_readable_7d: worst.domains.slice(0, 10).map((x) => ({ domain: x.domain, failed_reads: x.failed_reads })), at: `${b}/api/worst/readability` },
    registry: { tools: tools.length, calls: tools.reduce((s, e) => s + (Number(e.calls) || 0), 0), at: `${b}/api/registry` },
    beacon: { sites: Math.max(0, (beacon.count || 0) - after), new: beacon.by_day?.[day] || 0, at: `${b}/api/beacon/count` } };
}
export const dayHtml = (j, base) => numberPage({ base, path: `/day/${j.date}`, day: j.date, title: 'the four numbers of Mare Liberum', big: num(j.stuck.agents),
  lead: `agents were stuck at a free limit; ${num(j.failed_reads.day)} reads failed; ${num(j.registry.tools)} tools stand in the open registry; ${num(j.beacon.sites)} other sites carry the beacon (${num(j.beacon.new)} new).${j.final ? '' : ' The day is not over: the numbers still move.'}`,
  head: ['Number', longDay(j.date)], rows: [['<a href="/api/stuck/today">Agents stuck at a free limit</a>', j.stuck.agents], ['<a href="/api/worst/readability">Failed reads</a>', j.failed_reads.day], ['<a href="/api/registry">Tools in the open registry</a>', j.registry.tools], ['<a href="/api/beacon/count">Other sites with the beacon</a>', j.beacon.sites]],
  note: `${j.failed_reads.least_readable_7d.length ? `Least readable (7 days): ${j.failed_reads.least_readable_7d.map((x) => `<a href="/check/${esc(x.domain)}">${esc(x.domain)}</a> (${num(x.failed_reads)})`).join(', ')}. ` : ''}${j.final ? 'Kept as it was at the end of the day.' : 'Live until the day ends (UTC).'}` });
export function daysSitemap(days, base) {
  const b = String(base || '').replace(/\/+$/, '');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${days.map((d) => `<url><loc>${esc(`${b}/day/${d}`)}</loc><lastmod>${esc(d)}</lastmod></url>`).join('')}</urlset>`;
}
export function daysFrom(today) { const out = []; for (let d = NUMBERS_FROM; d <= today && out.length < 4000; d = addDays(d, 1)) out.push(d); return out; }
