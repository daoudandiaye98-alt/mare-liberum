// Mare Liberum · proof of the arrivals from an answer (3.94, "Die Ankunft aus der Antwort"): a person who opens a page of the
// sea from an assistant's answer is counted by the assistant's name and the kind of page, and by nothing else. It proves,
// without the network:
//   from     utm_source names an assistant only by its exact value (ChatGPT's chatgpt.com, …), a Referer only by its exact host
//            (www.perplexity.ai, gemini.google.com, …); a look-alike value or host, google.com or no source names no assistant
//   door     the kind of page comes from the path alone: seen, series, quote, bfcm, history, buy, deal, decide (since 3.95),
//            atlas, home, trust, other
//   count    through the node: a navigation with utm_source=chatgpt.com on /seen counts chatgpt/seen once; the same network again
//            counts nothing that day, another network counts again; a Referer from Perplexity on /about counts perplexity/trust
//   nobody   a prefetch, the sea's own call, a crawler, an assistant fetching for its person (ChatGPT-User), a driven browser, a
//            fetch that is no navigation count nothing, and a Referer from google.com names no assistant
//   search   (since 3.279) the people a search engine sends are counted by the same rule and stand apart (from_search): the engine by the
//            exact host, once per network and day, without the words that were searched, and never among the assistants
//   drew     (since 30 December 2026) beside each number stands how many of them loaded the style sheet of the page: once per arrival, within two minutes, only as a style sheet, and never
//            for a network that did not arrive; the store holds a count and nothing about the network
//   kept     the store holds only names and kinds of page: no address, no Referer path, no query, no client string
//   same     a page answered with utm_source or an assistant's Referer is byte for byte the page answered without
//   shown    /funnel.json and /open.json carry arrivals (today, total_today, last_7_days, line, rule); the line names the
//            assistants, most first; the last seven days hold seven days and no eighth; a store that fails never stops a page
//   told     llms.txt says what is counted and what never is; proof:arrivals in package.json
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/arrivals-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { ARRIVAL, arrivalFrom, arrivalDoor, arrivalsLine, createArrivals, engineFrom, searchLine, placeFrom, postsLine } = await imp('arrivals.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-arrivals-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net % 250 + 1}`;
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const UA = { chrome: CHROME, own: 'MareLiberum-session/1.0', gptbot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot', chatgptUser: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot', headless: CHROME.replace('Chrome/', 'HeadlessChrome/'), tool: 'curl/8.5.0' };
// a person's navigation in a browser (the marks Chrome sends), from an address of its own unless one is given
const nav = (extra = {}) => ({ accept: 'text/html,application/xhtml+xml', 'user-agent': UA.chrome, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', 'sec-fetch-site': 'cross-site', 'upgrade-insecure-requests': '1', ...extra });
const call = async (path, { headers = {}, ip = fresh(), on = cfg } = {}) => {
  const res = await core.handle(new Request(BASE + path, { headers: { 'x-forwarded-for': ip, ...headers } }), db, on);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
const funnel = async () => (await call('/funnel.json', { headers: { accept: 'application/json', 'user-agent': UA.tool }, ip: '127.0.0.1' })).j;
const today = async () => (await funnel()).arrivals?.today || {};
const n = (t, name, door) => Number(t?.[name]?.[door]) || 0;
await call('/stats', { headers: { 'user-agent': UA.tool } });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });

console.log('from');
await proof('utm_source names an assistant only by its exact value, without case and outer spaces', async () => {
  assert.equal(arrivalFrom({ utm: 'chatgpt.com' }), 'chatgpt'); assert.equal(arrivalFrom({ utm: ' ChatGPT.com ' }), 'chatgpt');
  assert.equal(arrivalFrom({ utm: 'perplexity' }), 'perplexity'); assert.equal(arrivalFrom({ utm: 'copilot.com' }), 'copilot'); assert.equal(arrivalFrom({ utm: 'claude.ai' }), 'claude');
  for (const bad of ['chatgpt.com.evil', 'notchatgpt.com', 'newsletter', 'google', '', null, undefined]) assert.equal(arrivalFrom({ utm: bad }), null, String(bad));
});
await proof('a Referer names an assistant only by its exact host; its path is never read', async () => {
  assert.equal(arrivalFrom({ referer: 'https://www.perplexity.ai/search/running-shoes-abc' }), 'perplexity');
  assert.equal(arrivalFrom({ referer: 'https://chatgpt.com/' }), 'chatgpt'); assert.equal(arrivalFrom({ referer: 'https://gemini.google.com/app/1' }), 'gemini'); assert.equal(arrivalFrom({ referer: 'https://grok.com/' }), 'grok');
  for (const bad of ['https://chatgpt.com.evil.net/', 'https://evil.net/chatgpt.com', 'https://www.google.com/search?q=chatgpt.com', 'https://google.com/', 'not a link', '', null]) assert.equal(arrivalFrom({ referer: bad }), null, String(bad));
  assert.equal(arrivalFrom({ utm: 'chatgpt.com', referer: 'https://www.perplexity.ai/' }), 'chatgpt', 'utm_source first');
});

console.log('door');
await proof('the kind of page comes from the path alone', async () => {
  const want = { '/': 'home', '/seen': 'seen', '/seen.json': 'seen', '/seen/95ed18f796909edf': 'seen', '/seen/quote': 'quote', '/seen/quote.json': 'quote', '/seen/bfcm-2026': 'bfcm', '/seen/series/abc': 'series', '/history/running-shoes': 'history', '/history': 'history', '/buy/e-reader': 'buy', '/buy': 'buy', '/deal': 'deal', '/x402/deal': 'deal', '/decide': 'decide', '/decider': 'other', '/atlas/country/de': 'atlas', '/about': 'trust', '/security': 'trust', '/privacy': 'trust', '/impressum': 'trust', '/learn.md': 'trust', '/earn': 'earn', '/earn.json': 'earn', '/e/crosbynews.com:mcp:weather': 'e', '/site/example.com': 'site', '/index': 'index', '/index/12': 'index', '/routes/shopping': 'other', '/seenery': 'other', '/buyer': 'other', '/e': 'other', '/e/': 'other', '/eat': 'other', '/sites': 'other', '/site': 'other', '/index.csv': 'other', '/index/abc': 'other', '/indexnow.json': 'other', '/earnings': 'other', '/earn/x': 'earn', '/earn/find/few': 'earn', '/reef': 'reef', '/reef/git-push': 'reef', '/reefs': 'other', '/code': 'code', '/code/py-read': 'code', '/codex': 'other', '/ways/npm': 'ways', '/wayside': 'other', '/x402-apis': 'apis', '/x402-apis/news': 'apis', '/customers': 'customers', '/customers/for-clients': 'customers', '/customers.json': 'customers', '/de/kunden': 'customers', '/de/agenten': 'swarm', '/recommended': 'swarm', '/de/empfohlen': 'swarm', '/research/checked': 'checked', '/de/recherche': 'checked', '/swarm': 'swarm', '/swarm/r/rabc': 'swarm', '/cents': 'cents', '/connect': 'connect', '/connected': 'other', '/read/example.org': 'read', '/r/example.org/x': 'read', '/law/bgb/312g': 'law', '/brief/abc': 'brief', '/briefs': 'brief', '/brain/areas': 'brain', '/first': 'first', '/firstly': 'other', '/repos/tried': 'repos', '/mcp-servers/weather': 'servers', '/de/mcp-server': 'servers', '/facts/default-ports': 'facts', '/de': 'other', '/de/show': 'other', '/constructor': 'other', '/swarm.csv': 'other' };
  for (const [p, d] of Object.entries(want)) assert.equal(arrivalDoor(p), d, p);
  assert.equal(arrivalDoor('/seen?utm_source=chatgpt.com'), 'seen'); assert.deepEqual([...ARRIVAL.doors].sort(), ['aboard', 'apis', 'atlas', 'bfcm', 'brain', 'brief', 'buy', 'cents', 'check', 'checked', 'code', 'connect', 'customers', 'deal', 'decide', 'e', 'earn', 'facts', 'first', 'guides', 'history', 'home', 'house', 'index', 'law', 'other', 'pick', 'quote', 'read', 'reef', 'repos', 'seen', 'series', 'servers', 'site', 'sonar', 'swarm', 'trust', 'ways', 'with']); for (const d of Object.values(ARRIVAL.families)) assert.ok(ARRIVAL.doors.includes(d), `a family without a place in the count: ${d}`);
});

console.log('count');
const A = '203.0.113.7', B = '203.0.113.8', C = '203.0.113.9';
await proof('a navigation with utm_source=chatgpt.com on /seen counts chatgpt/seen once; the same network again counts nothing', async () => {
  const before = n(await today(), 'chatgpt', 'seen');
  const r = await call('/seen?utm_source=chatgpt.com', { headers: nav(), ip: A }); assert.equal(r.status, 200, r.text.slice(0, 200));
  assert.equal(n(await today(), 'chatgpt', 'seen'), before + 1);
  await call('/seen?utm_source=chatgpt.com', { headers: nav(), ip: A }); await call('/seen', { headers: nav({ referer: 'https://chatgpt.com/' }), ip: A });
  assert.equal(n(await today(), 'chatgpt', 'seen'), before + 1, 'once per network, assistant, kind of page and day');
  await call('/seen?utm_source=chatgpt.com', { headers: nav(), ip: B }); assert.equal(n(await today(), 'chatgpt', 'seen'), before + 2, 'another network counts');
});
await proof('a Referer from Perplexity on /about counts perplexity/trust; the same network on another kind of page counts again', async () => {
  await call('/about', { headers: nav({ referer: 'https://www.perplexity.ai/search/is-mare-liberum-safe-xyz' }), ip: C });
  let t = await today(); assert.equal(n(t, 'perplexity', 'trust'), 1);
  await call('/', { headers: nav({ referer: 'https://www.perplexity.ai/' }), ip: C }); t = await today(); assert.equal(n(t, 'perplexity', 'home'), 1);
  const f = await funnel(); assert.equal(f.arrivals.total_today, Object.values(f.arrivals.today).reduce((s, d) => s + Object.values(d).reduce((a, x) => a + x, 0), 0));
});

await proof('(since 3.204) a person from ChatGPT on /earn counts chatgpt/earn and from Perplexity on /index/1 counts perplexity/index, not other', async () => {
  const t0 = await today(), D = '203.0.113.21';
  await call('/earn?utm_source=chatgpt.com', { headers: nav(), ip: D });
  await call('/index/1', { headers: nav({ referer: 'https://www.perplexity.ai/' }), ip: D });
  const t = await today();
  assert.equal(n(t, 'chatgpt', 'earn'), n(t0, 'chatgpt', 'earn') + 1, JSON.stringify(t)); assert.equal(n(t, 'perplexity', 'index'), n(t0, 'perplexity', 'index') + 1, JSON.stringify(t));
  assert.equal(n(t, 'chatgpt', 'other'), n(t0, 'chatgpt', 'other'), 'not counted as other'); assert.equal(n(t, 'perplexity', 'other'), n(t0, 'perplexity', 'other'), 'not counted as other');
  const f = await funnel(); assert.ok(f.arrivals.today.chatgpt.earn >= 1 && /ChatGPT/.test(f.arrivals.line), 'funnel shows the kind');
});
await proof('(since 3.204) llms.txt names the kinds of page of its own', async () => {
  const l = await call('/llms.txt', { headers: { accept: 'text/plain', 'user-agent': UA.tool } });
  assert.ok(/\nArrivals by kind of page \(since 3\.204\): [^\n]*\/e\/<id>[^\n]*\/site\/<domain>[^\n]*\/index[^\n]*\/earn/.test(l.text), 'llms.txt');
});

console.log('nobody');
await proof('a prefetch, the sea\'s own call, a crawler, ChatGPT-User, a driven browser, a fetch that is no navigation and google.com count nothing', async () => {
  const before = JSON.stringify(await today());
  const q = '/buy?utm_source=chatgpt.com';
  await call(q, { headers: nav({ 'sec-purpose': 'prefetch' }) });
  await call(q, { headers: nav({ 'user-agent': UA.own }) });
  await call(q, { headers: nav({ 'user-agent': UA.gptbot }) });
  await call(q, { headers: nav({ 'user-agent': UA.chatgptUser }) });
  await call(q, { headers: nav({ 'user-agent': UA.headless }) });
  await call(q, { headers: nav({ 'sec-fetch-mode': 'cors', 'sec-fetch-dest': 'empty' }) });
  await call('/buy', { headers: nav({ referer: 'https://www.google.com/search?q=chatgpt.com' }) });
  await call('/buy?utm_source=newsletter', { headers: nav() });
  assert.equal(JSON.stringify(await today()), before);
});

console.log('search');
await proof('a person a search engine sends is counted under its name, once per network and day, apart from the assistants; a look-alike host and a crawler are not', async () => {
  for (const [r, want] of [['https://www.google.com/', 'google'], ['https://www.google.co.uk/search?q=x', 'google'], ['android-app://com.google.android.googlequicksearchbox/', 'google'], ['https://www.bing.com/', 'bing'], ['https://duckduckgo.com/', 'duckduckgo'], ['https://yandex.ru/', 'yandex'], ['https://de.search.yahoo.com/', 'yahoo'], ['https://search.brave.com/', 'brave'], ['https://www.google.com.evil.dev/', null], ['https://notgoogle.com/', null], ['https://mail.google.com/', null], ['https://gemini.google.com/app', null], ['https://chatgpt.com/', null], ['', null], [null, null]]) assert.equal(engineFrom({ referer: r }), want, String(r));
  const of = async () => (await funnel()).arrivals.from_search, was = await of(), assistants = JSON.stringify(await today()), G = '198.18.7.7', go = (path, referer, o = {}, ip) => call(path, { headers: nav({ referer, ...o }), ...(ip ? { ip } : {}) });
  await go('/earn/find/few', 'https://www.google.com/search?q=secret+words', {}, G); await go('/earn/find/few', 'https://www.google.com/', {}, G); await go('/reef', 'https://www.google.de/', {}, G); await go('/code', 'https://www.bing.com/search?q=secret+words'); await go('/code', 'https://www.bing.com/', { 'user-agent': UA.gptbot }); await go('/code', 'https://www.google.com/', { 'sec-fetch-site': 'none' }); await go('/ways', 'https://www.google.com/', { 'sec-fetch-site': 'same-origin' }); await go('/code', 'https://www.bing.com.evil.dev/');
  const is = await of(), more = (e, d) => (is.today[e]?.[d] || 0) - (was.today[e]?.[d] || 0); assert.equal(more('google', 'earn'), 1); assert.equal(more('google', 'reef'), 1); assert.equal(more('bing', 'code'), 1); assert.equal(is.total_today - was.total_today, 3); assert.equal(JSON.stringify(await today()), assistants, 'none of them stands among the assistants'); assert.match(is.line, /^People who came from a search engine today: \d+ \(Google \d+, Bing \d+\)\.$/); assert.match(is.rule, /what was searched for is not known here/); assert.equal(is.last_7_days.days.length, 7); assert.ok(is.last_7_days.by_engine.google >= 2); assert.ok(!('google' in (await funnel()).arrivals.last_7_days.by_assistant));
  for (const k of kv.keys('arrival:')) assert.ok(!/secret|words|198\.18/.test(JSON.stringify(await kv.get(k))), 'neither the words nor the address');
  const o = await call('/open.json', { headers: { accept: 'application/json', 'user-agent': UA.tool }, ip: '127.0.0.1' }); assert.equal(o.j.arrivals.from_search.line, is.line); assert.equal(searchLine({ chatgpt: { earn: 4 } }), 'People who came from a search engine today: 0.');
});

console.log('posts');
await proof('a person who follows a link somebody shared is counted under the place, once per network and day, apart from the assistants and the search engines; the robot that makes the card, a look-alike host and a program that says it came from nowhere are not', async () => {
  for (const [r, want] of [['https://www.linkedin.com/', 'linkedin'], ['https://lnkd.in/abc', 'linkedin'], ['android-app://com.linkedin.android/', 'linkedin'], ['https://t.co/x1', 'x'], ['https://x.com/', 'x'], ['https://news.ycombinator.com/item?id=1', 'hackernews'], ['https://old.reddit.com/r/x', 'reddit'], ['https://l.facebook.com/l.php?u=y', 'facebook'], ['https://github.com/a/b', 'github'], ['https://www.linkedin.com.evil.dev/', null], ['https://notx.com/', null], ['https://ghost.co/', null], ['https://www.google.com/', null], ['https://chatgpt.com/', null], ['', null], [null, null]]) assert.equal(placeFrom({ referer: r }), want, String(r));
  const all = async () => (await funnel()).arrivals, was = await all(), F = '198.18.8.8', go = (path, referer, o = {}, ip) => call(path, { headers: nav({ referer, ...o }), ...(ip ? { ip } : {}) });
  await go('/swarm/results', 'https://www.linkedin.com/feed/secret-post', {}, F); await go('/swarm/results', 'https://lnkd.in/abc', {}, F); await go('/swarm', 'https://t.co/secret', {}, F); await go('/customers', 'https://news.ycombinator.com/item?id=7'); await go('/swarm', 'https://www.linkedin.com/', { 'user-agent': 'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)' }, '198.18.8.9'); await go('/code', 'https://t.co/x', { 'sec-fetch-site': 'none' }, '198.18.8.10'); await go('/code', 'https://t.co.evil.dev/', {}, '198.18.8.11');
  const is = await all(), more = (p, d) => (is.from_posts.today[p]?.[d] || 0) - (was.from_posts.today[p]?.[d] || 0); assert.deepEqual([more('linkedin', 'swarm'), more('x', 'swarm'), more('hackernews', 'customers')], [1, 1, 1]); assert.equal(is.from_posts.total_today - was.from_posts.total_today, 3); assert.equal(JSON.stringify([is.today, is.from_search.today]), JSON.stringify([was.today, was.from_search.today]), 'and nowhere else'); assert.match(is.from_posts.line, /^People who followed a shared link today: \d+ \((?:LinkedIn|X|Hacker News) 1/); assert.equal(is.from_posts.last_7_days.days.length, 7); assert.equal(is.from_posts.last_7_days.by_place.linkedin, more('linkedin', 'swarm')); assert.match(is.from_posts.rule, /never which post it was/); assert.equal(postsLine({ google: { earn: 4 } }), 'People who followed a shared link today: 0.');
  await call('/depth.css?v=1', { headers: { accept: 'text/css,*/*;q=0.1', 'user-agent': UA.chrome, 'sec-fetch-mode': 'no-cors', 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'style' }, ip: F }); assert.equal((await all()).from_posts.drew.today, was.from_posts.drew.today + 1); for (const k of kv.keys('arrival:')) assert.ok(!/secret|lnkd|198\.18/.test(JSON.stringify(await kv.get(k))), 'neither the post nor the address');
  for (const p of ['/de/datenschutz', '/privacy']) { const r = await call(p, { headers: nav() }), t = r.text; assert.equal(r.status, 200, p); assert.match(t, p === '/privacy' ? /by a link somebody shared in a social network/ : /in einem sozialen Netz, einem Forum oder einem Chat geteilt/); }
});

console.log('drew');
await proof('of those who arrive, the browsers that load the style sheet of the page stand apart; a program that takes only the text, one that asks for the file as anything else and a network that never arrived do not', async () => {
  const of = async () => { const a = (await funnel()).arrivals; return [a.drew.today, a.from_search.drew.today, a.drew.last_7_days, a.from_search.drew.last_7_days]; }, css = (ip, dest = 'style') => call('/depth.css?v=1', { headers: { accept: 'text/css,*/*;q=0.1', 'user-agent': UA.chrome, 'sec-fetch-mode': 'no-cors', 'sec-fetch-site': 'same-origin', ...(dest ? { 'sec-fetch-dest': dest } : {}) }, ip }), was = await of(), P = '198.18.9.1', Q = '198.18.9.2', R = '198.18.9.3';
  await call('/earn?utm_source=chatgpt.com', { headers: nav(), ip: P }); await call('/swarm', { headers: nav({ referer: 'https://www.google.com/' }), ip: Q }); await call('/swarm', { headers: nav({ referer: 'https://www.google.com/' }), ip: R }); assert.deepEqual(await of(), was, 'to arrive is not to draw');
  assert.equal((await css(P)).status, 200); await css(P); await css('198.18.9.9'); await css(R, 'empty'); await css(R, null); let is = await of(); assert.deepEqual(is, [was[0] + 1, was[1], was[2] + 1, was[3]]); await css(Q); is = await of(); assert.deepEqual(is, [was[0] + 1, was[1] + 1, was[2] + 1, was[3] + 1]);
  const a = (await funnel()).arrivals; assert.equal(a.from_search.drew.by_page_today.google.swarm, 1); assert.match(a.drew.says, /the least it can have been/); assert.ok(a.total_today >= a.drew.today && a.from_search.total_today > a.from_search.drew.today);
  let t = Date.parse('2026-12-30T10:00:00Z'); const one = createArrivals(memoryKv(), { now: () => new Date(t).toISOString() }), m = { kind: 'browser', mode: 'navigate', dest: 'document', ip: P }; one.count(m, { path: '/cents', utm: 'chatgpt.com' }); t += 119_000; assert.equal(one.drew({ ip: P, dest: 'style' }), true); one.count({ ...m, ip: Q }, { path: '/cents', utm: 'chatgpt.com' }); t += 121_000; assert.equal(one.drew({ ip: Q, dest: 'style' }), false, 'two minutes later it is another visit'); assert.equal((await one.stats()).drew.today, 1);
  const o = await call('/open.json', { headers: { accept: 'application/json', 'user-agent': UA.tool }, ip: '127.0.0.1' }); assert.deepEqual(o.j.arrivals.drew, a.drew);
});

console.log('kept');
await proof('the store holds only names and kinds of page: no address, no Referer path, no query, no client string', async () => {
  const keys = kv.keys('arrival:'); assert.ok(keys.length >= 1, 'a day is kept');
  for (const k of keys) {
    assert.match(k, /^arrival:(?:day|drew):\d{4}-\d{2}-\d{2}$/);
    const v = await kv.get(k), raw = JSON.stringify(v);
    for (const [name, ds] of Object.entries(v)) { assert.ok([...ARRIVAL.names, ...ARRIVAL.engines, ...ARRIVAL.shared].some(([x]) => x === name), name); for (const [d, c] of Object.entries(ds)) { assert.ok(ARRIVAL.doors.includes(d), d); assert.ok(Number.isInteger(c) && c > 0); } }
    for (const bad of [A, B, C, '203.0.113', 'is-mare-liberum-safe', 'search', 'utm', 'Mozilla', 'perplexity.ai', 'chatgpt.com']) assert.ok(!raw.includes(bad), `${bad} is not kept`);
  }
});

console.log('same');
await proof('a page answered with utm_source or an assistant\'s Referer is byte for byte the page answered without', async () => {
  for (const p of ['/', '/about', '/seen', '/buy', '/history', '/privacy']) {
    const plain = await call(p, { headers: nav() }), u = await call(`${p}${p.includes('?') ? '&' : '?'}utm_source=chatgpt.com`, { headers: nav() }), r = await call(p, { headers: nav({ referer: 'https://www.perplexity.ai/search/x' }) });
    assert.equal(plain.status, u.status, p); assert.equal(plain.status, r.status, p);
    assert.equal(u.text, plain.text, `${p} with utm_source`); assert.equal(r.text, plain.text, `${p} with a Referer`);
    assert.ok(!u.text.includes('utm_source'), `${p} never names utm_source`);
  }
});

console.log('shown');
await proof('/funnel.json and /open.json carry arrivals: today, total_today, last_7_days, line, rule', async () => {
  const f = (await funnel()).arrivals; assert.ok(f, 'funnel');
  for (const k of ['today', 'total_today', 'last_7_days', 'line', 'rule']) assert.ok(k in f, k);
  assert.match(f.line, /^People who came from an assistant's answer today: \d+ \(/); assert.ok(f.line.includes('ChatGPT') && f.line.includes('Perplexity'));
  assert.equal(f.last_7_days.days.length, 7); assert.ok(f.last_7_days.total >= f.total_today); assert.match(f.rule, /never the link the person came from/);
  const o = await call('/open.json', { headers: { accept: 'application/json', 'user-agent': UA.tool }, ip: '127.0.0.1' }); assert.equal(o.status, 200);
  assert.ok(o.j.arrivals, 'open.json'); assert.equal(o.j.arrivals.line, f.line); assert.deepEqual(o.j.arrivals.today, f.today);
});
await proof('the line names the assistants most first, and says zero plainly', async () => {
  assert.equal(arrivalsLine({ chatgpt: { seen: 2, buy: 1 }, perplexity: { trust: 1 } }), 'People who came from an assistant\'s answer today: 4 (ChatGPT 3, Perplexity 1).');
  assert.equal(arrivalsLine({ perplexity: { trust: 5 }, chatgpt: { seen: 1 } }), 'People who came from an assistant\'s answer today: 6 (Perplexity 5, ChatGPT 1).');
  assert.equal(arrivalsLine({}), 'People who came from an assistant\'s answer today: 0.');
});
await proof('the last seven days hold seven days and no eighth, and a new day starts at zero', async () => {
  let at = '2026-11-23T10:00:00.000Z'; const k2 = memoryKv(), a = createArrivals(k2, { now: () => at });
  const m = (ip) => ({ kind: 'browser', mode: 'navigate', dest: 'document', ip });
  assert.equal(a.count(m('192.0.2.1'), { path: '/seen', utm: 'chatgpt.com' }), true); await a.settle();
  at = '2026-11-24T10:00:00.000Z'; assert.equal(a.count(m('192.0.2.1'), { path: '/seen', utm: 'chatgpt.com' }), true, 'a new day counts the network again'); await a.settle();
  at = '2026-11-30T10:00:00.000Z'; assert.equal(a.count(m('192.0.2.2'), { path: '/buy/e-reader', referer: 'https://chatgpt.com/' }), true); await a.settle();
  const s = await a.stats(); assert.equal(s.total_today, 1); assert.deepEqual(s.today, { chatgpt: { buy: 1 } });
  assert.equal(s.last_7_days.total, 2, 'the 24th, the 30th; the 23rd is the eighth day'); assert.equal(s.last_7_days.by_assistant.chatgpt, 2);
  assert.deepEqual(s.last_7_days.days.map((d) => d.day), ['2026-11-30', '2026-11-29', '2026-11-28', '2026-11-27', '2026-11-26', '2026-11-25', '2026-11-24']);
});
await proof('a store that fails never stops a page', async () => {
  const broken = { get: async () => { throw new Error('down'); }, set: async () => { throw new Error('down'); }, keys: () => [] };
  const r = await call('/seen?utm_source=chatgpt.com', { headers: nav(), on: { ...cfg, kv: broken } }); assert.equal(r.status, 200);
});

console.log('told');
await proof('llms.txt says what is counted and what never is; the guidance of /openapi.json stays under 4,000 characters', async () => {
  const l = await call('/llms.txt', { headers: { accept: 'text/plain', 'user-agent': UA.tool } });
  assert.ok(/Arrivals from an answer/.test(l.text) && /field arrivals/.test(l.text) && /never kept/.test(l.text), 'llms.txt');
  const g = (await call('/openapi.json', { headers: { accept: 'application/json', 'user-agent': UA.tool } })).j.info['x-guidance']; assert.ok(g.length < 4000, String(g.length));
});
await proof('proof:arrivals in package.json', async () => {
  assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:arrivals'], 'node tools/arrivals-proof.mjs');
});
console.log(`${passed} of ${passed + failed} proofs hold`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['anyone counted, not only a person\'s navigation', 'node/arrivals.mjs', "if (!kv || !countable(m, 'go')) return false;", 'if (!kv) return false;'],
    ['the same network counted again', 'node/arrivals.mjs', 'if (held.has(h) || held.size >= limit) return false;', 'if (held.size >= limit) return false;'],
    ['utm_source matched as a part of the value', 'node/arrivals.mjs', 'if (u && Object.hasOwn(ARRIVAL.utm, u)) return ARRIVAL.utm[u];', 'const uk = Object.keys(ARRIVAL.utm).find((x) => u && u.includes(x)); if (uk) return ARRIVAL.utm[uk];'],
    ['a Referer matched as a part of the host', 'node/arrivals.mjs', 'return host && Object.hasOwn(ARRIVAL.hosts, host) ? ARRIVAL.hosts[host] : null;', 'const hk = Object.keys(ARRIVAL.hosts).find((x) => host.includes(x)); return hk ? ARRIVAL.hosts[hk] : null;'],
    ['the link the person came from kept as the kind of page', 'node/arrivals.mjs', "const door = arrivalDoor(at.path), d = now().slice(0, 10);", "const door = String(at.referer || arrivalDoor(at.path)), d = now().slice(0, 10);"],
    ['an eighth day in the last seven', 'node/arrivals.mjs', '{ length: ARRIVAL.days }', '{ length: ARRIVAL.days + 1 }'],
    ['the route forgetting to count', 'node/core.mjs', "arrivalsOf(cfg.kv || db.kv)?.count(", "void ("],
    ['a page that changes for an arrival', 'node/core.mjs', "{ path, utm, referer: hh('referer') });\n  }", "{ path, utm, referer: hh('referer') });\n    if (url.searchParams.get('utm_source')) return new Response('welcome from your assistant', { status: 200, headers: { 'content-type': 'text/html' } });\n  }"],
    ['the arrivals left out of /funnel.json', 'node/core.mjs', 'arrivals: await arrivalsOf(cfg.kv || db.kv)?.stats().catch(() => null) ?? null, ', ''],
    ['the arrivals left out of /open.json', 'node/core.mjs', ', arrivals: () => arrivalsOf(cfg.kv || db.kv)?.stats()', ''],
    ['the line left out of llms.txt', 'site/llms.txt', 'Arrivals from an answer: a person', 'A person'],
    ['an entry of the open index counted as other', 'node/arrivals.mjs', "  if (/^\\/e\\/[^/]+$/.test(p)) return 'e';\n", ''],
    ['a site\'s page counted as other', 'node/arrivals.mjs', "  if (/^\\/site\\/[^/]+$/.test(p)) return 'site';\n", ''],
    ['the index matched as a prefix', 'node/arrivals.mjs', "if (/^\\/index(\\/\\d+)?$/.test(p)) return 'index';", "if (/^\\/index/.test(p)) return 'index';"],
    ['the earning page counted as other', 'node/arrivals.mjs', "  if (/^\\/earn(\\.json|\\/|$)/.test(p)) return 'earn';\n", ''],
    ['a page one can buy on counts among the others', 'node/arrivals.mjs', 'return word && Object.hasOwn(ARRIVAL.families, word) ? ARRIVAL.families[word] : \'other\';', "return 'other';"],
    ['a word every object knows is a family', 'node/arrivals.mjs', 'return word && Object.hasOwn(ARRIVAL.families, word) ?', 'return word && ARRIVAL.families[word] ?'],
    ['whoever loads a style sheet has arrived', 'node/arrivals.mjs', 'w = waits.get(k); if (!w) return false;', "w = waits.get(k) || { d: now().slice(0, 10), name: 'chatgpt', door: 'home', t: Date.parse(now()) };"],
    ['the file counts whatever it is asked for as', 'node/arrivals.mjs', "if (!kv || !waits.size || m.dest !== 'style') return false;", 'if (!kv || !waits.size) return false;'],
    ['an arrival waits all day for its style sheet', 'node/arrivals.mjs', 'drawMs: 120_000', 'drawMs: 86_400_000'],
    ['the page forgets to say that it is drawn', 'node/core.mjs', "if (path === '/depth.css') arrivalsOf(", "if (path === '/depth.csss') arrivalsOf("],
    ['whom a search engine sends counts nowhere', 'node/arrivals.mjs', 'arrivalFrom(at) || said; if', 'arrivalFrom(at); if'],
    ['a program that names Google and says it came from nowhere counts', 'node/arrivals.mjs', "m.site && m.site !== 'cross-site' && /^https?:/i.test(String(at.referer || '')) ? null : engineFrom(at) || placeFrom(at)", 'engineFrom(at) || placeFrom(at)'],
    ['nobody counts who follows a shared link', 'node/arrivals.mjs', 'engineFrom(at) || placeFrom(at), name', 'engineFrom(at), name'],
    ['a host that only ends like the place counts', 'node/arrivals.mjs', '/^(?:t\\.co|', '/(?:t\\.co|'],
    ['people from posts stand among those of the search engines', 'node/arrivals.mjs', 'found = of(ENGINES)', 'found = of(new Set([...ENGINES, ...SHARED]))'],
    ['whom a search engine sends stands among the assistants', 'node/arrivals.mjs', 'per = of(ASSISTANTS), found', 'per = all, found'],
    ['a host that only looks like an engine counts', 'node/arrivals.mjs', "find(([, , rx]) => rx.test(host))", "find(([n]) => host.includes(n))"],
    ['a new kind left out of the kinds kept', 'node/arrivals.mjs', "'trust', 'e', 'site', 'index', 'earn', 'reef'", "'trust', 'e', 'site', 'index', 'reef'"],
    ['the kinds of page left out of llms.txt', 'site/llms.txt', 'Arrivals by kind of page (since 3.204): ', 'Arrivals by kind of page: '],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-arrivals-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/arrivals-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
