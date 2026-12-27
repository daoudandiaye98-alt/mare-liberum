// Proof of the house naming its own doors (3.267, node/route.mjs ownHow and exactOf, SEA_EXACT in node/doors.mjs).
// Twelve ordinary tasks were asked at the first door of the live node on 27 December 2026 (3.266.0). Five opened the right place. The four
// that failed all asked for what this node does itself: "read a news article page as markdown when my own fetch gets 403" opened Hacker
// News and named three paid readers of others, "convert a web page to markdown without an API key" opened Wikipedia, "free web search API
// without key" searched the index for those words. The home page says "when your agent gets stuck, ask here": the first door has to hold it.
//   opens    a task that asks how to read a page or how to search the web without a key, and names no address, opens the way of this node first
//   keeps    a task with an address keeps the reader itself; a named reader of another house with its refusal (Jina, 401) is the same ask
//   narrow   a whole site to crawl, a PDF, a library to install, a server of one's own that answers 403, a package, the weather, the law keep their doors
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

const { planRoute, readTask, ownHow } = await imp('route.mjs'), { SEA_EXACT } = await imp('doors.mjs'), { NEEDS, wayOf } = await imp('ways.mjs');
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
await proof('honest: both doors lead to a way that exists, and say what it costs', () => {
  for (const id of ['sea-reader-how', 'sea-search-how']) { const d = SEA_EXACT.find((x) => x.id === id); assert.ok(d, id); const slug = d.url.replace('{base}/ways/', ''); assert.ok(NEEDS.some((n) => n.slug === slug) && wayOf(slug), `no way ${slug}`); assert.match(d.returns, /no key|without a key/); assert.match(d.returns, /GET \/(?:read\?url=|search\?format=json)/); }
});
// the control: a copy of the code with the rule taken out of exactOf must make this very proof fail (and name the first proof)
if (!process.env.OWNHOW_ROOT) await proof('control: with the rule taken out of a copy, this proof fails', async () => {
  const { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { spawnSync } = await import('node:child_process'), dir = mkdtempSync(join(tmpdir(), 'mare-ownhow-'));
  try {
    cpSync(join(ROOT, 'node'), join(dir, 'node'), { recursive: true }); cpSync(join(ROOT, 'config'), join(dir, 'config'), { recursive: true });
    const f = join(dir, 'node', 'route.mjs'), src = readFileSync(f, 'utf8'), rule = 'for (const id of ownHow(t)) out.push({ id, score: 15.9 });'; assert.ok(src.includes(rule), 'the rule is not where the control looks for it'); writeFileSync(f, src.replace(rule, ''));
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, OWNHOW_ROOT: dir }, encoding: 'utf8' }); assert.equal(r.status, 1, 'the proof stayed green without the rule'); assert.match(r.stdout, /FAIL opens: a task that asks how to read a page/); assert.match(r.stdout, /ok   narrow/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
