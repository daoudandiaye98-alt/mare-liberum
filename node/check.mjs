// Mare Liberum · the check: how AI agents see a website.
// Read only from what the site itself publishes (robots.txt, llms.txt, its home page, its agent card), a handful of small
// requests, nothing stored but the result. Nothing guessed: every finding names where it was read.
import { textOf } from './charset.mjs';
import { entities } from './lean.mjs';
import { withStop, orStop } from './stopping.mjs';
import { aside } from './aside.mjs';

const BEACON = /Mare-Liberum:\s*https:\/\/mareliberum\.dev\/mcp/i;
export const CHECK_UA = 'MareLiberum-Check/1.0 (+https://mareliberum.dev/privacy; reads robots.txt, llms.txt, the home page and the agent card once)';

// the agents that matter for being found and read; role says what a yes or no means for the site
export const AGENTS = [
  { name: 'ChatGPT-User', op: 'OpenAI', role: 'live' },
  { name: 'OAI-SearchBot', op: 'OpenAI', role: 'search' },
  { name: 'GPTBot', op: 'OpenAI', role: 'training' },
  { name: 'Claude-User', op: 'Anthropic', role: 'live' },
  { name: 'Claude-SearchBot', op: 'Anthropic', role: 'search' },
  { name: 'ClaudeBot', op: 'Anthropic', role: 'training' },
  { name: 'Perplexity-User', op: 'Perplexity', role: 'live' },
  { name: 'PerplexityBot', op: 'Perplexity', role: 'search' },
  { name: 'Googlebot', op: 'Google', role: 'search' },
  { name: 'Google-Extended', op: 'Google', role: 'training' },
  { name: 'Bingbot', op: 'Microsoft', role: 'search' },
  { name: 'Applebot-Extended', op: 'Apple', role: 'training' },
  { name: 'Meta-ExternalAgent', op: 'Meta', role: 'training' },
  { name: 'Amazonbot', op: 'Amazon', role: 'search' },
  { name: 'DuckAssistBot', op: 'DuckDuckGo', role: 'live' },
  { name: 'MistralAI-User', op: 'Mistral', role: 'live' },
  { name: 'CCBot', op: 'Common Crawl', role: 'training' },
  { name: 'Bytespider', op: 'ByteDance', role: 'training' },
];

// a website name, never an address: no IP literals, no local or internal names
export function safeHost(q) {
  let h; try { h = new URL(/^https?:\/\//i.test(q) ? q : `https://${String(q).trim()}`).hostname.toLowerCase().replace(/\.$/, ''); } catch { return null; }
  if (!/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(h)) return null;
  if (/(^|\.)(localhost|local|localdomain|internal|intranet|lan|home|corp|test|invalid|example|onion|arpa)$/.test(h)) return null;
  return h;
}
const privateIp = (a) => /^(0\.|10\.|127\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|::1$|::$|f[cd]|fe80|::ffff:(10|127|192\.168|169\.254)\.)/i.test(a);
// (since 3.250) a name is looked up once and kept a minute, and callers of the same moment share one look-up: the machine has only a few hands for names,
// and a slow answer kept all of them busy (100 calls a second: six seconds of waiting for a tool that answers in 24 ms). Whether the address is a public one is
// asked again at every connection by node/guard.mjs, so a name that moves within the minute gains nothing.
const names = new Map(), NAMES = { yesMs: 60_000, noMs: 10_000, max: 2000 };
export function publicDns(host, { lookup = null, now = Date.now } = {}) {
  const had = names.get(host); if (had && had.until > now()) return had.p; const e = { until: Infinity, p: null };
  e.p = (async () => { let ok; try { const f = lookup || (await import('node:dns')).promises.lookup, r = await f(host, { all: true }); ok = r.length > 0 && !r.some((x) => privateIp(x.address)); } catch (x) { ok = !(x?.code === 'ENOTFOUND' || x?.code === 'EAI_AGAIN'); if (ok) { names.delete(host); return ok; } } e.until = now() + (ok ? NAMES.yesMs : NAMES.noMs); return ok; })();
  names.delete(host); names.set(host, e); if (names.size > NAMES.max) names.delete(names.keys().next().value); return e.p;
}

// one small read: manual redirects (each target checked again), a size cap and a time cap
// pdf (since 3.59, the reader): a PDF (by its type or its first bytes) comes back as its bytes, not as text, up to maxPdf
// lang (since 3.186.2): an archive that answers by content negotiation (the EU Publications Office gives an act's text only to a
// reader that asks for XHTML in one language, and its catalogue data to everyone else) is asked for XHTML in that language
// raw (since change 389): the bytes as they came, for a file that is no text
// accept (since 29 December 2026): what the caller of an interface sends; the answer then names its x402 terms too, where a paid door keeps them in a header
// body (since 3.287): what is sent with POST, as JSON; such a call follows no redirect
export async function grab(url, { max = 350_000, ms = 6000, ua = CHECK_UA, pdf = false, maxPdf = max, lang = '', accept = '', raw = false, body = null } = {}) {
  orStop(); const ac = new AbortController(), timer = setTimeout(() => ac.abort(), ms);
  try {
    let u = url;
    for (let hop = 0; hop < 4; hop++) {
      const r = await fetch(u, { redirect: 'manual', signal: withStop(ac.signal), ...(body === null ? {} : { method: 'POST', body }), headers: { 'user-agent': ua, ...(body === null ? {} : { 'content-type': 'application/json' }), ...(lang ? { 'accept-language': lang } : {}), accept: accept ? accept : lang ? 'application/xhtml+xml,text/html;q=0.9,text/plain;q=0.8,*/*;q=0.5' : pdf ? 'text/html,text/plain,application/json;q=0.9,application/pdf;q=0.8,*/*;q=0.5' : 'text/html,text/plain,application/json;q=0.9,*/*;q=0.5' } });
      if (body === null && r.status >= 300 && r.status < 400 && r.headers.get('location')) {
        const next = new URL(r.headers.get('location'), u); try { await r.body?.cancel(); } catch {}
        if (next.protocol !== 'https:' && next.protocol !== 'http:') return { status: 0 };
        const h = safeHost(next.hostname); if (!h || !(await publicDns(h))) return { status: 0, blocked: true };
        u = next.href; continue;
      }
      const type = r.headers.get('content-type') || ''; let cap = pdf && /pdf/i.test(type) ? Math.max(max, maxPdf) : max;
      const reader = r.body?.getReader(); const parts = []; let size = 0;
      if (reader) for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        // a PDF sent without its type (application/octet-stream) is known by its first bytes, and gets the PDF's limit
        if (pdf && !parts.length && value[0] === 0x25 && value[1] === 0x50 && value[2] === 0x44 && value[3] === 0x46) cap = Math.max(max, maxPdf);
        size += value.length; parts.push(value); if (size > cap) { try { await reader.cancel(); } catch {} break; }
      }
      const all = new Uint8Array(Math.min(size, cap)); let o = 0; for (const p of parts) { const take = Math.min(p.length, all.length - o); if (take <= 0) break; all.set(p.subarray(0, take), o); o += take; }
      if (raw || (pdf && (/pdf/i.test(type) || (all[0] === 0x25 && all[1] === 0x50 && all[2] === 0x44 && all[3] === 0x46)))) return { status: r.status, url: u, type, robotsTag: r.headers.get('x-robots-tag') || '', body: '', bytes: all, cut: size > cap || undefined };
      return { status: r.status, url: u, type, robotsTag: r.headers.get('x-robots-tag') || '', body: textOf(all, type), ...(accept && r.headers.has('payment-required') ? { required: r.headers.get('payment-required').slice(0, 20_000) } : {}) };
    }
    return { status: 0 };
    // (since 3.250) a caller that went away is no page that did not answer: an error of its own, so that nobody writes it down (node/stopping.mjs)
  } catch { orStop(); return { status: 0 }; } finally { clearTimeout(timer); }
}

// an X-Robots-Tag that keeps a page out of every search: a word after a bot's name ("googlebot: noindex") is said to that bot
// alone, up to the next name (since 3.260; before, a page closed to one bot was read as closed to all)
const TAG_VALUED = /^(?:unavailable_after|max-(?:snippet|image-preview|video-preview))$/i;
export function shutsAll(tag) {
  let bot = null;
  for (const part of String(tag || '').split(',')) {
    const m = /^\s*([\w-]+)\s*:\s*(.*)$/.exec(part), named = m && !TAG_VALUED.test(m[1]); if (named) bot = m[1];
    if (!bot && /^\s*(?:noindex|none)\s*$/i.test(part)) return true;
  }
  return false;
}
// robots.txt as RFC 9309 reads it: groups per user agent, the longest matching rule decides, ties allow
export function robotsGroups(txt) {
  const groups = []; let cur = null, lastUa = false;
  for (const raw of String(txt || '').split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim(); if (!line) continue;
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === 'user-agent') { if (!cur || !lastUa) { cur = { agents: [], rules: [] }; groups.push(cur); } cur.agents.push(v.toLowerCase()); lastUa = true; continue; }
    lastUa = false;
    if (cur && (k === 'allow' || k === 'disallow')) cur.rules.push({ allow: k === 'allow', path: v });
  }
  return groups;
}
// a rule of robots.txt against a path, without a regular expression: * matches any run of characters, a trailing $ pins
// the end. Linear in the length of the path, so a robots.txt full of stars costs nothing (a built regular expression
// could be made to run for minutes).
export const ruleHits = (pattern, path) => {
  if (!pattern) return false;
  const end = pattern.endsWith('$'), parts = (end ? pattern.slice(0, -1) : pattern).split('*');
  if (!path.startsWith(parts[0])) return false;
  let i = parts[0].length;
  for (let k = 1; k < parts.length; k++) {
    const seg = parts[k];
    if (end && k === parts.length - 1) return seg.length <= path.length - i && path.endsWith(seg);
    const j = path.indexOf(seg, i); if (j === -1) return false; i = j + seg.length;
  }
  return end ? i === path.length : true;
};
export function robotsAllows(groups, agent, path = '/') {
  const a = agent.toLowerCase();
  let rules = groups.filter((g) => g.agents.includes(a)).flatMap((g) => g.rules), named = rules.length > 0 || groups.some((g) => g.agents.includes(a));
  if (!named) rules = groups.filter((g) => g.agents.includes('*')).flatMap((g) => g.rules);
  let best = null;
  for (const r of rules) if (ruleHits(r.path, path) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
  return { allowed: !best || best.allow, named };
}

const attr = (tag, name) => { const m = new RegExp(`${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(tag); return m ? (m[2] ?? m[3] ?? '').trim() : null; };
const metaOf = (html, key) => { for (const m of html.matchAll(/<meta\b[^>]*>/gi)) { const t = m[0]; if ((attr(t, 'name') || attr(t, 'property') || '').toLowerCase() === key) return attr(t, 'content'); } return null; };
export const decode = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
export function readPage(html) {
  // (since 3.251) every entity is its letter, once: "H&#252;rden" came out as it stood
  const plain = (s) => entities(s).replace(/\s+/g, ' ').trim(), title = plain(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]).slice(0, 160) || null;
  const types = new Set();
  for (const m of html.matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const walk = (x) => { if (Array.isArray(x)) return x.forEach(walk); if (x && typeof x === 'object') { [].concat(x['@type'] || []).forEach((t) => types.add(String(t).slice(0, 40))); if (x['@graph']) walk(x['@graph']); } }; walk(JSON.parse(m[1].trim())); } catch { types.add('(unreadable JSON-LD)'); }
  }
  const text = decode(html.replace(/<(script|style|noscript|svg|template|head)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' '));
  const words = text ? text.split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w)).length : 0;
  const shell = words < 60 && /<div[^>]+id=["'](root|app|__next|__nuxt|svelte)["']/i.test(html);
  const robots = (metaOf(html, 'robots') || '').toLowerCase();
  return { title, description: plain(metaOf(html, 'description')).slice(0, 300) || null, lang: attr(/<html\b[^>]*>/i.exec(html)?.[0] || '', 'lang'), words, shell,
    og: { title: !!metaOf(html, 'og:title'), image: !!metaOf(html, 'og:image') }, jsonld: [...types].slice(0, 12), noindex: /noindex/.test(robots), noai: /noai/.test(robots) };
}

export async function checkSite(host) {
  if (!(await publicDns(host))) return { host, reachable: false, note: 'this name does not lead to a public website' };
  const root = `https://${host}`;
  const [robots, llms, home, card, card2] = await Promise.all([grab(`${root}/robots.txt`, { max: 200_000 }), grab(`${root}/llms.txt`, { max: 60_000 }), grab(`${root}/`), grab(`${root}/.well-known/agent-card.json`, { max: 60_000 }), grab(`${root}/.well-known/agent.json`, { max: 60_000 })]);
  const robotsOk = robots.status === 200 && !/text\/html/i.test(robots.type) && !/<html/i.test(robots.body || '');
  // no robots.txt (404) means everything is allowed; a wall (403, an error, silence) means we cannot tell — and agents meet the same wall
  const robotsNone = robots.status === 404 || robots.status === 410, robotsWall = !robotsOk && !robotsNone;
  const groups = robotsOk ? robotsGroups(robots.body) : [];
  const agents = AGENTS.map((a) => (robotsWall ? { ...a, allowed: null, named: false } : { ...a, ...robotsAllows(groups, a.name) }));
  const sitemap = robotsOk && /^[ \t]*sitemap[ \t]*:/im.test(robots.body) ? true : (await Promise.all([grab(`${root}/sitemap.xml`, { max: 4000 }), grab(`${root}/sitemap_index.xml`, { max: 4000 })])).some((r) => r.status === 200);
  const reach = { status: home.status, https: /^https:/.test(home.url || ''), final: home.url ? (() => { try { const u = new URL(home.url); return u.hostname + (u.pathname === '/' ? '' : u.pathname); } catch { return null; } })() : null };
  // (read beside the node, with a time limit: see aside.mjs)
  const isPage = home.status === 200 && /html/i.test(home.type), [page, pictures] = isPage ? await Promise.all([aside(import.meta.url, 'readPage', [home.body]).catch(() => null), aside(new URL('./alttext.mjs', import.meta.url).href, 'silentIn', [home.body, home.url || `${root}/`]).catch(() => null)]) : [null, null];
  if (page && shutsAll(home.robotsTag)) page.noindex = true;
  const llmsOk = llms.status === 200 && !/<html/i.test(llms.body || '') && (llms.body || '').trim().length > 20;
  const cardOf = (r) => { if (r.status !== 200) return null; try { const j = JSON.parse(r.body); return j && (j.name || j.skills) ? { name: String(j.name || '').slice(0, 80) || null, skills: Array.isArray(j.skills) ? j.skills.length : 0 } : null; } catch { return null; } };
  const agentCard = cardOf(card) || cardOf(card2);

  // the score: what decides whether assistants can find, read and act on the site for a person (training is the site's choice, not scored)
  const reading = agents.filter((a) => a.role !== 'training'), open = reading.filter((a) => a.allowed).length;
  const parts = [
    robotsWall
      ? { key: 'access', max: 25, got: 0, ok: false, title: `robots.txt did not answer (${robots.status || 'no reply'}) — the site turns automated readers away`, fix: 'a bot wall in front of the site stops AI assistants too; let known AI agents through if you want them to read for people', from: 'robots.txt' }
      : { key: 'access', max: 25, got: Math.round((25 * open) / reading.length), ok: open === reading.length, title: `${open} of ${reading.length} assistants and AI search crawlers may read the site`, fix: open === reading.length ? null : 'robots.txt blocks some of them — allow the ones you want to send you visitors (ChatGPT-User, OAI-SearchBot, Claude-User, PerplexityBot, Googlebot, Bingbot)', from: robotsOk ? 'robots.txt' : 'no robots.txt (everything allowed)' },
    { key: 'readable', max: 20, got: !page ? 0 : page.words >= 120 ? 20 : page.words >= 40 ? 10 : 0, ok: !!page && page.words >= 120, title: !page ? (home.status === 403 || home.status === 429 ? `The home page turned us away (${home.status}) — most AI agents meet the same wall` : `The home page did not answer with a page (${home.status || 'no reply'})`) : page.shell ? `The home page shows ${page.words} words before JavaScript runs — most agents see an empty shell` : `${page.words} words readable without JavaScript`, fix: page && page.words < 120 ? 'render the main text on the server, so agents that do not run JavaScript can read it' : !page ? 'make the home page answer with 200 and HTML' : null, from: 'home page' },
    { key: 'structured', max: 15, got: page?.jsonld.length ? 15 : page?.og.title ? 5 : 0, ok: !!page?.jsonld.length, title: page?.jsonld.length ? `Structured data: ${page.jsonld.slice(0, 5).join(', ')}` : 'No structured data (JSON-LD)', fix: page?.jsonld.length ? null : 'describe what you offer as schema.org JSON-LD (Organization, Product, Offer, Article …) — agents read it first', from: 'home page' },
    { key: 'meta', max: 10, got: (page?.title ? 5 : 0) + (page?.description ? 5 : 0), ok: !!(page?.title && page?.description), title: page?.title && page?.description ? 'Title and description present' : `Missing ${[!page?.title && 'title', !page?.description && 'description'].filter(Boolean).join(' and ') || 'page'}`, fix: page?.title && page?.description ? null : 'give the page a clear title and a one-sentence description', from: 'home page' },
    { key: 'llms', max: 10, got: llmsOk ? 10 : 0, ok: llmsOk, title: llmsOk ? 'llms.txt present' : 'No llms.txt', fix: llmsOk ? null : 'publish /llms.txt: a short plain-text guide to the site for language models', from: '/llms.txt' },
    { key: 'agentcard', max: 10, got: agentCard ? 10 : 0, ok: !!agentCard, title: agentCard ? `Agent card: ${agentCard.name || 'present'}${agentCard.skills ? ` · ${agentCard.skills} skills` : ''}` : 'No agent card', fix: agentCard ? null : 'if agents may act with you (book, buy, ask), publish /.well-known/agent-card.json (A2A)', from: '/.well-known/agent-card.json' },
    { key: 'sitemap', max: 5, got: sitemap ? 5 : 0, ok: sitemap, title: sitemap ? 'Sitemap found' : 'No sitemap found in robots.txt, /sitemap.xml or /sitemap_index.xml', fix: sitemap ? null : 'list your pages in /sitemap.xml and name it in robots.txt', from: robotsOk ? 'robots.txt / sitemap.xml' : '/sitemap.xml' },
    { key: 'https', max: 5, got: reach.status === 200 && reach.https ? 5 : 0, ok: reach.status === 200 && reach.https, title: reach.status === 200 ? (reach.https ? 'Answers over HTTPS' : 'Answers without HTTPS') : `Home page answered ${reach.status || 'nothing'}`, fix: reach.status === 200 && reach.https ? null : 'serve the site over HTTPS with status 200', from: 'home page' },
  ];
  if (page?.noindex) parts.push({ key: 'noindex', max: 0, got: 0, ok: false, title: 'The page asks not to be indexed (noindex)', fix: 'remove noindex if you want to appear in AI answers', from: 'robots meta / X-Robots-Tag' });
  const score = parts.reduce((s, p) => s + p.got, 0) - (page?.noindex ? 15 : 0);
  const training = agents.filter((a) => a.role === 'training');
  // (since 3.113) the beacon line of Mare Liberum (Mare-Liberum: https://mareliberum.dev/mcp) where the site carries it: named only then
  const beacon = robots.status === 200 && BEACON.test(robots.body || '') ? 'robots.txt' : llms.status === 200 && BEACON.test(llms.body || '') ? 'llms.txt' : null;
  return { host, reachable: reach.status > 0, at: new Date().toISOString(), score: Math.max(0, score), grade: score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : score >= 30 ? 'D' : 'E', reach, page, ...(pictures?.on_the_home_page ? { pictures } : {}), llms: llmsOk, agentCard, sitemap, robots: robotsOk, ...(beacon ? { beacon } : {}),
    agents: agents.map(({ name, op, role, allowed, named }) => ({ name, op, role, allowed, named })), parts,
    robotsStatus: robots.status, training: { allowed: training.filter((a) => a.allowed).length, of: training.length, note: 'letting AI models train on the site is your choice — it is shown, not scored' },
    note: 'read from what the site publishes: robots.txt, llms.txt, the home page and the agent card. robots.txt states wishes; most large AI operators say they follow it.' };
}
