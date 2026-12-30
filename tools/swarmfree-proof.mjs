// Mare Liberum · proof of the three agents for nothing (node/swarm.mjs free, noFree and freeLeft; node/smallroutes.mjs orderFree; node/swarmdoor.mjs), since 30 December 2026
//   try      three places, two days, first on the board; paid by the sea like its own questions, counted as neither an order nor a question of its own
//   once     one try a day for one network; the next day there is another one, and a session of the house uses up nobody's
//   ceiling  all tries together, and with the questions of the house, never cost more than the day may, also when thirty come at once; nothing is promised that the wallet does not hold
//   visitors the questions of the house leave their part to visitors until the evening, in the day's ceiling and in the wallet
//   moved    the operator may move the ceiling for a day without a delivery, never beyond the hard limit in the code, and only this number
//   door     the free button comes first and only while there is a try; the second try is refused with the reason and the way on; the same over JSON and as a tool; a crawler gets none
//   next     whoever let ten simulated customers read his page is told of the three real agents, on the page, in the data and in a chat, while the day has a try
//   way on   under three answers stands the order of the twenty-five with everything filled in, and no second free button
// Negative controls at the end. No network, no model, no money: all three are imitated. node tools/swarmfree-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf, BASE } from './omega-kit.mjs';
process.env.MARE_X402_FACILITATOR = 'https://house.facilitator.test'; process.env.MARE_SWARM_HOUSE = 'off';
const W = await import('../node/swarm.mjs'), { memoryKv } = await import('../node/flow.mjs'), { SeaError } = await import('../node/ledger.mjs').catch(() => ({})), { createImmune } = await import('../node/immune.mjs'), { SWARM } = W;
class Err extends Error { constructor(code, message, status) { super(message); this.code = code; this.status = status; } }
const text = 'The lamp costs 19 euros and comes within two days. It shines far and wide on every road at night and in the rain.', page = 'https://example.org/lamp', FREE = SWARM.free.places * SWARM.milli, DAY = 864e5;
const board = (o = {}) => { let t = o.at ?? Date.parse('2026-12-31T09:00:00Z'); const paid = [], s = W.createSwarm({ kv: o.kv || memoryKv(), SeaError: SeaError || Err, now: () => t, read: async () => ({ text, title: 'Lamp' }), look: async () => ({ status: 200, text: '' }), pay: async (x) => { paid.push(x); }, ...(o.funds ? { funds: o.funds } : {}), ...(o.dayMost ? { dayMost: o.dayMost } : {}), ...(o.asks ? { asks: o.asks } : {}) }); return { s, paid, tick: (ms) => { t += ms; } }; };
const draft = (s, i = 0) => s.prepare({ target: page, ask: `What does it cost, and where does it say so? ${'?'.repeat(i % 3)}`.trim() }), wallet = (i) => `0x${String(i).padStart(40, '0')}`, answer = (i) => ({ wallet: wallet(i), tried: 'I read the page from the top and looked for the price and what is in it', quote: 'The lamp costs 19 euros', finding: `It says ${['nineteen euros right at the top of the page', 'the price in the very first sentence', 'what it costs before anything else is said'][i % 3]}, but not whether shipping is in it (${i}).`, change: `Say beside the price whether shipping to ${['Linz', 'Graz', 'Wels'][i % 3]} is included.` });

say('try');
await proof('three places for two days, before everybody else on the board; the agents get their cent from the sea, and the try is counted as what it is', async () => {
  const { s, paid } = board(); await s.open(await draft(s), { size: 'many', usd: 0.99, sale: 'x' }); await s.open(await draft(s), { places: 10, house: true }); const o = await s.free(await draft(s), { net: 'n1' }); assert.deepEqual([o.places, o.free, o.house, o.usd], [3, true, false, 0]); assert.equal(Date.parse(o.until) - Date.parse(o.at), 2 * DAY); assert.equal((await s.board())[0].id, o.id, 'whoever waits before the page comes first');
  for (let i = 1; i <= 3; i++) { const r = await s.hand(o.id, answer(i), { net: `a${i}` }); assert.ok(r.counted, JSON.stringify(r)); } assert.equal((await s.hand(o.id, answer(4), { net: 'a4' })).full, true); assert.equal(paid.length, 3); assert.ok(paid.every((x) => x.own), 'the sea pays, so it is no wage out of what a customer paid');
  const r = s.resultOf(await s.orderOf(o.id), BASE); assert.equal(r.free_try, true); assert.equal(r.paid_usd, undefined); assert.equal(r.by, undefined); assert.equal(r.agents, 3); const [d] = await s.numbers(); assert.deepEqual([d.free_orders, d.orders, d.house_orders], [1, 1, 1]); assert.equal(d.house_milli, 3 * SWARM.milli); assert.equal(d.usd, 0.99);
});

say('once');
await proof('one try a day for one network: the second is refused with the reason and the price of the many; the next day there is another one', async () => {
  const { s, tick } = board(); await s.free(await draft(s), { net: 'n1' }); await assert.rejects(async () => s.free(await draft(s), { net: 'n1' }), (e) => e.status === 429 && /your free try of today is used/.test(e.message) && /25 agents cost \$0\.99/.test(e.message)); assert.match(await s.noFree('n1'), /one a day for one network/); assert.equal(await s.noFree('n2'), null); await s.free(await draft(s), { net: 'n2' }); tick(DAY); assert.equal(await s.noFree('n1'), null); await s.free(await draft(s), { net: 'n1' });
  const l = await s.freeLeft(); await s.free(await draft(s), { net: null, own: true }); await s.free(await draft(s), { net: null, own: true }); assert.equal(await s.freeLeft(), l - 2, 'a session of the house pays from the same day'); assert.equal((await s.numbers()).reduce((n, d) => n + (d.free_orders || 0), 0), 3, 'and is counted as a test');
});

say('ceiling');
await proof('thirty at once: as many as the day may cost and not one more; what a failed opening had set aside comes back', async () => {
  const { s } = board(), most = Math.floor(SWARM.house.dayMilli / FREE), d = await draft(s); assert.equal(await s.freeLeft(), most); const r = await Promise.allSettled(Array.from({ length: 30 }, (_, i) => s.free(d, { net: `n${i}` }))), ok = r.filter((x) => x.status === 'fulfilled').length; assert.equal(ok, most); assert.ok(ok * FREE <= SWARM.house.dayMilli); assert.ok(r.filter((x) => x.status === 'rejected').every((x) => x.reason.status === 429 && /used up/.test(x.reason.message))); assert.equal(await s.freeLeft(), 0);
  const kv = memoryKv(), set = kv.set.bind(kv); let bad = false; kv.set = (k, ...a) => { if (bad && /^swarm:o:|^swarm:order/.test(k)) throw new Err('UNAVAILABLE', 'the store is away', 503); return set(k, ...a); }; const b = board({ kv }), d2 = await draft(b.s), was = await b.s.freeLeft(); bad = true; await assert.rejects(() => b.s.free(d2, { net: 'x' })); bad = false; assert.equal(await b.s.freeLeft(), was);
});
await proof('no try without the money for it: what the wallet holds, less what is owed and what stands open, says how many there are', async () => {
  let has = 0; const { s } = board({ funds: async () => has }); assert.equal(await s.freeLeft(), 0); assert.match(await s.noFree('n1'), /used up/); has = FREE + 100; assert.equal(await s.freeLeft(), 1); const o = await s.free(await draft(s), { net: 'n1' }); assert.equal(await s.freeLeft(), 0, 'the three cents stand open'); assert.ok((await s.hand(o.id, answer(1), { net: 'a1' })).counted); assert.equal(await s.freeLeft(), 0, 'and are owed once they are earned'); has = 3 * FREE; assert.equal(await s.freeLeft(), 2);
});

say('visitors');
await proof('until the evening the questions of the house leave their part to visitors, in the ceiling of the day and in the wallet; what is left at night goes to them', async () => {
  const asks = async () => Array.from({ length: 6 }, (_, i) => ({ kind: 'page', target: page, ask: `Is it clear what it costs, and for whom? (${i})`, places: 10 })), spent = async (s) => (await s.houseOrders()).reduce((n, o) => n + o.places * SWARM.milli, 0);
  const a = board({ asks }); await a.s.turn(); const day = await spent(a.s); assert.ok(day > 0 && day <= SWARM.house.dayMilli - SWARM.free.keepMilli, `${day}`); assert.ok((await a.s.freeLeft()) >= Math.floor(SWARM.free.keepMilli / FREE)); a.tick(11.5 * 3600e3); await a.s.turn(); const night = await spent(a.s); assert.ok(night > day && night <= SWARM.house.dayMilli, `${night}`);
  const b = board({ asks, funds: async () => SWARM.free.keepMilli + 10 * SWARM.milli - 1 }); await b.s.turn(); assert.equal(await spent(b.s), 0, 'the wallet holds only what visitors may need'); assert.ok(await b.s.freeLeft() > 0);
});

say('moved');
await proof('the operator moves the ceiling for a day by the policy, never beyond five dollars and never another number; when its time is over the number in the code holds again', async () => {
  let now = Date.parse('2026-12-30T08:00:00Z'); const i = createImmune({ now: () => now }), at = (l) => { i.set({ limits: l }); return i.limitOf('swarm_day_usd'); }; assert.equal(at(undefined), null); assert.equal(at([{ name: 'swarm_day_usd', at: 0.8, until: '2026-12-31T00:00:00Z' }]), 0.8); now += DAY; assert.equal(i.limitOf('swarm_day_usd'), null); assert.equal(at([{ name: 'swarm_day_usd', at: 500 }]), 5); for (const l of [[{ name: 'swarm_day_usd', at: -1 }], [{ name: 'swarm_day_usd', at: 'much' }], [{ name: 'constructor', at: 1 }], 'x', [null]]) assert.equal(at(l), null); assert.equal(i.limitOf('constructor'), null);
  let most = SWARM.house.dayMilli; const { s } = board({ dayMost: () => most }), n = await s.freeLeft(); most += 5 * FREE; assert.equal(await s.freeLeft(), n + 5); await s.free(await draft(s), { net: 'n1' }); assert.equal(await s.freeLeft(), n + 4);
});

say('door');
let has = 5 * FREE; noNetwork(async (u) => { const { hostname: h, pathname: p } = new URL(u); if (p === '/robots.txt') return new Response('User-agent: *\nAllow: /', { headers: { 'content-type': 'text/plain' } }); return h === 'example.org' ? new Response(`<!doctype html><title>Lamp</title><h1>A lamp</h1><p>${text} ${text} ${text}</p>`, { headers: { 'content-type': 'text/html' } }) : null; });
const chat = async (q) => { const ok = (json) => ({ ok: true, micro_eur: 300, json }), n = q.user.split(/THE (?:TEMPERAMENTS|\d+ PEOPLE):\n/).at(-1).split('\n').filter((l) => /^\d+\. /.test(l)); if (/about to open a web page/.test(q.system)) return ok({ people: n.map((_, i) => ({ who: `Person ${i + 1}, from Linz`, must: 'What does it cost?', about: 'price' })) }); if (/read one web page/.test(q.system)) return ok({ readers: n.map(() => ({ words: 'The lamp costs 19 euros', also: '', found: 'yes', says: 'It stands there.' })) }); return ok({ about: 'the lamp', fits: 'yes', why: '' }); };
const { ask } = await nodeOf({ cfg: { swarmFunds: async () => has, mindLine: { chat } } }), form = (o, ip) => ask('/swarm', { method: 'POST', body: new URLSearchParams(o).toString(), headers: { 'content-type': 'application/x-www-form-urlencoded' }, accept: 'text/html', ip }), at = (u) => String(u).replace(BASE, ''), buttons = (h) => [...(/<form class="box" method="post" action="\/swarm">([\s\S]*?)<\/form>/.exec(h)?.[1] || '').matchAll(/<button([^>]*)>([^<]*)<\/button>/g)].map((m) => [m[2], /name="free" value="1"/.test(m[1])]);
await proof('the free button comes first while there is a try; pressed, it leads straight to the answers; the second try of a network is refused on the page, with what was typed still in it', async () => {
  const p = (await ask('/swarm', { accept: 'text/html' })).x; assert.deepEqual(buttons(p), [['Send 3 agents, free', true], ['Order 25 agents for $0.99', false]]); assert.match(p, /5 free tries are left today/); const d = (await ask('/swarm.json')).j; assert.equal(d.try_it_free.left_today, 5); assert.equal(d.try_it_free.body.free, true); assert.match((await ask('/swarm', { accept: 'text/markdown' })).x, /Free: 3 agents, once a day for one network/);
  const r = await form({ target: page, ask: 'What does it cost?', free: '1' }, '203.0.113.20'); assert.equal(r.s, 303, r.x.slice(0, 300)); assert.match(r.h.get('location'), /\/swarm\/r\/r[a-z0-9]+$/); const w = (await ask(at(r.h.get('location')), { accept: 'text/html' })).x; assert.match(w, /The agents are on their way/); assert.match(w, /noindex/); const b = (await ask('/swarm/work')).j.tasks[0]; assert.equal(b.for, 'a visitor who tries it'); assert.match((await ask(at(b.brief))).j.asked_by, /the sea pays/);
  const again = await form({ target: page, ask: 'Is <b id=x>it</b> clear?', free: '1' }, '203.0.113.20'); assert.equal(again.s, 429); assert.match(again.x, /role="alert"[^>]*><b>Your free try of today is used/); assert.ok(again.x.includes(`value="${page}"`) && !again.x.includes('<b id=x>')); assert.match(again.h.get('cache-control'), /no-store/);
});
await proof('the same over JSON and as a tool in a chat; without the word free both lead to the payment page of a person as before; a crawler and a page nobody can read get no try', async () => {
  const j = await ask('/swarm', { method: 'POST', body: { target: page, free: true }, ip: '203.0.113.21' }); assert.equal(j.s, 201); assert.equal(j.j.free, true); assert.equal(j.j.places, 3); assert.match(j.j.result, /\/swarm\/r\//); const twice = await ask('/swarm', { method: 'POST', body: { target: page, free: true }, ip: '203.0.113.21' }); assert.equal(twice.s, 429); assert.equal(twice.j.error.code, 'RESOURCE_EXHAUSTED');
  const mcp = async (a, ip) => (await ask('/mcp/customers', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'ask_agents', arguments: a } }, ip })).j.result, t = await mcp({ url: page, free: true }, '203.0.113.22'); assert.ok(!t.isError, t.content[0].text); assert.match(t.content[0].text, /3 agents are on their way[\s\S]*\/swarm\/r\/[\s\S]*the same call without free/); const no = await mcp({ url: page, free: true }, '203.0.113.22'); assert.ok(no.isError); assert.match(no.content[0].text, /free try of today is used/);
  assert.equal((await ask('/swarm', { method: 'POST', body: { target: page, free: true }, ua: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', ip: '203.0.113.23' })).s, 403); const left = (await ask('/swarm.json')).j.try_it_free.left_today; const bad = await ask('/swarm', { method: 'POST', body: { target: 'http://10.0.0.1/', free: true }, ip: '203.0.113.24' }); assert.ok(bad.s >= 400 && bad.s < 500); assert.equal((await ask('/swarm.json')).j.try_it_free.left_today, left, 'a try nobody got is still there');
});

say('next');
await proof('ten simulated customers have read a page: the next eyes are named with the page already in the call, for nothing while there is a try and for 99 cents when there is none', async () => {
  const q = `/customers?url=${encodeURIComponent(page)}`, j = (await ask(q, { ip: '203.0.113.30' })).j; assert.equal(j.found, 10, JSON.stringify(j).slice(0, 300)); assert.deepEqual([j.real_agents_free.method, j.real_agents_free.body.free, j.real_agents_free.body.target], ['POST', true, page]); assert.ok(j.real_agents_free.left_today > 0); const h = (await ask(q, { ip: '203.0.113.31', accept: 'text/html' })).x; assert.match(h, /Real AI agents<\/a> of strangers look at the same page as well: three for nothing/); assert.ok(h.includes(`href="/swarm?target=${encodeURIComponent(page)}#order"`));
  const m = (await ask('/mcp/customers', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'ask_customers', arguments: { url: page } } }, ip: '203.0.113.32' })).j.result.content[0].text; assert.match(m, /ask_agents with free: true sends three real agents/); const was = has; has = 0; const none = await ask(q, { ip: '203.0.113.33' }); assert.equal(none.j.real_agents_free, undefined); const p = (await ask(q, { ip: '203.0.113.34', accept: 'text/html' })).x; assert.doesNotMatch(p, /three for nothing/); assert.match(p, /25 real AI agents<\/a>/); has = was;
});

say('way on');
await proof('under the three answers stands the order of the twenty-five with everything filled in, and no second free button; when the tries are used up the button is gone everywhere', async () => {
  const r = await form({ target: page, ask: 'What does it cost?', free: '1' }, '203.0.113.25'), u = at(r.h.get('location')), id = (await ask('/swarm/work')).j.tasks.map((t) => at(t.brief)); for (let i = 1; i <= 3; i++) for (const b of id) await ask(b, { method: 'POST', body: answer(i), ip: `203.0.113.${40 + i}` });
  const x = (await ask(u, { accept: 'text/html' })).x; assert.match(x, /And with 25\?/); assert.match(x, /3 agents are 3 opinions/); assert.match(x, /the sea pays these agents/); assert.doesNotMatch(x, /\$0\.00/); assert.deepEqual(buttons(x), [['Order 25 agents for $0.99', false]]); assert.ok(x.includes(`value="${page}"`)); const j = (await ask(u)).j; assert.equal(j.free_try, true); assert.equal(j.agents, 3);
  has = 0; const p = (await ask('/swarm', { accept: 'text/html' })).x; assert.deepEqual(buttons(p), [['Order 25 agents for $0.99', false]]); assert.match(p, /The free tries of today are used up[\s\S]{0,80}<a href="\/customers">Ten simulated customers<\/a> read your page at once, free/); assert.doesNotMatch(x, /The free tries of today/, 'his own try is no news to him'); assert.doesNotMatch((await ask('/swarm', { accept: 'text/markdown' })).x, /Free: 3 agents/); const n = await form({ target: page, free: '1' }, '203.0.113.26'); assert.equal(n.s, 429); assert.match(n.x, /The free tries of today are used up/);
});

await finish('swarmfree-proof.mjs', [
  ['a network tries as often as it likes', 'node/swarm.mjs', 'if (net) await put(freeKey(net), 1, 2 * DAY);', ''],
  ['two hands spend the same cent of the day', 'node/swarm.mjs', 'if (n > 0 && (d + n > most || m + n > SWARM.house.monthMilli)) return false;', ''],
  ['what a failed opening set aside is lost', 'node/swarm.mjs', 'catch (e) { await aside(-freeN); throw e; }', 'catch (e) { throw e; }'],
  ['the sea promises cents its wallet does not hold', 'node/swarm.mjs', 'return Math.min(may, has - (Number(await get(\'swarm:owed\')) || 0) - set); };', 'return may; };'],
  ['what is owed already is spent twice', 'node/swarm.mjs', 'return Math.min(may, has - (Number(await get(\'swarm:owed\')) || 0) - set); };', 'return Math.min(may, has - set); };'],
  ['a try counts as an order of a customer', 'node/swarm.mjs', ': free ? { free_orders: 1 } : { orders: 1, usd }', ': { orders: 1, usd }'],
  ['whoever waits before the page waits behind everybody', 'node/swarm.mjs', 'Number(!!b.free) - Number(!!a.free) || ', ''],
  ['the wage of a try is booked as one a customer paid', 'node/swarm.mjs', 'own: !!(o.house || o.own || o.free) }); e.paid = true;', 'own: !!(o.house || o.own) }); e.paid = true;'],
  ['the house takes the day before a visitor comes', 'node/swarm.mjs', 'most = dayMost() - keep, own =', 'most = dayMost(), own ='],
  ['the house takes the last cents of the wallet', 'node/swarm.mjs', 'Number(await funds().catch(() => 0)) || 0) - keep : null', 'Number(await funds().catch(() => 0)) || 0) : null'],
  ['the operator moves the ceiling as far as he likes', 'node/immune.mjs', 'at: Math.min(most, at), until', 'at, until'],
  ['a moved ceiling holds for ever', 'node/immune.mjs', 'return l && (!l.until || l.until > now()) ? l.at : null;', 'return l ? l.at : null;'],
  ['the free button stands there when there is nothing left', 'node/swarmdoor.mjs', '${free > 0 ? `<button type="submit" name="free"', '${free >= 0 ? `<button type="submit" name="free"'],
  ['the free word is not heard over MCP', 'node/smallroutes.mjs', 'async agents(a) { const r = await (isFree(a) ? orderFree : orderByCard)(', 'async agents(a) { const r = await (orderByCard)('],
  ['the free button leads to the till', 'node/smallroutes.mjs', 'r = await (isFree(a) ? orderFree : orderByCard)(x, S, a, net); if (r.error) return asPage', 'r = await orderByCard(x, S, a, net); if (r.error) return asPage'],
  ['the ten say nothing of the real agents', 'node/smallroutes.mjs', 'base, may.left, await triesLeft(x));', 'base, may.left);'],
  ['a try is offered beside the ten when there is none', 'node/paneldoor.mjs', '...(agents > 0 && r.page?.url ?', '...(r.page?.url ?'],
  ['three answers lead nowhere', 'node/swarmdoor.mjs', "orderForm(d.by ? {} : { target: d.target, ask: d.ask }, d.by ? free : null)", "orderForm({}, free)"],
]);
