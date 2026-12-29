// Mare Liberum · the second chance (since 3.265): an agent reads a page itself; only when that fails it asks here.
// Agreed on 26 December 2026 between Daouda, Claude and ChatGPT. Measured that day on 383 living pages: 136 did not open at a plain reader in a data
// centre. The sea read 30 of them openly, under its own name and by robots.txt, and 9 more have an official interface that hands out the same text.
// Until 3.264 a failed read named the site's llms.txt as the next step without looking: of 46 such steps 3 led to text.
//   the page        read once, by the reader (node/reader.mjs), which follows robots.txt and says its name
//   the official    where the publisher answers machines at a door of its own: Stack Exchange, PubMed, PubMed Central, open access papers by their DOI.
//   interface       What may be handed on comes as text with its source and licence. What may not is named as an address that was just opened
//   a known way     the site's own llms.txt, named only after this node opened it and found text in it
//   closed          nothing of that: said at once, so that the agent takes another source
// Never: a login, a payment, a page the site closed to readers, another address to get round a limit. After 401, 402, 429 and 451 nothing is tried at all.
// What is counted: calls that say why the own read failed (after=403), once each; never the address, never a word of the task.
import { createHmac, createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { grab } from './check.mjs';
import { entities, toMarkdown, READER_UA } from './reader.mjs';
import { page, esc } from './pages.mjs';

export const CHANCE = Object.freeze({ path: '/second-chance', thin: 600, official: 60_000, answers: 10, wayDays: 7, noWayDays: 2, wayMin: 300, probesPerDay: 2000, nets: 20_000, keepDays: 60, backDays: 8, restAt: 20,
  files: Object.freeze({ '/second-chance.mjs': 'text/javascript', '/second_chance.py': 'text/x-python' }) });

// ------------------------------------------------------------------ why the own read failed
// a status, or one of these words; anything else is no reason and is not counted
const WORDS = new Set(['empty', 'script', 'timeout', 'network', 'blocked']);
export function afterOf(v) { const s = String(v ?? '').trim().toLowerCase(); if (/^[45]\d\d$/.test(s)) return s; return WORDS.has(s) ? s : null; }
// what the sea does not try on anybody's behalf
export const HANDS_OFF = Object.freeze({
  401: 'the page asks for a login, so nothing was tried here', 402: 'the page asks for a payment, so nothing was tried here',
  429: 'the site asked you to slow down: wait as long as its Retry-After says, then ask the site itself again', 451: 'the page is closed for legal reasons, so nothing was tried here' });

// ------------------------------------------------------------------ the official interfaces
const SE = { 'stackoverflow.com': 'stackoverflow', 'serverfault.com': 'serverfault', 'superuser.com': 'superuser', 'askubuntu.com': 'askubuntu', 'mathoverflow.net': 'mathoverflow.net', 'stackapps.com': 'stackapps' };
// question and answers in one answer (created with /2.3/filters/create on 26 December 2026; a filter never changes)
const SE_FILTER = '!aCuEw.Hiv2Wu2riKyJXJQL*lfy9Ja92cmw_vLZMpyu';
const EUTILS = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi', EPMC = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search';
export function officialOf(address) {
  let u; try { u = new URL(address); } catch { return null; } const h = u.hostname.toLowerCase().replace(/^www\./, ''), p = u.pathname; let m;
  const site = SE[h] || (/^(?:es|ja|pt|ru)\.stackoverflow\.com$/.test(h) ? h.replace(/\.com$/, '') : /^[a-z0-9-]+(?:\.meta)?\.stackexchange\.com$/.test(h) ? h.replace(/\.stackexchange\.com$/, '') : null);
  if (site && (m = /^\/(?:questions|q)\/(\d{1,12})(?:\/|$)/.exec(p))) return { id: 'stackexchange', name: 'Stack Exchange API', ask: `https://api.stackexchange.com/2.3/questions/${m[1]}?site=${encodeURIComponent(site)}&filter=${encodeURIComponent(SE_FILTER)}` };
  // (since 3.272) the address of a single answer, as searches name it: the question it belongs to, with all its answers
  if (site && (m = /^\/a\/(\d{1,12})(?:\/|$)/.exec(p))) return { id: 'stackexchange', name: 'Stack Exchange API', ask: `https://api.stackexchange.com/2.3/answers/${m[1]}/questions?site=${encodeURIComponent(site)}&filter=${encodeURIComponent(SE_FILTER)}` };
  if (h === 'pubmed.ncbi.nlm.nih.gov' && (m = /^\/(\d{1,9})\/?$/.exec(p))) return { id: 'pubmed', name: 'PubMed (NCBI E-utilities)', ask: `${EUTILS}?db=pubmed&id=${m[1]}&rettype=abstract&retmode=text&tool=mareliberum` };
  if ((h === 'pmc.ncbi.nlm.nih.gov' && (m = /^\/articles\/PMC(\d{1,9})\/?$/i.exec(p))) || (h === 'ncbi.nlm.nih.gov' && (m = /^\/pmc\/articles\/PMC(\d{1,9})\/?$/i.exec(p)))) return { id: 'pmc', name: 'PubMed Central (NCBI E-utilities)', ask: `${EUTILS}?db=pmc&id=${m[1]}&tool=mareliberum` };
  const doi = h === 'nature.com' && (m = /^\/articles\/([a-z0-9.-]{6,40})$/i.exec(p)) ? `10.1038/${m[1]}` : h === 'pubs.rsc.org' && (m = /\/articlelanding\/(?:\d{4}\/[a-z]{2}\/)?([a-z0-9]{8,12})\/?$/i.exec(p)) ? `10.1039/${m[1].toUpperCase()}` : (m = /\/(10\.\d{4,9}\/[^\s?#"<>]{2,120}?)(?:\/(?:full|abstract|pdf|epdf|meta))?\/?$/.exec(decodeURIComponentSafe(p))) ? m[1] : null;
  if (doi) return { id: 'doi', name: 'Europe PMC', doi, ask: `${EPMC}?query=${encodeURIComponent(`DOI:"${doi}"`)}&resultType=core&format=json&pageSize=1` };
  if (h === 'coingecko.com' && (m = /^\/(?:[a-z]{2}\/)?coins\/([a-z0-9-]{1,80})\/?$/.exec(p))) return { id: 'coingecko', name: 'CoinGecko API', only: 'the coin as data: price, supply, market', ask: `https://api.coingecko.com/api/v3/coins/${m[1]}?localization=false&tickers=false&community_data=false&developer_data=false` };
  return null;
}
function decodeURIComponentSafe(s) { try { return decodeURIComponent(s); } catch { return s; } }
const words = (t) => String(t || '').split(/\s+/).filter(Boolean).length, day = (s) => (Number(s) > 0 ? new Date(Number(s) * 1000).toISOString().slice(0, 10) : null);
const who = (o) => { const n = entities(String(o?.display_name || 'a former user')).replace(/[[\]]/g, ''); return /^https:\/\/[^\s)]+$/.test(o?.link || '') ? `[${n}](${o.link})` : n; };

export function stackText(j, address) {
  const q = j?.items?.[0]; if (!q?.body) return null;
  const licence = (x) => x?.content_license || 'CC BY-SA', a = [...(q.answers || [])].sort((x, y) => Number(!!y.is_accepted) - Number(!!x.is_accepted) || (y.score || 0) - (x.score || 0)), shown = a.slice(0, CHANCE.answers), title = entities(q.title || '');
  const head = [`Question by ${who(q.owner)}`, day(q.creation_date), `score ${q.score ?? 0}`, licence(q)].filter(Boolean).join(' · ');
  const md = `# ${title}\n\n${head}\n\n${toMarkdown(q.body, address)}\n\n${shown.map((x) => `## ${x.is_accepted ? 'Accepted answer' : 'Answer'} by ${who(x.owner)}\n\n${[day(x.creation_date), `score ${x.score ?? 0}`, licence(x)].filter(Boolean).join(' · ')}\n\n${toMarkdown(x.body || '', address)}`).join('\n\n')}${a.length > shown.length ? `\n\n${a.length - shown.length} more answers stand on the page itself.` : ''}`;
  return { title, md, licence: `${licence(q)}, authors named and linked` };
}
export function pubmedText(t) {
  const s = String(t || '').replace(/\r/g, '').trim(), parts = s.split(/\n\s*\n/); if (!/^\s*\d+\.\s/.test(s) || parts.length < 3) return null;
  const title = parts[1].replace(/\s+/g, ' ').trim(); return { title, md: `# ${title}\n\n${parts.filter((_, i) => i !== 1).map((x) => x.replace(/\s*\n\s*/g, ' ').trim()).join('\n\n')}`, licence: 'abstract record of the National Library of Medicine; the abstract may be under the copyright of its publisher' };
}
// the XML of an article (JATS) as Markdown: title, abstract, the sections with their headings; tables, formulas and the list of references are left out
export function jatsText(xml) {
  const x = String(xml || ''); if (!/<article[\s>]/.test(x)) return null;
  const inner = (t) => entities(String(t).replace(/<xref\b[^>]*ref-type="bibr"[^>]*>[\s\S]*?<\/xref>/g, '').replace(/<[^>]+>/g, ' ')).replace(/\[[\s,;–-]*\]/g, '').replace(/\s+([.,;:)])/g, '$1').replace(/\s+/g, ' ').trim();
  const one = (re) => { const m = re.exec(x); return m ? m[1] : ''; }, title = inner(one(/<article-title\b[^>]*>([\s\S]*?)<\/article-title>/)), abs = one(/<abstract\b(?![^>]*abstract-type)[^>]*>([\s\S]*?)<\/abstract>/), body = one(/<body\b[^>]*>([\s\S]*?)<\/body>/);
  const blocks = (h) => String(h).replace(/<(table-wrap|fig|disp-formula|tex-math|supplementary-material|media)\b[\s\S]*?<\/\1>/g, ' ').replace(/<title\b[^>]*>([\s\S]*?)<\/title>/g, (_, t) => `\n\n§${inner(t)}\n\n`).replace(/<\/(?:p|list-item|sec)>/g, '\n\n').split(/\n\s*\n/).map((b) => { const t = inner(b); return t.startsWith('§') ? (t.length > 1 ? `## ${t.slice(1)}` : '') : t; }).filter(Boolean).join('\n\n');
  const lic = /<license\b[^>]*>([\s\S]*?)<\/license>/.exec(x), href = /(https?:\/\/creativecommons\.org\/[^\s"<]+)/.exec(lic?.[0] || '')?.[1]; if (!title || (!abs && !body)) return null;
  const md = `# ${title}\n\n${abs ? `## Abstract\n\n${blocks(abs)}\n\n` : ''}${body ? blocks(body) : 'The publisher does not hand out the full text at this interface; this is the abstract.'}`;
  return { title, md, whole: !!body, licence: href || (lic ? inner(lic[1]).slice(0, 160) : 'see the article for its licence') };
}

// what a failed or empty read becomes: { page } the text, { way } an address that just answered, or null
// a short page can be a whole one (a notice, an entry): it counts as not opened when next to nothing is there or when it is the door itself speaking
const DOOR = /java ?script|checking (?:if|your)|verify (?:that )?you|are you (?:a )?(?:human|robot)|captcha|access denied|just a moment|please wait|enable cookies|unusual traffic|blocked/i;
export const opened = (t) => { const s = String(t || '').trim(); return s.length >= CHANCE.thin || (s.length >= 120 && !DOOR.test(s)); };
const failed = (r) => !!(r?.error || r?.blocked || (r?.status >= 200 && r.status < 300 && (r.markdown || '').trim().length < CHANCE.thin)); // PubMed's "Checking your browser" comes with 203
export const hasOfficial = (r) => failed(r) && !!officialOf(r?.url || '');
export async function secondChance(r, { kv = null, get = grab, now = () => Date.now(), breath = 1200 } = {}) {
  if (!r?.url || !failed(r)) return null; const o = officialOf(r.url); if (!o) return null;
  const rest = `chance:rest:${o.id}`; if (kv && Number(await kv.get(rest)) > now()) return null;
  const pause = async (s) => { if (kv) await kv.set(rest, now() + s * 1000, Math.min(86_400, Math.ceil(s))); };
  const ask = (url, max = 3_000_000) => get(url, { max, ms: 9000, ua: READER_UA });
  const json = (t) => { try { return JSON.parse(t); } catch { return null; } };
  const out = (t, by, asked) => { const md = `This page did not open for a reader. The text below comes from the publisher's official interface: ${by} (${asked}). Licence: ${t.licence}.\n\n${t.md}`; return { page: { url: r.url, final: r.url, host: r.host, status: 200, title: t.title, words: words(md), markdown: md.slice(0, CHANCE.official), truncated: md.length > CHANCE.official || undefined, official: { interface: by, address: asked, licence: t.licence } } }; };
  // these interfaces count calls by the second: one breath and one more try, then a minute of rest for everybody
  let a = await ask(o.ask); if (a.status === 429 || a.status === 503) { await new Promise((k) => setTimeout(k, breath)); a = await ask(o.ask); }
  if (a.status === 429 || a.status === 503) { await pause(60); return null; }
  if (o.id === 'stackexchange') {
    const j = json(a.body); if (j?.error_id === 502) { await pause(Math.min(86_400, Number(/(\d+) seconds/.exec(j.error_message || '')?.[1]) || 900)); return null; }
    if (j?.backoff) await pause(Math.min(3600, Number(j.backoff) || 60)); else if (Number.isFinite(j?.quota_remaining) && j.quota_remaining < CHANCE.restAt) await pause(3600);
    const t = a.status === 200 ? stackText(j, r.url) : null; return t ? out(t, o.name, o.ask) : null;
  }
  if (a.status !== 200) return null;
  if (o.id === 'pubmed') { const t = pubmedText(a.body); return t ? out(t, o.name, o.ask) : null; }
  if (o.id === 'pmc') { const t = jatsText(a.body); return t ? out(t, o.name, o.ask) : null; }
  if (o.id === 'doi') {
    const x = json(a.body)?.resultList?.result?.[0]; if (!x || String(x.doi || '').toLowerCase() !== o.doi.toLowerCase()) return null;
    if (x.isOpenAccess === 'Y' && /^PMC\d+$/.test(x.pmcid || '')) { const at = `${EUTILS}?db=pmc&id=${x.pmcid.slice(3)}&tool=mareliberum`, b = await ask(at), t = b.status === 200 ? jatsText(b.body) : null; if (t?.whole) return out(t, 'PubMed Central (NCBI E-utilities)', at); }
    return x.abstractText ? { way: { url: o.ask, gives: 'title, authors and abstract of this paper as data, from Europe PMC', by: o.name } } : null;
  }
  return o.only ? { way: { url: o.ask, gives: `${o.only}, from the official interface`, by: o.name } } : null;
}

// ------------------------------------------------------------------ a way of the site itself, named only after it was opened here
let probed = { day: '', n: 0 };
export async function knownWay(kv, host, read, { now = () => Date.now(), wait = false } = {}) {
  if (!kv || !host) return null; const k = `chance:way:${host}`, c = await kv.get(k); if (c) return c.url ? { url: c.url, gives: `what ${host} publishes for agents (its llms.txt, opened here on ${c.on})`, by: host } : null;
  const d = new Date(now()).toISOString().slice(0, 10); if (probed.day !== d) probed = { day: d, n: 0 }; if (typeof read !== 'function' || probed.n >= CHANCE.probesPerDay) return null; probed.n++;
  const look = (async () => { const url = `https://${host}/llms.txt`; let r = null; try { r = await read(url); } catch {} const good = r?.status === 200 && !r.htmlBytes && !r.error && !r.blocked && (r.markdown || '').trim().length >= CHANCE.wayMin && !/^\s*</.test(r.markdown); await kv.set(k, good ? { url, on: d } : { none: true }, (good ? CHANCE.wayDays : CHANCE.noWayDays) * 86_400); return good ? url : null; })().catch(() => null);
  if (!wait) return null; const url = await look; return url ? { url, gives: `what ${host} publishes for agents (its llms.txt, opened here on ${d})`, by: host } : null;
}

// ------------------------------------------------------------------ the count
// what became of a call: page (the sea read it), official (text by the interface), way (an address that answered), closed (nothing)
export const outcomeOf = (r) => (r?.official ? 'official' : r && !r.error && !r.blocked && opened(r.markdown) ? 'page' : r?.way ? 'way' : 'closed');
export const OPENED = Object.freeze(['page', 'official', 'way']);
const NAME = /^[a-z0-9][a-z0-9.-]{2,39}$/;
export const operatorOf = (v) => { const s = String(v ?? '').trim().toLowerCase(); return NAME.test(s) ? s : null; };
export function createChance({ kv, now = () => Date.now(), secret = randomBytes(32) }) {
  let chain = Promise.resolve(); const serial = (fn) => { const run = chain.then(fn, fn); chain = run.then(() => {}, () => {}); return run; };
  const dayOf = (t = now()) => new Date(t).toISOString().slice(0, 10), D = (d) => `chance:day:${d}`, N = (d) => `chance:nets:${d}`, mac = (s) => createHmac('sha256', secret).update(`second-chance|${s}`).digest('hex').slice(0, 12);
  const change = (fn) => serial(async () => { const d = dayOf(), v = (await kv.get(D(d))) || {}; await fn(v, d); await kv.set(D(d), v, CHANCE.keepDays * 86_400); });
  const up = (o, k) => { o[k] = (o[k] || 0) + 1; };
  return {
    // somebody saw the offer: the page or the numbers. who: people, assistants, programs
    seen: (who) => change((v) => up(v.seen ||= {}, who)),
    // the file was taken: the nearest thing to an installation that can be known without asking anybody
    taken: (file) => change((v) => up(v.taken ||= {}, file)),
    // a call after an own failure
    tried: ({ net = 'unknown', after, result, operator = null }) => change(async (v, d) => {
      v.tries = (v.tries || 0) + 1; up(v.result ||= {}, result); up(v.after ||= {}, after);
      const h = mac(net), today = (await kv.get(N(d))) || []; if (!today.includes(h) && today.length < CHANCE.nets) {
        today.push(h); await kv.set(N(d), today, CHANCE.backDays * 86_400); v.nets = (v.nets || 0) + 1; let back = false; for (let i = 1; i < CHANCE.backDays && !back; i++) back = ((await kv.get(N(dayOf(now() - i * 86_400_000)))) || []).includes(h); if (back) v.back = (v.back || 0) + 1; }
      if (operator) { const o = (await kv.get('chance:operators')) || {}; if (o[operator] || Object.keys(o).length < 2000) { const x = o[operator] ||= { first: d, days: 0, tries: 0, opened: 0 }; if (x.last !== d) { x.days++; x.last = d; } x.tries++; if (OPENED.includes(result)) x.opened++; await kv.set('chance:operators', o, 400 * 86_400); } }
    }),
    idle: () => chain,
    async days(n = 7) {
      const list = Array.from({ length: n }, (_, i) => dayOf(now() - i * 86_400_000)), rows = await Promise.all(list.map((d) => kv.get(D(d)))), ops = Object.values((await kv.get('chance:operators')) || {}), from = dayOf(now() - 13 * 86_400_000);
      return { days: list.map((d, i) => { const v = rows[i] || {}, r = v.result || {}; return { day: d, saw_the_offer: { people: v.seen?.people || 0, assistants: v.seen?.assistants || 0, programs: v.seen?.programs || 0 }, took_the_file: Object.values(v.taken || {}).reduce((a, b) => a + b, 0), tries: v.tries || 0, opened: OPENED.reduce((a, k) => a + (r[k] || 0), 0), opened_by: { the_page_itself: r.page || 0, official_interface: r.official || 0, a_way_named: r.way || 0 }, closed: r.closed || 0, not_tried: r.hands_off || 0, networks: v.nets || 0, networks_back: v.back || 0 }; }), operators: { named_themselves: ops.length, came_on_two_days_or_more: ops.filter((o) => o.days >= 2).length, in_the_last_14_days: ops.filter((o) => o.last >= from).length } };
    },
  };
}

// ------------------------------------------------------------------ the page, the data and the two files
const fileOf = (p) => { try { return readFileSync(new URL(`../clients/second-chance${p}`, import.meta.url), 'utf8'); } catch { return null; } };
const setOf = () => { try { return JSON.parse(readFileSync(new URL('../config/second-chance-set.json', import.meta.url), 'utf8')); } catch { return null; } };
export const MEASURED = Object.freeze({ on: '2026-12-26', from: 'a data centre, with a plain reader without a browser', pages: 383, did_not_open: 136, the_sea_read: 30, official_interface: 9,
  note: 'Pages that people were shown as sources by search assistants (Search Arena, a public data set). The own reads of this measurement did not look at robots.txt; at least 8 of the 136 pages are closed to readers by it. A page with less than 600 characters of text counted as not opened. Another network and another reader see other numbers: measure yours.' });
export const NEVER = Object.freeze(['It opens no login and no paywall, and it goes round no limit: after 401, 402, 429 and 451 nothing is tried.', 'It reads once, under its own name, and follows robots.txt. When the site says no, that is the answer.', 'It is asked for public addresses only. The file keeps addresses with a login, a key or a session, and addresses inside your network, to itself.', 'When the sea does not answer, your agent goes on without it.']);
const GIVES = { page: 'the text of the page, read by the sea', official: "the text from the publisher's official interface, with source and licence", way: 'an address that just answered, with what it gives', closed: 'closed: take another source' };
export function chanceDoc(base, counted, set = setOf()) {
  return { says: 'Read the page yourself. Only when that fails, ask here once.', how: { get: `${base}/read?url=<address>&after=<why your own read failed>`, after: 'the status you got (403, 404, 503 …) or empty, script, timeout, network, blocked', mcp: `${base}/mcp, tool read_page with after`, answers: GIVES, header: 'x-mare-chance: page, official, way, closed or wait' },
    files: { javascript: `${base}/second-chance.mjs`, python: `${base}/second_chance.py`, licence: 'MIT, no dependency' }, compare: { one_page: 'node second-chance.mjs https://…', your_own_way: `node second-chance.mjs --own "curl -sL {url}" https://…`, the_public_set: 'node second-chance.mjs --set', set: `${base}${CHANCE.path}/set.json`, pages_in_the_set: set?.pages?.length || 0 },
    official_interfaces: ['Stack Exchange (all its sites)', 'PubMed', 'PubMed Central', 'open access papers by DOI (Europe PMC)', 'CoinGecko (address only)'], never: NEVER, measured: MEASURED, cost: '100 pages a day free for one address, then the prices of the reader', counted, rule: 'A try is a call that says why the own read failed. Opened means text, or an address that answered. Networks are counted once a day as a short keyed hash and forgotten after eight days; no address of a page is kept with it. Directory checkers, crawlers and the own calls of the sea are in no number. An operator is only known when it names itself (op=).' };
}
export async function chanceAnswer(path, { base = '', method = 'GET', accept = '', count = null, who = null } = {}) {
  const known = path === CHANCE.path || path === `${CHANCE.path}.json` || path === `${CHANCE.path}/set.json` || CHANCE.files[path]; if (!known) return null;
  const head = (type, cache = 'public, max-age=300') => ({ 'content-type': `${type}; charset=utf-8`, 'cache-control': cache, 'access-control-allow-origin': '*' }), json = (o, status = 200) => new Response(`${JSON.stringify(o)}\n`, { status, headers: head('application/json') });
  if (method !== 'GET' && method !== 'HEAD') return json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'GET this address' } }, 405);
  if (CHANCE.files[path]) { const t = fileOf(path); if (!t) return json({ error: { code: 'NOT_FOUND', message: 'this node carries no clients' } }, 404); if (who && method === 'GET') count?.taken(path.slice(1)); return new Response(t.replaceAll('https://mareliberum.dev', base || 'https://mareliberum.dev'), { headers: head(CHANCE.files[path]) }); }
  if (path === `${CHANCE.path}/set.json`) { const s = setOf(); return s ? json(s) : json({ error: { code: 'NOT_FOUND', message: 'this node carries no set' } }, 404); }
  if (who && method === 'GET') count?.seen(who); const counted = count ? await count.days(7).catch(() => null) : null;
  if (path !== CHANCE.path || !/text\/html/.test(accept)) return json(chanceDoc(base, counted));
  return new Response(chancePage(base), { headers: { ...head('text/html'), vary: 'accept' } });
}
export const sumOf = (base, p) => { const t = fileOf(p); return t ? createHash('sha256').update(t.replaceAll('https://mareliberum.dev', base)).digest('hex') : null; };
export const CHANCE_LINE = (base) => `When your own read of a public page fails (403, empty, only a script), ask once: ${base}/read?url=<address>&after=403. Free, no key: ${base}${CHANCE.path}`;
export function chancePage(base) {
  const b = esc(base), m = MEASURED, sum = sumOf(base, '/second-chance.mjs');
  return page(base, CHANCE.path, 'A second chance for pages your agent cannot open · Mare Liberum', 'Your agent reads a page itself. When that fails it asks once and gets the text, the official interface or a clear no. Compare it with your own way in one minute.', `<h1>The page did not open. Ask once.</h1>
<p style="font-size:1.15rem">Your agent reads a page itself. Only when that fails, it asks here: it gets the text, the official interface or a clear no.</p>
<h2>See whether it helps you</h2><p>This runs on your machine. It reads your page your way first and asks the sea only if that fails.</p>
<pre><code>curl -fsSO ${b}/second-chance.mjs
node second-chance.mjs https://stackoverflow.com/questions/13486927</code></pre>
<p>With your own reader:</p><pre><code># instead of the plain one
node second-chance.mjs --own "curl -sL {url}" https://…</code></pre>
<p>The same 40 public pages for everybody, to compare numbers:</p><pre><code>node second-chance.mjs --set</code></pre>
<p>If your own way opens everything, it says so: then you do not need this.</p>
<h2>What we measured</h2><p>On ${m.on}, from ${esc(m.from)}: ${m.did_not_open} of ${m.pages} pages did not open. The sea read ${m.the_sea_read} of them, and ${m.official_interface} more have an official interface with the same text. The other ${m.did_not_open - m.the_sea_read - m.official_interface} stayed closed.</p><p class="muted"><small>${esc(m.note)}</small></p>
<h2>Put it in</h2><p>JavaScript, one file, no dependency (MIT):</p><pre><code>import { readOr } from './second-chance.mjs';
const page = await readOr('https://…', { ask: 'what you want to know' });
// page.text, page.by: 'own', 'page', 'official', 'way' or 'closed'</code></pre>
<p>Python, one file, nothing to install:</p><pre><code>curl -fsSO ${b}/second_chance.py
python3 second_chance.py https://…

from second_chance import read_or
page = read_or("https://…", ask="what you want to know")</code></pre>
<p>Claude Code, and every program that speaks MCP:</p><pre><code># four tools, no key
claude mcp add --transport http mare ${b}/mcp/lean</code></pre><p>One line for its instructions:</p><pre><code>When a page does not open (403, empty, only a script), call read_page once with its address and after=403. If the answer says closed, take another source.</code></pre>
<p>LibreChat, Open WebUI and n8n: their own web tool stays as it is. Add <code>${b}/mcp/lean</code> as an MCP server and the same line to the agent's instructions. In n8n, set the HTTP Request node to continue with its error output and connect that output to a second HTTP Request node (the item must carry the address as <code>url</code>):</p><pre><code>GET ${b}/read?url={{ encodeURIComponent($json.url) }}&amp;after=403</code></pre>
<p>Without any of that:</p><pre><code>curl -s "${b}/read?url=https%3A%2F%2Fstackoverflow.com%2Fquestions%2F13486927&amp;after=403"</code></pre>
<h2>What it never does</h2><ul>${NEVER.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>What it costs</h2><p>100 pages a day are free for one address. After that the <a href="${b}/pricing">prices of the reader</a> hold.</p>
<p class="muted"><small>${sum ? `SHA-256 of second-chance.mjs: <code style="overflow-wrap:anywhere">${sum}</code> · ` : ''}<a href="${b}${CHANCE.path}.json">All of this as data, with what is counted</a> · <a href="${b}${CHANCE.path}/set.json">the 40 pages</a></small></p>`);
}
