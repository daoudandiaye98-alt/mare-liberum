// Mare Liberum · arrivals from an answer (since 3.94, "Die Ankunft aus der Antwort"). When an assistant (ChatGPT, Perplexity,
// Gemini, Copilot, Grok, Claude, Meta AI) links a page of the sea in an answer and a person opens it, the sea counts that
// arrival: the name of the assistant and the kind of page, once per network, assistant, kind of page and UTC day.
//   who      a person in a browser who navigates to the page: connect's countable(m, 'go') (node/connect.mjs), so never the
//            sea's own calls, crawlers, programs, driven browsers or prefetches
//   from     the parameter utm_source names an assistant (the exact values in ARRIVAL.utm), or the Referer's host is one of
//            the assistants' hosts (ARRIVAL.hosts); a Referer is read for its host only
//   kept     only the assistant's name and the kind of page, as counts of a day (arrival:day:<YYYY-MM-DD>, kept nine days);
//            never the Referer's path, the query, the address or the client string. A network is held in memory for the day
//            as an HMAC under a key the process draws for itself and never writes down, as connect holds its presses
//   same     the page itself is the same for everyone: an arrival changes no byte of what is answered
//   shown    /funnel.json and /open.json, field arrivals: today by assistant and kind of page, the last seven days, one line
//   search   (since 3.279) the same count, by the same rule, for the people a search engine sends (field arrivals.from_search): its name from the
//            host of the Referer, and never the words that were searched, which no engine sends along. Until then nobody could say whether
//            the 10,000 pages a day the engines read here ever brought a person
//   posts    (since 30 December 2026) and by the same rule the people who follow a link somebody shared: a post, a thread, a chat in the browser (field arrivals.from_posts), its name from
//            the host of the Referer, never which post it was. Until then nobody could say whether a post had brought one person
//   drew     (since 30 December 2026) of those who arrived, the browsers that went on to load the style sheet of the page. Most programs that call themselves a browser take the
//            text and go: that day twelve "people from Google" were counted before three in the morning, while the report of Google itself named three clicks in four weeks
// The module imports only connect's rule and the guard's network name; nothing here leads to the deal check or the flow.
import { createHmac, randomBytes } from 'node:crypto';
import { countable } from './connect.mjs';
import { netKey } from './guard.mjs';

export const ARRIVAL = Object.freeze({
  // the values of utm_source that name an assistant (compared without case and outer spaces) and the name each is counted under
  utm: Object.freeze({ 'chatgpt.com': 'chatgpt', chatgpt: 'chatgpt', 'perplexity.ai': 'perplexity', perplexity: 'perplexity', 'gemini.google.com': 'gemini', gemini: 'gemini', 'copilot.microsoft.com': 'copilot', 'copilot.com': 'copilot', copilot: 'copilot', 'grok.com': 'grok', grok: 'grok', 'claude.ai': 'claude', claude: 'claude', 'meta.ai': 'meta', 'meta ai': 'meta' }),
  // the hosts of the assistants' answers, as a Referer names them
  hosts: Object.freeze({ 'chatgpt.com': 'chatgpt', 'chat.openai.com': 'chatgpt', 'perplexity.ai': 'perplexity', 'www.perplexity.ai': 'perplexity', 'gemini.google.com': 'gemini', 'copilot.microsoft.com': 'copilot', 'copilot.com': 'copilot', 'grok.com': 'grok', 'claude.ai': 'claude', 'meta.ai': 'meta', 'www.meta.ai': 'meta' }),
  // the names in the order a line gives them, with the words a person reads
  names: Object.freeze([['chatgpt', 'ChatGPT'], ['perplexity', 'Perplexity'], ['gemini', 'Gemini'], ['copilot', 'Copilot'], ['grok', 'Grok'], ['claude', 'Claude'], ['meta', 'Meta AI']]),
  // the kinds of page an arrival is counted on (since 3.204 also an entry of the open index, a site's page, the index pages and
  // the earning page, which were counted as other before)
  // (since 3.279) the pages below /earn count as earn, and the ways off an error, the code book, the needs and the paid services have a kind of their own: they were other before
  // (since 30 December 2026) and the families that were still other: in the first hours of that day Google sent nine people there, and nobody could say to which page
  families: Object.freeze({ customers: 'customers', kunden: 'customers', swarm: 'swarm', agenten: 'swarm', recommended: 'swarm', empfohlen: 'swarm', cents: 'cents', pick: 'pick', connect: 'connect', brain: 'brain', first: 'first', sonar: 'sonar', read: 'read', r: 'read', 'web-to-markdown': 'read', check: 'check', 'ki-sichtbarkeit': 'check', law: 'law', rfc: 'law', brief: 'brief', briefs: 'brief', repos: 'repos', 'mcp-server': 'servers', 'mcp-servers': 'servers', 'a2a-agents': 'servers', facts: 'facts', with: 'with', aboard: 'aboard', guides: 'guides' }),
  doors: Object.freeze(['seen', 'series', 'quote', 'bfcm', 'history', 'buy', 'deal', 'decide', 'atlas', 'home', 'trust', 'e', 'site', 'index', 'earn', 'reef', 'code', 'ways', 'apis', 'house', 'checked', 'customers', 'swarm', 'cents', 'pick', 'connect', 'brain', 'first', 'sonar', 'read', 'check', 'law', 'brief', 'repos', 'servers', 'facts', 'with', 'aboard', 'guides', 'other']), // house (since 29 December 2026): web answers for an assistant at home (node/homedoor.mjs)
  // the search engines a person can come from, by the host a Referer names (since 3.279); an app of Google on a phone names itself instead of a host
  engines: Object.freeze([['google', 'Google', /^(?:(?:www\.)?google\.(?:com?\.)?[a-z]{2,3}|com\.google\.android\.googlequicksearchbox)$/], ['bing', 'Bing', /^(?:www\.|cn\.)?bing\.com$/], ['duckduckgo', 'DuckDuckGo', /^(?:html\.|lite\.|www\.)?duckduckgo\.com$/], ['yandex', 'Yandex', /^(?:www\.)?(?:yandex\.(?:com|ru|kz|by|uz|com\.tr)|ya\.ru)$/], ['yahoo', 'Yahoo', /^(?:[a-z]{2}\.)?search\.yahoo\.(?:com|co\.jp)$/], ['brave', 'Brave', /^search\.brave\.com$/], ['ecosia', 'Ecosia', /^(?:www\.)?ecosia\.org$/], ['startpage', 'Startpage', /^(?:www\.)?startpage\.com$/], ['qwant', 'Qwant', /^(?:www\.)?qwant\.com$/], ['kagi', 'Kagi', /^kagi\.com$/], ['baidu', 'Baidu', /^(?:www\.|m\.)?baidu\.com$/], ['naver', 'Naver', /^(?:m\.)?search\.naver\.com$/], ['seznam', 'Seznam', /^search\.seznam\.cz$/]]),
  // the places where somebody puts a link before others (since 30 December 2026), by the host a Referer names; the apps of some of them on a phone name themselves instead of a host
  shared: Object.freeze([['linkedin', 'LinkedIn', /^(?:(?:[a-z]{2,3}\.)?linkedin\.com|lnkd\.in|com\.linkedin\.android)$/], ['x', 'X', /^(?:t\.co|(?:www\.|mobile\.)?(?:x|twitter)\.com|com\.twitter\.android)$/], ['hackernews', 'Hacker News', /^(?:news\.ycombinator\.com|hckrnews\.com|hn\.algolia\.com)$/], ['reddit', 'Reddit', /^(?:(?:www|old|new|out|m)\.)?reddit\.com$|^com\.reddit\.frontpage$/], ['facebook', 'Facebook', /^(?:(?:www|web|m|l|lm)\.)?facebook\.com$/], ['instagram', 'Instagram', /^(?:(?:www|l)\.)?instagram\.com$/], ['threads', 'Threads', /^(?:(?:www|l)\.)?threads\.(?:net|com)$/], ['youtube', 'YouTube', /^(?:(?:www|m)\.)?youtube\.com$/], ['bluesky', 'Bluesky', /^(?:go\.)?bsky\.app$/], ['telegram', 'Telegram', /^(?:t\.me|web\.telegram\.org|org\.telegram\.messenger)$/], ['whatsapp', 'WhatsApp', /^(?:web\.whatsapp\.com|com\.whatsapp)$/], ['discord', 'Discord', /^(?:(?:ptb|canary)\.)?discord\.com$/], ['slack', 'Slack', /^app\.slack\.com$/], ['github', 'GitHub', /^github\.com$/], ['producthunt', 'Product Hunt', /^(?:www\.)?producthunt\.com$/], ['devto', 'DEV', /^dev\.to$/], ['medium', 'Medium', /^(?:[a-z0-9-]+\.)?medium\.com$/], ['xing', 'XING', /^(?:www\.)?xing\.com$/]]),
  keepSeconds: 9 * 86400,
  days: 7,
  // at most this many networks a day are held in memory; past that nothing more is counted that day
  limit: 50000,
  // how long an arrival waits for its style sheet, and how many wait at most
  drawMs: 120_000, waiting: 5000,
});

export const DREW_RULE = 'Of these, the browsers that loaded the style sheet of the page within two minutes. Most programs that call themselves a browser take the text and go. Who has been here before need not load it again, so this is the least it can have been.';
const ASSISTANTS = new Set(ARRIVAL.names.map(([n]) => n)), ENGINES = new Set(ARRIVAL.engines.map(([n]) => n)), SHARED = new Set(ARRIVAL.shared.map(([n]) => n)), NAMES = new Set([...ASSISTANTS, ...ENGINES, ...SHARED]);
export const POSTS_RULE = 'The same count for the people who follow a link somebody shared in a post, a thread or a chat: a browser that opens a page of the sea with a Referer from the host of that place, once per network, place, kind of page and UTC day. Only the name of the place and the kind of page are kept, never which post it was. An app that names nothing is not in it, so this is the least it can have been.';
export const SEARCH_RULE = 'The same count for the people a search engine sends: a browser that opens a page of the sea with a Referer from the engine\'s host, once per network, engine, kind of page and UTC day. Only the engine\'s name and the kind of page are kept; what was searched for is not known here. A browser that names an engine and says in the same breath that the click came from nowhere (Sec-Fetch-Site other than cross-site) is a program and does not count. Many browsers and engines send no Referer, and a program can send every mark a person sends: on 29 December 2026 three were counted here, and the report of Google itself says no click that day. Where the two differ, the engine is right.';
export const ARRIVAL_RULE = 'A person counts as arriving from an answer when a browser opens a page of the sea with utm_source naming an assistant or a Referer from an assistant\'s host: once per network (an IPv4 address or an IPv6 /64), assistant, kind of page and UTC day. Only the assistant\'s name and the kind of page are kept, never the link the person came from, the address or anything about the person. The sea\'s own calls, crawlers, programs, driven browsers and prefetches count nowhere, and the page is the same for everyone.';

// The assistant an arrival came from: utm_source first, else the Referer's host; null for anything else.
export function arrivalFrom({ utm, referer } = {}) {
  const u = String(utm ?? '').trim().toLowerCase();
  if (u && Object.hasOwn(ARRIVAL.utm, u)) return ARRIVAL.utm[u];
  let host = '';
  try { host = referer ? new URL(String(referer)).hostname.toLowerCase() : ''; } catch { host = ''; }
  return host && Object.hasOwn(ARRIVAL.hosts, host) ? ARRIVAL.hosts[host] : null;
}

// (since 3.279) The search engine an arrival came from, by the host of its Referer; null for anything else.
export function engineFrom({ referer } = {}) {
  let host = ''; try { host = referer ? new URL(String(referer)).hostname.toLowerCase() : ''; } catch { host = ''; }
  return (host && ARRIVAL.engines.find(([, , rx]) => rx.test(host))?.[0]) || null;
}

// (since 30 December 2026) The place where somebody shared the link, by the host of its Referer; null for anything else.
export function placeFrom({ referer } = {}) {
  let host = ''; try { host = referer ? new URL(String(referer)).hostname.toLowerCase() : ''; } catch { host = ''; }
  return (host && ARRIVAL.shared.find(([, , rx]) => rx.test(host))?.[0]) || null;
}

// The kind of page a path is (the path only, never its query).
export function arrivalDoor(path) {
  const p = String(path || '/').split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  if (p === '/') return 'home';
  if (/^\/seen\/quote(\.json)?$/.test(p)) return 'quote';
  if (/^\/seen\/bfcm-2026(\.json)?$/.test(p)) return 'bfcm';
  if (/^\/seen\/series(\/|$)/.test(p)) return 'series';
  if (/^\/seen(\.json|\/|$)/.test(p)) return 'seen';
  if (/^\/history(\.json|\/|$)/.test(p)) return 'history';
  if (/^\/buy(\.json|\/|$)/.test(p)) return 'buy';
  if (/^\/(x402\/)?deal(\/|$)/.test(p)) return 'deal';
  if (p === '/decide') return 'decide';
  if (/^\/atlas(\.json|\/|$)/.test(p)) return 'atlas';
  if (/^\/(about|security|privacy|impressum|learn\.md)$/.test(p)) return 'trust';
  // (since 3.204) the pages assistants link most: an entry of the open index (/e/<id>, which carries the line for a person),
  // a site's own page (/site/<domain>), the open index page by page (/index, /index/<n>) and the earning page (/earn)
  if (/^\/e\/[^/]+$/.test(p)) return 'e';
  if (/^\/site\/[^/]+$/.test(p)) return 'site';
  if (/^\/index(\/\d+)?$/.test(p)) return 'index';
  if (/^\/earn(\.json|\/|$)/.test(p)) return 'earn';
  if (/^\/reef(\/|$)/.test(p)) return 'reef';
  if (/^\/code(\/|$)/.test(p)) return 'code';
  if (/^\/ways(\/|$)/.test(p)) return 'ways';
  if (/^\/x402-apis(\/|$)/.test(p)) return 'apis';
  if (/^(?:\/de)?\/home-assistant$/.test(p)) return 'house';
  if (/^\/research\/checked(\/|$)|^\/de\/recherche$/.test(p)) return 'checked';
  const word = /^\/(?:de\/)?([a-z0-9-]+)(?=\/|\.(?:json|md|txt)$|$)/.exec(p)?.[1]; return word && Object.hasOwn(ARRIVAL.families, word) ? ARRIVAL.families[word] : 'other';
}

const bump = (into, name, door, n = 1) => { const c = (into[name] ||= {}); c[door] = (Number(c[door]) || 0) + n; };
const merge = (a, b) => { const o = {}; for (const src of [a, b]) for (const [name, ds] of Object.entries(src || {})) if (NAMES.has(name) && ds && typeof ds === 'object') for (const [d, n] of Object.entries(ds)) if (ARRIVAL.doors.includes(d)) bump(o, name, d, Number(n) || 0); return o; };
const sumOf = (o) => Object.values(o || {}).reduce((s, ds) => s + Object.values(ds).reduce((t, n) => t + (Number(n) || 0), 0), 0);
const only = (o, names) => Object.fromEntries(Object.entries(o || {}).filter(([name]) => names.has(name)));
const byName = (o) => Object.fromEntries(Object.entries(o || {}).map(([name, ds]) => [name, Object.values(ds).reduce((t, n) => t + (Number(n) || 0), 0)]));

// The one line a person and the Lotse read: the people of a day and the assistants they came from, most first.
export function arrivalsLine(today) {
  const counts = byName(today), total = sumOf(today), words = new Map(ARRIVAL.names);
  const parts = ARRIVAL.names.map(([n]) => n).filter((n) => counts[n]).sort((a, b) => counts[b] - counts[a]).map((n) => `${words.get(n)} ${counts[n]}`);
  return `People who came from an assistant's answer today: ${total}${parts.length ? ` (${parts.join(', ')})` : ''}.`;
}

// (since 3.279) and the same line for the search engines
export function searchLine(today) {
  const counts = byName(only(today, ENGINES)), parts = ARRIVAL.engines.filter(([n]) => counts[n]).sort(([a], [b]) => counts[b] - counts[a]).map(([n, w]) => `${w} ${counts[n]}`);
  return `People who came from a search engine today: ${sumOf(only(today, ENGINES))}${parts.length ? ` (${parts.join(', ')})` : ''}.`;
}

// (since 30 December 2026) and for the links somebody shared
export function postsLine(today) {
  const counts = byName(only(today, SHARED)), parts = ARRIVAL.shared.filter(([n]) => counts[n]).sort(([a], [b]) => counts[b] - counts[a]).map(([n, w]) => `${w} ${counts[n]}`);
  return `People who followed a shared link today: ${sumOf(only(today, SHARED))}${parts.length ? ` (${parts.join(', ')})` : ''}.`;
}

// The counter of one node. kv: the node's store; now: the clock (ISO); key: the HMAC key for the networks of a day (drawn here
// when not given, held in memory only).
export function createArrivals(kv, { now = () => new Date().toISOString(), key = randomBytes(32), limit = ARRIVAL.limit } = {}) {
  let day0 = '', held = new Set(), pend = {}, chain = Promise.resolve();
  const dayKey = (d) => (d.startsWith('drew:') ? `arrival:${d}` : `arrival:day:${d}`), waits = new Map(), netOf = (d, ip) => createHmac('sha256', key).update(`${d}|${netKey(ip)}`).digest('base64url').slice(0, 22);
  const flush = () => (chain = chain.then(async () => {
    const snap = pend; pend = {};
    for (const [d, b] of Object.entries(snap)) {
      try { await kv.set(dayKey(d), merge(await kv.get(dayKey(d)), b), ARRIVAL.keepSeconds); } catch { pend[d] = merge(pend[d], b); }
    }
  }).catch(() => {}));
  return {
    // m: what connect's rule reads (own, readOnly, kind, driven, mode, dest, purpose) and the address (ip); at: {path, utm, referer}
    count(m, at = {}) {
      if (!kv || !countable(m, 'go')) return false;
      const said = m.site && m.site !== 'cross-site' && /^https?:/i.test(String(at.referer || '')) ? null : engineFrom(at) || placeFrom(at), name = arrivalFrom(at) || said; if (!name) return false;
      const door = arrivalDoor(at.path), d = now().slice(0, 10);
      if (d !== day0) { day0 = d; held = new Set(); }
      const h = createHmac('sha256', key).update(`${d}|${netKey(m.ip)}|${name}|${door}`).digest('base64url').slice(0, 22);
      if (held.has(h) || held.size >= limit) return false;
      held.add(h); bump((pend[d] ||= {}), name, door); flush(); const w = netOf(d, m.ip); waits.delete(w); waits.set(w, { d, name, door, t: Date.parse(now()) }); if (waits.size > ARRIVAL.waiting) waits.delete(waits.keys().next().value); return true;
    },
    // the style sheet is asked for: the page an arrival opened is drawn. m: the address and what the browser says the file is for
    drew(m) {
      if (!kv || !waits.size || m.dest !== 'style') return false; const k = netOf(now().slice(0, 10), m.ip), w = waits.get(k); if (!w) return false; waits.delete(k); if (Date.parse(now()) - w.t > ARRIVAL.drawMs) return false;
      bump((pend[`drew:${w.d}`] ||= {}), w.name, w.door); flush(); return true;
    },
    settle: () => chain,
    // today by assistant and kind of page, the last seven days by assistant, one line
    async stats() {
      await chain;
      const today = now().slice(0, 10), days = Array.from({ length: ARRIVAL.days }, (_, i) => new Date(Date.parse(today) - i * 86400e3).toISOString().slice(0, 10));
      const read = async (l) => { const got = await Promise.all(l.map((d) => Promise.resolve(kv?.get(dayKey(d))).catch(() => null))); return l.map((d, i) => merge(got[i], pend[d])); };
      const all = await read(days), drawn = await read(days.map((d) => `drew:${d}`)), of = (names) => all.map((x) => only(x, names)), per = of(ASSISTANTS), found = of(ENGINES), sent = of(SHARED), drewOf = (names) => { const l = drawn.map((x) => sumOf(only(x, names))); return { today: l[0], last_7_days: l.reduce((s, n) => s + n, 0), by_page_today: only(drawn[0], names), says: DREW_RULE }; };
      const week = per.reduce((s, x) => merge(s, x), {}), sought = found.reduce((s, x) => merge(s, x), {}), shared = sent.reduce((s, x) => merge(s, x), {});
      return {
        today: per[0], total_today: sumOf(per[0]),
        last_7_days: { by_assistant: byName(week), total: sumOf(week), days: days.map((d, i) => ({ day: d, people: sumOf(per[i]) })) },
        drew: drewOf(ASSISTANTS), line: arrivalsLine(per[0]), rule: ARRIVAL_RULE,
        from_search: { today: found[0], total_today: sumOf(found[0]), last_7_days: { by_engine: byName(sought), total: sumOf(sought), days: days.map((d, i) => ({ day: d, people: sumOf(found[i]) })) }, drew: drewOf(ENGINES), line: searchLine(found[0]), rule: SEARCH_RULE },
        from_posts: { today: sent[0], total_today: sumOf(sent[0]), last_7_days: { by_place: byName(shared), total: sumOf(shared), days: days.map((d, i) => ({ day: d, people: sumOf(sent[i]) })) }, drew: drewOf(SHARED), line: postsLine(sent[0]), rule: POSTS_RULE },
      };
    },
  };
}
const INST = new WeakMap();
export const arrivalsOf = (kv) => { if (!kv) return null; let a = INST.get(kv); if (!a) INST.set(kv, (a = createArrivals(kv))); return a; };
