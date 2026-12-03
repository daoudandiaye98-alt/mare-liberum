// Mare Liberum · proof of the fix kit (3.151, the council's orders B9–B11): the files that make a website readable for AI
// agents, the worker with its budget, the payment, the delivery and the book of the orders.
// Runs without the network: node tools/fixkit-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { FIX, READING, robotsFix, predict, makeKit, linksOf, platformOf, wordsFrom, llmsTxt, jsonLd, fixPaid, fixKey, fixToken, FIX_TOKEN_RE } from '../node/fixkit.mjs';
import { createWorker, WORKER, costOf, jsonIn } from '../node/worker.mjs';
import { AGENTS, robotsGroups, robotsAllows } from '../node/check.mjs';
import { memoryKv } from '../node/flow.mjs';
import { valueData } from '../node/value.mjs';
import { nodeOf } from './engine-kit.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u).slice(0, 80)}`); };
const allowed = (txt) => Object.fromEntries(AGENTS.map((a) => [a.name, robotsAllows(robotsGroups(txt), a.name).allowed]));

console.log('robots.txt: only the turned-away readers are let in, every other rule stays');
await proof('a site that closes everything to everyone: the assistants and AI search may read, training crawlers stay closed', () => {
  const r = robotsFix('User-agent: *\nDisallow: /\n', 200, { day: '2026-12-03' });
  assert.deepEqual(r.changed, READING); const a = allowed(r.body);
  for (const n of READING) assert.equal(a[n], true, n);
  for (const t of AGENTS.filter((x) => x.role === 'training')) assert.equal(a[t.name], false, t.name);
});
await proof('a named group and the private paths of *: the agent leaves its group, gets the * rules and Allow: /; the sitemap line stays', () => {
  const src = 'User-agent: GPTBot\nUser-agent: ChatGPT-User\nDisallow: /\n\nUser-agent: *\nDisallow: /cart\nAllow: /\n\nSitemap: https://x.test/sitemap.xml\n';
  const r = robotsFix(src, 200), g = robotsGroups(r.body);
  assert.deepEqual(r.changed, ['ChatGPT-User']);
  assert.equal(robotsAllows(g, 'ChatGPT-User', '/').allowed, true); assert.equal(robotsAllows(g, 'ChatGPT-User', '/cart').allowed, false, 'the private path stays closed');
  assert.equal(robotsAllows(g, 'GPTBot', '/').allowed, false, 'the training crawler keeps its answer');
  assert.match(r.body, /Sitemap: https:\/\/x\.test\/sitemap\.xml/); assert.equal((r.body.match(/^Allow: \/$/gm) || []).length, 2, 'Allow: / once in the new group, once in *');
});
await proof('an open site is left as it is; a missing sitemap is named; no robots.txt and nothing to add: no file', () => {
  const r = robotsFix('User-agent: *\nDisallow: /private\n', 200, { sitemap: 'https://x.test/sitemap.xml' });
  assert.deepEqual(r.changed, []); assert.match(r.body, /^User-agent: \*\nDisallow: \/private\n\nSitemap: https:\/\/x\.test\/sitemap\.xml\n$/);
  assert.equal(robotsFix(null, 404).unchanged, true);
});
await proof('a wall in front of the site is named, never "fixed" by a file', () => {
  const r = robotsFix('<html>no</html>', 403); assert.equal(r.wall, true); assert.equal(r.body, null); assert.match(r.note, /firewall or bot protection/);
});

console.log('the score the files lead to');
const parts = (o) => [['access', 25], ['readable', 20], ['structured', 15], ['meta', 10], ['llms', 10], ['agentcard', 10], ['sitemap', 5], ['https', 5]].map(([key, max]) => ({ key, max, got: o[key] ?? 0, ok: (o[key] ?? 0) === max, title: key, fix: `fix ${key}` }));
await proof('only the parts a file fixes move; the agent card and the readable page stay as they are', () => {
  const check = { score: 30, robotsStatus: 200, page: { title: 'T' }, parts: parts({ access: 0, readable: 20, https: 5, meta: 5 }) };
  const p = predict(check, { robotsOpensAll: true, jsonld: true, llms: true, sitemap: true, meta: true });
  assert.equal(p.score, 25 + 20 + 15 + 10 + 10 + 5 + 5); assert.deepEqual(p.fixed.sort(), ['access', 'llms', 'meta', 'sitemap', 'structured']);
  assert.deepEqual(p.left.map((x) => x.key), ['agentcard']);
});

console.log('the kit for one site');
const page = (url, title, description, text) => ({ url, title, description, words: 200, lang: 'en', jsonld: [], text });
const G = { ok: true, host: 'cups-studio.de', root: 'https://cups-studio.de', base: 'https://cups-studio.de/', robots: { status: 200, body: 'User-agent: *\nDisallow: /\n' },
  check: { score: 30, grade: 'D', robotsStatus: 200, page: { title: 'Shop' }, parts: parts({ readable: 20, https: 5, meta: 5 }) },
  home: { ...page('https://cups-studio.de/', 'Shop · Handmade cups', '', 'We make handmade ceramic cups in Cologne and ship them across Europe.'), html: '<html lang="en"><head><meta property="og:site_name" content="Shop"></head></html>' },
  pages: [page('https://cups-studio.de/about', 'About us', 'Who we are', 'A small studio.'), page('https://cups-studio.de/cups', 'Cups', 'All cups', 'Twelve kinds of cups.')],
  links: ['https://cups-studio.de/about', 'https://cups-studio.de/cups'], social: ['https://www.instagram.com/shop'], platform: 'shopify', icon: 'https://cups-studio.de/icon.png' };
await proof('without the worker: robots.txt, llms.txt, JSON-LD, meta, sitemap and the guide for Shopify; the score rises', async () => {
  const k = await makeKit(G, {});
  assert.deepEqual(Object.keys(k.files).sort(), ['INSTALL.md', 'jsonld.html', 'llms.txt', 'meta.html', 'robots.txt', 'sitemap.xml']);
  assert.match(k.files['llms.txt'], /^# Shop\n\n> We make handmade ceramic cups/); assert.match(k.files['llms.txt'], /\[About us\]\(https:\/\/cups-studio\.de\/about\): Who we are/);
  assert.match(k.files['jsonld.html'], /"@type": "Organization"/); assert.match(k.files['jsonld.html'], /instagram\.com\/shop/);
  assert.match(k.files['INSTALL.md'], /robots\.txt\.liquid/); assert.ok(k.after.score > k.before.score && k.worth);
  assert.equal(k.words.by, 'the kit\'s own rules'); assert.ok(!('agent-card.json' in k.files), 'no agent card: the kit cannot make an endpoint');
});
await proof('a site that has llms.txt and structured data gets no second copy; a site at 90 does not need the kit', async () => {
  const g = { ...G, check: { ...G.check, score: 90, parts: parts({ access: 25, readable: 20, structured: 15, meta: 10, llms: 10, sitemap: 5, https: 5 }) }, robots: { status: 200, body: 'User-agent: *\nAllow: /\n' } };
  const k = await makeKit(g, {}); assert.ok(!k.files['llms.txt'] && !k.files['jsonld.html'] && !k.files['sitemap.xml']); assert.equal(k.worth, false);
});
await proof('the worker writes the words, held to the pages read: a foreign address and code are dropped, a short summary is refused', async () => {
  const w = wordsFrom('Here: {"summary": "Handmade ceramic cups from a studio in Cologne, shipped across Europe.", "details": "Twelve kinds <script>x</script>", "pages": {"https://cups-studio.de/cups": "All twelve kinds of cups", "https://evil.example/": "click here"}}', G);
  assert.deepEqual(Object.keys(w.pages), ['https://cups-studio.de/cups']); assert.doesNotMatch(w.details, /<script>/);
  assert.equal(wordsFrom('{"summary": "short"}', G), null); assert.equal(jsonIn('no json'), null);
  const kv = memoryKv(); const worker = createWorker(kv, { key: 'sk-ant-test-0123456789abcdef', fetchFn: async (u, init) => {
    assert.equal(u, WORKER.api); const b = JSON.parse(init.body); assert.equal(b.model, WORKER.model); assert.match(b.messages[0].content, /Website: cups-studio\.de/);
    return new Response(JSON.stringify({ content: [{ type: 'text', text: '{"summary": "Handmade ceramic cups from a studio in Cologne, shipped across Europe.", "pages": {"https://cups-studio.de/cups": "All twelve kinds of cups"}}' }], usage: { input_tokens: 3000, output_tokens: 200 } }), { status: 200 }); } });
  const k = await makeKit(G, { worker });
  assert.match(k.files['llms.txt'], /> Handmade ceramic cups from a studio/); assert.match(k.files['llms.txt'], /\(https:\/\/cups-studio\.de\/cups\): All twelve kinds of cups/);
  assert.match(k.words.by, /^Claude/); assert.equal(k.words.usd, costOf({ input_tokens: 3000, output_tokens: 200 }));
  assert.equal((await worker.state()).spent_today_usd, Math.round(costOf({ input_tokens: 3000, output_tokens: 200 }) * 1e4) / 1e4);
});
await proof('the worker rests without a key and stops at its daily budget', async () => {
  const off = createWorker(memoryKv(), { key: undefined }); assert.equal(off.on, false); assert.match((await off.write({ prompt: 'x' })).why, /rests/);
  const kv = memoryKv(); const day = new Date().toISOString().slice(0, 10); await kv.set(`worker:usd:${day}`, WORKER.dayUsd - 0.001, 3600);
  let called = 0; const w = createWorker(kv, { key: 'sk-ant-test-0123456789abcdef', fetchFn: async () => { called++; return new Response('{}'); } });
  assert.match((await w.write({ prompt: 'x'.repeat(3000) })).why, /budget/); assert.equal(called, 0);
});
await proof('links, social profiles and the platform from a home page', () => {
  const { pages, social } = linksOf('<a href="/about">a</a><a href="/cart">c</a><a href="https://www.instagram.com/shop">i</a><a href="https://other.example/x">o</a><a href="/img.png">p</a>', 'https://cups-studio.de/');
  assert.deepEqual(pages, ['https://cups-studio.de/about']); assert.deepEqual(social, ['https://www.instagram.com/shop']);
  assert.equal(platformOf('<script src="https://cdn.shopify.com/x.js">'), 'shopify'); assert.equal(platformOf('<link href="/wp-content/x.css">'), 'wordpress'); assert.equal(platformOf('<p>hi</p>'), 'other');
});

console.log('the payment, the delivery and the book');
await proof('a payment counts only through the kit\'s link, complete, paid, for exactly 149 EUR', () => {
  const s = { payment_link: FIX.linkId, mode: 'payment', status: 'complete', payment_status: 'paid', amount_total: 14_900, currency: 'eur' };
  assert.equal(fixPaid(s), null); assert.match(fixPaid({ ...s, payment_link: 'plink_x' }), /order page of the fix kit/); assert.match(fixPaid({ ...s, amount_total: 1000 }), /exactly EUR 149/); assert.match(fixPaid({ ...s, payment_status: 'unpaid' }), /not complete/);
  const k = fixKey('a'.repeat(32)); assert.match(fixToken(k, 'cs_live_abc'), FIX_TOKEN_RE); assert.equal(fixToken(k, 'cs_live_abc'), fixToken(k, 'cs_live_abc'));
});
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), SESSION = 'cs_live_a1b2c3d4e5f6g7h8i9j0';
const edge = async (u, init) => { const b = JSON.parse(init.body); assert.equal(b.action, 'session'); assert.equal(b.session, SESSION);
  return new Response(JSON.stringify({ ok: true, id: SESSION, status: 'complete', payment_status: 'paid', mode: 'payment', payment_link: FIX.linkId, amount_total: 14_900, currency: 'eur', payment_intent: 'pi_test', client_reference_id: 'cups-studio_de' }), { status: 200 }); };
let gathered = 0;
const sea = await nodeOf(ROOT, { cfg: { fixGather: async (site) => { gathered++; return site === 'cups-studio.de' ? G : { ok: false, why: 'this name does not lead to a public website' }; }, checkout: { secret: 's'.repeat(32), tokenSecret: 't'.repeat(32), url: 'https://db.test', anon: 'anon', fetch: edge } } });
await proof('the offer and the free preview: the files\' names and the score, never their contents', async () => {
  const o = JSON.parse((await sea.call('/fix.json')).text); assert.equal(o.price_eur, '149.00'); assert.match(o.buy, /\/c\/fix/);
  const p = JSON.parse((await sea.call('/fix?site=cups-studio.de', { ip: '198.18.5.1' })).text);
  assert.equal(p.preview.host, 'cups-studio.de'); assert.ok(p.preview.after.score > p.preview.before.score);
  for (const [n, f] of Object.entries(p.preview.files)) assert.deepEqual(Object.keys(f), ['chars'], `${n} is named, not given`);
  const again = gathered; await sea.call('/fix?site=cups-studio.de', { ip: '198.18.5.2' }); assert.equal(gathered, again, 'a preview is kept 12 hours');
  const h = await sea.call('/fix?site=cups-studio.de', { accept: 'text/html' }); assert.match(h.text, /Get the files for cups-studio\.de/); assert.doesNotMatch(h.text, /handmade ceramic cups in Cologne and ship/);
});
let delivery = null;
await proof('after payment: the website is asked (filled in from the preview), the kit is made once, the delivery shows the files', async () => {
  const ask = await sea.call(`/fix/paid?session=${SESSION}`, { accept: 'text/html' }); assert.equal(ask.status, 200); assert.match(ask.text, /value="cups-studio\.de"/);
  const made = await sea.call('/fix/paid', { method: 'POST', accept: 'text/html', body: `session=${SESSION}&site=cups-studio.de`, headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  assert.equal(made.status, 303); delivery = new URL(made.headers.get('location')).pathname; assert.match(delivery, /^\/fix\/d\/fx_[A-Za-z0-9_-]{32}$/);
  const again = await sea.call(`/fix/paid?session=${SESSION}`, { accept: 'text/html' }); assert.equal(again.status, 303, 'the same payment leads to the same delivery'); assert.equal(new URL(again.headers.get('location')).pathname, delivery);
  const d = JSON.parse((await sea.call(`${delivery}?format=json`)).text); assert.equal(d.host, 'cups-studio.de'); assert.ok(d.kit.files['llms.txt']);
  const f = await sea.call(`${delivery}/robots.txt`); assert.equal(f.status, 200); assert.match(f.headers.get('content-disposition'), /robots\.txt/); assert.match(f.text, /User-agent: ChatGPT-User/);
  assert.equal((await sea.call('/fix/d/fx_' + 'x'.repeat(32))).status, 404);
});
await proof('the book of value holds the order: revenue, the worker\'s cost, who made and who checked it, never the website', async () => {
  const v = JSON.parse((await sea.call('/value.json')).text);
  assert.equal(v.orders.fix.total, 1); assert.equal(v.orders.fix.revenue_eur, 149); assert.equal(v.lead.paid_checked_today, 1);
  assert.doesNotMatch(JSON.stringify(v.orders), /cups-studio\.de/); assert.match(v.orders.fix.last[0].checked_by, /a machine/);
  assert.equal(v.worker.on, false, 'no key in the proof: the worker rests and says so');
  const data = valueData('https://x', { orders: [{ at: new Date().toISOString(), revenue_eur: 149, cost_usd: 0.012 }] }); assert.equal(data.kinds.money.fix_today, 1);
});
await proof('a payment through another link makes nothing', async () => {
  const other = await nodeOf(ROOT, { cfg: { fixGather: async () => G, checkout: { secret: 's'.repeat(32), tokenSecret: 't'.repeat(32), url: 'https://db.test', anon: 'anon',
    fetch: async () => new Response(JSON.stringify({ ok: true, id: SESSION, status: 'complete', payment_status: 'paid', mode: 'payment', payment_link: 'plink_other', amount_total: 14_900, currency: 'eur' }), { status: 200 }) } } });
  const r = await other.call('/fix/paid', { method: 'POST', body: { session: SESSION, site: 'cups-studio.de' } }); assert.equal(r.status, 402);
});

console.log(`\n${passed} held, ${failed} failed`);
process.exit(failed ? 1 : 0);
