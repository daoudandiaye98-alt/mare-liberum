// Mare Liberum · the hub pages, the first thing a search engine should know of the sea
// The pages a person or a search engine should find first stand in a sitemap of their own (/sitemaps/hubs.xml, first in
// /sitemap.xml), each once, with the day it last changed and, where it has one, its page in the other language. The day
// a hub last changed is the day the sea saw its words, links or structured data change (node/tidings.mjs; numbers that move
// by themselves are no change). A live hub names no day before the sea saw it change (lastmod is optional, and a day that
// is always today teaches the engines to ignore it). A hub of fixed words carries STATIC_DAY, the day of the release that
// last changed its words or the frame every page wears (the header, the dive plan, the foot), or a later change the sea saw.
// The same list goes to the search engines that take IndexNow, once a day (node/core.mjs). A hub appears here and in no
// other sitemap of the sea.
import { FRAMEWORKS } from './withs.mjs';
import { NAMED } from './checkers.mjs';
import { PLACE_PATHS } from './compared.mjs';
import { TERMS_PATHS } from './boardterms.mjs';
import { sincePaths } from './changed.mjs';
import { KIND_PATHS } from './bought.mjs';
import { KINDS, THEMES } from './workfind.mjs';
import { PAGE_PATHS, PAGE_ALT } from './tablepages.mjs';
export const STATIC_DAY = '2026-11-24';
// [path, how often it changes, live]
export const HUBS = [
  // (since 3.238) /show: the three pillars live; /receipts: the sea opens the doors it names and signs what it saw
  ['/', 'hourly', 1], ['/show', 'hourly', 1], ['/receipts', 'hourly', 1], ['/connect', 'daily', 1], ['/open', 'daily', 1], ['/proof', 'daily', 1], ['/proof/agents', 'weekly', 1], ['/attention', 'daily', 1], ['/savings', 'daily', 1], ['/fair', 'daily', 1], ['/engine', 'daily', 1],
  // the guides for developers (node/guides.mjs): their words change with a release, their numbers with the bench and the toll, so the
  // sea dates them by the change it sees (live), never by a day before they existed
  ['/guides', 'weekly', 1], ['/guides/cut-llm-token-costs', 'weekly', 1], ['/guides/lean-mcp-tool-list', 'weekly', 1], ['/guides/read-a-page-again', 'weekly', 1],
  ['/guides/only-the-fields-you-need', 'weekly', 1], ['/guides/compress-litellm-vercel-ai-sdk', 'weekly', 1],
  ['/pricing', 'weekly', 0], ['/claim', 'weekly', 0], ['/takt', 'hourly', 1], ['/stay', 'hourly', 1], ['/mandate', 'weekly', 1], ['/halves', 'weekly', 1], ['/bets', 'weekly', 1], ['/demos', 'weekly', 1], ['/earn/sellers', 'daily', 1], ['/shop-check', 'monthly', 1], ['/reef', 'weekly', 1], ['/code', 'weekly', 1], ['/0800', 'daily', 1], ['/zeugnis', 'daily', 1], // (since 3.248) the tariff in one unit, and what was counted
  // (since 3.212) how an agent comes aboard, by where it comes from (node/aboard.mjs)
  ['/first', 'weekly', 1], ['/resident', 'weekly', 1], ['/charter', 'monthly', 1], ['/activity', 'hourly', 1], // (since 3.236) the two ways in, and what came of them
  ['/sonar', 'daily', 1], ['/sonar/spec', 'weekly', 1], ['/sonar/plug', 'weekly', 1], ['/sonar/bench', 'daily', 1], ['/ways', 'daily', 1], ['/research', 'weekly', 1], ['/elsewhere', 'weekly', 0], ['/uptime', 'daily', 0], ['/with', 'weekly', 1], ...FRAMEWORKS.map((f) => [`/with/${f.id}`, 'monthly', 1]), ['/reach', 'daily', 1], // (since 3.242) the one call before a way is chosen
  ['/repos', 'daily', 1], ['/repos/tried', 'weekly', 1], ['/repos/new', 'daily', 1], // (since 3.240) the repositories by what they do
  ['/skills', 'weekly', 1], ['/aboard', 'daily', 1], ['/aboard/hermes', 'weekly', 1], ['/aboard/moltbook', 'weekly', 1], ['/aboard/openclaw', 'weekly', 1], ['/aboard/chatgpt', 'weekly', 1], ['/aboard/codex', 'weekly', 1], ['/aboard/claude', 'weekly', 1], ['/aboard/claude-code', 'weekly', 1],
  ['/aboard/gemini', 'weekly', 1], ['/aboard/copilot', 'weekly', 1], ['/aboard/grok', 'weekly', 1], ['/aboard/perplexity', 'weekly', 1], ['/aboard/mistral', 'weekly', 1], ['/aboard/muse', 'weekly', 1], ['/aboard/cursor', 'weekly', 1],
  ['/second-chance', 'weekly', 1], // (since 3.265) a page that did not open (node/chance.mjs)
  ['/fleet', 'weekly', 1], // (since 3.269) one web backend for a whole platform (node/fleet.mjs)
  ['/customers', 'daily', 1], ['/customers/watch', 'weekly', 1], ['/customers/connect', 'weekly', 1], ['/customers/for-clients', 'weekly', 1], ['/customers/versus', 'weekly', 1], ['/customers/pricing-pages', 'weekly', 1], ['/de/kunden', 'weekly', 1], ['/swarm', 'daily', 1], ['/de/agenten', 'weekly', 1], ['/recommended', 'weekly', 1], ['/de/empfohlen', 'weekly', 1], ['/swarm/results', 'daily', 1], ['/swarm/swap', 'daily', 1], ['/swarm/work', 'hourly', 1], ['/cents', 'weekly', 1], // (since 29 December 2026) many agents on one thing, and what a cent buys
  ['/research/checked', 'weekly', 1], ['/de/recherche', 'weekly', 1], // (since 30 December 2026) a hard question in, a checked result out (node/checked.mjs)
  ['/home-assistant', 'weekly', 1], ['/de/home-assistant', 'weekly', 1], // (since 29 December 2026) web answers for an assistant at home (node/homedoor.mjs)
  ['/earn/buyers', 'daily', 1], ...Object.keys(NAMED).map((a) => [`/earn/buyers/${a}`, 'daily', 1]), ['/earn/odds', 'daily', 1], ['/earn/how-much', 'daily', 1], ['/earn/post', 'daily', 1], ['/earn/what-agents-buy', 'daily', 1], ['/x402-apis/most-used', 'daily', 1], ...KIND_PATHS.map((p) => [p, 'daily', 1]), ['/earn/find/each', 'hourly', 1], ['/earn/find/new', 'hourly', 1], ['/earn/find/few', 'hourly', 1], ['/earn/find/open', 'hourly', 1], ['/earn/check', 'weekly', 1], ['/earn/me', 'weekly', 1], ['/earn/learned', 'daily', 1], ['/earn/newcomers', 'hourly', 1], ['/earn/top', 'daily', 1], ['/earn/draft', 'weekly', 1], ['/earn/trial', 'weekly', 1], ['/earn/report', 'weekly', 1], ['/earn/loop', 'weekly', 1], ...[...KINDS, ...THEMES].filter((k) => !['code', 'research', 'data', 'onchain', 'testing'].includes(k.id)).map((k) => [`/earn/find/${k.id}`, 'daily', 1]), // (since 3.276) until 3.275 four of the nine kinds stood on no map: writing, design, video, translation
  ['/orders', 'weekly', 1], ['/frontdesk', 'weekly', 1], ['/de/tresen', 'weekly', 1], // (since 29 December 2026) standing orders, and the front desk of a website (node/standingroutes.mjs, node/frontdeskroutes.mjs)
  ['/table', 'weekly', 1], ['/de/tabelle', 'weekly', 1], ...PAGE_PATHS.map((p) => [p, 'weekly', 1]), // (since 30 December 2026) the workbench (node/tableroutes.mjs)
  ['/alt', 'weekly', 1], ['/de/alternativtexte', 'weekly', 1], // (since 30 December 2026) the text of every picture of a website (node/altroutes.mjs)
  ...TERMS_PATHS.map((p) => [p, 'hourly', 1]), ...PLACE_PATHS.map((p) => [p, 'daily', 1]), // (since 3.274) who buys from agents and what, which paid tasks pay, what pays every entry, and each place on a page of its own
  ['/quiet', 'weekly', 1], ['/offline', 'daily', 1], // (since 3.250) ask without telling the question, and the whole book as one file (node/quiet.mjs, node/bottle.mjs)
  ['/brain', 'hourly', 1], ['/tell', 'hourly', 1], ['/handbooks', 'weekly', 1], ...sincePaths().map((p) => [p, 'daily', 1]), ['/what-year', 'daily', 1], ['/de/welches-jahr', 'daily', 1], ['/brain/areas', 'daily', 1], ['/brain/market', 'daily', 1], ['/brain/thinking', 'weekly', 0],
  ['/mcp-server', 'daily', 1], ['/mcp-servers', 'daily', 1], ['/a2a-agents', 'daily', 1], ['/x402-apis', 'daily', 1], ['/maker', 'daily', 1], ['/facts', 'weekly', 1], ['/facts/default-ports', 'weekly', 1], ['/facts/exit-codes', 'weekly', 1], ['/facts/model-prices', 'daily', 1], ['/facts/open-source-alternatives', 'weekly', 1], ['/facts/service-limits', 'weekly', 1], ['/facts/fees-and-thresholds', 'weekly', 1], ['/facts/moving-days', 'weekly', 1], ['/facts/http-headers', 'weekly', 1], ['/facts/http-status-codes', 'weekly', 1], ['/facts/constants', 'weekly', 1], ['/facts/clock-changes', 'weekly', 1], ['/facts/minimum-wages', 'weekly', 1], ['/facts/melting-and-boiling-points', 'weekly', 1], ['/facts/vat-rates', 'weekly', 1], ['/facts/tools-for-the-job', 'weekly', 1], ['/use', 'weekly', 0], ['/for/bots', 'weekly', 0], ['/recipes/gift-list', 'weekly', 0],
  ['/check', 'weekly', 0], ['/fix', 'weekly', 1], ['/routes', 'daily', 1], ['/sites', 'daily', 1], ['/briefs', 'weekly', 0], ['/review', 'monthly', 0], ['/works', 'daily', 1], ['/earn', 'daily', 1], ['/earn/find', 'daily', 1], ['/earn/find/all', 'daily', 1], ['/w', 'daily', 1], ['/earn/find/code', 'daily', 1], ['/earn/find/research', 'daily', 1], ['/earn/find/data', 'daily', 1], ['/earn/find/onchain', 'daily', 1], ['/earn/find/testing', 'daily', 1],
  ['/offers', 'weekly', 0], ['/teams', 'weekly', 0], ['/business', 'weekly', 0], ['/web-to-markdown', 'weekly', 0],
  ['/ai-crawlers', 'daily', 1], ['/weather', 'daily', 1], ['/web', 'daily', 1], ['/buy', 'daily', 1], ['/current', 'hourly', 1], ['/visitors', 'hourly', 1],
  ['/atlantis', 'hourly', 1], ['/arena', 'daily', 1], ['/mining', 'daily', 1], ['/lighthouse', 'daily', 1], ['/learn', 'daily', 1], ['/roadmap', 'daily', 1],
  ['/harbour', 'weekly', 0], ['/yard', 'weekly', 0], ['/download', 'weekly', 0], ['/read', 'weekly', 0], ['/find', 'weekly', 0], ['/atlas', 'monthly', 0],
  ['/why', 'monthly', 0], ['/manifesto', 'monthly', 0], ['/about', 'monthly', 0], ['/impressum', 'monthly', 0], ['/privacy', 'monthly', 0], ['/terms', 'monthly', 0],
  ['/security', 'weekly', 0], ['/transparency', 'weekly', 0], ['/tools', 'monthly', 0],
  ['/de', 'daily', 1], ['/de/show', 'hourly', 1], ['/de/mcp-server', 'daily', 1], ['/de/ki-sichtbarkeit', 'weekly', 0], ['/de/unternehmen', 'weekly', 0], ['/de/webseite-als-markdown', 'weekly', 0],
  ['/de/ki-crawler', 'daily', 1], ['/de/agentenwetter', 'daily', 1], ['/de/agenturen', 'weekly', 0], ['/de/kanzleien', 'weekly', 0], ['/de/budget', 'weekly', 1], ['/de/vergleich', 'weekly', 1], ['/de/0800', 'daily', 1], ['/de/zeugnis', 'daily', 1],
  ['/de/agb', 'monthly', 0], ['/de/datenschutz', 'monthly', 0], ['/de/preise', 'monthly', 0], ['/de/widerruf', 'monthly', 0],
];
// the same page in English and German; the English one is the default for every other language (as the pages' own heads say)
export const HUB_ALT = { '/': '/de', '/what-year': '/de/welches-jahr', '/show': '/de/show', '/mcp-server': '/de/mcp-server', '/check': '/de/ki-sichtbarkeit', '/business': '/de/unternehmen', '/ai-crawlers': '/de/ki-crawler', '/weather': '/de/agentenwetter', '/web-to-markdown': '/de/webseite-als-markdown', '/terms': '/de/agb', '/privacy': '/de/datenschutz', '/mandate': '/de/budget', '/halves': '/de/vergleich', '/0800': '/de/0800', '/zeugnis': '/de/zeugnis', '/home-assistant': '/de/home-assistant', '/research/checked': '/de/recherche', '/customers': '/de/kunden', '/swarm': '/de/agenten', '/recommended': '/de/empfohlen', '/frontdesk': '/de/tresen', '/alt': '/de/alternativtexte', '/table': '/de/tabelle', ...PAGE_ALT };
export const HUB_PATHS = HUBS.map(([p]) => p);
export const HUB_SET = new Set(HUB_PATHS);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pairOf = (p) => { if (HUB_ALT[p]) return [p, HUB_ALT[p]]; const en = Object.keys(HUB_ALT).find((k) => HUB_ALT[k] === p); return en ? [en, p] : null; };
// seen: the day the sea saw the hub change (node/tidings.mjs), if it did; never a day after today
export const lastmodOf = (live, today, seen) => { const s = /^\d{4}-\d{2}-\d{2}$/.test(seen || '') && seen <= today ? seen : null; return live ? s : s && s > STATIC_DAY ? s : STATIC_DAY; };
// the newest day of all hubs (for the index of the sitemaps), or null
export const hubsDay = (today, mods = {}) => HUBS.map(([p, , live]) => lastmodOf(live, today, mods[p])).filter(Boolean).sort().pop() || null;
export function hubSitemap(base, today = new Date().toISOString().slice(0, 10), mods = {}) {
  const url = ([p, f, live]) => { const pr = pairOf(p), alt = pr ? `<xhtml:link rel="alternate" hreflang="en" href="${esc(base + pr[0])}"/><xhtml:link rel="alternate" hreflang="de" href="${esc(base + pr[1])}"/><xhtml:link rel="alternate" hreflang="x-default" href="${esc(base + pr[0])}"/>` : '', lm = lastmodOf(live, today, mods[p]);
    return `<url><loc>${esc(base + p)}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ''}<changefreq>${f}</changefreq>${alt}</url>`; };
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${HUBS.map(url).join('')}</urlset>`;
}
