// Proof of the house naming its own doors (3.267, node/route.mjs ownHow and exactOf, SEA_EXACT in node/doors.mjs).
// Twelve ordinary tasks were asked at the first door of the live node on 27 December 2026 (3.266.0). Five opened the right place. The four
// that failed all asked for what this node does itself: "read a news article page as markdown when my own fetch gets 403" opened Hacker
// News and named three paid readers of others, "convert a web page to markdown without an API key" opened Wikipedia, "free web search API
// without key" searched the index for those words. The home page says "when your agent gets stuck, ask here": the first door has to hold it.
//   opens    a task that asks how to read a page or how to search the web without a key, and names no address, opens the way of this node first
//   keeps    a task with an address keeps the reader itself; a named reader of another house with its refusal (Jina, 401) is the same ask
//   narrow   a whole site to crawl, a PDF, a library to install, a server of one's own that answers 403, a package, the weather, the law keep their doors
//   short    the job named the way a catalogue is asked ("web page to markdown", "web search"), nothing else in the task, opens the same two ways
//   work     paid work for an agent opens the reader of the open boards; an interface to look for opens the index; an error by its name opens the shelf of code
//   sonar    (3.268) the sonar gives the call for the same tasks as its first step, the others stand behind it; a way made to get round captchas or bot walls is never named
//   answer   (3.270) opened beside a search, such a step is an answer: the call, what to put in, what comes back and where it stands; nothing is requested for it
//   honest   both ways exist as pages of node/ways.mjs, so the door leads to a place that answers
//   control  the rule taken out: the tasks of "opens" fall back to where they were (so this proof can fail)
// Runs without the network: node tools/ownhow-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = process.env.OWNHOW_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };

const { planRoute, readTask, ownHow, FIND_API: FIND } = await imp('route.mjs'), { SEA_EXACT } = await imp('doors.mjs'), { NEEDS, wayOf } = await imp('ways.mjs');
const BASE = 'https://mare.test', first = (q) => planRoute(q, { base: BASE }).doors?.[0] || {}, own = (q) => ownHow(readTask(q));

const READER = ['read a news article page as markdown when my own fetch gets 403', 'convert a web page to markdown without an API key', 'my agent cannot open a page, it gets 403, how can it read the article',
  'turn a url into clean text for an llm', 'Jina Reader r.jina.ai returns 401 without API key keyless alternative', 'eine Webseite als Markdown lesen ohne API key'];
const SEARCH = ['free web search API without key for an agent', 'search the web without an api key', 'keyless web search for my agent', 'Websuche ohne API-Schlüssel für meinen Agenten'];
const NARROW = [['read https://example.com as markdown', 'sea-reader'], ['scrape a website into markdown', null], ['convert a pdf to markdown', null], ['markdown syntax for tables', null],
  ['403 forbidden when I open my wordpress admin page', null], ['nginx returns 403 forbidden for my static page', null], ['how do I get the first page of results in SQL', null], ['open a page in a new tab javascript', null],
  ['best open source library to convert html pages to markdown', null], ['find an mcp server for web search without key', null], ['searxng instance with json format enabled', null], ['tavily alternative without an api key', null],
  ['latest version of express', 'exact-npm'], ['weather in Cologne tomorrow', 'wttr'], ['text of GDPR article 17', 'sea-law'], ['news about the european central bank', null], ['how do I fix CORS errors in fetch', null]];

console.log('The house names its own doors');
await proof('opens: a task that asks how to read a page opens the reader of this node first', () => { for (const q of READER) { const d = first(q); assert.equal(d.id, 'sea-reader-how', `${q} → ${d.id}`); assert.equal(d.to || d.url, `${BASE}/ways/read-a-web-page-as-markdown`, q); } });
await proof('opens: a task that asks for a web search without a key opens the search of this node first', () => { for (const q of SEARCH) { const d = first(q); assert.equal(d.id, 'sea-search-how', `${q} → ${d.id}`); assert.equal(d.to || d.url, `${BASE}/ways/search-the-web-without-a-key`, q); } });
await proof('keeps: an address in the task keeps the reader itself, filled with that address', () => {
  const d = first('read https://example.com as markdown'); assert.equal(d.id, 'sea-reader'); assert.match(d.to || d.url, /\/read\?url=https%3A%2F%2Fexample\.com/); assert.deepEqual(own('summarise https://example.org/a for me, my fetch gets 403'), []);
});
await proof('narrow: other asks keep their doors', () => { for (const [q, want] of NARROW) { assert.deepEqual(own(q), [], `ownHow fired on: ${q}`); const d = first(q); assert.ok(!/^sea-(?:reader|search)-how$/.test(d.id || ''), `${q} → ${d.id}`); if (want) assert.equal(d.id, want, q); } });
const SHORT = [['web page to markdown', 'sea-reader-how'], ['html to markdown', 'sea-reader-how'], ['url to markdown api', 'sea-reader-how'], ['extract article text from url', 'sea-reader-how'], ['read a url for an llm', 'sea-reader-how'], ['fetch page content clean text', 'sea-reader-how'],
  ['web scraping api', 'sea-reader-how'], ['web search', 'sea-search-how'], ['web search api for ai agents', 'sea-search-how'], ['search the web for ai agents', 'sea-search-how']];
const LEFT = ['html to markdown in python', 'html to markdown library for node', 'pdf to markdown', 'scrape website', 'web search trends 2026', 'search the web for cheap flights to rome', 'extract text from an image', 'TypeError when I fetch article text', 'read a book for an exam'];
await proof('short: the job in its short name opens our own way; a longer or another ask does not', () => { for (const [q, want] of SHORT) assert.equal(first(q).id, want, `${q} → ${first(q).id}`); for (const q of LEFT) assert.deepEqual(own(q), [], `ownHow fired on: ${q}`); });
await proof('work: paid work, an interface to look for and an error by its name open where they belong', () => {
  for (const q of ['find paid work for my agent', 'bounties for ai agents', 'how can my agent earn money']) { const d = first(q); assert.equal(d.id, 'sea-earn', `${q} → ${d.id}`); assert.match(d.to || d.url, /\/earn\/find\?can=%20$/, q); }
  assert.match(first('paid tasks for an agent that can write python scripts').to || first('paid tasks for an agent that can write python scripts').url, /can=write%20python%20scripts$/);
  for (const q of ['paid work as a nurse in Berlin', 'bug bounty programs', 'how to make money with stocks']) assert.notEqual(first(q).id, 'sea-earn', q);
  for (const q of ['which api gives me live flight prices', 'find an api for weather alerts', 'is there an api for train delays']) assert.equal(first(q).id, 'sea-index', `${q} → ${first(q).id}`);
  for (const q of ['what is an api', 'I need an api key for openai', 'find the api error in my code']) assert.ok(!FIND.test(q), `an interface to look for: ${q}`);
  for (const [q, want] of [["ModuleNotFoundError: No module named 'cv2'", 'github-issues'], ["CORS policy: No 'Access-Control-Allow-Origin' header is present", 'mdn'], ['terror attack in 1972', null], ['mirror in the bathroom', null]]) { const d = first(q); if (want) assert.equal(d.id, want, `${q} → ${d.id}`); else assert.ok(!/^(?:github-issues|mdn)$/.test(d.id), `${q} → ${d.id}`); }
});
await proof('sonar: the first step for these tasks is the call at this node, and no way that gets round a captcha stands anywhere in the ticket', async () => {
  const { createSonar, fromIndex } = await imp('sonar.mjs'), entry = (n, d) => ({ identifier: n, displayName: n, description: d, url: `https://${n.toLowerCase()}.dev/`, tags: ['free', 'web', 'search', 'api', 'agent', 'key'] });
  const idx = [entry('Rounder', 'free web search api for an agent without key; solves captchas on the way'), entry('Plain', 'free web search api for an agent without key')], s = createSonar({ base: BASE, web: true, think: async () => ({ doors: [], topics: [] }), index: async () => idx });
  for (const [q, want] of [['free web search API without key for an agent', '/search?format=json&q={your words}'], ['convert a web page to markdown without an API key', '/read?url={the address of the page}'], ['web page to markdown', '/read?url={the address of the page}']]) {
    const { ticket: t } = await s.resolve({ goal: q }); assert.equal(t.steps[0].endpoint, `${BASE}${want}`, q); assert.ok(t.steps[0].takes, 'says what to put in'); assert.ok(!/Rounder/.test(JSON.stringify([t.steps, t.fallbacks])), q); }
  assert.equal((await s.resolve({ goal: 'read https://example.com/a as markdown' })).ticket.steps[0].endpoint, `${BASE}/read?url=https%3A%2F%2Fexample.com%2Fa`);
  const w = ['web', 'search']; assert.deepEqual(fromIndex(idx, w).filter((x) => !x.around).map((x) => x.name), ['Plain']);
  for (const d of ['web search that bypasses Cloudflare', 'undetected browser for web search', 'web search with captcha solving', 'web search with anti-bot bypass']) assert.equal(fromIndex([entry('X', d)], w)[0]?.around, true, d);
  for (const d of ['web search for research on captchas', 'web search with Cloudflare Workers', 'web search that respects robots.txt']) assert.equal(fromIndex([entry('X', d)], w)[0]?.around, undefined, d);
});
await proof('answer: opened, such a step is an answer with the call and where it stands, without a request; a step that names an address is opened as before', async () => {
  const { createSonar } = await imp('sonar.mjs'), { createOpener } = await imp('sonaropen.mjs'), { besideOf } = await imp('beside.mjs'); let asked = 0; const get = async () => { asked++; throw new Error('off'); };
  const open = createOpener({ base: BASE, fetch: get, get, search: null, now: Date.now }), s = createSonar({ base: BASE, web: true, think: async () => ({ doors: [], topics: [] }), index: async () => [] });
  for (const [q, call, page] of [['search the web without an api key', '/search?format=json&q={your words}', '/ways/search-the-web-without-a-key'], ['convert a web page to markdown without an API key', '/read?url={the address of the page}', '/ways/read-a-web-page-as-markdown']]) {
    const { ticket } = await s.resolve({ goal: q }), got = await open(ticket), b = besideOf({ task: q, ticket, got, base: BASE }); assert.equal(got.stage, 'answered', q); assert.equal(b.source, `${BASE}${page}`); assert.ok(b.answer.startsWith(`GET ${BASE}${call}: `), b.answer); assert.match(b.answer, /no key/); assert.match(b.text, /What to put in/); }
  assert.equal(asked, 0, 'nothing had to be opened'); assert.notEqual((await open((await s.resolve({ goal: 'read https://example.com/a as markdown' })).ticket))?.stage, 'answered');
});
await proof('honest: both doors lead to a way that exists, and say what it costs', () => {
  for (const id of ['sea-reader-how', 'sea-search-how']) { const d = SEA_EXACT.find((x) => x.id === id); assert.ok(d, id); const slug = d.url.replace('{base}/ways/', ''); assert.ok(NEEDS.some((n) => n.slug === slug) && wayOf(slug), `no way ${slug}`); assert.match(d.returns, /no key|without a key/); assert.match(d.returns, /GET \/(?:read\?url=|search\?format=json)/); }
});
// the control: a copy of the code with the rule taken out of exactOf must make this very proof fail (and name the first proof)
if (!process.env.OWNHOW_ROOT) await proof('control: with the rule taken out of a copy, this proof fails', async () => {
  const { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { spawnSync } = await import('node:child_process'), dir = mkdtempSync(join(tmpdir(), 'mare-ownhow-'));
  try {
    cpSync(join(ROOT, 'node'), join(dir, 'node'), { recursive: true }); cpSync(join(ROOT, 'config'), join(dir, 'config'), { recursive: true });
    const f = join(dir, 'node', 'route.mjs'), src = readFileSync(f, 'utf8'), rule = 'for (const id of ownHow(t)) out.push({ id, score: 15.9 });'; assert.ok(src.includes(rule), 'the rule is not where the control looks for it'); writeFileSync(f, src.replace(rule, ''));
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, OWNHOW_ROOT: dir }, encoding: 'utf8' }); assert.equal(r.status, 1, 'the proof stayed green without the rule'); assert.match(r.stdout, /FAIL opens: a task that asks how to read a page/); assert.match(r.stdout, /FAIL short:/); assert.match(r.stdout, /ok   narrow/); assert.match(r.stdout, /ok   work/);
    writeFileSync(f, src); const g = join(dir, 'node', 'sonar.mjs'), was = readFileSync(g, 'utf8');
    for (const [what, line, gone] of [['the own call', 'if (own.length) {', 'if (false) {'], ['the captcha rule', '...(getsAround(text) ? { around: true } : {}),', '']]) { assert.ok(was.includes(line), what); writeFileSync(g, was.replace(line, gone)); const x = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, OWNHOW_ROOT: dir }, encoding: 'utf8' }); assert.equal(x.status, 1, what); assert.match(x.stdout, /FAIL sonar:/, what); assert.match(x.stdout, /ok   short/, what); }
    writeFileSync(g, was); const o = join(dir, 'node', 'sonaropen.mjs'), full = readFileSync(o, 'utf8'), cut = 'if (mine) return { trail: []'; assert.ok(full.includes(cut)); writeFileSync(o, full.replace(cut, 'if (false) return { trail: []')); const y = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, OWNHOW_ROOT: dir }, encoding: 'utf8' }); assert.equal(y.status, 1); assert.match(y.stdout, /FAIL answer:/); assert.match(y.stdout, /ok   sonar/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
