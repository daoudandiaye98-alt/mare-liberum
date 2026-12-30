// Mare Liberum · proof of the page on how to sell a page review (node/clientsdoor.mjs) and of the way there from /earn (node/fourthway.mjs), since 30 December 2026
//   page     what others ask stands there with its source and its day; what the ten are, and that nobody can promise an order; the numbers of our own prices are those of the till
//   works    the call in the prompt is taken as it stands there and brings a look; whoever comes from this page is counted by himself
//   report   the same report as text, for a document of one's own (.md behind an address is the house's own way, node/agentmd.mjs)
//   earn     /earn names the way behind its own answer, in the page and in the data
// Negative controls at the end. No network, no model: both are imitated. node tools/forclients-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf, BASE } from './omega-kit.mjs';
process.env.MARE_X402_FACILITATOR = 'https://house.facilitator.test'; process.env.MARE_SWARM_HOUSE = 'off'; process.env.MARE_VIA_SECRET = 'forclients-proof, a test value';
const C = await import('../node/clientsdoor.mjs'), W = await import('../node/fourthway.mjs'), { PANEL } = await import('../node/panel.mjs'), { MICRO } = await import('../node/nextcall.mjs'), { payConfig } = await import('../node/pay.mjs'), { setViaKey } = await import('../node/via.mjs'), { earnPage } = await import('../node/pages.mjs'); setViaKey(Buffer.alloc(32, 9));

// a model of straw: ten people who all want to know the price, which stands on the page
const chat = async (q) => { const ok = (json) => ({ ok: true, micro_eur: 300, json }), n = q.user.split(/THE (?:TEMPERAMENTS|\d+ PEOPLE):\n/).at(-1).split('\n').filter((l) => /^\d+\. /.test(l)); if (/about to open a web page/.test(q.system)) return ok({ people: n.map((_, i) => ({ who: `Person ${i + 1}, from Linz`, must: 'What does it cost?', about: 'price' })) }); if (/read one web page/.test(q.system)) return ok({ readers: n.map(() => ({ words: 'It costs 19 euros', also: '', found: 'yes', says: 'It stands there.' })) }); return ok({ changes: [] }); };
noNetwork((u) => (String(u) === 'https://example.org/table' ? new Response(`<!doctype html><title>A table</title><h1>A table for two</h1><p>${'You can eat here on every evening of the week, inside and in the garden. '.repeat(5)}It costs 19 euros.</p>`, { status: 200, headers: { 'content-type': 'text/html' } }) : /robots\.txt$/.test(String(u)) ? new Response('', { status: 404 }) : null));
const { ask } = await nodeOf({ cfg: { pay: payConfig(process.env), mindLine: { chat }, creditSweepMs: 0 } }); let nets = 0; const net = () => `198.51.100.${(++nets % 200) + 1}`, get = (path, accept = 'text/html') => ask(path, { accept, ip: net() });

say('page');
await proof('what others ask stands there with its source and the day it was read; what the ten are, and that nobody can promise an order', async () => {
  const p = await get(W.CLIENTS.path), d = (await get(W.CLIENTS.path, 'application/json')).j, m = await get(W.CLIENTS.path, 'text/markdown'); assert.equal(p.s, 200); assert.ok(!/noindex/.test(p.x)); assert.match(p.x, /<h1>Sell page reviews<\/h1>/); assert.match(p.x, /<html[^>]* class="lay-u"/); assert.equal(d.what_others_ask.length, C.ASKED.length); for (const [who, price, source] of C.ASKED) { assert.match(source, /^https:\/\//); assert.match(price, /\$\d/); for (const x of [p.x, m.x]) assert.ok(x.includes(source) && x.includes(price), who); }
  assert.equal(d.prices_read_on, W.CLIENTS.asof); assert.match(p.x, /Read on 30 December 2026/); assert.equal(new Date(W.CLIENTS.asof).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), '30 December 2026', 'the day in the sentence is the day in the data'); assert.ok(C.ASKED.some(([, price]) => price === '$5'), 'the low end stands there too'); for (const x of [p.x, m.x, d.offer]) assert.match(x, /language model/); assert.match(p.x, /Nobody can promise you that/); assert.match(p.x, /Do not write to strangers in bulk/); assert.match(d.offer, /no forecast of sales/);
  assert.equal(d.what_it_costs_you.ten_whole_reports_by_card_usd, MICRO.usd); assert.equal(d.what_it_costs_you.one_whole_report_by_wallet_usd, PANEL.doors.page.usd); assert.equal(d.steps.length, 6); assert.match((await get('/customers')).x, /href="\/customers\/for-clients"/); assert.equal((await get('/earn/page-reviews', 'application/json')).j.page, d.page, 'also under a second name'); assert.match((await get('/sitemaps/hubs.xml', '*/*')).x, /\/customers\/for-clients</); assert.equal((await ask(W.CLIENTS.path, { method: 'POST', body: {}, ip: net() })).s, 405);
});

say('works');
await proof('the call in the prompt is taken as it stands there and brings a look; the form of the page leads to the same; whoever comes this way is counted by himself', async () => {
  const d = (await get(W.CLIENTS.path, 'application/json')).j, call = /Open (.+?) and tell me/.exec(d.prompt_for_your_agent)[1].replace('<address>', encodeURIComponent('https://example.org/table')).replace('<next step>', 'book%20a%20table'); assert.ok(call.startsWith(`${BASE}/customers?`)); const r = await get(call.slice(BASE.length), 'application/json'); assert.equal(r.s, 200, r.x.slice(0, 200)); assert.equal(r.j.found, 10);
  const form = /<form class="box" method="get" action="\/customers#result">([\s\S]*?)<\/form>/.exec((await get(W.CLIENTS.path)).x)[1]; assert.match(form, /name="url"/); assert.match(form, /name="goal"/); assert.match(form, /<input type="hidden" name="from" value="clients">/); const page1 = await get('/customers?url=https%3A%2F%2Fexample.org%2Ftable&goal=eat&from=clients'); assert.equal(page1.s, 200); assert.match(page1.x, /id="result">10 of 10</); await get('/customers?url=https%3A%2F%2Fexample.org%2Ftable&goal=sit'); const by = (await get('/customers.json', 'application/json')).j.counted.came_by; assert.deepEqual([by.clients, by.page, by.program], [2, 1, 0]);
});

say('report');
await proof('the same report as text: the address with .md behind it, for a free look too; a name nobody has is told so', async () => {
  const r = (await get('/customers?url=https%3A%2F%2Fexample.org%2Ftable&goal=rest', 'application/json')).j, path = new URL(r.report).pathname, m = await get(`${path}.md`, '*/*'); assert.equal(m.s, 200); assert.match(m.h.get('content-type'), /text\/markdown/); assert.match(m.h.get('x-robots-tag') || '', /noindex/); assert.match(m.x, /^# 10 of 10/); assert.match(m.x, /What does it cost\?/); assert.ok(m.x.includes(r.says) && m.x.includes('https://example.org/table') && !/<(?:p|div|h2|li)\b/.test(m.x)); assert.equal((await get('/customers/r/cpaaaaaaaaaaaa.md')).s, 404);
  const key = (await ask('/customers/card', { method: 'POST', ip: net(), body: { url: 'https://example.org/table', goal: 'stay' } })).j, whole = new URL(key.look?.report || key.report).pathname; assert.match((await get(whole)).x, new RegExp(`href="${whole}\\.md">The same report as text`));
});

say('earn');
await proof('/earn names the way people pay for right behind its own answer, with the day of the prices in the data and no promise', async () => {
  const now = { at: '2026-12-30T00:00:00.000Z', places: [], says: 'Counted.' }, x = earnPage(BASE, { live: { bounties: {} }, places: [], right_now: now, catalog: {}, truth: '', selling: null }), at = [x.indexOf('id="in-short"'), x.indexOf('id="fourth-way"'), x.indexOf('id="compared"')]; assert.ok(at.every((n, i) => n > 0 && (!i || n > at[i - 1])), `${at}`); assert.match(x, /<a href="\/customers\/for-clients">/); const j = (await get('/earn', 'application/json')).j; assert.equal(j.sell_to_people.how, `${BASE}${W.CLIENTS.path}`); assert.equal(j.sell_to_people.prices_read_on, W.CLIENTS.asof); assert.match(j.sell_to_people.no_promise, /no promise/); const lowest = Number(/about \$(\d+)/.exec(C.ASKED[0][1])[1]); assert.match(W.FOURTH, new RegExp(`\\$${lowest} and more on Fiverr`), 'the price in the sentence is the one in the table');
});

await finish('forclients-proof.mjs', [
  ['the prices of others stand there without their source', 'node/clientsdoor.mjs', '<a href="${esc(p.source)}" rel="nofollow noopener">${esc(p.who)}</a>', '${esc(p.who)}'],
  ['the offer hides that a language model plays the customers', 'node/clientsdoor.mjs', 'The customers are played by a language model: the count says', 'The count says'],
  ['the report costs another price here than at the till', 'node/clientsdoor.mjs', 'PANEL_PRICE = PANEL.doors.page.usd;', 'PANEL_PRICE = 0.05;'],
  ['whoever comes from this page is counted like everybody else', 'node/smallroutes.mjs', "x.url.searchParams.get('from') === CLIENTS.from ? CLIENTS.from : ", ''],
  ['the form forgets where it stands', 'node/clientsdoor.mjs', '<input type="hidden" name="from" value="${CLIENTS.from}">', ''],
  ['no way leads from the report to its text', 'node/paneldoor.mjs', '<p><a href="${esc(path)}.md">${w.asText}</a></p>', ''],
  ['the way on /earn stands nowhere', 'node/pages.mjs', '${answer}\\n${fourthWay()}\\n', '${answer}\\n'],
  ['the data of /earn know nothing of it', 'node/core.mjs', 'r.sell_to_people = fourthSays(base);', ''],
]);
