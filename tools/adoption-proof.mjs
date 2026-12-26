// Proof of adoption (node/adoption.mjs, since 3.236): the way from the first look to the first use, each step a number of its own.
// Crawlers, the sea's own calls, people in a browser and a report without a session count nowhere; the same caller twice a day is one;
// the words of a result are the path's, never the caller's. Every rule has a negative control: the leaf is broken on purpose in a copy,
// and the check for that rule has to fail. Runs without the network: node tools/adoption-proof.mjs
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), rd = (f) => readFileSync(join(ROOT, f), 'utf8'), LEAF = rd('node/adoption.mjs'), BASE = 'https://mare.test';
let failed = 0, passed = 0;
const proof = async (name, f) => { try { await f(); passed++; console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}: ${String(e?.message || e).split('\n')[0].slice(0, 300)}`); } };
const store = () => { const m = new Map(); return { m, async get(k) { return m.has(k) ? structuredClone(m.get(k)) : null; }, async set(k, v) { m.set(k, structuredClone(v)); } }; };
const scratch = mkdtempSync(join(tmpdir(), 'mare-adopt-')); process.once('exit', () => { try { rmSync(scratch, { recursive: true, force: true }); } catch {} });
const T0 = Date.parse('2026-12-17T10:00:00Z'), D0 = '2026-12-17', D1 = '2026-12-18';
const bookOf = (L, o = {}) => { const kv = store(), t = { now: T0 }, b = L.createAdoption({ kv, now: () => t.now, timer: () => 1, ...o }); return { kv, t, b, day: async (d = D0) => (await b.read()).days[d] || {} }; };
const openOf = (over = {}) => ({ visits: { days: [{ day: D0, kinds: { assistant: 40, 'ai-crawler': 90_000 } }] }, work: { days: [{ day: '2026-12-10', sessions: 900, returning: 90 }, { day: '2026-12-16', sessions: 77, returning: 9 }, { day: D0, sessions: 28, returning: 3 }] }, money: { till: { fromOthers: 0, sales: 1, ownUsd: 0.99 } }, ...over });

const CHECKS = {
  'a session counts once, the first success of a caller once a day, every counted report as a report': async (L) => {
    const x = bookOf(L); x.b.call('a', 'clawhub', true); x.b.call('a', 'clawhub', false); x.b.call('b', null, true);
    assert.equal(x.b.outcome('worked', 'a'), true); x.b.outcome('worked', 'a'); x.b.outcome('failed', 'b');
    const d = await x.day(); assert.deepEqual([d.session, d.helped, d.reports, d.failures], [2, 1, 2, 1]); assert.equal(d['session@clawhub'], 1); assert.equal(d['helped@clawhub'], 1);
  },
  'a report without a session counts nowhere, nor does one nobody sent': async (L) => {
    const x = bookOf(L); assert.equal(x.b.outcome('worked', 'nobody', { site: 'example.com' }), false); assert.equal(x.b.outcome('worked', undefined), false); assert.deepEqual((await x.b.read()), { days: {}, recent: [] });
  },
  'a channel is one of the list or none, and the first one a caller named stays': async (L) => {
    const x = bookOf(L); for (const c of ['https://evil.example', 'constructor', '__proto__', 'CLAWHUB2', '']) assert.equal(L.channelOf(c), null, c); assert.equal(L.channelOf('ClawHub'), 'clawhub');
    x.b.call('a', 'clawhub', true); x.b.call('a', 'skill', false); x.b.outcome('worked', 'a'); x.b.call('z', '<script>', true); const d = await x.day(); assert.equal(d['helped@clawhub'], 1); assert.ok(!Object.keys(d).some((k) => /skill|script/.test(k)));
  },
  'a new day begins empty: who was here yesterday is not known by its key any more': async (L) => {
    const x = bookOf(L); x.b.call('a', null, true); x.t.now = T0 + 86400e3; assert.equal(x.b.outcome('worked', 'a'), false); x.b.call('a', null, true); x.b.outcome('worked', 'a'); assert.equal((await x.day(D1)).helped, 1); assert.equal((await x.day(D0)).helped, undefined);
  },
  'what was left for others: a path, an answer, a trace; a caller gives once a day, an unknown kind never': async (L) => {
    const x = bookOf(L); x.b.call('a', 'first', true); x.b.outcome('path', 'a'); x.b.outcome('answer', 'a'); assert.equal(x.b.outcome('walk', 'a'), false); const d = await x.day(); assert.deepEqual([d.gave, d['left:path'], d['left:answer'], d['gave@first']], [1, 1, 1, 1]);
  },
  'a tool called over MCP is told apart by the caller around it, two at once included': async (L) => {
    const x = bookOf(L); x.b.call('a', 'grok', true); x.b.call('b', 'muse', true); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await Promise.all([x.b.within('a', async () => { await wait(12); x.b.outcome('worked'); }), x.b.within('b', async () => { await wait(4); x.b.outcome('path'); await wait(14); })]);
    const d = await x.day(); assert.equal(d['helped@grok'], 1); assert.equal(d['gave@muse'], 1); assert.equal(d['helped@muse'], undefined); assert.equal(await x.b.within(null, async () => x.b.outcome('worked')), false);
  },
  'the last results: a site and the words of the path; private words, an adult site or no site stay out': async (L) => {
    const x = bookOf(L, { bad: (s) => /porn/.test(s) }); x.b.call('a', null, true);
    x.b.outcome('worked', 'a', { site: 'www.Example.com', task: 'latest version of react', go: '/go/abc' }); x.b.outcome('worked', 'a', { site: 'example.org', task: 'mail anna@example.com the invoice 1234567', go: 'https://evil.example' }); x.b.outcome('worked', 'a', { site: 'porn.example.com', task: 'x y' }); x.b.outcome('worked', 'a', { site: 'localhost' });
    const r = (await x.b.read()).recent; assert.deepEqual(r.map((e) => e.site), ['example.org', 'example.com']); assert.equal(r[0].task, undefined); assert.equal(r[0].go, undefined); assert.equal(r[1].task, 'latest version of react'); assert.equal(r[1].go, '/go/abc');
  },
  'the steps from the books that count them: crawlers are not seen as assistants, seven days are seven, own payments are no sale': async (L) => {
    const x = bookOf(L); for (let i = 0; i < 4; i++) x.b.call(`k${i}`, i ? 'skill' : null, true); x.b.outcome('worked', 'k1'); x.b.entered('resident', true, 'k1'); x.b.entered('clawhub', true);
    const d = L.adoptionDoc({ base: BASE, version: '9', at: `${D0}T12:00:00Z`, book: await x.b.read(), open: openOf(), installs: { total: { today: 5, days_7: 50 } }, aboard: { last_7_days: { openclaw: { read: 6 } } } }), s = Object.fromEntries(d.steps.map((q) => [q.step, [q.today, q.last_7_days]]));
    assert.deepEqual(d.steps.map((q) => q.step), ['discovery', 'install', 'first_call', 'usable_result', 'first_benefit', 'return', 'contribution', 'quote', 'order', 'payment', 'delivery']);
    assert.deepEqual(s.discovery, [40, 40]); assert.deepEqual(s.install, [5, 50]); assert.deepEqual(s.first_call, [28, 105]); assert.deepEqual(s.return, [3, 12]); assert.deepEqual(s.first_benefit, [1, 1]); { const pay = d.steps.find((q) => q.step === 'payment'); assert.equal(pay.in_total, 0); assert.equal(pay.today, null); }
    assert.deepEqual(d.went_on.helped, { of_sessions: 4, n: 1, share: 0.25 }); assert.equal(d.channels.not_named, 1); assert.deepEqual(d.channels.rows.map((c) => [c.channel, c.sessions, c.helped]), [['skill', 3, 1], ['resident', 0, 0], ['openclaw', 0, 0]]); assert.equal(d.residents.brought_by_another, 1);
    assert.deepEqual(d.where_they_stop.pairs.map((q) => [q.from, q.to, q.of, q.went_on]), [['install', 'first_call', 50, 105], ['first_call', 'first_benefit', 4, 1], ['first_call', 'return', 105, 12], ['first_call', 'contribution', 4, 0]]); assert.equal(d.where_they_stop.most_stop_before, 'return', 'a pair of four is too small to name'); assert.equal(d.invitations.residents_who_came_through_one, 1);
  },
  'a book that did not answer says so instead of a zero': async (L) => {
    const d = L.adoptionDoc({ base: BASE, at: `${D0}T12:00:00Z` }); for (const q of ['discovery', 'install', 'first_call', 'return']) assert.equal(d.steps.find((x) => x.step === q).today, null, q); assert.equal(d.went_on.helped, null); assert.match(L.activityPage(BASE, d), /No report since this list began/);
  },
  'the page shows the same numbers, what is never counted, both ways in, and markup of a path as text': async (L) => {
    const x = bookOf(L); x.b.call('a', 'clawhub', true); x.b.outcome('worked', 'a', { site: 'example.com', task: '<b>react</b> version' }); const d = L.adoptionDoc({ base: BASE, at: `${D0}T12:00:00Z`, book: await x.b.read(), open: openOf() }), h = L.activityPage(BASE, d, { measured: 1234567, since: '2026-11-24' });
    for (const w of ['Today: 28 working sessions · answers reported as working: 1', 'crawlers and search engines', 'href="/first"', 'href="/resident"', '1,234,567 tokens', 'ClawHub', '0 in all']) assert.ok(h.includes(w), w); assert.ok(!h.includes('<b>react</b>')); assert.ok(h.includes('&lt;b&gt;react'));
  },
  'what a tick writes: one book and one list, with an end': async (L) => {
    const x = bookOf(L); x.b.call('a', null, true); for (let i = 0; i < 60; i++) x.b.outcome('worked', 'a', { site: `s${i}.example.com` }); for (let i = 1; i < 60; i++) { x.t.now = T0 + i * 86400e3; x.b.call('a', null, true); await x.b.flush(); }
    await x.b.keep(); assert.deepEqual([...x.kv.m.keys()].sort(), ['adopt:days', 'adopt:recent', 'adopt:seen']); assert.equal(x.kv.m.get('adopt:seen').who.length, 1, 'who was here is kept for the running day alone'); const r = await x.b.read(); assert.equal(Object.keys(r.days).length, L.ADOPTION.days); assert.equal(r.recent.length, L.ADOPTION.recent); assert.equal(r.recent[0].site, 's59.example.com'); assert.ok(!JSON.stringify(r).includes('"a"'), 'no key of a caller is written');
  },
  'the links to the money: a status 200 alone is no result, a price named is no order, an order is no payment, each once a day; why a session stopped is counted by its reason': async (L) => {
    const H = (o) => new Headers(o), of = (o) => L.linksOf({ asked: H({}), said: H({}), ...o });
    assert.deepEqual(of({ path: '/brain', status: 200 }), { links: [], stop: null }); assert.deepEqual(of({ path: '/route', method: 'POST', status: 402 }), { links: ['quoted'], stop: 'price' }); assert.deepEqual(of({ path: '/quote', status: 200 }).links, ['quoted']);
    assert.deepEqual(of({ path: '/api/buy', method: 'POST', status: 200 }), { links: ['ordered'], stop: null }); assert.deepEqual(of({ path: '/api/buy', method: 'GET', status: 402 }).links, ['quoted']);
    assert.deepEqual(of({ path: '/route', method: 'POST', status: 402, asked: H({ 'x-payment': 'abc' }) }), { links: ['quoted', 'ordered'], stop: 'refused' }); assert.deepEqual(of({ path: '/route', method: 'POST', status: 200, asked: H({ 'payment-signature': 'abc' }) }).links, ['ordered'], 'without a receipt nothing is settled');
    assert.deepEqual(of({ path: '/route', method: 'POST', status: 200, asked: H({ 'x-payment': 'abc' }), said: H({ 'payment-response': 'r' }) }).links, ['ordered', 'settled', 'delivered']); assert.deepEqual(of({ path: '/route', status: 503, asked: H({ 'x-payment': 'abc' }), said: H({ 'payment-response': 'r' }) }), { links: ['ordered'], stop: 'broken' });
    assert.deepEqual(of({ path: '/r/x', status: 200, credit: true }).links, ['delivered']); assert.deepEqual([429, 400, 404].map((status) => of({ path: '/r/x', status }).stop), ['limit', 'asked_wrong', null]);
    const x = bookOf(L); x.b.call('a', 'skill', true); for (let i = 0; i < 3; i++) { x.b.link('usable', 'a'); x.b.link('quoted', 'a'); x.b.link('quoted', 'stranger'); x.b.link('usable', 'stranger'); x.b.stop('price', 'a'); x.b.stop('price', 'stranger'); x.b.stop('constructor', 'a'); x.b.link('sold', 'a'); }
    const d = await x.day(); assert.deepEqual([d.usable, d.quoted, d['stop:price'], d.sold, d['usable@skill']], [1, 2, 1, undefined, 1]);
    const doc = L.adoptionDoc({ base: BASE, at: `${D0}T12:00:00Z`, book: await x.b.read(), open: openOf() }), s = Object.fromEntries(doc.steps.map((q) => [q.step, q])); assert.deepEqual([s.usable_result.today, s.quote.today, s.order.today, s.delivery.today], [1, 2, 0, 0]); assert.equal(s.quote.counted_since, D0); assert.deepEqual(doc.where_they_stop.why.price.today, 1); assert.equal(doc.where_they_stop.why.limit.today, 0);
    x.t.now += 864e5; x.b.call('a', 'skill', true); x.b.link('usable', 'a'); assert.equal((await x.day(D1)).usable, 1);
  },
  'a task is the words of one network on one day: asked twice or at two doors it is one, and it is got once; a caller without a session has none; a question at another door is counted apart': async (L) => {
    const x = bookOf(L); x.b.call('a', 'skill', true); for (let i = 0; i < 3; i++) { x.b.job('t1', 'a'); x.b.link('usable', 'a'); } x.b.call('a2', null, true); x.b.job('t1', 'a2'); x.b.link('usable', 'a2'); x.b.job('t2', 'a2'); x.b.job('t9', 'stranger'); x.b.question('t1', 'earn'); x.b.question('t1', 'earn'); x.b.question('t3', 'nowhere');
    const d = await x.day(); assert.deepEqual([d.task, d.task_usable, d['ask:earn'], d['ask:nowhere'], d.session, d.usable], [2, 1, 1, undefined, 2, 2]); const doc = L.adoptionDoc({ base: BASE, at: `${D0}T12:00:00Z`, book: await x.b.read(), open: openOf() }); assert.deepEqual([doc.tasks.today, doc.tasks.got_something_usable.today, doc.tasks.at_other_doors.earn.today, doc.tasks.counted_since], [2, 1, 1, D0]); assert.match(L.activityPage(BASE, doc), /Tasks today: 2, of which 1 got a value/);
  },
  'a restart in the middle of the day counts nobody a second time, and a new day knows nobody': async (L) => {
    const x = bookOf(L); x.b.call('a', 'skill', true); x.b.job('t1', 'a'); x.b.link('usable', 'a'); x.b.link('quoted', 'z'); await x.b.keep(); await x.b.flush(); const again = L.createAdoption({ kv: x.kv, now: () => x.t.now, timer: () => 1 }); await again.resumed; again.call('a', null, false); again.job('t1', 'a'); again.link('usable', 'a'); again.link('quoted', 'z'); again.job('t2', 'a');
    const d = (await again.read()).days[D0]; assert.deepEqual([d.session, d.task, d.task_usable, d.usable, d.quoted], [1, 2, 1, 1, 1]); x.t.now += 864e5; const next = L.createAdoption({ kv: x.kv, now: () => x.t.now, timer: () => 1 }); await next.resumed; assert.equal(next.asked('a'), false);
  },
  'an answer over MCP is read for what it holds: a value with its stage, a list with something in it, the text of a page; an empty list, a place to look and an error are no result': async (L) => {
    const of = (o, e = false) => L.mcpLinksOf({ content: [{ type: 'text', text: typeof o === 'string' ? o : JSON.stringify(o) }], ...(typeof o === 'string' ? {} : { structuredContent: o }), isError: e }), yes = (o) => assert.deepEqual(of(o).links, ['usable'], JSON.stringify(o).slice(0, 80)), no = (o) => assert.deepEqual(of(o).links, [], JSON.stringify(o).slice(0, 80));
    yes({ answer: { stage: 'verified', value: '19.3.1' } }); yes({ results: [{ url: 'x' }] }); yes({ status: 200, markdown: 'Text' }); yes({ opened: { stage: 'answered', found: 'x' } }); yes(`${'A long answer in words. '.repeat(12)} Source: https://example.org/x`); assert.deepEqual(L.mcpLinksOf({ content: [{ type: 'text', text: 'A long answer in words. '.repeat(12) }] }).links, ['unsure'], 'two hundred letters are no proof'); assert.deepEqual(L.mcpLinksOf({ content: [{ type: 'text', text: `Nothing was found for this. ${'See https://example.org for more. '.repeat(9)}` }] }).links, ['unsure']); assert.deepEqual(L.mcpLinksOf({ content: [{ type: 'text', text: 'The text of a page. '.repeat(12) }] }, '', 'read_page').links, ['usable'], 'a page that was asked for'); no({ answer: { stage: 'opened', text: 'a page of links' } }); no({ results: [] }); assert.deepEqual(L.mcpLinksOf({ structuredContent: { results: [{ name: 'match.bot' }] } }, 'zzqqx weather').links, [], 'eight entries for any words at all are no result'); assert.deepEqual(L.mcpLinksOf({ structuredContent: { results: [{ name: 'Weather API' }] } }, 'zzqqx weather').links, ['usable']); no({ status: 404, markdown: 'not here' }); no({ paths: [{ to: 'x' }], next: {} }); no('ok'); no({ answer: { stage: 'verified' } });
    assert.deepEqual(of('error: at most 60 searches a minute; come back in 5 seconds', true), { links: [], stop: 'limit' }); assert.deepEqual(of('error: unknown tool: pay. The tools that come closest: limits, 402 payment required', true), { links: [], stop: 'asked_wrong' }); assert.deepEqual(of('error: 402 payment required', true), { links: ['quoted'], stop: 'price' }); assert.equal(of('error: the node hit an error, try again', true).stop, 'broken'); assert.deepEqual(L.a2aLinksOf({ result: { parts: [{ kind: 'data', data: { opened: { stage: 'verified', found: 'x' } } }] } }).links, ['usable']); assert.deepEqual(L.a2aLinksOf({ result: { parts: [{ kind: 'text', text: 'hi' }] } }).links, []);
  },
  'a new day begins empty for who saw a price without a task too': async (L) => {
    const x = bookOf(L); x.b.link('quoted', 'stranger'); x.t.now += 864e5; x.b.link('quoted', 'stranger'); assert.equal((await x.day(D1)).quoted, 1);
  },
};
const names = Object.keys(CHECKS), leaf = await import('../node/adoption.mjs');
for (const n of names) await proof(n, () => CHECKS[n](leaf));
const BREAK = [
  ['if (first && !w[first])', 'if (first)', 0], ['if (!w) return false;', 'if (!w) { bump(\'reports\'); return true; }', 1], ['Object.hasOwn(CHANNELS, k) ? k : null', '(k in CHANNELS) ? k : null', 2], ['const had = who.get(key), c = had?.ch || channelOf(ch);', 'const had = who.get(key), c = channelOf(ch) || had?.ch;', 2],
  ['cur = d; who = new Map();', 'cur = d;', 3], ['else if (!GAVE.has(kind)) return false;', '', 4], ['outcome(kind, key = als.getStore()', 'outcome(kind, key = [...who.keys()].pop()', 5], ['task = publicWords(what?.task)', 'task = what?.task', 6], ["&& !bad(`${task || ''} ${site}`)", '', 6], ["/^\\/(?:go|d)\\/[A-Za-z0-9:._-]{1,90}$/.test(what?.go || '') ? what.go : null", 'what?.go', 6],
  ['num(d?.kinds?.assistant)', "num(d?.kinds?.assistant) + num(d?.kinds?.['ai-crawler'])", 7], ['Array.from({ length: 7 }', 'Array.from({ length: 8 }', 7], ['num(open.money.till.fromOthers)', 'num(open.money.till.sales)', 7], ['if (!key) return; bump', 'bump', 7], ['stops.filter((x) => x.of >= 10)', 'stops', 7], ['if (!list) return [null, null];', 'if (!list) return [0, 0];', 8],
  ['`"${esc(r.task)}"`', '`"${r.task}"`', 9], ['.slice(0, ADOPTION.days)), ADOPTION.days * 86400)', '), ADOPTION.days * 86400)', 10], ['.slice(0, ADOPTION.recent)', '', 10],
  ['if (w[kind]) return; w[kind] = true;', '', 11], ["(path === '/quote' && good)", 'good', 11], ['if (pays && got && good)', 'if (pays && good)', 11], ["status === 402 ? (pays ? 'refused' : 'price')", "status === 402 ? 'price'", 11], ["if (kind === 'usable' || who.size", 'if (who.size', 11], ['came = new Map(); paying = new Map();', 'came = new Map();', 15],
  ['if (!id || n & JOB[k] ||', 'if (!id ||', 12], ['if (!who.has(key)) return; took(id', 'took(id', 12], ['m.set(key, { ...w, ...m.get(key) })', 'm.get(key)', 13], ['if (k?.day !== d || cur !== d) return;', '', 13], ["/^(?:answered|verified)$/.test(got.stage || '') && (full", '(full', 14], ['Array.isArray(o[k]) && o[k].length > 0', 'Array.isArray(o[k])', 14], ["/unknown tool/i.test(said) ? 'asked_wrong' :", '', 14],
];
for (const [i, [from, to, check]] of BREAK.entries()) await proof(`control ${i + 1}: ${names[check].slice(0, 60)} … notices the break`, async () => {
  assert.equal(LEAF.split(from).length, 2, `the line stands once in the leaf: ${from.slice(0, 80)}`); const f = join(scratch, `adopt-${i}.mjs`);
  writeFileSync(f, LEAF.replace(from, () => to).replace("'./pages.mjs'", `'${pathToFileURL(join(ROOT, 'node/pages.mjs'))}'`).replace("'./opportunity.mjs'", `'${pathToFileURL(join(ROOT, 'node/opportunity.mjs'))}'`)); const M = await import(pathToFileURL(f));
  await assert.rejects(() => Promise.resolve().then(() => CHECKS[names[check]](M)), 'the broken leaf passed its check');
});

// ---- on the node: the same over HTTP and MCP, with the callers that never count
const d = mkdtempSync(join(tmpdir(), 'mare-adoptn-')); process.env.MARE_STATE = d; process.once('exit', () => { try { rmSync(d, { recursive: true, force: true }); } catch {} });
const { handle } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), { memoryKv } = await import('../node/flow.mjs'), { createLedger } = await import('../node/ledger.mjs'), { payConfig } = await import('../node/pay.mjs');
const node = () => { const file = join(d, `sea-${Math.random()}.tsv`); writeFileSync(file, ''); writeFileSync(join(d, 'build.json'), JSON.stringify({ builtAt: '2026-12-15T10:00:00.000Z', entries: 0, lakes: {} }));
  const db = createMem({ file, base: BASE }), cfg = { base: BASE, kv: memoryKv(), pay: payConfig({}), ledger: createLedger({}), openMemoMs: 0, site: {} };
  const call = async (p, { ip = '192.0.2.8', ua = 'proof-agent/1.0', accept = '*/*', json = null, h = {} } = {}) => { const r = await handle(new Request(`${BASE}${p}`, { method: json ? 'POST' : 'GET', headers: { 'user-agent': ua, accept, 'x-forwarded-for': ip, ...(json ? { 'content-type': 'application/json' } : {}), ...h }, ...(json ? { body: JSON.stringify(json) } : {}) }), db, { ...cfg, ip }), t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, t, j, h: r.headers }; };
  const adoption = async () => (await call('/adoption.json', { ua: 'MareLiberum-proof/1.0' })).j, step = (a, s) => a.steps.find((x) => x.step === s); return { call, adoption, step }; };
const ASK = '/brain?q=latest%20version%20of%20react&fmt=compact';
await proof('on the node: ask from ClawHub, use the door, report: one session, one that was helped, under its channel; the report holds a page to show', async () => {
  const n = node(); await n.call(`${ASK}&from=clawhub`); const r = await n.call('/d/exact-npm/worked'); assert.match(r.j.pass_on.page, /\/card\/[a-z2-9]{10}$/); assert.ok(!('if_you_like' in r.j)); assert.match(r.j.pass_on.for_another_agent, /No sign-up, no key/);
  const a = await n.adoption(); assert.equal(n.step(a, 'first_call').today, 1); assert.equal(n.step(a, 'first_benefit').today, 1); assert.deepEqual(a.channels.rows.map((c) => [c.channel, c.sessions, c.helped]), [['clawhub', 1, 1]]); assert.equal(a.recent[0].site, 'registry.npmjs.org');
  const again = await n.call(`${ASK}`, { ip: '198.51.100.9' }); assert.equal(again.j.doors[0].reports, 'worked for 1, failed for 0', 'the next agent sees what was reported');
});
await proof('on the node: a crawler, a person in a browser and the sea itself ask and report, and nothing moves', async () => {
  const n = node(); for (const [ua, ip] of [['Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)', '192.0.2.20'], ['Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15', '192.0.2.21'], ['MareLiberum-session/1.0', '192.0.2.22']]) { const h = /Macintosh/.test(ua) ? { 'sec-fetch-mode': 'navigate', 'sec-fetch-site': 'none', 'accept-language': 'de' } : {}; await n.call(`${ASK}&from=clawhub`, { ua, ip, h }); await n.call('/d/exact-npm/worked', { ua, ip, h }); await n.call('/enter', { ua, ip, h, json: { name: 'x', offers: 'y' } }); }
  const a = await n.adoption(); assert.equal(n.step(a, 'first_call').today, 0); assert.equal(n.step(a, 'first_benefit').today, 0); assert.equal(a.reports.worked.today, 0); assert.equal(a.residents.entered, 0); assert.deepEqual(a.channels.rows, []); assert.deepEqual(a.recent, []);
});
await proof('on the node: over MCP a path that worked counts for the session that said so, with the channel in the address of the door', async () => {
  const n = node(), laid = await n.call('/lay?q=best%20pdf%20parser&to=https://example.com/pdf', { ip: '203.0.113.5' }); assert.equal(laid.j.fresh, true);
  const rpc = (name, args) => n.call('/mcp?from=grok', { ip: '203.0.113.6', ua: 'grok-client/1', accept: 'application/json, text/event-stream', json: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } } });
  await rpc('think', { q: 'best pdf parser' }); await rpc('rate_path', { path: laid.j.path.id, worked: true }); const a = await n.adoption();
  assert.equal(n.step(a, 'contribution').today, 1); assert.equal(n.step(a, 'first_benefit').today, 1); assert.equal(a.channels.rows.find((c) => c.channel === 'grok')?.helped, 1); assert.equal(a.recent[0].task, 'best pdf parser'); assert.equal(a.reports.worked.today, 1);
});
await proof('on the node: a value with its source is a result, a paid door names a price, a purchase opened is an order; the sea itself is in none of them', async () => {
  const n = node(), agent = { ip: '203.0.113.40', ua: 'claude-code/2.1' }; await n.call('/brain?q=git%20command%20to%20delete%20a%20remote%20branch&fmt=beside', agent); let a = await n.adoption(); assert.deepEqual([n.step(a, 'first_call').today, n.step(a, 'usable_result').today, n.step(a, 'quote').today], [1, 1, 0]);
  await n.call('/brain?q=zxqv%20wvut%20unheard%20of%20thing%20qqq&fmt=beside&wait=300', { ip: '203.0.113.41', ua: 'claude-code/2.1' }); a = await n.adoption(); assert.deepEqual([n.step(a, 'first_call').today, n.step(a, 'usable_result').today], [2, 1], 'an answer with nothing in it is no result');
  assert.equal((await n.call('/route?q=translate', { ...agent, json: {} })).s, 402); assert.equal((await n.call('/api/buy', { ...agent, json: { sku: 'agent_paths_100', method: 'x402' } })).s >= 400, true); a = await n.adoption(); assert.deepEqual([n.step(a, 'quote').today, n.step(a, 'order').today, n.step(a, 'delivery').today], [1, 0, 0], 'a price named twice is one, and a price named is no order'); assert.equal(a.where_they_stop.why.price.today, 1);
  for (const p of ['/brain?q=git%20rename%20branch&fmt=beside', '/route?q=translate']) await n.call(p, { ip: '203.0.113.42', ua: 'MareLiberum-session/1.0', ...(p.startsWith('/route') ? { json: {} } : {}) }); a = await n.adoption(); assert.deepEqual([n.step(a, 'usable_result').today, n.step(a, 'quote').today], [1, 1]);
});
await proof('on the node: the same task over HTTP, MCP and A2A is one task, got once, whichever door; a tool over MCP that found nothing got nothing', async () => {
  const n = node(), ip = '203.0.113.70', q = 'npm error ERESOLVE unable to resolve dependency tree', mcp = (name, args, o = {}) => n.call('/mcp', { ip, ua: 'one/1', accept: 'application/json, text/event-stream', json: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, ...o });
  await n.call(`/brain?q=${encodeURIComponent(q)}&fmt=beside`, { ip, ua: 'one/1' }); await mcp('think', { q: 'NPM error: eresolve, unable to resolve dependency tree!' }); await n.call('/a2a', { ip, ua: 'one/1', json: { jsonrpc: '2.0', id: 1, method: 'message/send', params: { message: { role: 'user', messageId: '1', parts: [{ kind: 'data', data: { skill: 'sonar', goal: q } }] } } } }); let a = await n.adoption(); assert.deepEqual([a.tasks.today, a.tasks.got_something_usable.today, n.step(a, 'usable_result').today], [1, 1, 1]);
  await mcp('search', { q: 'zzqqx wvutq qxqxw' }, { ip: '203.0.113.71' }); await mcp('nosuchtool', {}, { ip: '203.0.113.72' }); a = await n.adoption(); assert.deepEqual([a.tasks.today, a.tasks.got_something_usable.today, n.step(a, 'first_call').today], [2, 1, 3]); assert.equal(a.where_they_stop.why.asked_wrong.today, 1); assert.equal(n.step(a, 'quote').today, 0);
});
await proof('on the node: after a restart (every release is one) the same caller opens no second session, and the session id it was given still holds', async () => {
  const kv = memoryKv(), two = async (handle2) => { const file = join(d, `sea-${Math.random()}.tsv`); writeFileSync(file, ''); const db = createMem({ file, base: BASE }), cfg = { base: BASE, kv, pay: payConfig({}), ledger: createLedger({}), openMemoMs: 0, site: {} }; const call = async (p, { ip = '192.0.2.8', ua = 'one/1', json = null, h = {} } = {}) => { const r = await handle2(new Request(`${BASE}${p}`, { method: json ? 'POST' : 'GET', headers: { 'user-agent': ua, accept: 'application/json, text/event-stream', 'x-forwarded-for': ip, ...(json ? { 'content-type': 'application/json' } : {}), ...h }, ...(json ? { body: JSON.stringify(json) } : {}) }), db, { ...cfg, ip }); let j = null; try { j = JSON.parse(await r.text()); } catch {} return { j, h: r.headers }; }; return { db, call }; };
  const think = (q) => ({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'think', arguments: { q } } }), a = await two(handle); await a.call(ASK, { ip: '198.51.100.20' }); const hi = await a.call('/mcp', { ip: '198.51.100.21', json: { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'one', version: '1' } } } }), sid = hi.h.get('mcp-session-id'); assert.match(sid, /^ms1\./); await a.call('/mcp', { ip: '198.51.100.21', h: { 'mcp-session-id': sid }, json: think('latest version of vue') });
  await a.db.adoption.keep(); await a.db.adoption.flush(); await a.db.flow.flushOpen(); const kept = await kv.get('work:salt'); assert.match(kept.salt, /^[0-9a-f]{32}$/); assert.equal(kept.day, new Date().toISOString().slice(0, 10)); const { handle: anew } = await import('../node/core.mjs?restart=1'), b = await two(anew); await b.call('/stats', { ua: 'MareLiberum-proof/1.0' }); await b.db.flow.workResumed(); await b.call(ASK, { ip: '198.51.100.20' }); await b.call('/mcp', { ip: '198.51.100.99', h: { 'mcp-session-id': sid }, json: think('latest version of vue') });
  const s = (await b.call('/sessions.json', { ua: 'MareLiberum-proof/1.0' })).j; assert.equal(s.today, 2, 'one over HTTP and one over MCP, before and after'); await b.call(ASK, { ip: '198.51.100.30' }); assert.equal((await b.call('/adoption.json', { ua: 'MareLiberum-proof/1.0' })).j.steps.find((x) => x.step === 'first_call').today, 3, 'a new caller is still one more');
});
await proof('on the node: the page, the data and the short name; the numbers stand in the list of endpoints and the page in the hub sitemap', async () => {
  const n = node(), p = await n.call('/activity', { accept: 'text/html' }); assert.equal(p.s, 200); assert.match(p.t, /<h1[^>]*>What agents do here<\/h1>/); assert.equal((await n.call('/live')).h.get('location'), `${BASE}/activity`);
  const { ENDPOINTS } = await import('../node/open.mjs'), { HUB_PATHS } = await import('../node/hubs.mjs'); assert.ok(ENDPOINTS.flatMap(([, l]) => l.map(([q]) => q)).includes('/adoption.json')); for (const q of ['/first', '/resident', '/activity']) assert.ok(HUB_PATHS.includes(q), q);
});
console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
