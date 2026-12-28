// Mare Liberum · where to go when the reader of the sea cannot (since 3.250). Some pages hold no text until a script has run, and this reader ran none: it gave back an
// empty page and said nothing. Now it says why, and names the services that do run the script.
// (since 3.272) most of these pages are opened by the sea itself in a browser of its own (node/deep.mjs). What stands here is for the rest: the browser is busy or away.
// A site that asks whether a person is there is left closed, and then nobody is named either: that is a no like any other
// The rules of the list, the same for everybody on it:
//   why      only where the sea itself cannot, never beside an answer it gave; and never for a page whose robots.txt or owner turns readers away: nobody is
//            named as a way around a no
//   order    what needs no key first, then by the alphabet. A partnership moves nobody up, brings nobody in and keeps nobody out
//   partner  a service that pays the sea for a customer says so in the same line (partner: true) and with PARTNER_RULE. The links come from config/partners.json or
//            MARE_PARTNERS; empty, as it ships, means that nobody pays
//   facts    each line was read in the service's own documentation on the day it names (read)
// The page /elsewhere shows the whole list, as data at /elsewhere.json. A leaf: it imports the page frame and nothing of the reader.
import { readFileSync } from 'node:fs';
import { page, esc } from './pages.mjs';

export const PARTNER_RULE = 'A service marked as partner pays the sea when somebody becomes its customer through this link. That changes neither the order nor who is on the list.';
export const ELSEWHERE = Object.freeze({ path: '/elsewhere', words: 30, on: '2026-12-22' });
const S = (id, name, url, docs, does, key, more = {}) => Object.freeze({ id, name, url, docs, does, key, ...more });
export const SERVICES = Object.freeze([
  S('jina', 'Jina Reader', 'https://jina.ai/reader', 'https://github.com/jina-ai/reader', 'the page as Markdown after its script has run', false, { open: 'https://r.jina.ai/', free: '20 pages a minute' }),
  S('apify', 'Apify Website Content Crawler', 'https://apify.com/apify/website-content-crawler', 'https://apify.com/apify/website-content-crawler', 'one page or a whole site as Markdown, with a browser where a page needs one', true),
  S('brightdata', 'Bright Data', 'https://brightdata.com/products/web-unlocker', 'https://docs.brightdata.com/products/mcp-server/overview', 'the page as Markdown after its script has run, also over MCP', true, { free: '5,000 requests a month' }),
  S('browserbase', 'Browserbase', 'https://www.browserbase.com', 'https://docs.browserbase.com/features/fetch', 'a real browser session: reads, clicks and types (its Fetch API alone runs no script)', true),
  S('cloudflare', 'Cloudflare Browser Rendering', 'https://developers.cloudflare.com/browser-rendering/', 'https://developers.cloudflare.com/browser-rendering/rest-api/markdown-endpoint/', 'the page as Markdown after its script has run, over REST', true),
  S('firecrawl', 'Firecrawl', 'https://www.firecrawl.dev', 'https://docs.firecrawl.dev/features/scrape', 'one page or a whole site as Markdown after its script has run', true),
  S('olostep', 'Olostep', 'https://www.olostep.com', 'https://docs.olostep.com/features/scrapes', 'the page as Markdown after its script has run, also in batches', true, { free: 'the first 500 credits' }),
]);
// the links of the operator: { "<id>": { "url": "https://…", "since": "YYYY-MM-DD" } }; anything else is no partner
let kept = null; export function partnersOf(env = process.env) {
  const read = (t) => { try { const j = JSON.parse(t), out = {}; for (const [k, v] of Object.entries(j)) if (SERVICES.some((s) => s.id === k) && /^https:\/\/[^\s<>"']{4,300}$/.test(v?.url || '') && /^\d{4}-\d\d-\d\d$/.test(v?.since || '')) out[k] = { url: v.url, since: v.since }; return out; } catch { return {}; } };
  if (env.MARE_PARTNERS) return read(env.MARE_PARTNERS); if (!kept) { let t = '{}'; try { t = readFileSync(new URL('../config/partners.json', import.meta.url), 'utf8'); } catch { /* no file, no partner */ } kept = read(t); } return kept;
}
// the list as it is said; target: the page, for the one that takes it in its address
export const listOf = (partners = partnersOf(), target = null) => SERVICES.map((s) => { const p = partners[s.id]; return { name: s.name, does: s.does, url: p ? p.url : s.url, needs_key: s.key, ...(s.free ? { free: s.free } : {}), ...(s.open && target ? { open: `${s.open}${target}` } : {}), ...(p ? { partner: true } : {}) }; });
// a reading that brought no text because the page is a shell: { why, services } or null. Nothing for an error, a refusal or a page with words
export const isShell = (r) => !!r && r.jsOnly === true && !r.error && !r.blocked && !r.browser?.person && (Number(r.words) || 0) < ELSEWHERE.words;
export const WHY = 'The page answered, but its text only appears after a script has run, and this reader runs no scripts.';
export const whyOf = (r) => (r?.browser?.why ? `The page answered, but its text only appears after a script has run, and ${r.browser.why}.` : WHY);
export function elsewhereFor(r, base = '', partners = partnersOf()) { if (!isShell(r)) return null; const l = listOf(partners, pageOf(r)); return { why: whyOf(r), services: l, order: 'no key first, then by the alphabet', ...(l.some((x) => x.partner) ? { partner_rule: PARTNER_RULE } : {}), about: `${String(base).replace(/\/+$/, '')}${ELSEWHERE.path}` }; }
// the address of the page itself, never one that leads through the sea
const pageOf = (r) => { const u = String(r.final || r.url || ''); return /^https?:\/\/[^\s<>"']+$/.test(u) && !/\/via\//.test(u) ? u : null; };
// the same in two lines, where the text of the page would stand
// (since 3.272) a page behind the question whether a person is there: one line, and no way around it
export const CLOSED = '(The page keeps its text behind a question whether a person is there. This reader does not answer it and names no way around it.)';
export function shellNote(r, partners = partnersOf()) { if (r?.browser?.person && !r.error && !r.blocked) return CLOSED; if (!isShell(r)) return ''; const [first, ...rest] = listOf(partners, pageOf(r)), mark = (x) => `${x.name}${x.partner ? ' (partner)' : ''}`; return `(${whyOf(r)}\nServices that run them: ${first.open ? `${first.name} without a key, ${first.open}` : mark(first)}; with a key ${rest.map(mark).join(', ')}. The list and its rules: https://mareliberum.dev${ELSEWHERE.path})`; }
export const elsewhereDoc = (base, partners = partnersOf()) => ({ what: 'Services that read a page this reader cannot, because its text only appears after a script has run. Named where the sea cannot help itself, never beside an answer it gave.', order: 'no key first, then by the alphabet', partners: Object.keys(partners).length, partner_rule: PARTNER_RULE, never: 'for a page whose robots.txt or owner turns readers away, or that asks whether a person is there', read: ELSEWHERE.on, services: SERVICES.map((s, i) => ({ ...listOf(partners)[i], documentation: s.docs })), change: `A line is wrong or a service is missing: ${base}/about#contact` });
export const elsewherePage = (base, partners = partnersOf()) => { const d = elsewhereDoc(base, partners); return page(base, ELSEWHERE.path, 'When our reader cannot: services that run the script · Mare Liberum', 'Some pages hold no text until a script has run. Mare Liberum opens them in a browser of its own; where that cannot be done it names the services that do, by one open rule.', `<h1>When our reader cannot</h1><p>Some pages hold no text until a script has run. Our reader opens them in a browser of its own. When that browser is busy or finds nothing, the answer says so and names services that run the script. Nobody on this list paid to be on it.</p>
<table><tbody>${d.services.map((s) => `<tr><td><a href="${esc(s.url)}" rel="${s.partner ? 'sponsored ' : ''}nofollow noopener">${esc(s.name)}</a>${s.partner ? ' <small class="tag">partner</small>' : ''}</td><td>${esc(s.does)}<br><small class="muted">${s.needs_key ? 'needs a key' : 'no key needed'}${s.free ? `, free: ${esc(s.free)}` : ''} · <a href="${esc(s.documentation)}" rel="nofollow noopener">source</a></small></td></tr>`).join('')}</tbody></table>
<h2>The rules</h2><ul><li>Order: ${esc(d.order)}.</li><li>${esc(PARTNER_RULE)} ${d.partners ? '' : 'Today nobody does.'}</li><li>Nobody is named for a page whose robots.txt or owner turns readers away, or that asks whether a person is there.</li><li>Each line was read in the service's own documentation on ${esc(d.read)}.</li></ul><p><a href="${esc(base)}${ELSEWHERE.path}.json">as data</a> · <a href="${esc(base)}/reader">the reader</a></p>`, null); };
