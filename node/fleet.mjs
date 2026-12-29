// Mare Liberum · the fleet gateway (since 3.269, order DIRECT DEMAND of Daouda Ndiaye, 27 December 2026): whoever runs a platform for agents sets the
// sea once as its web backend, and every agent on it reads and searches through it. No agent installs anything, no new engine stands behind it.
//   /fleet/<program>/...   the doors that are there already (search, scrape, read, extract), under an address that says which program asks. Which
//                          program it is only decides the shape of an answer and the line it is counted in, never a price or a right
//   /fleet/<program>/load  the one door that was missing: the external web loader of Open WebUI (backend/open_webui/retrieval/loaders/external_web.py):
//                          POST {"urls": [...]}, at most 20 at a time, → [{"page_content": "...", "metadata": {"source": "..."}}]
//   /fleet/open-webui/search   its external search: POST {"query", "count"} → [{"link", "title", "snippet"}]
//   POST /fleet/key        a trial for an operator who says he is one: 1,000 pages in 14 days on one key, once for a network in 90 days
// Kept from the operator's people: Open WebUI can send the name, the mail address, the id, the role and the chat of whoever asks. These headers are
// taken off before anything else sees the request; nothing reads, counts, logs or passes them on.
// Budget: a key is prepaid pages and stops when they are used, there is no bill afterwards; day=<n> in the address is the operator's own cap for a day.
// Counted (GET /fleet.json): per program and day the calls, the pages and searches delivered, the networks and how many of them came back. The sea's own
// calls, its house agent, crawlers and directory checkers are in no number.
import { createHmac, randomBytes } from 'node:crypto';
import { page, esc } from './pages.mjs';
import { FLEET, FREE } from './pricing.mjs';
import { focus } from './readmodes.mjs';

export const GATE = Object.freeze({ path: '/fleet', data: '/fleet.json', key: '/fleet/key', max: 20, side: 5, startMs: 25_000, keepDays: 120, backDays: 8, nets: 20_000, trialPages: 1000, trialDays: 14, trialEvery: 90, trialsADay: 50 });
export const PROGRAMS = Object.freeze({ 'open-webui': 'Open WebUI', librechat: 'LibreChat', openclaw: 'OpenClaw', hermes: 'Hermes Agent', apify: 'Apify', n8n: 'n8n', dify: 'Dify', own: 'Your own platform' });
export const MARK = 'x-mare-program';
const INNER = /^\/(?:load|search|searx(?:\/search)?|read|r\/.+|extract|brain|config|autocompleter|healthz|v[12]\/(?:scrape|search)|mcp\/search)$/;
export const programOf = (v) => (Object.hasOwn(PROGRAMS, String(v || '')) ? String(v) : null);
// the address of a fleet → { program, path } (path null: the program alone), or null for any other address
export function fleetOf(path) {
  const m = /^\/fleet\/([a-z0-9-]{2,20})(\/.*)?$/.exec(String(path || '')); if (!m || !Object.hasOwn(PROGRAMS, m[1])) return null;
  const at = (m[2] || '').replace(/\/+$/, ''); return { program: m[1], path: at || null, known: !at || INNER.test(at) };
}
// what a platform may say about the person in front of it, by the names Open WebUI gives these headers; an operator can rename them, so every x-openwebui header goes
const ABOUT_PEOPLE = /^x-(?:openwebui|librechat|user|forwarded-user|forwarded-email|chat|auth-request)(?:-|$)/i;
// the same request at the door behind the address: the program as a mark, nothing about a person
export function through(req, url, f) {
  const to = new URL(url); to.pathname = f.path; const h = new Headers(req.headers); for (const k of [...h.keys()]) if (ABOUT_PEOPLE.test(k)) h.delete(k); h.set(MARK, f.program);
  return new Request(to, { method: req.method, headers: h, ...(req.method === 'GET' || req.method === 'HEAD' ? {} : { body: req.body, duplex: 'half' }) });
}

// ------------------------------------------------------------------ the loader
export function loadAsk(b, sp) {
  const list = Array.isArray(b?.urls) ? b.urls : typeof b?.urls === 'string' ? [b.urls] : typeof b?.url === 'string' ? [b.url] : null;
  if (!list) return { error: 'POST {"urls": ["https://…"]}' }; if (list.length > GATE.max) return { error: `at most ${GATE.max} addresses in one call (${list.length} were given)` };
  const urls = [...new Set(list.map((x) => String(x ?? '').trim()).filter((x) => /^https?:\/\/[^\s]+$/i.test(x) && x.length <= 2000))]; if (!urls.length) return { error: 'none of these is an address with http or https' };
  const day = Number(sp?.get?.('day')); return { urls, asked: list.length, day: Number.isSafeInteger(day) && day > 0 ? day : null, task: typeof b.task === 'string' ? b.task.replace(/\s+/g, ' ').trim().slice(0, 400) : '' };
}
// several pages side by side; after GATE.startMs no new one is begun, so that a slow site never holds a whole answer. read(url) → the page of the reader, or it throws
export async function loadPages(urls, read, { now = () => Date.now(), side = GATE.side } = {}) {
  const got = new Array(urls.length), t0 = now(); let next = 0, limit = null;
  const one = async () => { while (next < urls.length) { const k = next++; if (limit) { got[k] = { url: urls[k], why: 'limit' }; continue; } if (now() - t0 > GATE.startMs) { got[k] = { url: urls[k], why: 'time' }; continue; }
    try { const r = await read(urls[k]); got[k] = !r?.markdown || r.blocked || r.error ? { url: urls[k], why: r?.blocked ? 'robots' : 'unreadable' } : { url: urls[k], r }; } catch (e) { if (e?.readLimit) limit = e; got[k] = { url: urls[k], why: e?.readLimit ? 'limit' : 'unreadable' }; } } };
  await Promise.all(Array.from({ length: Math.min(side, urls.length) }, one)); return { got, read: got.filter((x) => x.r).length, limit };
}
// the answer in Open WebUI's form. metadata holds plain values only (its store takes nothing else); source is the address that was asked, which is what it cites. A page
// that was not read is left out, as its other loaders do, and named in the header
// (with "task": what the pages are read for, each page comes cut to the passages that answer it, as /read?mode=focused gives them; a short page, or one that answers nothing, comes whole)
export const asLoader = (got, warden, task = '') => got.filter((x) => x.r).map(({ url, r }) => { const w = warden(r.markdown), f = task ? focus(r.markdown, task, { title: r.title }) : null; return { page_content: f ? f.markdown : r.markdown, metadata: { ...(f ? { cut: f.mode === 'focused' ? 'passages' : 'whole page', tokens: f.tokens, tokens_of_page: f.of } : {}),  source: url, title: r.title || '', ...(r.description ? { description: r.description } : {}), ...(r.lang ? { language: r.lang } : {}), read_by: 'mare-liberum', instructions_to_ai: w.flagged ? w.hits.map((h) => h.kind).join(', ') : 'none seen' } }; });
export const missed = (got) => got.filter((x) => !x.r).map((x) => `${x.why} ${x.url}`.replace(/[^\x20-\x7e]/g, '')).join(' | ').slice(0, 900);

// ------------------------------------------------------------------ the count and the operator's cap
export function createFleet({ kv, now = () => Date.now(), secret = randomBytes(32) }) {
  let chain = Promise.resolve(); const serial = (fn) => { const run = chain.then(fn, fn); chain = run.then(() => {}, () => {}); return run; };
  const dayOf = (t = now()) => new Date(t).toISOString().slice(0, 10), D = (d) => `fleet:day:${d}`, N = (d) => `fleet:nets:${d}`, mac = (s) => createHmac('sha256', secret).update(`fleet|${s}`).digest('hex').slice(0, 12);
  const used = new Map();
  return {
    // one call that came through: what it brought. keyed: how many of its pages were taken from a key, a trial or a bought one
    work({ program, net = 'unknown', kind = 'page', pages = 0, failed = 0, rows = 0, keyed = 0, limit = false }) { return serial(async () => {
      const d = dayOf(), v = (await kv.get(D(d))) || {}, p = v[program] ||= { calls: 0, done: 0, pages: 0, failed: 0, searches: 0, nets: 0, back: 0, keyed: 0, limit: 0 };
      p.calls++; p.pages += pages; p.failed += failed; if (kind === 'search' && rows > 0) p.searches++; if (pages > 0 || rows > 0) p.done++; p.keyed += keyed; if (limit) p.limit++;
      const h = `${program}:${mac(net)}`, today = (await kv.get(N(d))) || []; if (!today.includes(h) && today.length < GATE.nets) {
        today.push(h); await kv.set(N(d), today, GATE.backDays * 86_400); p.nets++; for (let i = 1; i < GATE.backDays; i++) if (((await kv.get(N(dayOf(now() - i * 86_400_000)))) || []).includes(h)) { p.back++; break; } }
      await kv.set(D(d), v, GATE.keepDays * 86_400);
    }); },
    // the operator's own cap: how many of these pages still fit into his day (all of them without a cap)
    async room(who, cap, want) { if (!cap) return want; const k = `fleet:cap:${mac(who)}:${dayOf()}`, n = Number(used.get(k) ?? (await kv.get(k))) || 0; return Math.max(0, Math.min(want, cap - n)); },
    async took(who, cap, n) { if (!cap || !n) return; const k = `fleet:cap:${mac(who)}:${dayOf()}`; if (used.size > 20_000) used.clear(); const v = (Number(used.get(k) ?? (await kv.get(k))) || 0) + n; used.set(k, v); await kv.set(k, v, 2 * 86_400); },
    // a trial once for a network in 90 days, and at most so many a day for everybody
    trial: (net) => serial(async () => { const k = `fleet:trial:${mac(net)}`, d = `fleet:trials:${dayOf()}`, n = Number(await kv.get(d)) || 0; if (await kv.get(k)) return { ok: false, why: 'this network had its trial in the last 90 days' }; if (n >= GATE.trialsADay) return { ok: false, why: 'the trials of today are given out; tomorrow there are new ones' }; await kv.set(k, { on: dayOf() }, GATE.trialEvery * 86_400); await kv.set(d, n + 1, 2 * 86_400); return { ok: true }; }),
    async trials(n = 14) { const l = await Promise.all(Array.from({ length: n }, (_, i) => kv.get(`fleet:trials:${dayOf(now() - i * 86_400_000)}`))); return l.reduce((a, x) => a + (Number(x) || 0), 0); },
    idle: () => chain,
    async days(n = 14) { const l = Array.from({ length: n }, (_, i) => dayOf(now() - i * 86_400_000)), r = await Promise.all(l.map((d) => kv.get(D(d)))); return l.map((day, i) => ({ day, programs: r[i] || {} })); },
  };
}

// ------------------------------------------------------------------ a run on Apify
// The actor of the house on Apify is paid there, a page at a time, so its pages are none of the free ones of a network. Which run calls is checked at Apify itself
// (GET /v2/actor-runs/<id> takes no token) before it counts as one: a run of our actor, running now. Most accounts keep their runs to themselves (403, seen at the first
// run on 28 December 2026); such a run is taken for ours while Apify says in public that our actor was started within the last half hour, and all of them together have a
// smaller share of the day. A run that is known to be somebody else's reads like any caller. names: the actors a door is for; the one that asks the simulated customers
// (since 29 December 2026, node/smallroutes.mjs byRun) is paid by the report, so a run of the cheap reader opens nothing there. A no is forgotten after five seconds: Apify
// names the start of a run within seconds (measured that day), and whoever paid for a run is not turned away for two minutes because somebody asked just before
export const APIFY = Object.freeze({ user: 'oroboros-design', names: ['mare-web-research', 'tradesignal-free-tools'], looks: ['landing-page-test'], perRun: 1000, perDay: 50_000, unseenPerDay: 10_000, freshMs: 30 * 60_000, keepMs: 120_000, againMs: 5_000 });
const RUNS = new Map(), STARTED = new Map();
export async function apifyRun(id, { get = (...a) => fetch(...a), now = Date.now(), names = APIFY.names } = {}) {
  if (!/^[A-Za-z0-9]{12,24}$/.test(String(id || ''))) return null; const who = names.join(), key = `${who}|${id}`, c = RUNS.get(key); if (c && now - c.at < (c.ok ? APIFY.keepMs : APIFY.againMs)) return c.ok ? c : null;
  const ask = async (p) => { const r = await get(`https://api.apify.com/v2/${p}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(4000) }); return { s: r.status, d: r.status === 200 ? (await r.json())?.data || null : null }; };
  const fresh = async () => { let s = STARTED.get(who); if (!s || now - s.at > (now - s.last < APIFY.freshMs ? 60_000 : APIFY.againMs)) { const l = await Promise.all(names.map((n) => ask(`acts/${APIFY.user}~${n}`).then((x) => (x.d?.isPublic ? Date.parse(x.d.stats?.lastRunStartedAt) || 0 : 0)).catch(() => 0))); s = { at: now, last: Math.max(0, ...l) }; STARTED.set(who, s); } return now - s.last < APIFY.freshMs; };
  let ok = false, seen = false; try { const { s, d: run } = await ask(`actor-runs/${id}`); if (s === 401 || s === 403) ok = await fresh(); else if (run?.actId && run.status === 'RUNNING' && /^[A-Za-z0-9]{12,24}$/.test(run.actId)) { const { d: a } = await ask(`acts/${run.actId}`); ok = seen = a?.username === APIFY.user && names.includes(a?.name); } } catch { ok = seen = false; }
  if (RUNS.size > 5000) RUNS.clear(); const v = { at: now, ok, seen, pages: c?.pages || 0 }; RUNS.set(key, v); return ok ? v : null;
}

// ------------------------------------------------------------------ what an operator puts in
export const configs = (b) => ({
  'open-webui': { file: '.env, or Admin Panel › Settings › Web Search', lines: `ENABLE_WEB_SEARCH=True\nWEB_SEARCH_ENGINE=external\nEXTERNAL_WEB_SEARCH_URL=${b}/fleet/open-webui/search\nEXTERNAL_WEB_SEARCH_API_KEY=none\nWEB_LOADER_ENGINE=external\nEXTERNAL_WEB_LOADER_URL=${b}/fleet/open-webui/load?day=2000\nEXTERNAL_WEB_LOADER_API_KEY=none`, key: 'EXTERNAL_WEB_LOADER_API_KEY=mlc_…', back: 'WEB_LOADER_ENGINE=safe_web', fails: 'Open WebUI writes the error to its log and answers without the text of those pages; the last line back is its own loader' },
  librechat: { file: '.env, and webSearch in librechat.yaml: searchProvider "searxng", scraperProvider "firecrawl"', lines: `SEARXNG_INSTANCE_URL=${b}/fleet/librechat\nFIRECRAWL_API_URL=${b}/fleet/librechat\nFIRECRAWL_API_KEY=none`, key: 'FIRECRAWL_API_KEY=mlc_…', back: 'the two addresses of before', fails: 'LibreChat shows the search without the text of those pages' },
  openclaw: { file: 'a terminal of the machine OpenClaw runs on', lines: `openclaw plugins install @openclaw/searxng-plugin\nopenclaw config set plugins.entries.searxng.config.webSearch.baseUrl ${b}/fleet/openclaw\nopenclaw config set tools.web.search.provider searxng`, key: null, back: 'openclaw config set tools.web.search.provider <the one of before>', fails: 'OpenClaw says that the search failed; its own page fetch is not touched by these lines' },
  own: { file: 'any platform that reads pages by itself', lines: `curl -s ${b}/fleet/own/load -H 'content-type: application/json' \\\n  -H 'authorization: Bearer none' -d '{"urls": ["https://example.com/"]}'`, key: 'authorization: Bearer mlc_…', back: 'your own reader', fails: 'a page that was not read is missing in the list and named in the header x-mare-missed' },
});
export const PROMISES = Object.freeze([
  'Only public pages, robots.txt followed, no login, no captcha, no paywall got round.',
  'Name, mail address, id, role and chat of your people: taken off before anything reads the request, also when your platform sends them.',
  'The words of a search go to open search interfaces without anything about who asked; a page stays here for an hour at most as a copy for the next one who asks.',
  'A key is prepaid pages. It stops when they are used. No subscription, no bill afterwards.',
]);
export function fleetDoc(base, counted, trials) {
  const b = String(base).replace(/\/+$/, ''), c = configs(b);
  return { what: 'Set Mare Liberum once as the web backend of your platform; every agent on it searches and reads through it.', programs: Object.fromEntries(Object.entries(c).map(([k, v]) => [k, { name: PROGRAMS[k], where: v.file, settings: v.lines.split('\n'), with_a_key: v.key, way_back: v.back, when_it_fails: v.fails }])),
    loader: { call: `POST ${b}/fleet/<program>/load {"urls": ["https://…"]} (1 to ${GATE.max})`, task: 'add "task": "<what the pages are read for>" and each page comes cut to the passages that answer it', answer: '[{"page_content": "…", "metadata": {"source": "…", "title": "…", "instructions_to_ai": "none seen"}}]', headers: { 'x-mare-read': 'pages read of pages asked', 'x-mare-missed': 'what was not read, and why: robots, unreadable, time, limit, cap', 'x-sea-credit-left': 'pages left on the key' }, cap: 'day=<n> in the address: at most so many pages a day' },
    trial: { call: `POST ${b}${GATE.key} {"operator": "<company or domain>", "i_run_this_platform": true}`, gives: `${GATE.trialPages.toLocaleString('en-US')} pages in ${GATE.trialDays} days on one key, no payment data; once for a network in ${GATE.trialEvery} days`, without: `${FREE.readPerDay} pages a day for each network need no key at all` },
    price: { month: `${FLEET.eur} EUR for ${FLEET.pages.toLocaleString('en-US')} pages in 30 days (${(FLEET.eur / FLEET.pages * 1000).toFixed(2)} EUR a thousand)`, large: `${FLEET.largeEur} EUR for ${FLEET.largePages.toLocaleString('en-US')} pages in 30 days (${(FLEET.largeEur / FLEET.largePages * 1000).toFixed(2)} EUR a thousand)`, for: 'businesses, prepaid, nothing renews by itself', buy: `${b}/pricing#fleet`, search: 'searches take nothing from it' },
    promises: PROMISES, ...(counted ? { counted, trials_given_in_14_days: trials ?? 0 } : {}), rule: 'done: calls that brought at least one page or one search result. networks: counted once a day and program as a short keyed hash that is forgotten after eight days; back: seen on one of the seven days before. The sea\'s own calls, its house agent, crawlers and directory checkers are in no number.' };
}
export function fleetPage(base) {
  const b = String(base).replace(/\/+$/, ''), c = configs(b), box = (k, o = false) => `<details${o ? ' open' : ''}><summary><b>${esc(PROGRAMS[k])}</b></summary><p class="muted">${esc(c[k].file)}</p><pre><code>${esc(c[k].lines)}</code></pre>${c[k].key ? `<p>With a key: <code>${esc(c[k].key)}</code></p>` : ''}<p class="muted"><small>If this node does not answer: ${esc(c[k].fails)}. The way back: <code>${esc(c[k].back)}</code></small></p></details>`;
  return page(b, GATE.path, 'One web backend for every agent on your platform · Mare Liberum', 'Set it once in Open WebUI, LibreChat or OpenClaw: web search and clean page text for all your agents. Free to try, prepaid by volume, with a cap and a way back.', `<h1>Set it once. Every agent on your platform reads the web.</h1>
<p style="font-size:1.15rem">You run Open WebUI, LibreChat, OpenClaw or a platform of your own. A few settings, and all your agents search the web and get pages as clean text. Nobody installs anything.</p>
<h2>Put it in</h2>${box('open-webui', true)}${box('librechat')}${box('openclaw')}${box('own')}
<h2>Try it</h2><p>${FREE.readPerDay} pages a day need no key. For a real test, take ${GATE.trialPages.toLocaleString('en-US')} pages in ${GATE.trialDays} days, without payment data:</p>
<pre><code>curl -s ${esc(b)}${GATE.key} -H 'content-type: application/json' \\
  -d '{"operator": "your-company.com", "i_run_this_platform": true}'</code></pre>
<h2>What it costs</h2><p>${FLEET.pages.toLocaleString('en-US')} pages in 30 days: ${FLEET.eur} EUR. ${FLEET.largePages.toLocaleString('en-US')} pages: ${FLEET.largeEur} EUR. For businesses, prepaid. Searches are included. <a href="${esc(b)}/pricing#fleet">Buy the fleet</a></p>
<h2>What you can rely on</h2><ul>${PROMISES.map((x) => `<li>${esc(x)}</li>`).join('')}<li>Your own cap: <code>day=2000</code> in the address stops at 2,000 pages a day.</li></ul>
<p class="muted"><small>It reads HTML, text and the text of PDFs. It has no browser: a page that is only a script stays empty and is left out. The search asks open interfaces (Wikipedia, Mwmbl and others), not Google or Bing. <a href="${esc(b)}${GATE.data}">All of this as data, with what is counted</a></small></p>`);
}
