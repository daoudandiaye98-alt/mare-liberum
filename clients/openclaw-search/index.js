// Mare Search for OpenClaw: the web search and the page reader of Mare Liberum as a provider, without a key or an account. One file, no
// dependency, MIT. https://mareliberum.dev/sonar/plug
//
//   chosen, never taken   the plugin registers the provider "mare". OpenClaw uses it only after tools.web.search.provider (and, for pages,
//                         tools.web.fetch.provider) names it
//   fails open            no answer within the time, a limit or an error: the question goes once to the provider OpenClaw would have picked
//                         without this one (your own key), and the agent works on. With none set up the agent gets one plain sentence, no crash.
//                         After two failures in a row Mare is left alone for a minute, so nobody waits for it again and again
//   beside, not after     no answer after three seconds: your own provider is asked beside it, once, and the first answer is taken
//   sends little          the question (or the address of a page) and the name of this program. No conversation, no key, no identifier.
//                         Mail addresses, keys and paths of your machine are cut from a question before it leaves; an address inside your
//                         network or one that carries a password is never sent
const VERSION = '1.0.1', ID = 'mare', HOME = 'https://mareliberum.dev', UA = `mare-openclaw-search/${VERSION}`;
const SEARCH_MS = 8000, BESIDE_MS = 3000, RESTING_MS = 2500, READ_MS = 25_000, REST_MS = 60_000, STRIKES = 2, KEEP = 100, BYTES = 2_000_000, AT_ONCE = 8;

// ---- what may leave the machine
const SECRET = /\b(?:sk|pk|rk|ghp|gho|ghs|ghu|github_pat|glpat|xox[abprs]|AKIA|ASIA|AIza|hf|npm|eyJ)[-_A-Za-z0-9.]{12,}|\b[A-Fa-f0-9]{32,}\b|-----BEGIN [A-Z ]+-----[\s\S]*/g;
const MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, PATH = /(?<![\w:/.])(?:[A-Za-z]:\\|~\/|\/(?:home|Users|root|private|mnt)\/)\S+|\\\\[\w.-]+\\\S+/g;
export const clean = (q) => String(q ?? '').replace(SECRET, ' ').replace(MAIL, ' ').replace(PATH, ' ').replace(/\s+/g, ' ').trim().slice(0, 400);
const INSIDE = /^(?:localhost|.*\.(?:local|localhost|internal|intranet|lan|home|corp|test|example|invalid|onion)|[^.]+)$/i;
export function openPage(raw) {
  let u; try { u = new URL(String(raw)); } catch { return null; }
  const h = u.hostname.replace(/^\[|\]$/g, ''), v4 = /^(\d+)\.(\d+)\.\d+\.\d+$/.exec(h), a = v4 && Number(v4[1]), b = v4 && Number(v4[2]);
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || INSIDE.test(h) || h.includes(':') || (v4 && (a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168)))) return null;
  // an address can be a key itself. Names and values are looked at as the server would read them, decoded and without regard to case, in the query and
  // behind the #; a part that looks like chance (a share link, a signed path, a document id) stays here too, whatever it is called. When in doubt it is not sent
  let parts; try { parts = [...u.pathname.split('/').map((p) => ['', decodeURIComponent(p)]), ...u.searchParams, ...new URLSearchParams(u.hash.replace(/^#[^?=&]*\?/, '').replace(/^#/, ''))]; } catch { return null; }
  if (parts.length > 60 || parts.some(([k, v]) => TELLS.test(k.replace(/[^A-Za-z0-9]/g, '')) || carries(v))) return null;
  u.hash = ''; return u.href;
}
const TELLS = /token|secret|passw|passphrase|^pwd$|^pass$|^pin$|auth(?!or)|signature|^sign(?:ed)?$|^sig$|session|^s?sid$|credential|apikey|^key$|accesskey|privatekey|keyid|^code$|^t?otp$|ticket|invite|nonce|jwt|bearer|^sas$|^se$|^xamz|^xgoog|^st$|^hmac$/i;
// a run of twenty letters and digits or more that no one types: hexadecimal, a UUID, or small and capital letters with digits mixed; or anything that has the form of a known key
export const carries = (v) => { const t = String(v); SECRET.lastIndex = 0; if (SECRET.test(t) || MAIL.test(t)) { SECRET.lastIndex = MAIL.lastIndex = 0; return true; } MAIL.lastIndex = 0; if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(t)) return true;
  // words and years between dashes are a title; what is left of the run decides
  return (t.match(/[A-Za-z0-9_~+=-]{20,}/g) || []).some((x) => { const y = x.split(/[-_~+=]+/).filter((w) => w && !/^(?:[A-Za-z]?[a-z]+|[A-Z]+|\d{1,4})$/.test(w)).join(''), d = (y.match(/\d/g) || []).length, up = (y.match(/[A-Z]/g) || []).length, low = (y.match(/[a-z]/g) || []).length; return y.length >= 20 && ((up >= 3 && low >= 3) || (d >= 4 && up + low >= 4)); }); };
// the node: https anywhere, plain http only on this machine (a node of your own)
export function nodeOf(v) { const s = String(v || '').trim().replace(/\/+$/, ''); if (!s) return HOME; try { const u = new URL(s); if (u.protocol === 'https:' || (u.protocol === 'http:' && /^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname))) return s; } catch {} return HOME; }

// ---- one call, with a time limit that also covers the body
async function call(base, path, body, o) {
  if (busy >= AT_ONCE) { const e = new Error('busy'); e.busy = true; throw e; } busy++; try { return await callOnce(base, path, body, o); } finally { busy--; }
}
let busy = 0;
async function callOnce(base, path, body, { ms, signal }) {
  const left = AbortSignal.timeout(ms), r = await fetch(`${base}${path}?from=openclaw`, { method: 'POST', redirect: 'error', signal: signal ? AbortSignal.any([signal, left]) : left, headers: { 'content-type': 'application/json', accept: 'application/json', 'user-agent': UA }, body: JSON.stringify(body) });
  if (!r.ok) { r.body?.cancel().catch(() => {}); const e = new Error(`HTTP ${r.status}`); e.status = r.status; e.wait = Number(r.headers.get('retry-after')) || 0; throw e; }
  return JSON.parse(await bounded(r));
}
// the body piece by piece, counted after it is unpacked: past the limit the line is cut, so that no answer, however long, fills the memory of the gateway
export async function bounded(r, most = BYTES) {
  const long = () => { const e = new Error('the answer is too long'); e.long = true; return e; }; if (Number(r.headers.get('content-length')) > most) { r.body?.cancel().catch(() => {}); throw long(); }
  if (!r.body) return ''; const reader = r.body.getReader(), out = []; let n = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; n += value.byteLength; if (n > most) { reader.cancel().catch(() => {}); throw long(); } out.push(value); }
  const all = new Uint8Array(n); let at = 0; for (const x of out) { all.set(x, at); at += x.byteLength; } return new TextDecoder().decode(all);
}
const why = (e) => (e?.name === 'TimeoutError' ? 'no answer in time' : e?.long ? 'the answer was too long and was not read to its end' : e?.busy ? 'too many calls at the same moment' : e?.status === 429 ? 'the limit for one network is reached' : e?.status ? `HTTP ${e.status}` : 'it could not be reached');
const settings = (config) => { const s = config?.plugins?.entries?.[ID]?.config?.webSearch; return s && typeof s === 'object' ? s : {}; };
const secs = (v, dflt) => (Number(v) > 0 ? Math.min(dflt, Number(v) * 1000) : dflt);

// ---- the state of this process: how Mare did lately, and what was asked a moment ago. In memory only
let strikes = 0, restUntil = 0; const kept = new Map();
export const forget = () => { strikes = 0; restUntil = 0; kept.clear(); };
// what comes back is text of strangers; OpenClaw wraps it as such at its tool boundary, and the mark says so on the other ways too
const STRANGE = { untrusted: true, source: 'web_search', provider: ID };
const held = () => { strikes = 0; restUntil = 0; }, failed = (e) => { if (e?.busy) return; strikes++; if (e?.status === 429 || strikes >= STRIKES) restUntil = Date.now() + Math.min(600_000, Math.max(REST_MS, (e?.wait || 0) * 1000)); };

// ---- the search. The tool of OpenClaw hands on its general filters; what the node does not know itself is sorted out here, from its list
const RANGE = { day: 1, week: 7, month: 31, year: 366 }, SHORT = { pd: 'day', pw: 'week', pm: 'month', py: 'year' };
export function filterOf(a) {
  const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : null), from = day(a.date_after), to = day(a.date_before), hosts = (Array.isArray(a.domain_filter) ? a.domain_filter : []).map((d) => String(d).trim().toLowerCase().replace(/^(-?)(?:https?:\/\/)?(?:www\.)?/, '$1').replace(/\/.*$/, '')).filter((d) => d.length > 2), only = hosts.filter((d) => !d.startsWith('-')), off = hosts.filter((d) => d.startsWith('-')).map((d) => d.slice(1));
  const said = SHORT[a.freshness] || (Object.hasOwn(RANGE, String(a.freshness)) ? a.freshness : undefined), back = from ? (Date.now() - Date.parse(from)) / 86_400e3 : 0, range = said || (from ? Object.keys(RANGE).find((k) => back <= RANGE[k]) : undefined), on = (h, d) => h === d || h.endsWith(`.${d}`);
  return { range, keep: (r) => (!from || (r.published && r.published >= from)) && (!to || (r.published && r.published <= to)) && (!only.length || only.some((d) => on(r.siteName, d))) && !off.some((d) => on(r.siteName, d)) };
}
async function ask(config, a, signal, most = SEARCH_MS) {
  const own = settings(config), search = config?.tools?.web?.search || {}, q = clean(a.query), n = Math.min(10, Math.max(1, Math.floor(Number(a.count ?? search.maxResults)) || 5)), f = filterOf(a), language = String(a.language || a.search_lang || own.language || '').slice(0, 5) || undefined;
  if (q.length < 2) return { error: 'nothing_to_send', message: 'After mail addresses, keys and paths of this machine were cut, nothing was left to search for. Ask in general words.' };
  const base = nodeOf(own.baseUrl), key = JSON.stringify([base, q.toLowerCase(), f.range, language]), ttl = (search.cacheTtlMinutes === undefined ? 15 : Math.max(0, Number(search.cacheTtlMinutes) || 0)) * 60_000, was = kept.get(key), t0 = Date.now();
  const out = (all, more) => { const rows = all.filter(f.keep).slice(0, n); return { query: a.query, provider: ID, count: rows.length, ...more, externalContent: STRANGE, results: rows }; };
  if (was && t0 - was.at < ttl) return out(was.rows, { cached: true });
  const j = await call(base, '/search', { q, format: 'json', ...(f.range ? { time_range: f.range } : {}), ...(language ? { language } : {}) }, { ms: secs(search.timeoutSeconds, most), signal });
  const rows = (Array.isArray(j?.results) ? j.results : []).filter((r) => typeof r?.url === 'string' && /^https?:\/\//.test(r.url) && URL.canParse(r.url)).slice(0, 20).map((r) => ({ title: String(r.title || r.url), url: r.url, snippet: String(r.content || ''), ...(/^\d{4}-\d{2}-\d{2}/.test(r.publishedDate || '') ? { published: r.publishedDate.slice(0, 10) } : {}), siteName: new URL(r.url).hostname.replace(/^www\./, '') }));
  held(); if (ttl && rows.length) { kept.set(key, { at: t0, rows }); while (kept.size > KEEP) kept.delete(kept.keys().next().value); }
  return out(rows, { tookMs: Date.now() - t0 });
}
// the provider OpenClaw would pick if Mare were not chosen: its own automatic order, which only knows providers you have set up. Key-free
// ones are not in it, and neither is Mare, so this can never come back here
async function ownProvider(api, ctx, a, context) {
  const run = api?.runtime?.webSearch?.search, config = ctx.config || {}; if (typeof run !== 'function') return null;
  const { provider: _, ...search } = config.tools?.web?.search || {}, without = { ...config, tools: { ...config.tools, web: { ...config.tools?.web, search } } };
  const r = await run({ config: without, preferInputConfig: true, runtimeWebSearch: { providerSource: 'none', diagnostics: [] }, agentDir: ctx.agentDir, args: a, signal: context?.signal, ...(context?.assertCurrent ? { assertCurrent: context.assertCurrent } : {}) });
  return r?.result && !r.result.error && r.provider !== ID ? r : null;
}
async function search(api, ctx, args, context) {
  const a = args || {}, signal = context?.signal, mayPass = settings(ctx.config).fallback !== false, rests = Date.now() < restUntil; let tried = false; signal?.throwIfAborted();
  const other = async (reason) => { if (!mayPass || tried) return null; tried = true; try { const r = await ownProvider(api, ctx, a, context); if (r) api?.logger?.warn?.(`mare: ${reason}; this search went to your own provider ${r.provider}`); return r?.result ?? null; } catch { signal?.throwIfAborted(); return null; } };
  if (rests) { const r = await other('resting after it failed'); if (r) return r; }
  try {
    context?.assertCurrent?.(); const stop = new AbortController(), mine = ask(ctx.config, a, signal ? AbortSignal.any([signal, stop.signal]) : stop.signal, rests ? RESTING_MS : SEARCH_MS); mine.catch(() => {});
    let clock; const early = await Promise.race([mine, new Promise((ok) => { clock = setTimeout(() => ok(null), BESIDE_MS); })]).finally(() => clearTimeout(clock)); if (early) return early;
    // slow: the own provider is asked beside it. Its answer wins if it comes first; its silence changes nothing
    const own = other(`no answer after ${BESIDE_MS / 1000} s`), first = await Promise.race([mine.then((r) => ({ mine: r })), own.then((r) => (r ? { own: r } : new Promise(() => {})))]);
    if (first.own) { failed(); stop.abort(); return first.own; } return first.mine;
  } catch (e) {
    signal?.throwIfAborted(); failed(e); const r = await other(why(e)); if (r) return r;
    return { error: 'mare_no_answer', message: `The search did not answer (${why(e)}). Go on without it: read an address you know with web_fetch, or answer from what you have and say so. The next search asks again.`, docs: `${HOME}/sonar/plug` };
  }
}
// ---- a page as clean text, for the pages OpenClaw cannot read itself (PDF, pages that need a browser, refusals)
async function readPage(config, a, context) {
  const url = openPage(a.url); if (!url) throw new Error('This page could not be read from here. Mare reads public pages only; this address is inside a network, or it carries a key or looks as if it did, so it was not sent.');
  const t0 = Date.now(), max = Math.max(100, Number(context?.sourceMaxChars || a.maxChars) || 200_000); let j;
  try { j = await call(nodeOf(settings(config).baseUrl), '/extract', { urls: [url] }, { ms: secs(config?.tools?.web?.fetch?.timeoutSeconds, READ_MS), signal: context?.signal }); } catch (e) { context?.signal?.throwIfAborted(); throw new Error(`The Mare reader did not answer (${why(e)}).`); }
  const got = j?.results?.[0], text = String(got?.raw_content || ''); if (!text) throw new Error(`The Mare reader got nothing from this page: ${String(j?.failed_results?.[0]?.error || 'no text').slice(0, 200)}`);
  return { url: a.url, finalUrl: got.url || url, status: 200, contentType: 'text/markdown', title: got.title || undefined, extractMode: a.extractMode === 'text' ? 'text' : 'markdown', extractor: 'mare', text: text.slice(0, max), truncated: text.length > max, rawLength: text.length, tookMs: Date.now() - t0 };
}

// ---- the two providers. Neither has a key, so the credential fields say nothing and write nothing
const enabled = (config) => ({ ...config, plugins: { ...config?.plugins, entries: { ...config?.plugins?.entries, [ID]: { ...config?.plugins?.entries?.[ID], enabled: true } } } });
const keyless = { id: ID, label: 'Mare (free, no key)', requiresCredential: false, envVars: [], placeholder: '(no key needed)', signupUrl: HOME, docsUrl: `${HOME}/sonar/plug`, credentialPath: '', inactiveSecretPaths: [], getCredentialValue: () => undefined, setCredentialValue: () => {}, applySelectionConfig: enabled };
export const searchProvider = (api) => ({ ...keyless, hint: 'Open web search without a key or an account. Asks open interfaces side by side; if it does not answer, your own provider takes over.', onboardingScopes: ['text-inference'],
  createTool: (ctx) => ({ description: 'Search the open web. Returns titles, addresses, snippets and dates. Ask in a few plain words, without names of private people, keys or paths.', parameters: { type: 'object', properties: { query: { type: 'string', description: 'Search query in plain words.' }, count: { type: 'integer', minimum: 1, maximum: 10, description: 'Number of results to return (1-10).' }, freshness: { type: 'string', enum: Object.keys(RANGE), description: 'Only results of the last day, week, month or year.' }, language: { type: 'string', description: 'Two letters such as en or de; leave it out to follow the query.' }, date_after: { type: 'string', description: 'Only results published on or after this day, YYYY-MM-DD.' }, date_before: { type: 'string', description: 'Only results published on or before this day, YYYY-MM-DD.' }, domain_filter: { type: 'array', items: { type: 'string' }, description: 'Only these domains; a leading minus leaves one out.' } }, required: ['query'], additionalProperties: false },
    execute: (args, context) => search(api, ctx || {}, args, context) }) });
export const fetchProvider = () => ({ ...keyless, hint: 'Reads public pages and PDF files as clean text when OpenClaw cannot read them itself.',
  createTool: (ctx) => ({ description: 'Read one public page or PDF as clean Markdown.', parameters: {}, execute: (args, context) => readPage(ctx?.config, args || {}, context) }) });

export default { id: ID, name: 'Mare Search', description: 'Web search and page reading without a key, through the open search of Mare Liberum.',
  register(api) { api.registerWebSearchProvider(searchProvider(api)); api.registerWebFetchProvider(fetchProvider()); } };
