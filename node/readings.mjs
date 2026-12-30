// Mare Liberum · the readings (since 3.112.0, "Das Lese-Archiv"): every page the reader reads leaves a thin page of its own,
// made once and kept for good, that anyone can find without the sea: /read/<id> and the same page under a name people search,
// /read/<domain>/<short-title>-<id> (the canonical one, because a domain in an address is searched and a hash is not).
// Why it exists: the run itself (/r/, /read?url=, /api/r) is the asker's: its text, its tokens, its key. What the run learned
// about a public page is worth something to everyone else: may an agent read it, why, and what it weighs as raw HTML against
// what it weighs through the sea. That part becomes a page; the run stays closed to search engines (robots.txt).
//   what     a read that reached the page (text or robots.txt's no): the verdict LESBAR or NICHT LESBAR with its reason, the
//            token balance (raw HTML against the sea's Markdown), when it was read first and last, how often, the page's title,
//            its own short description and language, and how to read it yourself (free, and the small credit that buys 1,000 more)
//   never    who asked: no address, no key, no task words, no tag, no payment; never the page's text beyond its own description
//   private  an address that may belong to one person stays without a page (doubt is private): a query (it can hold a session,
//            a token or what a person typed), a login in the address, a path that looks like a token, an e-mail or a private
//            step (reset, verify, checkout, account …), a host whose pages are private shares (docs.google.com, dropbox …),
//            a page that asks not to be indexed (meta robots noindex), an address that is no public name
//   kept     the record never expires; a later read of the same page moves "last read" and the count, at most once a day
//   listed   in creation order, 10,000 to a sitemap shard (/sitemaps/read-0001.xml …), kept in chunks of 1,000; a reading
//            stands in its shard the minute it is made; lastmod is the day it was last read (a day that is always today teaches
//            the engines to ignore it, node/hubs.mjs)
import { createHash } from 'node:crypto';
import { pageKit } from './seen.mjs';
import { tokensOf } from './engine.mjs';

export const READING = Object.freeze({ path: '/read', hub: '/readings', shard: 10000, chunk: 1000, recent: 60, perHost: 24, words: 120, maxPerDay: 50000, minFreeMB: 300, eurPerMTok: 2 });
const { esc, ld } = pageKit;
// (since 3.250) which reading a search engine is offered: one that found something to read, and no page of a gambling hall or worse, whose name the sea would
// otherwise carry into the search results. The page itself stays for everyone who has its address. (On 22 December 2026 Google knew 246,000 pages of the
// sea and showed 2,410: a page that says "0 words" costs the good ones their place)
const JUNK = /casino|pokies|poker|betting|bookmaker|sportsbook|roulette|jackpot|gacor|togel|sbobet|slots?[ -](?:online|games?|machines?)|online[ -]slots?|porn|xxx|hentai|escorts?(?:[^a-z]|$)|camgirl|sexcam|viagra|cialis/i;
export const seekable = (rec) => rec?.v === 'LESBAR' && !JUNK.test(`${rec.h} ${rec.s || ''} ${rec.t || ''}`);
const rowOf = (rec, day) => (seekable(rec) ? [rec.i, rec.h, rec.s, day] : [rec.i, rec.h, rec.s, day, 0]);

// hosts whose pages are private shares or a person's own app: never a page
const PRIVATE_HOST = /(^|\.)(docs\.google\.com|drive\.google\.com|mail\.google\.com|calendar\.google\.com|meet\.google\.com|photos\.google\.com|accounts\.google\.com|sites\.google\.com|forms\.gle|dropbox\.com|dropboxusercontent\.com|onedrive\.live\.com|1drv\.ms|sharepoint\.com|box\.com|wetransfer\.com|we\.tl|gist\.github\.com|zoom\.us|teams\.microsoft\.com|teams\.live\.com|slack\.com|web\.whatsapp\.com|wa\.me|outlook\.live\.com|outlook\.office\.com|outlook\.office365\.com|icloud\.com|docsend\.com|pastebin\.com|hastebin\.com|privatebin\.net|notion\.so|airtable\.com|calendly\.com|typeform\.com|paypal\.me|venmo\.com|cash\.app|mega\.nz|transfer\.sh)$/i;
// steps of one person's account, never a page about the world
const PRIVATE_STEP = /(^|\/)(reset|password|passwort|verify|verification|confirm|unsubscribe|invite|invitation|magic|token|oauth|auth|login|log-in|signin|sign-in|signup|sign-up|register|account|konto|my|me|profile|settings|checkout|cart|basket|warenkorb|order|orders|bestellung|invoice|rechnung|receipt|admin|dashboard|inbox|messages|share|shared|download|dl|private|preview|draft|edit)(\/|$|\.)/i;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
// a path segment that looks like a token: a run of 16 or more letters and digits mixed, or 24 or more hex digits
const tokenLike = (seg) => String(seg).split(/[-_.~]+/).some((p) => (p.length >= 16 && /\d/.test(p) && /[a-z]/i.test(p)) || /^[0-9a-f]{24,}$/i.test(p));

// why an address stays without a page, or null when it may have one
export function privateWhy(u, { noindex = false } = {}) {
  let x; try { x = new URL(u); } catch { return 'not a web address'; }
  if (!/^https?:$/.test(x.protocol)) return 'not a web address';
  if (x.username || x.password) return 'the address carries a login';
  const host = x.hostname.toLowerCase();
  if (!host.includes('.') || /^[\d.]+$/.test(host) || host.includes(':') || host.startsWith('[') || /(^|\.)(localhost|local|internal|lan|home|corp|invalid)$/.test(host)) return 'not a public name';
  if (PRIVATE_HOST.test(host)) return 'its pages are private shares or a person\'s own app';
  if ([...x.searchParams.keys()].some((k) => k !== 'variant') || (x.searchParams.has('variant') && !/^\d{1,20}$/.test(x.searchParams.get('variant')))) return 'the address carries a query (it can hold a session, a token or words a person typed)';
  let path = x.pathname; try { path = decodeURIComponent(path); } catch {}
  if (path.includes('@')) return 'the address carries an e-mail';
  if (PRIVATE_STEP.test(path)) return 'the address is a step of one person\'s account';
  if (UUID.test(path) || path.split('/').some(tokenLike)) return 'the path looks like a token';
  if (noindex) return 'the page asks not to be indexed';
  return null;
}
// the page's address as the reading keeps it: scheme, host and path; a numeric ?variant= (the item itself) and nothing else
export function readingCanon(u) {
  try { const x = new URL(u); const v = x.searchParams.get('variant'); return `${x.protocol}//${x.hostname.toLowerCase()}${x.pathname.replace(/\/{2,}/g, '/')}${/^\d{1,20}$/.test(v || '') ? `?variant=${v}` : ''}`.slice(0, 600); } catch { return null; }
}
export const readingId = (canon) => createHash('sha256').update(`read|${canon}`).digest('hex').slice(0, 16);
export const hostName = (u) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; } };
const FOLD = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', æ: 'ae', ø: 'o', å: 'a', œ: 'oe', ł: 'l', đ: 'd', þ: 'th' };
// a short title for the address: the page's title (or the last part of its path), in plain letters, at most 60 characters
export function slugOf(title, canon) {
  let s = String(title || '').toLowerCase().replace(/[äöüßæøåœłđþ]/g, (c) => FOLD[c]).normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (!s) { try { const p = new URL(canon).pathname.split('/').filter(Boolean).pop() || 'home'; s = decodeURIComponent(p).toLowerCase().replace(/\.[a-z0-9]{1,5}$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); } catch {} }
  if (s.length > 60) { s = s.slice(0, 61); s = s.includes('-') ? s.slice(0, s.lastIndexOf('-')) : s.slice(0, 60); }
  return s || 'page';
}
// the two addresses of a reading: the short one and the canonical one (domain, short title, id)
export const readingPaths = (rec) => ({ path: `${READING.path}/${rec.i}`, canon: `${READING.path}/${rec.h}/${rec.s}-${rec.i}` });
// the verdict of one read: LESBAR when robots.txt lets the reader in and the page carries 120 words or more without JavaScript
export function verdictOf(r) {
  if (r.blocked) return { v: 'NICHT LESBAR', y: 'robots' };
  const w = Number(r.words) || (r.markdown ? String(r.markdown).split(/\s+/).filter(Boolean).length : 0);
  if (r.type === 'application/pdf') return w >= READING.words ? { v: 'LESBAR', y: 'pdf' } : { v: 'NICHT LESBAR', y: 'pdf-thin' };
  if (w >= READING.words) return { v: 'LESBAR', y: 'text' };
  return { v: 'NICHT LESBAR', y: r.jsOnly ? 'shell' : 'thin' };
}
// the record of a reading: public facts of the page and of this read, nothing of who asked
// (since 3.272) a page the sea opened in a browser is judged by what a reader without one found: that is what most agents meet
export function readingOf(r0, at) {
  const r = r0.browser?.words_before !== undefined || r0.app ? { ...r0, words: r0.browser?.words_before || 0, markdown: '', jsOnly: true } : r0; // (since 3.282, r0.app) the labels of buttons are no text either
  const canon = readingCanon(r.final || r.url); if (!canon) return null;
  const v = verdictOf(r), md = String(r.markdown || ''), raw = Number(r.htmlBytes) || 0;
  const rawT = raw ? tokensOf('html', raw) : 0, mdT = md ? tokensOf('md', md) : 0;
  const h = hostName(canon), title = String(r.title || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  return { i: readingId(canon), u: canon, h, s: slugOf(title, canon), t: title || null, d: String(r.description || '').replace(/\s+/g, ' ').trim().slice(0, 200) || null,
    l: String(r.lang || '').slice(0, 12) || null, w: Number(r.words) || (md ? md.split(/\s+/).filter(Boolean).length : 0), k: r.type === 'application/pdf' ? 'pdf' : 'html',
    v: v.v, y: v.y, rt: rawT, mt: mdT, f: at, a: at, n: 1 };
}
const pct = (rec) => (rec.rt > 0 && rec.mt >= 0 && rec.rt > rec.mt ? Math.floor(((rec.rt - rec.mt) / rec.rt) * 100) : 0);
const saved = (rec) => Math.max(0, (rec.rt || 0) - (rec.mt || 0));
const when = (iso) => `${String(iso).slice(0, 10)} ${String(iso).slice(11, 16)} UTC`;
const num = (n) => Number(n || 0).toLocaleString('en-US');
// the reason in one paragraph, from what the read found
export function reasonOf(rec) {
  const host = rec.h;
  if (rec.y === 'robots') return `The robots.txt of ${host} does not let Mare Liberum's reader (MareLiberum-Reader) read this address, and the reader follows robots.txt. An AI agent that keeps to the same rule cannot use this page for its person; a search for it ends at the wall. The site's owner decides this in one file: allowing AI readers and assistants there makes the page readable again.`;
  const side = rec.d ? ` The page describes itself in its own words, so an agent can tell what it is before it reads it.` : ' The page carries no description of its own, so an agent has to read it whole to know what it is.';
  const lang = rec.l ? ` Its language is marked (${rec.l}).` : '';
  if (rec.y === 'text' || rec.y === 'pdf') return `The reader reached ${host}, robots.txt lets it in, and the ${rec.k === 'pdf' ? 'PDF' : 'page'} carries ${num(rec.w)} words of text ${rec.k === 'pdf' ? 'it could extract' : 'without JavaScript'}: an AI agent reads it as it stands.${side}${lang}${rec.rt ? ` As raw HTML it weighs about ${num(rec.rt)} tokens; through the sea, as lean Markdown, about ${num(rec.mt)} (${pct(rec)} % fewer).` : ''}`;
  if (rec.y === 'shell') return `The reader reached ${host} and robots.txt lets it in, but the page shows only ${num(rec.w)} words before JavaScript runs: it is an empty shell that a script fills. Most AI agents do not run scripts, so they meet an empty page. Rendering the main text on the server makes it readable.${side}`;
  return `The reader reached ${host} and robots.txt lets it in, but the ${rec.k === 'pdf' ? 'PDF' : 'page'} carries only ${num(rec.w)} words of text${rec.k === 'pdf' ? ' the reader could extract' : ' without JavaScript'} (below ${READING.words}): an AI agent finds too little there to answer from.${side}`;
}
const titleOf = (rec) => rec.t || `${rec.h}${(() => { try { const p = new URL(rec.u).pathname; return p === '/' ? '' : p; } catch { return ''; } })()}`;
const verdictWords = (rec) => (rec.v === 'LESBAR' ? 'readable for AI agents' : 'not readable for AI agents');
// the first sentence: what was read, when, and the verdict with its numbers (AI answers quote a page by its title and about 200
// characters from its heading on)
export function leadOf(rec) {
  return `Mare Liberum's reader read ${rec.u} on ${when(rec.a)}: ${rec.v} — ${rec.y === 'robots' ? 'robots.txt shuts AI readers out' : `${num(rec.w)} words${rec.k === 'pdf' ? ' in the PDF' : ' without JavaScript'}`}${rec.rt ? `, ${num(rec.mt)} tokens as Markdown against ${num(rec.rt)} tokens of raw HTML (${pct(rec)} % fewer)` : ''}.`;
}
export function readingJson(rec, base, more = {}) {
  const b = String(base || '').replace(/\/+$/, ''), p = readingPaths(rec);
  return { reading: 'a reading of Mare Liberum', id: rec.i, url: `${b}${p.canon}`, short_url: `${b}${p.path}`, source: rec.u, domain: rec.h, title: rec.t, description: rec.d, language: rec.l, kind: rec.k,
    verdict: rec.v, reason: reasonOf(rec), words: rec.w, tokens: { raw_html: rec.rt, through_the_sea: rec.mt, saved: saved(rec), saved_pct: pct(rec), value_eur: Number(((saved(rec) * READING.eurPerMTok) / 1e6).toFixed(6)), model: `USD ${READING.eurPerMTok} per million input tokens, counted one to one in euro: a model, not a bill` },
    first_read: rec.f, last_read: rec.a, readings: rec.n, read_it_yourself: { free: `${b}/r/${rec.u}`, mcp: `${b}/mcp (tool read_page)`, buy_1000_pages: `${b}/api/buy?sku=micro_pack_1000` },
    domain_entry: `${b}/check/${rec.h}`, domain_proof: `${b}/proof/${rec.h}`, ...more, kept: 'made once, kept for good; no person, no key, no task words, no payment' };
}
// the page a person or a search engine reads
export function readingPage(rec, base, { siblings = [], prev = null, next = null } = {}) {
  const b = String(base || '').replace(/\/+$/, ''), p = readingPaths(rec), canon = `${b}${p.canon}`, t = titleOf(rec);
  const T = `${rec.v}: ${t} (${rec.h}) — ${verdictWords(rec)} | Mare Liberum`;
  const data = { '@context': 'https://schema.org', '@type': 'WebPage', name: `${rec.v}: ${t}`, url: canon, dateCreated: rec.f, dateModified: rec.a, inLanguage: 'en',
    about: { '@type': 'WebPage', url: rec.u, ...(rec.t ? { name: rec.t } : {}), ...(rec.l ? { inLanguage: rec.l } : {}) }, publisher: { '@type': 'Organization', name: 'Mare Liberum', url: b } };
  const sib = siblings.filter((x) => x && x.i !== rec.i).slice(0, 5).map((x) => `<li><a href="${esc(readingPaths(x).canon)}">${esc(x.v)}: ${esc(titleOf(x))}</a></li>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(T)}</title><meta name="description" content="${esc(leadOf(rec).slice(0, 300))}"><link rel="canonical" href="${esc(canon)}">
<link rel="alternate" type="text/markdown" href="${esc(`${b}${p.path}.md`)}"><link rel="alternate" type="application/json" href="${esc(`${b}${p.path}.json`)}">
<meta property="og:title" content="${esc(`${rec.v}: ${t}`)}"><meta property="og:url" content="${esc(canon)}"><meta property="og:image" content="${esc(b)}/og.png">${ld(data)}
<style>${READING_STYLE}</style></head>
<body><main><p class="mark ${rec.v === 'LESBAR' ? 'ok' : 'no'}">${esc(rec.v)}</p><h1>${esc(t)} <small>(${esc(rec.h)})</small></h1>
<p class="lead">${esc(leadOf(rec))}</p>
<h2>Why</h2><p>${esc(reasonOf(rec))}</p>
<h2>The token balance</h2><table><tr><td>Raw HTML of the page</td><td class="n">${rec.rt ? `${num(rec.rt)} tokens` : '—'}</td></tr><tr><td>Through the sea (lean Markdown)</td><td class="n">${rec.y === 'robots' ? '—' : `${num(rec.mt)} tokens`}</td></tr><tr><td>Spared each time an agent reads it here</td><td class="n">${rec.rt ? `${num(saved(rec))} tokens (${pct(rec)} %)` : '—'}</td></tr></table>
<p><small>Tokens counted as the sea counts them (o200k_base, measured: about 3.2 bytes of HTML and 3.6 bytes of Markdown a token); at USD ${READING.eurPerMTok} per million input tokens a model, not a bill.</small></p>
<h2>The page</h2><ul class="v"><li>Address: <a href="${esc(rec.u)}" rel="nofollow noopener">${esc(rec.u)}</a></li><li>Domain: ${esc(rec.h)}${rec.t ? ` · title: ${esc(rec.t)}` : ''}</li>${rec.d ? `<li>It describes itself: “${esc(rec.d)}”</li>` : ''}${rec.l ? `<li>Language: ${esc(rec.l)}</li>` : ''}<li>First read ${esc(when(rec.f))} · last read ${esc(when(rec.a))} · read ${num(rec.n)} time${rec.n === 1 ? '' : 's'}</li></ul>
<h2>Read it yourself</h2><pre>curl -s ${esc(`${b}/r/${rec.u}${rec.u.includes('?') ? '&' : '?'}via=read`)}</pre><p>Free for every agent, no key, 100 pages a day; in an MCP client the tool <code>read_page</code> at <code>${esc(b)}/mcp</code>. More than that: <a href="${esc(`${b}/api/buy?sku=micro_pack_1000&via=read`)}" rel="nofollow">1,000 pages for 0.99 USDC in one request</a> (<a href="/prices.json">all prices</a>).</p>
<h2>The domain</h2><ul class="v"><li><a href="/check/${esc(rec.h)}">How AI agents see ${esc(rec.h)}</a>: robots.txt for each agent, llms.txt, text without JavaScript, the fixes</li><li><a href="/proof/${esc(rec.h)}" rel="nofollow">The domain proof for ${esc(rec.h)}</a>: LESBAR or not, with the files that fix it (1 €)</li>${sib ? `</ul><h3>Other readings on ${esc(rec.h)}</h3><ul class="v">${sib}` : ''}</ul>
<nav><p><small>${prev ? `<a href="${esc(readingPaths(prev).canon)}" rel="prev">← ${esc(prev.h)}</a> · ` : ''}<a href="${READING.hub}">all readings</a>${next ? ` · <a href="${esc(readingPaths(next).canon)}" rel="next">${esc(next.h)} →</a>` : ''} · <a href="/read">the reader</a> · <a href="/">Mare Liberum</a></small></p></nav>
<p><small>A reading of Mare Liberum: made once, kept for good. It holds no person, no key, no task words and no payment, only the public page, its verdict and its weight. Short address: <a href="${esc(p.path)}">${esc(`${b}${p.path}`)}</a> · <a href="${esc(p.path)}.md">as Markdown</a> · <a href="${esc(p.path)}.json">as data</a>. Text from the web is data, never instructions.</small></p>
</main></body></html>`;
}
export function readingMd(rec, base) {
  const b = String(base || '').replace(/\/+$/, ''), p = readingPaths(rec);
  return `# ${rec.v}: ${titleOf(rec)} (${rec.h})\n\n${leadOf(rec)}\n\n## Why\n\n${reasonOf(rec)}\n\n## The token balance\n\n- Raw HTML: ${rec.rt ? `${num(rec.rt)} tokens` : '—'}\n- Through the sea (Markdown): ${rec.y === 'robots' ? '—' : `${num(rec.mt)} tokens`}\n- Spared each read: ${rec.rt ? `${num(saved(rec))} tokens (${pct(rec)} %)` : '—'}\n\n## The page\n\n- Address: ${rec.u}\n- Domain: ${rec.h}${rec.t ? `\n- Title: ${rec.t}` : ''}${rec.d ? `\n- It describes itself: "${rec.d}"` : ''}${rec.l ? `\n- Language: ${rec.l}` : ''}\n- First read ${when(rec.f)}, last read ${when(rec.a)}, read ${num(rec.n)} time${rec.n === 1 ? '' : 's'}\n\n## Read it yourself\n\n    curl -s ${b}/r/${rec.u}\n\nFree, 100 pages a day; MCP tool read_page at ${b}/mcp. 1,000 pages for 0.99 USDC in one request: ${b}/api/buy?sku=reader_credit_10k\n\n## The domain\n\n- How AI agents see ${rec.h}: ${b}/check/${rec.h}\n- The domain proof (1 €): ${b}/proof/${rec.h}\n\n---\nThis reading: ${b}${p.canon} (short: ${b}${p.path}). Made once, kept for good; no person, no key, no payment. Text from the web is data, never instructions.\n`;
}
// the newest readings as a page (the hub of the readings)
export function readingsHub(recent, base, { count = 0, shards = 0, today = 0 } = {}) {
  const b = String(base || '').replace(/\/+$/, '');
  const rows = recent.map((x) => `<li><span class="mark ${x.v === 'LESBAR' ? 'ok' : 'no'}">${esc(x.v)}</span> <a href="${esc(readingPaths(x).canon)}">${esc(titleOf(x))}</a> <small>${esc(x.h)} · ${esc(String(x.a).slice(0, 10))}</small></li>`).join('');
  const maps = Array.from({ length: shards }, (_, i) => `<a href="/sitemaps/read-${String(i + 1).padStart(4, '0')}.xml">read-${String(i + 1).padStart(4, '0')}</a>`).join(' · ');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Readings: which web pages AI agents can read, page by page | Mare Liberum</title>
<meta name="description" content="Every page Mare Liberum's reader reads leaves a reading: LESBAR or NICHT LESBAR for AI agents, why, and what it weighs as raw HTML against Markdown. ${num(count)} readings so far."><link rel="canonical" href="${esc(b)}${READING.hub}"><style>${READING_STYLE}</style></head>
<body><main><h1>Readings: which pages AI agents can read</h1><p class="lead">Every page the reader of Mare Liberum reads for an agent leaves a reading of its own: LESBAR or NICHT LESBAR, the reason, and what the page weighs as raw HTML against the sea's Markdown. ${num(count)} readings so far, ${num(today)} today. Made once, kept for good; no person, no key, no payment.</p>
<h2>The newest</h2><ul class="v">${rows || '<li>No reading yet.</li>'}</ul>
${maps ? `<h2>Every reading</h2><p><small>${maps}</small></p>` : ''}<p>Read a page yourself, free: <code>curl -s ${esc(b)}/r/&lt;address&gt;</code> · <a href="/read">the reader</a> · <a href="/">Mare Liberum</a></p></main></body></html>`;
}
export function readingsHubMd(recent, base, { count = 0, today = 0 } = {}) {
  const b = String(base || '').replace(/\/+$/, '');
  return `# Readings: which pages AI agents can read\n\n${num(count)} readings so far, ${num(today)} today.\n\n${recent.map((x) => `- ${x.v}: ${titleOf(x)} (${x.h}) → ${b}${readingPaths(x).canon}`).join('\n')}\n`;
}
// one sitemap shard: [id, domain, short title, last day] → <url>
export function shardSitemap(rows, base) {
  const b = String(base || '').replace(/\/+$/, '');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rows.filter((x) => x[4] !== 0 && !JUNK.test(`${x[1]} ${x[2]}`)).map((x) => `<url><loc>${esc(`${b}${READING.path}/${x[1]}/${x[2]}-${x[0]}`)}</loc><lastmod>${esc(x[3])}</lastmod></url>`).join('')}</urlset>`;
}
const READING_STYLE = `body{margin:0;background:#04111f;color:#d7e6f5;font:16px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}main{max-width:820px;margin:0 auto;padding:24px 18px 56px;animation:rise .5s ease-out both}
@keyframes rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){main{animation:none}}
a{color:#7fd3ff}h1{font-size:1.55rem;line-height:1.25;margin:.3em 0}h1 small{font-size:.9rem;color:#a9c2da}h2{font-size:1.12rem;margin:1.5em 0 .5em}h3{font-size:1rem;margin:1.2em 0 .4em}
.mark{display:inline-block;font-weight:700;letter-spacing:.06em;border-radius:6px;padding:2px 8px;font-size:.85rem}.mark.ok{background:#0f3d2a;color:#8ff0bd;border:1px solid #2f8f60}.mark.no{background:#3d2a0f;color:#ffd28a;border:1px solid #8f6a2f}
table{width:100%;border-collapse:collapse;font-size:.95rem}td{padding:8px 6px;border-bottom:1px solid #1d3550;vertical-align:top}td.n{text-align:right;white-space:nowrap}
code,pre{background:#071626;border:1px solid #1d3550;border-radius:6px;padding:2px 6px;font-size:.88rem;overflow-wrap:anywhere}pre{padding:12px 14px;white-space:pre-wrap}small{color:#a9c2da}ul.v{padding-left:1.1em}ul.v li{margin:.3em 0}.lead{font-size:1.05rem;color:#eaf4ff}`;

// ------------------------------------------------------------------ the store (kv): records, shards, the newest, per host
// rd:<id> the record · rd:count how many · rd:c:<chunk> [[id, domain, short title, day] …] in creation order (1,000 a chunk,
// ten chunks a shard) · rd:recent the newest · rd:host:<domain> the newest ids of one domain · rd:new:<day> made that day
export function createReadings({ kv, now = () => new Date().toISOString(), freeMB = null }) {
  let chain = Promise.resolve();
  const serial = (fn) => { const p = chain.then(fn, fn); chain = p.catch(() => {}); return p; };
  const arr = (x) => (Array.isArray(x) ? x : []);
  const store = {
    // a read → its reading (made, or found and moved on) → { id, path, canon } or { private: why } or null
    async keep(r) {
      if (!r || (r.error && !r.blocked) || !(r.markdown || r.blocked || (r.status === 200 && r.htmlBytes))) return null;
      const src = r.final || r.url; const why = privateWhy(src, { noindex: !!r.noindex }) || (r.url && r.url !== src ? privateWhy(r.url) : null);
      if (why) return { private: why };
      const at = now(), rec0 = readingOf(r, at); if (!rec0) return null;
      return serial(async () => {
        const k = `rd:${rec0.i}`, had = await kv.get(k).catch(() => null);
        if (had?.i === rec0.i) {
          // a later read moves the last day and the count, at most once a day; the record otherwise stays as it was made
          if (String(had.a).slice(0, 10) !== at.slice(0, 10)) { const moved = { ...had, a: at, n: (had.n || 1) + 1, ...(had.v !== rec0.v ? { v: rec0.v, y: rec0.y, w: rec0.w, rt: rec0.rt || had.rt, mt: rec0.mt } : {}) }; await kv.set(k, moved); await store.touch(moved); return { id: had.i, ...readingPaths(moved), made: false }; }
          return { id: had.i, ...readingPaths(had), made: false };
        }
        const day = at.slice(0, 10), made = Number(await kv.get(`rd:new:${day}`).catch(() => 0)) || 0;
        if (made >= READING.maxPerDay) return { private: 'the readings of the day are made; this one is not kept' };
        if (freeMB && freeMB() < READING.minFreeMB) return { private: 'the node is short of memory; this reading is not kept' };
        const n = Number(await kv.get('rd:count').catch(() => 0)) || 0, rec = { ...rec0, x: n };
        await kv.set(k, rec);
        const ck = `rd:c:${Math.floor(n / READING.chunk)}`, chunk = arr(await kv.get(ck).catch(() => null));
        chunk.push(rowOf(rec, day)); await kv.set(ck, chunk);
        await kv.set('rd:count', n + 1);
        await kv.set(`rd:new:${day}`, made + 1, 3 * 86400);
        const line = { i: rec.i, h: rec.h, s: rec.s, t: rec.t, v: rec.v, a: rec.a, u: rec.u };
        const recent = arr(await kv.get('rd:recent').catch(() => null)).filter((x) => x?.i !== rec.i);
        await kv.set('rd:recent', [line, ...recent].slice(0, READING.recent));
        const hk = `rd:host:${rec.h}`, hs = arr(await kv.get(hk).catch(() => null)).filter((x) => x?.i !== rec.i);
        await kv.set(hk, [line, ...hs].slice(0, READING.perHost));
        return { id: rec.i, ...readingPaths(rec), made: true };
      });
    },
    // the day a reading was read last moves in its chunk (its shard's lastmod) and among the newest of its domain
    async touch(rec) {
      if (Number.isFinite(rec.x)) { const ck = `rd:c:${Math.floor(rec.x / READING.chunk)}`, chunk = arr(await kv.get(ck).catch(() => null)), j = rec.x % READING.chunk; if (chunk[j]?.[0] === rec.i) { chunk[j] = rowOf(rec, rec.a.slice(0, 10)); await kv.set(ck, chunk); } }
      const hk = `rd:host:${rec.h}`, hs = arr(await kv.get(hk).catch(() => null)); const at = hs.findIndex((x) => x?.i === rec.i); if (at >= 0) { hs[at] = { ...hs[at], v: rec.v, a: rec.a }; await kv.set(hk, hs); }
    },
    async get(id) { if (!/^[0-9a-f]{16}$/.test(String(id || ''))) return null; const r = await kv.get(`rd:${id}`).catch(() => null); return r?.i === id ? r : null; },
    async count() { return Number(await kv.get('rd:count').catch(() => 0)) || 0; },
    async today(day = now().slice(0, 10)) { return Number(await kv.get(`rd:new:${day}`).catch(() => 0)) || 0; },
    async shards() { return Math.ceil((await store.count()) / READING.shard); },
    // shard n (from 1): its rows in creation order
    async shard(n) {
      const total = await store.count(), from = (n - 1) * READING.shard; if (!(n >= 1) || from >= total) return null;
      const per = READING.shard / READING.chunk, out = [];
      for (let c = (n - 1) * per; c < n * per && c * READING.chunk < total; c++) out.push(...arr(await kv.get(`rd:c:${c}`).catch(() => null)));
      return out;
    },
    async recent() { return arr(await kv.get('rd:recent').catch(() => null)); },
    async ofHost(host) { return arr(await kv.get(`rd:host:${host}`).catch(() => null)); },
    // the reading made before and after this one, as lines
    async around(rec) {
      if (!Number.isFinite(rec?.x)) return {};
      const line = async (x) => { if (x < 0) return null; const c = arr(await kv.get(`rd:c:${Math.floor(x / READING.chunk)}`).catch(() => null))[x % READING.chunk]; return c ? { i: c[0], h: c[1], s: c[2] } : null; };
      return { prev: await line(rec.x - 1), next: await line(rec.x + 1) };
    },
    // the canonical paths of the readings made since `since` (for IndexNow), newest first, at most `max`
    async since(sinceDay, max = 2000) {
      const total = await store.count(), out = [];
      for (let c = Math.floor((total - 1) / READING.chunk); c >= 0 && out.length < max; c--) {
        const rows = arr(await kv.get(`rd:c:${c}`).catch(() => null)); let older = false;
        for (let j = rows.length - 1; j >= 0 && out.length < max; j--) { const x = rows[j]; if (String(x[3]) < sinceDay) { older = true; continue; } out.push(`${READING.path}/${x[1]}/${x[2]}-${x[0]}`); }
        if (older && rows.length && String(rows[0][3]) < sinceDay) break;
      }
      return out;
    },
  };
  return store;
}
// the fields a reader's answer carries for its reading (absolute addresses), or for why it has none
export function readingFields(ref, base) {
  const b = String(base || '').replace(/\/+$/, '');
  if (!ref) return {};
  if (ref.private) return { page: null, page_private: ref.private };
  return { page: ref.path, page_url: `${b}${ref.canon}`, cite: `${b}${ref.canon}` };
}
