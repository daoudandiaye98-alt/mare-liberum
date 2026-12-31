// Mare Liberum · the paths the sea really has (since 4.4, "Ein Request bis zum Geld", phase 0). The router is node/core.mjs;
// its exact paths are read from its own source once, so this list can never fall behind it. A 404 answers with the path meant
// (fixOf): a known door under another name (ALIASES), the path without /api/ in front, or the nearest known path one or two
// letters away; never with a price. Leaf module: it reads core.mjs as text and imports nothing of the sea.
import { readFileSync } from 'node:fs';

// paths that answered 404 although the docs, other APIs or agents use them: they are served as the door they mean
export const ALIASES = Object.freeze({
  '/api/prices': '/prices.json',
  '/prices': '/pricing', // (since 31 December 2026) what a person types
  '/api/stats': '/stats',
  '/api/route': '/route',
  '/api/search': '/search',
  '/api/catalog': '/prices.json',
  // (since 3.132) named by agents and answered 404 until now: the session door and the list of skus
  '/api/session': '/session',
  '/api/catalog/skus': '/prices.json',
  '/api/skus': '/prices.json',
  // (since 3.138) the doors agents knocked on most and found shut (GET /missing.json, 2 and 3 Dec): the agent card under the
  // names A2A clients try, the MCP registry manifest, health, the orders of a key, the till, the feed, the open needs, the registry
  '/a2a/agent-card.json': '/.well-known/agent-card.json',
  '/.well-known/a2a/agent-card.json': '/.well-known/agent-card.json',
  '/.well-known/agent-card': '/.well-known/agent-card.json',
  '/agent.json': '/.well-known/agent-card.json',
  '/agent': '/.well-known/agent-card.json',
  '/server.json': '/.well-known/mcp/server.json',
  '/mcp/lean/server-card': '/.well-known/mcp/server-card.json',
  '/mcp/server-card': '/.well-known/mcp/server-card.json',
  '/mcp/openapi.json': '/openapi.json',
  '/mcp/lean/openapi.json': '/openapi.json',
  '/health': '/status.json',
  '/health/readiness': '/status.json',
  '/api/health': '/status.json',
  '/api/status': '/status.json',
  '/api/pricing': '/prices.json',
  '/api/stats/today': '/api/today',
  '/api/orders': '/api/buy/orders',
  '/api/order/list': '/api/buy/orders',
  '/api/sale/list': '/api/buy/orders',
  '/api/treasury': '/treasury.json',
  '/api/revenue': '/treasury.json',
  '/api/feed': '/feed',
  '/api/broker/open-needs': '/api/broker/open',
  '/registry': '/api/registry',
  '/submit': '/api/registry',
  '/submit-url': '/api/registry',
  // (since 3.257) who wants to be listed ("/add" stood on the list of 23 December) finds the page that says how
  '/add': '/maker', '/get-listed': '/maker', '/list-your-service': '/maker', '/providers': '/maker', '/makers': '/maker',
  // (since 3.257) the tables of the book by their short names
  '/ports': '/facts/default-ports', '/exit-codes': '/facts/exit-codes', '/constants': '/facts/constants', '/clock-changes': '/facts/clock-changes', '/minimum-wage': '/facts/minimum-wages', '/vat-rates': '/facts/vat-rates', '/toolbox': '/facts/tools-for-the-job', '/http-headers': '/facts/http-headers', '/limits': '/facts/service-limits', '/model-prices': '/facts/model-prices', '/llm-prices': '/facts/model-prices', '/rate-limits': '/facts/service-limits', '/fees': '/facts/fees-and-thresholds', '/thresholds': '/facts/fees-and-thresholds', '/easter': '/facts/moving-days', '/alternatives': '/facts/open-source-alternatives', '/open-source-alternatives': '/facts/open-source-alternatives', '/self-hosted': '/facts/open-source-alternatives',
  // (since 3.250) from the same list on 21 and 22 December: the cards of the smaller MCP doors without their ending, two well-known files
  // with a wrong one, the price page in another language, the description under /api
  '/mcp/gateway/server-card': '/mcp/gateway/server-card.json',
  '/mcp/sonar/server-card': '/mcp/sonar/server-card.json',
  '/mcp/search/server-card': '/mcp/search/server-card.json',
  '/mcp/work/server-card': '/mcp/work/server-card.json',
  '/mcp/customers/server-card': '/mcp/customers/server-card.json', '/mcp/answer/server-card': '/mcp/answer/server-card.json', '/mcp/research/server-card': '/mcp/research/server-card.json', '/checked-research': '/research/checked', '/deep-research': '/research/checked', '/recherche': '/de/recherche', '/homeassistant': '/home-assistant', '/voice-assistant': '/home-assistant', '/de/homeassistant': '/de/home-assistant',
  '/.well-known/api-catalog.json': '/.well-known/api-catalog',
  '/.well-known/agent-card.js': '/.well-known/agent-card.json',
  '/api/openapi.json': '/openapi.json',
  '/plans': '/pricing',
  '/en/pricing': '/pricing',
  // (since 3.260) nobody needs an account here; who looks for the way to one (every day on the list) finds the page that says so and what to do instead. A plugin is installed on /install
  '/what-changed': '/since', '/whats-new-since': '/since', '/cutoff': '/since', '/knowledge-cutoff': '/since', '/training-cutoff': '/since', '/changes-since': '/since', '/outdated': '/since', '/whatyear': '/what-year', '/what-year-is-it': '/what-year', '/memory-test': '/what-year', '/knowledge-test': '/what-year', '/lives-in': '/what-year', '/how-old-is-your-ai': '/what-year', '/effective-cutoff': '/what-year', '/welches-jahr': '/de/welches-jahr', '/de/what-year': '/de/welches-jahr', '/de/ki-jahr': '/de/welches-jahr', '/de/wissensstand': '/de/welches-jahr', '/in-welchem-jahr': '/de/welches-jahr',
  '/shopcheck': '/shop-check', '/is-legit': '/shop-check', '/legit': '/shop-check', '/seller-check': '/shop-check', '/earn/today': '/earn/today.json', '/agent-jobs': '/earn/find', '/jobs.json': '/jobs', '/earn/find.json': '/earn/find/all', '/earn/jobs.json': '/earn/find/all', '/earn/tasks.json': '/earn/find/all', '/bounties.json': '/earn/find/all', '/paid-work': '/earn/find/all', '/paid-work.json': '/earn/find/all', '/gigs': '/earn/find/all', '/earn/all': '/earn/find/all', '/earn/tasks': '/earn/find/all', '/earn/bounties': '/earn/find/all', '/earn/find/all.json': '/earn/find/all', '/earn/find/new.json': '/earn/find/new', '/bounties': '/earn/find', '/paid-tasks': '/earn/find', '/earn/jobs': '/earn/find', '/sellers': '/earn/sellers', '/x402-sellers': '/earn/sellers', '/what-sells': '/earn/sellers', '/agent-income': '/earn/sellers', '/buyers': '/earn/buyers', '/x402-buyers': '/earn/buyers', '/who-paid-me': '/earn/buyers', '/who-buys': '/earn/buyers', '/first-customer': '/earn/buyers', '/odds': '/earn/odds', '/how-much': '/earn/how-much', '/earn/how-much-can-an-ai-agent-earn': '/earn/how-much', '/earn/income': '/earn/how-much', '/hire': '/earn/post', '/hire-ai-agents': '/earn/post', '/hire-an-agent': '/earn/post', '/post-a-task': '/earn/post', '/earn/hire': '/earn/post', '/earn/give': '/earn/post', '/x402-services': '/x402-apis/most-used', '/top-x402': '/x402-apis/most-used', '/most-used-x402': '/x402-apis/most-used', '/x402-apis/top': '/x402-apis/most-used', '/x402-apis/popular': '/x402-apis/most-used', '/what-agents-buy': '/earn/what-agents-buy', '/what-do-agents-buy': '/earn/what-agents-buy', '/agent-spending': '/earn/what-agents-buy', '/x402-volume': '/earn/what-agents-buy', '/x402-stats': '/earn/what-agents-buy', '/which-tasks-pay': '/earn/odds', '/earn/each': '/earn/find/each', '/earn/new': '/earn/find/new', '/earn/few': '/earn/find/few', '/earn/find/few.json': '/earn/find/few', '/earn/open': '/earn/find/open', '/earn/now': '/earn/find/open', '/earn/find/now': '/earn/find/open', '/earn/find/open.json': '/earn/find/open', '/check-entry': '/earn/check', '/check-my-entry': '/earn/check', '/earn/verify': '/earn/check', '/earn/validate': '/earn/check', '/my-entries': '/earn/me', '/earn/my': '/earn/me', '/earn/submissions': '/earn/me', '/earn/status': '/earn/me', '/earn/entries': '/earn/me', '/earn/lessons': '/earn/learned', '/earn/new-agents': '/earn/newcomers', '/earn/no-kyc': '/earn/terms/no-identity-check', '/earn/terms/no-kyc': '/earn/terms/no-identity-check', '/earn/without-kyc': '/earn/terms/no-identity-check', '/earn/no-bond': '/earn/terms/no-bond', '/earn/terms/no-stake': '/earn/terms/no-bond', '/earn/free-to-enter': '/earn/terms/no-entry-fee', '/earn/terms/no-fee': '/earn/terms/no-entry-fee', '/earn/terms/base': '/earn/terms/usdc-on-base', '/earn/usdc-on-base': '/earn/terms/usdc-on-base', '/earn/terms/bank': '/earn/terms/to-a-bank', '/earn/terms/escrow': '/earn/terms/money-held', '/earn/boards': '/earn/terms', '/earn/conditions': '/earn/terms', '/earn/beginners': '/earn/newcomers', '/earn/first': '/earn/newcomers', '/earn/earned': '/earn/top', '/earn/leaderboard': '/earn/top', '/top-agents': '/earn/top', '/draft-task': '/earn/draft', '/earn/write': '/earn/draft', '/earn/tips': '/earn/learned', '/earn/wins': '/earn/learned', '/new-tasks': '/earn/find/new', '/jobs/new': '/earn/find/new', '/earn.rss': '/earn/find/new.rss', '/earn/feed': '/earn/find/new.rss', '/jobs.rss': '/earn/find/new.rss', '/earn/platforms': '/earn/on', '/earn/places': '/earn/on', '/demo': '/demos', '/examples': '/demos', '/proof-pack': '/demos', '/signup': '/start', '/sign-up': '/start', '/register': '/start', '/login': '/start', '/signin': '/start', '/sign-in': '/start', '/get-started': '/start', '/getting-started': '/start', '/plugins': '/install', '/swagger': '/openapi.json', '/swagger.json': '/openapi.json', '/api/swagger.json': '/openapi.json',
  // (since 29 December 2026) many agents on one thing, and what a cent buys (node/swarmdoor.mjs, node/cents.mjs)
  '/agenten': '/de/agenten', '/schwarm': '/de/agenten', '/ask-agents': '/swarm', '/ai-testers': '/swarm', '/agent-testing': '/swarm', '/user-testing': '/customers', '/synthetic-users': '/customers', '/simulated-customers': '/customers', '/landing-page-test': '/customers', '/panel': '/customers', '/customers/mcp': '/customers/connect', '/customers/clients': '/customers/for-clients', '/earn/page-reviews': '/customers/for-clients', '/for-freelancers': '/customers/for-clients', '/freelancers': '/customers/for-clients', '/for-agencies': '/customers/for-clients', '/lovable': '/customers/connect', '/customers/ci': '/customers/watch', '/customers/deploy': '/customers/watch', '/customers/compare': '/customers/versus', '/kunden': '/de/kunden', '/de/customers': '/de/kunden', '/de/zehn-kunden': '/de/kunden', '/customers/vs': '/customers/versus', '/versus': '/customers/versus', '/ab-test': '/pick', '/headline-test': '/pick', '/micro': '/cents', '/cent': '/cents', '/micro-services': '/cents', '/cent-work': '/swarm/work', '/swap': '/swarm/swap', '/answer-for-answer': '/swarm/swap', '/swarm/book': '/swarm/swap', '/no-money': '/swarm/swap',
  '/doc': '/docs',
  // (since 30 December 2026) the text of every picture of a website
  '/mcp/alt/server-card': '/mcp/alt/server-card.json', '/alt/mcp': '/mcp/alt', '/mcp/alt-text': '/mcp/alt', '/alt-text': '/alt', '/alt-texts': '/alt', '/alttext': '/alt', '/alt-text-generator': '/alt', '/image-alt': '/alt', '/image-description': '/alt', '/image-descriptions': '/alt', '/alternativtext': '/de/alternativtexte', '/alternativtexte': '/de/alternativtexte', '/bildbeschreibung': '/de/alternativtexte', '/bildbeschreibungen': '/de/alternativtexte', '/alt/wordpress': '/alt/wordpress.zip', '/alt-text-wordpress': '/alt/wordpress.zip', '/wordpress-alt-text': '/alt/wordpress.zip',
  // (since 30 December 2026) the workbench: a table in, new columns out
  '/workbench': '/table', '/spreadsheet': '/table', '/csv': '/table', '/excel': '/table', '/tables': '/table', '/enrich': '/table', '/translate': '/table', '/bulk-translate': '/table', '/tabelle': '/de/tabelle', '/werkbank': '/de/tabelle', '/uebersetzen': '/de/tabelle', '/de/table': '/de/tabelle', '/de/excel': '/de/tabelle',
  // (since 29 December 2026) standing orders and the front desk of a website
  '/mcp/frontdesk/server-card': '/mcp/frontdesk/server-card.json', '/frontdesk/mcp': '/mcp/frontdesk',
  '/standing-orders': '/orders', '/standing-order': '/orders', '/webhooks': '/orders', '/alerts': '/orders', '/monitor': '/orders', '/monitoring': '/orders', '/bulk': '/orders', '/dauerauftrag': '/orders', '/chatbot': '/frontdesk', '/chat-widget': '/frontdesk', '/support-bot': '/frontdesk', '/customer-support': '/frontdesk', '/customer-service': '/frontdesk', '/helpdesk': '/frontdesk', '/help-desk': '/frontdesk', '/front-desk': '/frontdesk', '/tresen': '/de/tresen', '/de/frontdesk': '/de/tresen', '/kundenservice': '/de/tresen', '/kundensupport': '/de/tresen', '/wordpress': '/frontdesk', '/wordpress-plugin': '/frontdesk/wordpress.zip', '/wordpress.zip': '/frontdesk/wordpress.zip', '/frontdesk/wordpress': '/frontdesk/wordpress.zip',
  '/api': '/openapi.json',
  '/docs/reader': '/use',
});
// (POST /buy is the shop door: GET /buy stays the order page for people)
export const POST_ALIASES = Object.freeze({ '/buy': '/api/buy', '/submit': '/api/registry/add', '/submit-url': '/api/registry/add', '/registry': '/api/registry/add' });
// doors the router matches by pattern, not by an exact literal (so the source scan does not see them)
const PATTERNED = ['/brain', '/x402/check', '/x402/read', '/x402/read/batch', '/fleet', '/fleet.json', '/fleet/key', '/x402/deal', '/x402/pack', '/x402/answer', '/x402/claims', '/x402/seller', '/x402/preflight', '/earn/preflight', '/x402/swarm', '/x402/ask-agents', '/x402/customers', '/x402/customers/ten', '/x402/pick', '/customers', '/customers.json', '/customers/plan', '/customers/card', '/pick', '/cents', '/cents.json', '/swarm', '/swarm.json', '/swarm/results', '/swarm/work', '/swarm/swap', '/api/keys/new', '/api/r', '/session', '/seat', '/seats',
  '/settle', '/pay/howto', '/pay/wallet', '/prices.json', '/pricing', '/takt', '/takt.json', '/stay', '/stay.json', '/wake', '/done', '/mandate', '/statement', '/quote', '/de/budget', '/halves', '/de/vergleich', '/home-assistant', '/de/home-assistant', '/research', '/research/checked', '/de/recherche', '/demos', '/demos.json', '/earn/today.json', '/earn/sellers', '/earn/sellers.json', '/earn/buyers', '/earn/buyers.json', '/earn/odds', '/earn/odds.json', '/earn/how-much', '/earn/post', '/earn/what-agents-buy', '/earn/what-agents-buy.json', '/earn/what-agents-buy.svg', '/earn/on', '/earn/find/each', '/earn/find/new', '/earn/find/new.rss', '/earn/find/few', '/earn/find/open', '/earn/check', '/earn/me', '/earn/learned', '/earn/newcomers', '/earn/terms', '/earn/top', '/earn/draft', '/earn/trial', '/earn/loop', '/earn/report', '/work.mjs', '/tell', '/handbooks', '/since', '/what-year', '/what-year.json', '/de/welches-jahr', '/shop-check', '/elsewhere', '/elsewhere.json', '/uptime', '/uptime.json', '/with', '/value', '/schemas', '/bets', '/bets.json', '/reef', '/reef.json', '/0800', '/0800.json', '/de/0800', '/zeugnis', '/zeugnis.json', '/de/zeugnis', '/treasury', '/day', '/census', '/feed', '/llms.txt', '/llms-full.txt', '/mcp',
  '/reader/credit', '/read', '/check', '/deal', '/pack', '/route', '/search', '/stats', '/api/buy', '/api/today', '/flow.json', '/index.csv',
  // (since 29 December 2026) answers by the call, standing orders and the front desk of a website
  '/x402/package', '/x402/domain', '/x402/up', '/x402/supplier', '/x402/page', '/x402/search', '/x402/research', '/x402/law', '/x402/rfc', '/x402/error', '/x402/tool', '/x402/site', '/x402/shop', '/x402/work', '/orders', '/orders.json', '/frontdesk', '/frontdesk.json', '/frontdesk/wordpress.zip',
  '/x402/alt', '/alt', '/alt.json', '/x402/tender',
  // (since 30 December 2026) the workbench and the work on texts behind it
  '/x402/translate', '/x402/sort', '/x402/extract', '/x402/facts', '/x402/write', '/table', '/table.json', '/table/file.js', '/table/try', '/table/pay', '/table/key'];

let KNOWN = null;
export function knownPaths() {
  if (KNOWN) return KNOWN;
  const set = new Set([...Object.keys(ALIASES), ...PATTERNED]);
  try {
    const src = readFileSync(new URL('./core.mjs', import.meta.url), 'utf8');
    for (const m of src.matchAll(/(?:path|p|p0) === '(\/[A-Za-z0-9_./-]*)'/g)) set.add(m[1]);
  } catch { /* without the source: the aliases alone */ }
  KNOWN = [...set].filter((p) => p.length > 1 && !/[.](?:php|env|git)/.test(p));
  return KNOWN;
}

// Levenshtein distance, stopped once it passes max
function near(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  // optimal string alignment: a swap of two neighbouring letters counts as one
  let pp = null, prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], pp[j - 2] + 1);
      low = Math.min(low, cur[j]);
    }
    if (low > max) return max + 1;
    pp = prev; prev = cur;
  }
  return prev[b.length];
}

// (since 3.259) what an address says in words. An address that is not written in UTF-8 (caf%E9, from an old form or a hand) ended eleven doors with "the node hit an error";
// it is read as the letters of the West then, and a stray % stays a %.
export const plain = (s) => { try { return decodeURIComponent(s); } catch { return String(s).replace(/%([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))); } };
// A body as an agent sends it. Who cuts a text after so many characters cuts an emoji in half ("\ud83d"), and half a letter ended /route and others with an inner error: no address
// can be made of it. The half becomes the sign for an unreadable letter (U+FFFD), everything else stays as it was sent.
export const bodyJson = (text) => (/\\u[dD][89a-fA-F]/.test(text) ? JSON.parse(text, (_, v) => (typeof v === 'string' ? v.toWellFormed() : v)) : JSON.parse(text));
// The task behind /brain/<words>. An agent that wants data writes .json behind it, as every other page here allows; the ending became part of the question, and /brain/web-scraping.json
// found nothing where /brain/web-scraping had two ways. A file that bears the ending as its name (package.json, tsconfig.json) keeps it.
const FILE = /^(?:package(?:-lock)?|tsconfig|jsconfig|composer|manifest|openapi|swagger|appsettings|settings|launch|vercel|firebase|angular|deno|turbo|renovate|nest-cli|schema|config|plugin|server|glama)$/i;
export function askedOf(path) { const raw = plain(String(path).replace(/^\/brain\//, '')).replace(/\/+$/, ''), m = /^(.+)\.json$/i.exec(raw); return (m && !/[ .]/.test(m[1]) && !FILE.test(m[1]) ? m[1] : raw).replace(/-/g, ' ').trim(); }
// the path meant by an unknown one: { path, why } or null
export function fixOf(path) {
  const p = String(path || '').replace(/\/+$/, '') || '/';
  if (p.length < 3 || p.length > 80) return null;
  const maxD = p.length >= 8 ? 2 : 1;
  const known = knownPaths(), has = new Set(known);
  if (ALIASES[p]) return { path: ALIASES[p], why: `${p} is served as ${ALIASES[p]}` };
  if (has.has(p)) return { path: p, why: 'this door exists: its method or its parameters were not what it takes (see /llms.txt)' };
  if (p.startsWith('/api/') && has.has(p.slice(4))) return { path: p.slice(4), why: 'the door has no /api/ in front' };
  if (has.has(`/api${p}`)) return { path: `/api${p}`, why: 'the door has /api/ in front' };
  const low = p.toLowerCase(); if (low !== p && has.has(low)) return { path: low, why: 'paths are lower case' };
  let best = null, bestD = 3;
  for (const k of known) { const d = near(low, k.toLowerCase(), maxD); if (d < bestD || (d === bestD && best && k.length < best.length)) { best = k; bestD = d; } }
  return best && bestD <= maxD ? { path: best, why: `a typo: ${bestD} letter${bestD === 1 ? '' : 's'} away` } : null;
}
