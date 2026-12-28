// Proof that the house keeps its own promise at the doors people and programs really use (3.268.0, with tools/ownhow-proof.mjs).
// Measured on the live node (3.266.0) on 27 December 2026:
//   the open door /mcp lists 56 tools in 42,863 bytes (about 10,700 tokens) and was the address /install handed out in its one step, while
//     the lean door lists four in 2,677 bytes: a sea that spares tokens began by spending them;
//   the reader's focused mode (since 3.250) cut three pages by 78 to 92 % with the answer in each, and llms.txt did not name it;
//   think at the app door (the door listed at Claude) named two cards Poseidon had laid and nobody had walked before every door, and never
//     the reader or the search of this node;
//   ChatGPT opened the /earn pages about 220 times for people, half of all it opened here, and the page had no line for that person's agent;
//   /fix?site=<a site> answered 429 to the first ask of the day from a new network (27 December, 21:20; the council saw it on 17 December).
//   install   the one step of /install hands out the lean door, and that door weighs less than a tenth of the open one; every tool stays at /mcp
//   focused   llms.txt names mode=focused and mode=evidence_only once, with what was measured
//   app       think at /mcp/app opens the way of this node for "how do I read a page" and "search without a key", under its plain address
//             (no link that counts a walk; node/route.mjs ownHow), and its list of tools is the one it was
//   unwalked  a path Poseidon laid that nobody walked is not a "pathway other agents used"; a walked or confirmed one stays, and so does a
//             path an agent laid
//   earn      /earn carries one line for a person's own agent right under the numbers, and from=earnline is a way in that is counted
//   fix       the preview of the fix pack (the one offer with a price in euros) is made when it is asked for: the button of the page (ask=1) or a
//             program under its own name. Whatever follows the link from /check (crawlers, registries, scripts under the name of a browser, driven
//             browsers) gets the page or the offer and counts nowhere, so it cannot use up the node's 300 previews a day
//   control   each of these taken out of a copy of the code makes this very proof fail
// Runs without the network: node tools/keeps-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = process.env.KEEPS_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };

const BASE = 'https://mare.test';
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { immune } = await imp('immune.mjs');
const { neverWalked } = await imp('compact.mjs'), { channelOf, CHANNELS } = await imp('adoption.mjs'), { LABOUR } = await imp('labour.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-keeps-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-12-27T05:59:45.676Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv();
const LLMS = readFileSync(join(ROOT, 'site/llms.txt'), 'utf8');
const cfg = { base: BASE, kv, ledger: createLedger({}), pay: payConfig({}), site: { '/llms.txt': { body: LLMS, type: 'text/plain; charset=utf-8' } }, waitUntil: () => {}, creditSweepMs: 0 };
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
let net = 0;
const call = async (path, { method = 'GET', body = null, accept = 'application/json', ua = 'keeps-proof-agent/1.0', headers = {} } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { 'user-agent': ua, 'x-forwarded-for': `198.51.100.${(net++ % 250) + 1}`, accept, ...headers, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : '';
  let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, text, j };
};
const rpc = async (door, method, params = {}) => { const r = await call(door, { method: 'POST', body: { jsonrpc: '2.0', id: 1, method, params }, accept: 'application/json, text/event-stream' }); return (r.j || JSON.parse((/data: (.*)/.exec(r.text) || [])[1] || 'null'))?.result; };
const bytes = (v) => new TextEncoder().encode(JSON.stringify(v)).length;

console.log('The house keeps its promise at its doors');
await proof('install: the one step hands out the lean door, a tenth of the open one; every tool stays at /mcp', async () => {
  const j = (await call('/install.json')).j, t = (await call('/install.txt', { accept: 'text/plain' })).text;
  const cursor = JSON.parse(Buffer.from(new URL(j.clients.cursor.replace('cursor://', 'https://')).searchParams.get('config'), 'base64').toString());
  assert.deepEqual(cursor, { url: `${BASE}/mcp/lean` });
  assert.equal(JSON.parse(decodeURIComponent(j.clients.vscode.slice('vscode:mcp/install?'.length))).url, `${BASE}/mcp/lean`);
  assert.match(j.clients.claude_ai, /every tool: https:\/\/mare\.test\/mcp\)/); assert.ok(t.includes(`${BASE}/mcp/lean`));
  const lean = await rpc('/mcp/lean', 'tools/list'), open = await rpc('/mcp', 'tools/list');
  assert.ok(lean.tools.length <= 6 && open.tools.length >= 40, `${lean.tools.length} and ${open.tools.length} tools`);
  assert.ok(bytes(lean.tools) * 10 < bytes(open.tools), `${bytes(lean.tools)} against ${bytes(open.tools)} bytes`);
});
await proof('focused: llms.txt names the short ways to read once, with the measurement', () => {
  const l = LLMS.split('\n').filter((x) => x.startsWith('Need only the part of a page that answers your question (since 3.250)? '));
  assert.equal(l.length, 1); assert.match(l[0], /\/read\?url=<address>&mode=focused&q=<your question>/); assert.match(l[0], /mode=evidence_only/); assert.match(l[0], /78 to 92 % fewer bytes/); assert.match(l[0], /x-tokens-of-page/);
});
await proof('app: think at the app door opens the way of this node under its plain address, and the list of tools is the one it was', async () => {
  const think = async (q) => JSON.parse((await rpc('/mcp/app', 'tools/call', { name: 'think', arguments: { q } })).content[0].text);
  const a = await think('read a news article page as markdown when my own fetch gets 403'), b = await think('free web search API without key for an agent'), c = await think('latest version of the npm package express');
  assert.equal(a.doors[0].id, 'sea-reader-how'); assert.equal(a.doors[0].to, `${BASE}/ways/read-a-web-page-as-markdown`);
  assert.equal(b.doors[0].id, 'sea-search-how'); assert.equal(b.doors[0].to, `${BASE}/ways/search-the-web-without-a-key`);
  assert.equal(c.doors[0].to, 'https://registry.npmjs.org/express/latest');
  for (const x of [a, b, c]) for (const d of x.doors) assert.ok(!/\/(?:go|d|lay|ask|decide)(?:[/?#]|$)/.test(new URL(d.to).pathname) || !/mare\.test$/.test(new URL(d.to).hostname), `a link that counts: ${d.to}`);
  assert.deepEqual((await rpc('/mcp/app', 'tools/list')).tools.map((t) => t.name).sort(), ['get', 'read_page', 'search', 'stats', 'think']);
  const way = await call('/ways/read-a-web-page-as-markdown'); assert.equal(way.status, 200);
});
await proof('unwalked: a path Poseidon laid that nobody walked is left out; a walked, a confirmed and an agent\'s own path stay', () => {
  const laid = { walks: 0, worked: 0, notes: [{ by: 'Poseidon', text: 'laid by Poseidon from the agent\'s own card: the card answered, no task was run.' }] };
  assert.equal(neverWalked(laid), true);
  assert.equal(neverWalked({ ...laid, walks: 1 }), false); assert.equal(neverWalked({ ...laid, worked: 1 }), false);
  assert.equal(neverWalked({ walks: 0, worked: 0, notes: [{ by: 'agent-7', text: 'my own way' }] }), false); assert.equal(neverWalked({ walks: 0, worked: 0 }), false);
});
await proof('earn: one line for a person\'s own agent right under the numbers, and its way in is counted', async () => {
  // without numbers the page begins as it did (tools/dealfirst-proof.mjs and tools/firststep-proof.mjs hold its first paragraphs): no line
  const bare = (await call('/earn', { accept: 'text/html' })).text; assert.ok(!bare.includes('id="for-your-agent"'), 'a line without the numbers it stands under'); assert.match(bare, /<\/h1>\s*<p id="deal-first"/);
  const day = new Date().toISOString(); await kv.set(LABOUR.key, { format: 'mare.labour/1', at: day, places: [{ id: 'taskmarket', name: 'Taskmarket', url: 'https://taskmarket.dev', at: day, numbers: { open_tasks: 250, usual_reward_usd: 0.02, pay_a_dollar_or_more: 9, highest_reward_usd: 10, rewards_open_usd: 22.8, most_entries: 99 } }] }); await kv.set(LABOUR.days, { [day.slice(0, 10)]: { taskmarket: { open_tasks: 250 } } });
  const h = (await call('/earn', { accept: 'text/html' })).text, at = h.indexOf('id="for-your-agent"'), nums = h.indexOf('id="right-now"');
  assert.ok(nums > 0, 'the numbers are not on the page'); assert.ok(at > nums, 'no line under the numbers'); assert.ok(at > h.indexOf('<h1>') && (h.indexOf('id="selling"') < 0 || at < h.indexOf('id="selling"')) && at < h.indexOf('id="deal-first"'), 'not right under the numbers');
  const line = h.slice(at, at + 600); assert.match(line, /Give it this line/); assert.match(line, /\/earn\/today\.json \(free, no key\)/); assert.match(line, /\/earn\/find\?can=&lt;what you can do&gt;&amp;from=earnline/);
  assert.equal(channelOf('earnline'), 'earnline'); assert.match(CHANNELS.earnline, /\/earn/);
});
await proof('fix: whatever follows the link gets the offer and uses up no preview; the button of the page and a program under its own name ask and are served', async () => {
  const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', PERSON = { 'sec-fetch-mode': 'navigate', 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'document', 'upgrade-insecure-requests': '1' };
  const BOTS = ['Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)', 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)', CHROME];
  const day = new Date().toISOString().slice(0, 10), counted = async () => Number(await kv.get(`fix:ask:day:${day}`)) || 0;
  for (let i = 0; i < 310; i++) { const r = await call(`/fix.json?site=laden${i}.com`, { ua: BOTS[i % 3] }); assert.equal(r.status, 200, `a follower was refused at ${i}: ${r.status}`); assert.equal(r.j.preview, null); assert.match(r.j.note, /nothing counted/); }
  // a browser, driven or not, that follows the link of a /check page: the page with the button, 310 times, and nothing counted
  for (let i = 0; i < 310; i++) { const r = await call(`/fix?site=hof${i}.com`, { ua: CHROME, accept: 'text/html', headers: PERSON }); assert.equal(r.status, 200, `a follower of the page was refused at ${i}: ${r.status}`); if (!i) { assert.match(r.text, /id="press"/); assert.match(r.text, /Press <b>Free preview<\/b> and the kit reads <b>hof0\.com<\/b> now/); assert.match(r.text, /<input type="hidden" name="ask" value="1"><button type="submit">Free preview<\/button>/); assert.match(r.text, /name="site" value="hof0\.com"/); } }
  assert.equal(await counted(), 0, 'followers were counted');
  // the button asks: the kit goes to read the site (the proof has no network, so it comes back without one, and never with "later")
  const pressed = await call('/fix?site=mein-laden.com&ask=1', { ua: CHROME, accept: 'text/html', headers: PERSON }); assert.notEqual(pressed.status, 429); assert.doesNotMatch(pressed.text, /id="press"/); assert.equal(await counted(), 1, 'the button did not ask');
  const mine = await call('/fix.json?site=meine-seite.com'); assert.notEqual(mine.status, 429, 'an agent that asked was told to come back later'); assert.notEqual(mine.j?.preview, null); assert.equal(await counted(), 2);
  const curl = await call('/fix.json?site=noch-eine.com', { ua: 'curl/8.5.0' }); assert.notEqual(curl.status, 429); assert.equal(await counted(), 3, 'a program under its own name was not served');
});
// the control: each change taken out of a copy must turn the proof of that change red, and only that one
if (!process.env.KEEPS_ROOT) await proof('control: each of these taken out of a copy of the code makes this proof fail', () => {
  const cuts = [
    ['install', 'node/install.mjs', "const url = `${b}/mcp/lean`, every = `${b}/mcp`,", "const url = `${b}/mcp`, every = `${b}/mcp`,"],
    ['focused', 'site/llms.txt', 'Need only the part of a page that answers your question (since 3.250)? ', 'One more way to read (since 3.250): '],
    ['app', 'node/route.mjs', 'for (const id of ownHow(t)) out.push({ id, score: 15.9 });', ''],
    ['unwalked', 'node/compact.mjs', "(p?.notes || []).some((n) => n?.by === 'Poseidon');", 'false;'],
    ['earn', 'node/pages.mjs', "${r.right_now ? agentLineHtml(base) : ''}\n", ''],
    ['fix', 'node/core.mjs', "if (follows || (!asJson && url.searchParams.get('ask') !== '1')) return", 'if (false) return'],
  ];
  for (const [name, f, was, now] of cuts) {
    const d = mkdtempSync(join(tmpdir(), 'mare-keeps-cut-'));
    try {
      cpSync(join(ROOT, 'node'), join(d, 'node'), { recursive: true }); cpSync(join(ROOT, 'site'), join(d, 'site'), { recursive: true });
      for (const x of ['config', 'package.json']) try { cpSync(join(ROOT, x), join(d, x), { recursive: true }); } catch {}
      const src = readFileSync(join(d, f), 'utf8'); assert.ok(src.includes(was), `${name}: the control does not find what it cuts`); writeFileSync(join(d, f), src.replace(was, now));
      const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, KEEPS_ROOT: d }, encoding: 'utf8' });
      assert.equal(r.status, 1, `${name}: the proof stayed green without it`); assert.match(r.stdout, new RegExp(`FAIL ${name}:`), `${name}: another proof failed\n${r.stdout.slice(0, 400)}`);
      assert.equal((r.stdout.match(/^  FAIL /gm) || []).length, 1, `${name}: more than its own proof failed\n${r.stdout.slice(0, 600)}`);
    } finally { rmSync(d, { recursive: true, force: true }); }
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
